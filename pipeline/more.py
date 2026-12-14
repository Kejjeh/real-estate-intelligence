"""Public assessment screens. Never persist a property row or query owners."""
import datetime
import json
import re
import statistics
import time
from collections import defaultdict
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests

NY = 'https://data.ny.gov/resource/7vem-aaz7.json'
OH = 'https://services2.arcgis.com/MlJ0G8iWUyC7jAmu/ArcGIS/rest/services/OhioStatewidePacels_full_view/FeatureServer/0'
PA = 'https://phl.carto.com/api/v2/sql'
NYIDS = ['10580', '45060', '46540']
OHIDS = ['10420', '45780', '17140', '19430', '18140']
def request(url, **params):
    for attempt in range(3):
        try:
            r=requests.get(url,params=params,timeout=75)
            if r.status_code==400:
                raise ValueError('Bad schema or filter: '+r.text[:180])
            r.raise_for_status()
            d=r.json()
            if isinstance(d,dict) and d.get('error'):
                raise ValueError(str(d['error'])[:200])
            return d
        except requests.RequestException:
            if attempt==2:raise
            time.sleep(3+attempt*3)

def counties(state,ids):
    data=(Path(__file__).resolve().parents[1]/'site/data/districts.js').read_text(encoding='utf-8-sig')
    rows=json.loads(data.split('=',1)[1].strip()[:-1])['rows']
    return {c['name'].split(' County,')[0].upper():k for k in ids for c in rows[k]['counties'] if c['name'].endswith(', '+state)}

def safe_name(s):
    return re.sub(r"[^A-Za-z0-9 ,.'()/&-]",' ',str(s or '')).strip()[:75] or 'Unknown'

def median(positive,n):
    if n<10 or len(positive)<max(10,n*.9):return None
    return round(statistics.median(positive))

def value(s):
    try: v=int(float(s))
    except (ValueError, TypeError, OverflowError): return None
    return v if v>0 else None

def ny():
    lookup=counties('New York',NYIDS)
    md=request('https://data.ny.gov/api/views/7vem-aaz7.json')
    fields={c['fieldName']:c for c in md['columns']}
    candidates=[k for k in fields if ('assess' in k or 'value' in k) and 'total' in k and 'land' not in k and 'exempt' not in k and 'taxable' not in k and 'market' not in k]
    col=next((k for k in candidates if 'assess' in k),None)
    print('NY assessed field',col,candidates)
    year='2025' if fields['roll_year']['dataTypeName']=='number' else "'2025'"
    classes='220,230' if fields['property_class']['dataTypeName']=='number' else "'220','230'"
    names=','.join("'"+n+s+"'" for n in lookup for s in ('',' COUNTY'))
    where=f'roll_year={year} and property_class in ({classes}) and upper(county_name) in ({names})'
    cols='county_name,municipality_name,municipality_code,property_class'+(','+col if col else '')
    totals=request(NY,**{'$select':'count(*) as n','$where':where})
    n=int(totals[0]['n'])
    if not 2000<n<300000:raise ValueError('Unexpected NY roll size '+str(n))
    by=defaultdict(lambda:defaultdict(lambda:[0,0,[]]))
    seen=0
    for offset in range(0,n,40000):
        raw=request(NY,**{'$select':cols,'$where':where,'$order':':id','$limit':40000,'$offset':offset})
        for r in raw:
            county=r['county_name'].upper().removesuffix(' COUNTY')
            label=safe_name(r.get('municipality_name'))+' ('+county.title()+' County, '+safe_name(r.get('municipality_code'))+')'
            item=by[lookup[county]][label]
            t={'220':0,'230':1}[str(r['property_class'])]
            item[t]+=1
            if t==0 and (v:=value(r.get(col))):item[2].append(v)
            seen+=1
    if seen!=n:raise ValueError('NY incomplete data')
    return {k:dict(scope='New York · municipality and county',year=2025,source='https://data.ny.gov/d/7vem-aaz7',areas=[[a,x,y,median(v,x)] for a,(x,y,v) in sorted(by[k].items())]) for k in NYIDS if by[k]}


def ohio():
    lookup=counties('Ohio',OHIDS)
    stat=json.dumps([{'statisticType':'count','onStatisticField':'OBJECTID','outStatisticFieldName':'parcels'}])
    q=OH+'/query'
    check=request(q,f='json',where='1=1',outFields='County,StateLUC,CurrentTo',returnGeometry='false',resultRecordCount=12)
    print('OH sample',str([r['attributes'] for r in check.get('features',[])])[:500])
    # Separate core counties, count land-use features without sending site or mailing information.
    def load(name):
        try:
            choices=','.join("'"+s+"'" for s in [name,name.title(),name.lower(),name.title()+' County',name+' COUNTY'])
            where=f"County in ({choices}) and StateLUC in ('520','530')"
            d=request(q,f='json',where=where,groupByFieldsForStatistics='StateLUC',outStatistics=stat,returnGeometry='false')
            if d.get('exceededTransferLimit'):raise ValueError('Incomplete aggregation')
            values=[{k.lower():v for k,v in row['attributes'].items()} for row in d['features']]
            print('OH counts',name,values[:4],flush=True)
            by={str(v['stateluc']):int(v['parcels']) for v in values}
            if by.get('520',0)<100:return {}
            return {lookup[name]:dict(scope=name.title()+' County, Ohio · core county only',source=OH,year=None,areas=[[name.title()+' County',by['520'],by.get('530'),None]])}
        except Exception as e:
            print('OH failed',name,str(e)[:240])
            return {}
    out={}
    with ThreadPoolExecutor(3) as pool:
        for part in pool.map(load,['SUMMIT','LUCAS','HAMILTON','MONTGOMERY','FRANKLIN']):out.update(part)
    return out

def phila():
    # Require explicit duplex/triplex tags, with a residential structure type.
    q='''select left(zip_code::text,5) zip,
        case when upper(building_code_description) like '%(DUPLEX)' then 2 else 3 end as units,
        count(*) n,count(case when market_value>0 then 1 end) good,
        percentile_cont(0.5) within group (order by case when market_value>0 then market_value end) val
        from opa_properties_public where upper(building_code_description) ~ '^(APT 2-4 UNITS |DET |ROW |TWIN |SEMI-DET )'
        and (upper(building_code_description) like '%(DUPLEX)' or upper(building_code_description) like '%(TRIPLEX)')
        and upper(building_code_description) !~ 'COMM|STORE|MIX|SHOP|OFFICE|CONDO|SHELL|LOT|VACANT|INDUSTR|DORM'
        group by 1,2'''
    raw=request(PA,q=q)['rows']
    by=defaultdict(lambda:[None,None,None])
    for r in raw:
        if not re.fullmatch(r'191[0-9]{2}',str(r['zip'])):continue
        entry=by[r['zip']]
        entry[r['units']-2]=int(r['n'])
        if r['units']==2 and r['good']>=max(10,.9*r['n']):entry[2]=value(r['val'])
    areas=[['ZIP '+z,*v] for z,v in sorted(by.items()) if v[0]]
    return {'37980':dict(scope='Philadelphia · explicit residential labels, OPA market value',year=None,source='https://opendataphilly.org/datasets/philadelphia-properties-and-assessment-history/',areas=areas)}

def probe():
    import openpyxl,io
    def check(url):
        try:
            if url.endswith('.xlsx'):
                v=requests.get(url,timeout=60)
                v.raise_for_status()
                b=openpyxl.load_workbook(io.BytesIO(v.content),read_only=True,data_only=True)
                print('RVA fields',str(next(b.active.values))[:2000])
            else:
                x=request(url,f='json')
                print('OH metadata',url,[a['name'] for a in x.get('fields',[])][:100])
        except Exception as err:print('OH unavailable',url,str(err)[:140])
    with ThreadPoolExecutor(5) as p:
        list(p.map(check,[
            'https://www.rva.gov/sites/default/files/2026-09/Assessor_Public_Data_Set_2026-09-23.xlsx',
            'https://gis.lehighcounty.org/arcgis/rest/services/ParcelSDE/FeatureServer/0',
            'https://gis.lackawannacounty.org/arcgis/rest/services/GISViewer/Parcels/FeatureServer/0',
            'https://gis.lackawannacounty.org/arcgis/rest/services/Tyler/LandRecords_Tyler/MapServer/0',
            'https://jcgis.jacksongov.org/arcgis/rest/services/Cadastral/LotsAndDimensions/MapServer/8',
            'https://jccgis.jccal.org/server/rest/services/BOE/JCParcelsWMS/MapServer/0']))
def build():
    result={}
    with ThreadPoolExecutor(3) as executor:
        jobs=[(f.__name__,executor.submit(f)) for f in (ny,ohio,phila)]
        for label,job in jobs:
            try:
                for k,data in job.result().items():
                    n=sum(r[1] or 0 for r in data['areas'])
                    t=sum(r[2] or 0 for r in data['areas'])
                    print('MORE',k,len(data['areas']),n,t,data['year'],data['areas'][:1])
                    if n>=100:result[k]=data
            except Exception as err:
                print('MORE without',label,repr(err)[:300],flush=True)
    return result

if __name__=='__main__':
    probe()
    build()
