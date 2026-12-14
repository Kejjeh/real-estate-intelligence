"""Compute public scenario estimates from an authorized local vendor snapshot."""
from collections import defaultdict,Counter
import csv,json,statistics,sys
from pathlib import Path

d=Path(__file__).resolve().parents[1]/'site/data'
root=Path(sys.argv[1])
def js(name): return json.JSONDecoder().raw_decode((d/(name+'.js')).read_text(encoding='utf-8-sig').split('=',1)[1])[0]
metros=json.JSONDecoder().raw_decode((d/'coverage.js').read_text().split('window.Coverage.metros=')[1])[0]
def source(name):
    path,=root.rglob(name)
    return csv.DictReader(path.open(encoding='utf-8-sig'))
core={r['cbsa']:r for r in js('markets')}
hm=js('lending')['rows']
acs=js('context')['rows']
sales=defaultdict(dict)
names={}
for r in source('redfin*.csv'):
    assert r['PROPERTY TYPE']=='Multi-Family (2-4 Units)' and r['IS SEASONALLY ADJUSTED']=='false'
    rid=r['REGION ID']
    names[rid]=r['REGION NAME'].split(' metro')[0]
    month=r['PERIOD END'][:7]
    if month<'2023-12' or month>'2026-11': continue
    price=r['MEDIAN SALE PRICE NSA ($)']
    if price in ('','NA') or r['HOMES SOLD'] in ('','NA'): continue
    assert month not in sales[rid]
    if float(price)>0 and float(r['HOMES SOLD'])>0:
        sales[rid][month]=(float(price),float(r['HOMES SOLD']))
z={r['RegionName']:r for r in source('Metro*.csv') if r['RegionType']=='msa'}
out={}
for cb,name,*_ in metros:
    rid=str(core.get(cb,{}).get('rid',cb))
    if rid in names:
        assert names[rid]==name or (cb=='46520' and names[rid]=='Honolulu, HI'),(rid,name,names[rid])
    skipped=sum(v[0]<25000 for v in sales[rid].values())
    recent=[v[0] for k,v in sales[rid].items() if k>='2026-09']
    blocked=bool(recent and statistics.median(recent)<25000)
    for months,start in [(3,'2026-09'),(12,'2025-12'),(36,'2023-12')]:
        sample=[v for k,v in sales[rid].items() if k>=start and v[0]>=25000 and not blocked]
        n=sum(v[1] for v in sample)
        if len(sample)>=3 and (n>=15 or months==36): break
    a=acs[cb]
    if len(sample)>=3:
        p=round(statistics.median(v[0] for v in sample)/1000)*1000
        kind='Sales'
    else:
        p=hm[cb][0][2] or hm[cb][1][2] or a['value']
        kind='Duplex valuation' if hm[cb][0][2] else 'Pooled valuation' if hm[cb][1][2] else 'Survey scenario'
        months=0
    rent=z.get(name,{}).get('2026-10-31')
    r=round(float(rent)*.90) if rent else a['rent2']-150
    assert p>0 and r>0
    out[cb]=dict(p=p,r=r,blocked=blocked,skipped=skipped,basis=kind,span=months,depth='15+' if n>=15 else 'Thin',
                 months=len(sample) if months else 0,rid=rid if months else None,zori=bool(rent))
assert len(out)==387
print(Counter((v['basis'],v['span']) for v in out.values()),sum(v['zori'] for v in out.values()))
(d/'benchmarks.js').write_text('window.Benchmarks='+json.dumps(out,separators=(',',':'))+';\n',encoding='utf-8')

