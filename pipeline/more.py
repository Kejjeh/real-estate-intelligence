"""Public assessment screens. Never persist a property row or query owners."""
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
        for part in pool.map(load,['LUCAS','HAMILTON','MONTGOMERY','FRANKLIN']):out.update(part)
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

def summit():
    import io,csv,zipfile
    source='https://fiscaloffice.summitoh.net/data-downloads'
    page=requests.get(source,timeout=45)
    page.raise_for_status()
    link=re.search(r'''href=["'](?:https://fiscaloffice\.summitoh\.net)?(/sites/default/files/assets/forms/SC705_PARDAT(?:_\d+)?\.zip)["']''',page.text,re.I)
    if not link:raise ValueError('Current Summit parcel archive not identified')
    archive=requests.get('https://fiscaloffice.summitoh.net'+link[1],timeout=65)
    archive.raise_for_status()
    with zipfile.ZipFile(io.BytesIO(archive.content)) as z:
        members=[k for k in z.infolist() if k.filename.lower().endswith(('.csv','.txt','.dat'))]
        if len(members)!=1 or members[0].file_size>850000000:raise ValueError('Unexpected SC705 files')
        with io.TextIOWrapper(z.open(members[0]),encoding='cp1252',errors='replace',newline='') as f:
            header=f.readline().strip().lstrip('\xef\xbb\xbf')
            delimiter=max(',|\t;',key=header.count)
            cols=[c.strip().upper().replace(' ','_') for c in next(csv.reader([header],delimiter=delimiter))]
            if not any(k in cols for k in ('PARID','PARCEL_ID','PARCEL_NUMBER')):raise ValueError('Summit target ID not found')
            print('Summit fields',cols[:70])
            idcol=next(cols.index(k) for k in ('PARID','PARCEL_ID','PARCEL_NUMBER') if k in cols)
            usecol=next(cols.index(k) for k in ('LUC','USECD','LANDUSE','LAND_USE','LAND_USE_CODE','USE_CODE') if k in cols)
            seen={}
            for row in csv.reader(f,delimiter=delimiter):
                if not row:continue
                land=row[usecol].strip().removesuffix('.0').lstrip('0')
                if land not in ('520','530'):continue
                identifier=row[idcol].strip()
                if not identifier or seen.get(identifier,land)!=land:raise ValueError('Invalid Summit parcel identifier or conflicting use')
                seen[identifier]=land
    counts=[sum(v==t for v in seen.values()) for t in ('520','530')]
    return {'10420':dict(scope='Summit County, Ohio - core county only',source=source,year=None,areas=[['Summit County',counts[0],counts[1] or None,None]])}


def jackson():
    url='https://jcgis.jacksongov.org/arcgis/rest/services/ParcelViewer/ParcelsAscendRelate/FeatureServer/2'
    where='num_families in (2,3) and Assessed_Val_Res>0 and Assessed_Val_Comm=0'
    config=dict(f='json',where=where,returnGeometry='false')
    n=request(url+'/query',**config,returnCountOnly='true')['count']
    if not 100<=n<150000:raise ValueError('Unexpected Jackson County record total '+str(n))
    entries=defaultdict(lambda:[0,0,[]])
    seen={}
    years=set()
    offset=0
    while offset<n:
        d=request(url+'/query',**config,outFields='property_id,num_families,situs_zip,Assessed_Value_Total,tax_year',
                  orderByFields='property_id',resultRecordCount=1000,resultOffset=offset)
        if not d.get('features'):raise ValueError('Missing Jackson County page')
        old=len(seen)
        for row in d['features']:
            r={k.lower():v for k,v in row['attributes'].items()}
            key=r['property_id']
            if key is None:raise ValueError('Missing Jackson County property id')
            if key in seen and seen[key]!=r:raise ValueError('Conflicting Jackson County rows')
            seen[key]=r
        offset+=len(d['features'])
        if old==len(seen):raise ValueError('Repeated Jackson County page')
    if n!=offset:raise ValueError('Jackson County total changed')
    if len(seen)!=n:
        check=request(url+'/query',**config,returnDistinctValues='true',outFields='property_id',returnCountOnly='true')
        if check.get('count')!=len(seen):raise ValueError('Distinct Jackson property count unverified')
    for r in seen.values():
        z=str(r.get('situs_zip') or '').strip()[:5]
        if not re.fullmatch(r'64[0-9]{3}',z):continue
        v=entries[z]
        years.add(value(r.get('tax_year')))
        v[r['num_families']-2]+=1
        if r['num_families']==2 and (a:=value(r.get('assessed_value_total'))):v[2].append(a)
    return {'28140':dict(scope='Jackson County, MO - residential family count by ZIP',year=next(iter(years)) if len(years)==1 else None,source=url,areas=[['ZIP '+k,x,y,median(v,x)] for k,(x,y,v) in sorted(entries.items()) if x])}


def richmond():
    import openpyxl,io,collections
    source='https://www.rva.gov/sites/default/files/2026-09/Assessor_Public_Data_Set_2026-09-23.xlsx'
    response=requests.get(source,timeout=75)
    response.raise_for_status()
    wb=openpyxl.load_workbook(io.BytesIO(response.content),read_only=True,data_only=True)
    rows=iter(wb.active.values)
    h=next(rows)
    cols=['PRIMARY_USE','PARCEL_LOCATION_ZIP','ASSSESS_TOTAL_VALUE_1']
    indices=[h.index(k) for k in cols]
    by=defaultdict(lambda:[0,0,[]])
    counts=collections.Counter()
    for row in rows:
        label,zip_code,amount=[row[i] for i in indices]
        label=safe_name(label).upper()
        if re.match(r'^16[01] - R TWO FAMILY\b',label):u=2
        elif re.match(r'^\d{3} - R (THREE|3) FAMILY\b',label):u=3
        else:continue
        z=str(zip_code or '')[:5]
        if not re.fullmatch('232[0-9]{2}',z):continue
        counts[label]+=1
        by[z][u-2]+=1
        if u==2 and (v:=value(amount)):by[z][2].append(v)
    wb.close()
    print('Richmond primary use',dict(counts))
    return {'40060':dict(scope='Richmond city - explicit residential primary use',year=2026,source='https://www.rva.gov/assessor-real-estate/data-request',areas=[['ZIP '+k,x,y or None,median(v,x)] for k,(x,y,v) in sorted(by.items()) if x])}

def build():
    result={}
    with ThreadPoolExecutor(3) as executor:
        jobs=[(f.__name__,executor.submit(f)) for f in (ny,ohio,phila,jackson,richmond,summit)]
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
