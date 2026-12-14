"""Public HMDA purchase valuations. Keep only grouped statistics."""
from urllib.error import HTTPError
import csv, io, json, statistics, sys, datetime, base64, zlib
from urllib.request import urlopen
from pathlib import Path

DATA = Path(__file__).resolve().parents[1]/'site'/'data'
API = 'https://ffiec.cfpb.gov/v2/data-browser-api/view/nationwide/csv?years={}&total_units=2,3,4'

def group(year):
    districts = json.loads((DATA/'districts.js').read_text().strip().split('=',1)[1][:-1])['rows']
    geo = {c['fips']:key for key,row in districts.items() for c in row['counties']}
    assert len(geo)==1186
    rows = {key:[[],[]] for key in districts}
    try:
        page=urlopen(API.format(year),timeout=210)
    except HTTPError as exc:
        print(exc.read(300))
        raise
    with page:
        reader=csv.DictReader(io.TextIOWrapper(page,encoding='utf-8-sig'))
        assert {'total_units','property_value','county_code','activity_year','lien_status'} <= set(reader.fieldnames)
        for r in reader:
            assert r['activity_year']==str(year) and r['total_units'] in ('2','3','4')
            if r['action_taken']!='1' or r['loan_purpose']!='1': continue
            metro=geo.get(r['county_code'].zfill(5))
            if not metro or r['lien_status']!='1' or r['construction_method']!='1': continue
            value=r['property_value']
            if value in ('Exempt','NA',''): continue
            p=int(float(value))
            if p<=0: continue
            rows[metro][1].append(p)
            if r['total_units']=='2': rows[metro][0].append(p)
    def stats(a):
        return [len(a),*([round(x) for x in statistics.quantiles(a,n=4,method='inclusive')] if len(a)>=10 else [None]*3)]
    compact={k:[stats(v) for v in pair] for k,pair in sorted(rows.items())}
    n=sum(v[0][0] for v in compact.values())
    print('Year',year,'duplex originations',n,'medians',sum(bool(v[0][2]) for v in compact.values()))
    assert len(compact)==387 and n>15000 and sum(bool(v[1][2]) for v in compact.values())>240
    return dict(year=year,source=API.format(year),rows=compact)

if __name__=='__main__':
    data=group(int(sys.argv[1]))
    out=('window.Lending='+json.dumps(data,separators=(',',':'))+';\n').encode()
    (DATA/'lending.js').write_bytes(out)
    if '--log' in sys.argv:
        s=base64.b64encode(zlib.compress(out,9)).decode()
        for j in range(0,len(s),1500): print('LENDING',j,s[j:j+1500])
