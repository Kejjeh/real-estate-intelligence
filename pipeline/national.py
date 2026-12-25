"""Build an explicit union of postal codes and statistical areas."""
import csv, io, zipfile, requests, json, hashlib, datetime, re
from pathlib import Path
from urllib.parse import urljoin
from openpyxl import load_workbook

states=set('AL AZ AR CA CO CT DE DC FL GA ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'.split())
sources=[]
def get(url):
    r=requests.get(url,timeout=45)
    r.raise_for_status()
    sources.append([r.url,hashlib.sha256(r.content).hexdigest()])
    return r.content

def gaz(kind):
    for y in (2025,2024,2023):
        try:
            b=get(f'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/{y}_Gazetteer/{y}_Gaz_{kind}_national.zip')
            z=zipfile.ZipFile(io.BytesIO(b))
            lines=z.read(z.namelist()[0]).decode('latin1').splitlines()
            rows=list(csv.DictReader(lines,delimiter='|' if '|' in lines[0] else '\t'))
            out={}
            for row in rows:
                r={k.strip():v.strip() for k,v in row.items()}
                code=r['GEOID']
                lat,lon=float(r['INTPTLAT']),float(r['INTPTLONG'])
                if kind=='counties':
                    if r['USPS'] not in states: continue
                    name=r['NAME']+', '+r['USPS']
                else:
                    if code[:3] in ('006','007','008','009','967','968','969','995','996','997','998','999'): continue
                    name=''
                assert len(code)==5 and code not in out and 24<lat<50 and -125<lon<-66
                out[code]=[name,lat,lon]
            assert len(out)==3109 if kind=='counties' else len(out)>32000
            print(kind,y,len(out))
            return out
        except Exception as e: print(kind,y,repr(e))
    raise RuntimeError(kind)

def postal():
    url='https://postalpro.usps.com/ZIP_Locale_Detail'
    b=get(url)
    if not b.startswith(b'PK'):
        b=get(urljoin(url,re.search(r'href="([^"]+\.xlsx[^"]*)"',b.decode(),re.I)[1]))
    rows=load_workbook(io.BytesIO(b),read_only=True,data_only=True).active.values
    for row in rows:
        h=[str(a).strip().upper().replace('_',' ') for a in row]
        if any('ZIP' in a for a in h) and any('STATE' in a for a in h): break
    print(h)
    def col(s): return next(i for i,a in enumerate(h) if s in a)
    i,j,k=col('ZIP'),col('STATE'),col('CITY')
    out={}
    for row in rows:
        code=str(row[i]).strip().zfill(5)
        state=str(row[j]).strip().upper()
        if state in states and re.fullmatch('[0-9]{5}',code):
            out[code]=str(row[k]).strip()+', '+state
    return out

c=gaz('counties')
z=gaz('zcta')
p={}
try:
    p=postal()
    print('Locale rows',len(p))
    assert len(p)>30000 and '14201' in p
except Exception as e:
    print('Postal file unavailable',repr(e))
    p={}
    try:
        raw=json.loads(get('https://raw.githubusercontent.com/pseudosavant/usps-zip-codes/main/dist/ZIPCodes.json'))
        print(str(raw)[:150])
        for code,v in raw.items():
            if isinstance(v,dict):
                v={k.lower():a for k,a in v.items()}
                city,state=v['city'],v['state']
            else: city,state=v
            if state in states: p[code.zfill(5)]=city+', '+state
        assert len(p)>30000
    except Exception as e:
        print(repr(e))
        p={}

# District assignments include unique and PO-box ZIPs omitted from delivery locations.
root='https://postalpro.usps.com/areadist_ZIP5'
page=get(root).decode()
url=re.search(r'href="([^"]*/AREADIST_ZIP5[^"]*\.TXT)"',page,re.I)[1]
lines=get(urljoin(root,url)).decode('latin1').splitlines()
codes=set()
for line in lines:
    if not line.strip(): continue
    code=line.strip()[-5:]
    assert re.fullmatch('[0-9]{5}',code)
    # Exclude territories, AK, HI and overseas military routing.
    if not re.match(r'^(00[6-9]|09.|340|96[2-9]|99[5-9])',code): codes.add(code)
assert len(codes)>40000 and {'00501','14201','01001','99403'}<=codes
p={k:p.get(k,'USPS assignment') for k in sorted(codes)}
print('Postal only',len(codes-set(z)),'Census only',len(set(z)-codes))
risk={}
try:
    url='https://services.arcgis.com/HdtZMT2FmI4wPzTM/ArcGIS/rest/services/FEMA_National_Risk_Index/FeatureServer/0/query'
    for start in range(0,4000,1000):
        obj=json.loads(get(url+f'?where=1%3D1&outFields=STCOFIPS,RFLD_RISKR,CFLD_RISKR,WFIR_RISKR,HRCN_RISKR,TRND_RISKR,HWAV_RISKR,DRGT_RISKR,ERQK_RISKR&returnGeometry=false&orderByFields=STCOFIPS&resultOffset={start}&resultRecordCount=1000&f=json'))
        for f in obj['features']:
            a=f['attributes']
            if a['STCOFIPS'] in c: risk[a['STCOFIPS']]={k[:4]:v for k,v in a.items() if k.endswith('_RISKR')}
except Exception as e: print('Hazard gaps',repr(e),str(locals().get('obj'))[:180])
print('Missing hazard records',sorted(set(c)-set(risk))[:15])
assert len(risk)>=3100
print('Coverage',len(c),len(z),len(p),len(risk))
overlaps={}
try:
    content=get('https://www2.census.gov/geo/docs/maps-data/data/rel2020/zcta520/tab20_zcta520_county20_natl.txt')
    for r in csv.DictReader(content.decode('utf-8-sig').splitlines(),delimiter='|'):
        code=r['GEOID_ZCTA5_20']
        county=r['GEOID_COUNTY_20']
        if code in z and county in c and int(r['AREALAND_PART'])>0:
            overlaps.setdefault(code,[]).append(county)
except Exception as e: print('Overlap issue',repr(e))
print('County intersections',len(overlaps))
Path('site/national.json').write_text(json.dumps(dict(overlaps=overlaps,counties=c,areas=z,postal=p,risk=risk,sources=sources,date=str(datetime.date.today())),separators=(',',':')))
