"""City of Detroit assessment roll. No names, parcel numbers or addresses requested.
Reads current assessor rows. Only reviewed population aggregates leave memory.
"""
from urllib.request import urlopen, Request
from urllib.parse import urlencode
from datetime import date, datetime, timezone
from pathlib import Path
from statistics import median, quantiles
from collections import Counter, defaultdict
import json, re, time, sys, math

API = 'https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/parcel_file_current/FeatureServer/0'
OUT = Path(__file__).resolve().parents[1]/'site/data/areas.js'
FIELDS = 'neighborhood,num_buildings,amt_sale_price,sale_date,year_built,total_floor_area,amt_assessed_value,council_district,zip_code,parcel_modified_date'
START, END = '2023-01-01','2026-12-01'
def call(url, **params):
    q = url+'?'+urlencode(dict(f='json',**params))
    for i in range(3):
        try:
            with urlopen(Request(q, headers={'User-Agent':'PublicHousingResearch/1.0'}),timeout=45) as fp:
                s=json.load(fp)
            if 'error' in s:
                raise ValueError(str(s['error'])[:500])
            return s
        except Exception:
            if i==2: raise
            time.sleep(1+i)

def request(**kw):
    return call(API+'/query',returnGeometry='false',**kw)

def codes(field):
    q=request(where='1=1',groupByFieldsForStatistics=field,
              outStatistics=json.dumps([dict(statisticType='count',onStatisticField='ObjectId',outStatisticFieldName='n')]))
    names=Counter({row['attributes'][field]: row['attributes']['n'] for row in q['features'] if row['attributes'][field]})
    print('Code frequencies',field,json.dumps(names.most_common(45)))
    return [x for x in names if re.fullmatch(r'(?i)(?:(?:2|two)[- ]*(?:family|flat|unit)s?|duplex)(?:[- /]+(?:dwelling|residential|house|flat|residence|detached|home|apartment|twin))*',x.strip())]

def num(x):
    return x if isinstance(x,(int,float)) and math.isfinite(x) else 0

def date_string(x):
    if isinstance(x,(float,int)):
        return datetime.fromtimestamp(x/1000,tz=timezone.utc).date().isoformat()
    if x and re.match(r'^\d{4}-\d{2}-\d{2}',str(x)):
        return str(x)[:10]
    return ''

def stat(rows,key,low,high,rounding=1):
    vals=[num(a[key]) for a in rows if low<=num(a[key])<=high]
    return [round(median(vals)/rounding)*rounding if len(vals)>=10 else None,len(vals)]

def summarize(rows):
    sold=[a for a in rows if START<=date_string(a['sale_date'])<END]
    prices=[a['amt_sale_price'] for a in sold if 10000<=num(a['amt_sale_price'])<=2000000]
    quart=quantiles(prices,n=4,method='inclusive') if len(prices)>=15 else [None]*3
    yrs,n=stat(rows,'year_built',1700,2026)
    area,an=stat(rows,'total_floor_area',200,20000,10)
    assess,en=stat(rows,'amt_assessed_value',1,3000000,100)
    return dict(n=len(rows),year=yrs,yn=n,area=area,an=an,assessed=assess,en=en,
                latest=len(sold),sn=len(prices),quart=[round(v/100)*100 if v else None for v in quart])

def build():
    meta=call(API)
    names={f['name'] for f in meta['fields']}
    assert set(FIELDS.split(','))<=names, 'Review field changes'
    idcol=meta['objectIdField']
    field='use_code_description'
    values=codes(field)
    if not values:
        field='building_style'
        values=codes(field)
    assert values,'No unambiguous two-unit category. Review codebook.'
    print('Selected',field,values)
    sql=field+' IN ('+','.join("'"+v+"'" for v in values)+')'
    count=request(where=sql,returnCountOnly='true')['count']
    print('Matching parcels', count, flush=True)
    assert 100<count<=75000
    rows=[]
    while len(rows)<count:
        page=request(where=sql,outFields=FIELDS,orderByFields=idcol,resultOffset=len(rows),resultRecordCount=1000)
        batch=[r['attributes'] for r in page['features']]
        assert len(batch)>0
        rows.extend(batch)
    assert len(rows)==count
    assert count==request(where=sql,returnCountOnly='true')['count']
    groups=defaultdict(list)
    for a in rows:
        name=' '.join((a.get('neighborhood') or '').strip().split())
        if not name or name.lower() in ('unknown','none','n/a','null','detroit'):continue
        if len(name)>65 or re.search('[<>]',name):continue
        groups[name].append(a)
    areas=[dict(name=name,**summarize(g)) for name,g in sorted(groups.items()) if len(g)>=25]
    assert len(areas)>=5
    last=max(date_string(a['parcel_modified_date']) for a in rows)
    published=dict(asof=date.today().isoformat(),start=START,end=END,modified=last,field=field,values=values,
                   city=summarize(rows),areas=areas)
    print('Published neighborhoods',len(areas),published['city'])
    return published

if __name__=='__main__':
    data=build()
    OUT.write_text('window.DetroitAreas='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf-8')
    if '--log' in sys.argv:
        for row in data.pop('areas'):
            print('DETROW',json.dumps(row,separators=(',',':')))
        print('DETMETA',json.dumps(data,separators=(',',':')))
