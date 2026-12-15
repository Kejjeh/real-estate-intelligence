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
    assert len(p)>30000 and '10462' in p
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
# Compare the delivery inventory against the independent USPS district assignment file.
try:
    root='https://postalpro.usps.com/resources/address-quality/ais-viewer/data_files'
    page=get(root).decode()
    urls=re.findall(r'href="([^"]+)"',page)
    print([x for x in urls if 'zip' in x.lower()][-15:])
    url=next(x for x in urls if 'area_dist_zip' in x.lower())
    raw=get(urljoin(root,url)).decode('latin1').splitlines()
    print('AIS',len(raw),raw[:3])
except Exception as e: print('AIS exception',repr(e))
print('ZCTA without delivery match',len(set(z)-set(p)))
risk={}
try:
    url='https://services.arcgis.com/HdtZMT2FmI4wPzTM/ArcGIS/rest/services/FEMA_National_Risk_Index/FeatureServer/0/query'
    for start in range(0,4000,1000):
        obj=json.loads(get(url+f'?where=1%3D1&outFields=STCOFIPS,RFLD_RISKR,CFLD_RISKR,WFIR_RISKR,HRCN_RISKR,TRND_RISKR,HWAV_RISKR,DRGT_RISKR,ERQK_RISKR&returnGeometry=false&orderByFields=STCOFIPS&resultOffset={start}&resultRecordCount=1000&f=json'))
        for f in obj['features']:
            a=f['attributes']
            if a['STCOFIPS'] in c: risk[a['STCOFIPS']]={k[:4]:v for k,v in a.items() if k.endswith('_RISKR')}
except Exception as e: print('Hazard gaps',repr(e),str(locals().get('obj'))[:180])
print('Coverage',len(c),len(z),len(p),len(risk))
Path('site/national.json').write_text(json.dumps(dict(counties=c,areas=z,postal=p,risk=risk,sources=sources,date=str(datetime.date.today())),separators=(',',':')))
