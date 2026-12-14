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
    # Separate core counties, count land-use features without sending site or mailing information.
    def load(name):
        try:
            choices=','.join("'"+s+"'" for s in [name,name.title(),name.lower(),name.title()+' County',name+' COUNTY'])
            where=f"County in ({choices}) and (StateLUC like '520:%' or StateLUC like '530:%')"
            d=request(q,f='json',where=where,groupByFieldsForStatistics='StateLUC',outStatistics=stat,returnGeometry='false')
            if d.get('exceededTransferLimit'):raise ValueError('Incomplete aggregation')
            values=[{k.lower():v for k,v in row['attributes'].items()} for row in d['features']]
            print('OH counts',name,values[:4],flush=True)
            by=defaultdict(int)
            for v in values:
                code=v['stateluc'].split(':')[0]
                if code in ['520','530'] and 'custom' not in v['stateluc'].lower():by[code]+=int(v['parcels'])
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

def jackson():
    url='https://jcgis.jacksongov.org/arcgis/rest/services/ParcelViewer/ParcelsAscendRelate/FeatureServer/2'
    where='num_families in (2,3) and Assessed_Val_Res>0 and Assessed_Val_Comm=0'
    config=dict(f='json',where=where,returnGeometry='false')
    n=request(url+'/query',**config,returnCountOnly='true')['count']
    if not 100<=n<150000:raise ValueError('Unexpected Jackson County record total '+str(n))
    entries=defaultdict(lambda:[0,0,[]])
    seen=set()
    years=set()
    while len(seen)<n:
        d=request(url+'/query',**config,outFields='OBJECTID,num_families,situs_zip,Assessed_Value_Total,tax_year',
                  orderByFields='OBJECTID',resultRecordCount=1000,resultOffset=len(seen))
        if not d.get('features'):raise ValueError('Missing Jackson County page')
        for row in d['features']:
            r={k.lower():v for k,v in row['attributes'].items()}
            oid=r['objectid']
            if oid in seen:raise ValueError('Duplicate Jackson County page')
            seen.add(oid)
            z=str(r.get('situs_zip') or '').strip()[:5]
            if not re.fullmatch(r'64[0-9]{3}',z):continue
            v=entries[z]
            if r.get('tax_year'):years.add(value(r['tax_year']))
            v[r['num_families']-2]+=1
            if r['num_families']==2 and (a:=value(r.get('assessed_value_total'))):v[2].append(a)
    if n!=len(seen):raise ValueError('Jackson County total changed')
    return {'28140':dict(scope='Jackson County, MO · residential family count by ZIP',year=next(iter(years)) if len(years)==1 else None,source=url,areas=[['ZIP '+k,x,y,median(v,x)] for k,(x,y,v) in sorted(entries.items()) if x])}


def richmond():
    import openpyxl,io,collections
    source='https://www.rva.gov/sites/default/files/2026-09/Assessor_Public_Data_Set_2026-09-23.xlsx'
    response=requests.get(source,timeout=75)
    response.raise_for_status()
    wb=openpyxl.load_workbook(io.BytesIO(response.content),read_only=True,data_only=True)
    rows=iter(wb.active.values)
    h=next(rows)
    cols=['PRIMARY_USE','PROP_TYPE','PROP_TYPE_2','STYLE','PARCEL_LOCATION_ZIP','ASSSESS_TOTAL_VALUE_1']
    indices=[h.index(k) for k in cols]
    by=defaultdict(lambda:[0,0,[]])
    counts=[collections.Counter() for _ in range(4)]
    for row in rows:
        selected=[row[i] for i in indices]
        labels=[safe_name(v).upper() for v in selected[:4]]
        for j,d in enumerate(labels):counts[j][d]+=1
        z=str(selected[4] or '')[:5]
        if not re.fullmatch('232[0-9]{2}',z):continue
        typ=set()
        for d in labels:
            if re.search(r'\b(DUPLEX|(?:2|TWO)[ -]?(?:FAM(?:ILY)?|UNITS?))\b',d):typ.add(2)
            if re.search(r'\b(TRIPLEX|(?:3|THREE)[ -]?(?:FAM(?:ILY)?|UNITS?))\b',d):typ.add(3)
        if len(typ)!=1 or re.search('COMM|MIX|CONDO|VACANT|STORE|OFFICE|[0-9]-[0-9]',' '.join(labels)):continue
        u=typ.pop()
        by[z][u-2]+=1
        if u==2 and (v:=value(selected[5])):by[z][2].append(v)
    wb.close()
    for name,c in zip(cols,counts):print('RVA',name,c.most_common(14))
    return {'40060':dict(scope='Richmond city · explicit use or style labels',year=2026,source='https://www.rva.gov/assessor-real-estate/data-request',areas=[['ZIP '+k,x,y,median(v,x)] for k,(x,y,v) in sorted(by.items()) if x])}

def build():
    result={}
    with ThreadPoolExecutor(3) as executor:
        jobs=[(f.__name__,executor.submit(f)) for f in (ny,ohio,phila,jackson,richmond)]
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
    build()
