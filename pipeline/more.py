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
    stat=json.dumps([{'statisticType':'count','onStatisticField':'OBJECTID','outStatisticFieldName':'parcels'},{'statisticType':'max','onStatisticField':'CurrentTo','outStatisticFieldName':'exported'}])
    def stats(where):
        d=request(OH+'/query',f='json',where=where,groupByFieldsForStatistics='County,StateLUC',outStatistics=stat,returnGeometry='false')
        if d.get('exceededTransferLimit'):raise ValueError('Ohio incomplete response')
        return [{k.lower():v for k,v in r['attributes'].items()} for r in d['features']]
    try:rows=stats("StateLUC in ('520','530')")
    except ValueError:rows=[]
    if not rows:rows=stats("StateLUC like '520%' OR StateLUC like '530%'")
    print('OH aggregated responses',len(rows),rows[:3])
    by=defaultdict(lambda:defaultdict(lambda:[0,0]))
    dates=defaultdict(list)
    for r in rows:
        area=r['county'].upper().strip().removesuffix(' COUNTY')
        if area not in lookup:continue
        s=str(r['stateluc']).strip()
        if not re.match(r'^(520|530)(?:$|[ -])',s):continue
        key=lookup[area]
        by[key][area.title()+' County'][int(s.startswith('530'))]+=int(r['parcels'])
        if r.get('exported'):dates[key].append(datetime.datetime.fromtimestamp(int(r['exported'])/1000,datetime.timezone.utc).year)
    result={}
    for k,areas in by.items():
        if any(min(p)<1 for p in areas.values()):print('OH missing code',k)
        yr=max(dates[k]) if dates[k] else None
        result[k]=dict(scope='Ohio · reporting counties, export vintage',source=OH,year=yr,areas=[[a,x if x else None,y if y else None,None] for a,(x,y) in sorted(areas.items()) if x])
    return result

def phila():
    # Keep explicit 2- and 3-family descriptions only. Do not count general multifamily codes.
    q="""select left(zip_code::text,5) zip, upper(building_code_description) descr, count(*) n,
        count(case when market_value>0 then 1 end) good, percentile_cont(0.5) within group (order by case when market_value>0 then market_value end) val
        from opa_properties_public where upper(building_code_description) ~ '(DUPLEX|TRIPLEX|[23] ?(FAM|UNIT)|TWO FAM|THREE FAM)' group by 1,2"""
    raw=request(PA,q=q)['rows']
    print('PA descriptions',sorted(set(d['descr'] for d in raw))[:40])
    by=defaultdict(lambda:[0,0,[]])
    for row in raw:
        if not re.fullmatch(r'191[0-9]{2}',str(row['zip'])):continue
        d=row['descr']
        if re.search('COMM|STORE|APT |MIX|SHOP|OFFICE|CONDO|SHELL|LOT|VACANT|INDUSTR|[0-9]-[0-9]',d):continue
        two=bool(re.search(r'\b(DUPLEX|2 ?FAM(?:ILY)?|2 ?UNITS?|TWO FAM(?:ILY)?)\b',d))
        three=bool(re.search(r'\b(TRIPLEX|3 ?FAM(?:ILY)?|3 ?UNITS?|THREE FAM(?:ILY)?)\b',d))
        if two==three:continue
        entry=by[row['zip']]
        entry[int(three)]+=int(row['n'])
        if two:entry[2].append(row)
    areas=[]
    for z,(x,y,v) in sorted(by.items()):
        # Do not combine subgroup medians. Suppress whenever more than one descriptor contributes.
        m=value(v[0]['val']) if len(v)==1 and v[0]['good']>=max(10,.9*x) else None
        if x:areas.append(['ZIP '+z,x,y,m])
    return {'37980':dict(scope='Philadelphia · explicit descriptions, OPA market value',year=None,source='https://opendataphilly.org/datasets/philadelphia-properties-and-assessment-history/',areas=areas)}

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

if __name__=='__main__':build()
