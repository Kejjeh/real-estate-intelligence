"""Assemble ACS, industry, population, insurance and home price evidence by native ID."""
from base import *
import openpyxl, shapefile, math
from collections import defaultdict
from urllib.parse import urljoin
def gz(url):
    z=zipfile.ZipFile(io.BytesIO(get(url)))
    with z.open(z.namelist()[0]) as f:
        for r in csv.DictReader(io.TextIOWrapper(f,encoding='latin1'),delimiter='\t'):
            yield {k.strip():v.strip() for k,v in r.items()}
states={k[:2]:v[0][-2:] for k,v in n['counties'].items()}
places={r['GEOID']:[r['NAME'],r['USPS'],float(r['INTPTLAT']),float(r['INTPTLONG'])] for r in gz(PLACES) if r['GEOID'][:2] in states}
tracts={r['GEOID']:[float(r['INTPTLAT']),float(r['INTPTLONG'])] for r in gz(TRACT) if r['GEOID'][:5] in n['counties']}
scope={'050':('c',n['counties']),'860':('z',n['areas']),'160':('p',places),'140':('t',tracts)}
ids=[p+k for p,group in scope.values() for k in group]
# Source table, estimate position, short machine name.
tables={'b01003':{1:'population'},'b19013':{1:'income'},'b25077':{1:'value'},'b25064':{1:'rent'},'b25103':{1:'tax'},'b25088':{2:'owner'},'b25071':{1:'rentBurden'},'b25002':{1:'units',3:'vacant'},'b23025':{3:'labor',5:'jobless'},'b28002':{1:'homes',4:'broadband'},'b25035':{1:'built'},'b14001':{2:'enrolled'},'b25004':{8:'otherVacant'},'b01002':{1:'age'}}
fields=[k for columns in tables.values() for k in columns.values()]
acs={k:[None]*(2*len(fields)) for k in ids}
def number(v):
    try:
        f=float(v)
        return int(f) if f>=0 and f.is_integer() else f if f>=0 and math.isfinite(f) else None
    except (ValueError,TypeError):return None
def census(t):
    raw=get(ACS.format(y=2024,t=t))
    rows=csv.reader(io.TextIOWrapper(io.BytesIO(raw),encoding='utf-8-sig'),delimiter='|')
    h=next(rows)
    indexes=[(fields.index(k)*2+j,h.index(f'{t.upper()}_{a}{i:03}')) for i,k in tables[t].items() for j,a in enumerate('EM')]
    counts=defaultdict(int)
    for row in rows:
        if not row: continue
        prefix,_,code=row[0].partition('US')
        if prefix not in ('0500000','860Z200','8600000','1600000','1400000'):continue
        p,geo=scope[prefix[:3]]
        if code not in geo:continue
        record=acs[p+code]
        counts[p]+=1
        for pos,col in indexes:record[pos]=number(row[col])
    print('CHECK ACS',t,dict(counts))
    assert counts['c']>=3100 and counts['z']>32000 and counts['p']>29000 and counts['t']>80000
with ThreadPoolExecutor(3) as pool:list(pool.map(census,tables))
save('areas',dict(fields=fields,rows={k:v for k,v in acs.items() if k[0] in 'cz'},places=places))
for st in states:
    save('state-'+st,dict(tracts={k:v for k,v in tracts.items() if k.startswith(st)},rows={k:v for k,v in acs.items() if k[0] in 'pt' and k[1:3]==st}))
print('CHECK geographic coverage',len(places),len(tracts),len(acs))
def shapes():
    z=zipfile.ZipFile(io.BytesIO(get(SHAPE)))
    reader=shapefile.Reader(**{ext:io.BytesIO(z.read(next(x for x in z.namelist() if x.endswith('.'+ext)))) for ext in ('shp','shx','dbf')},encoding='latin1')
    paths={}
    land={}
    def project(x,y):
        # Albers equal-area conic, spherical, standard parallels 29.5 and 45.5.
        phi=math.radians
        a,b=phi(29.5),phi(45.5)
        m=(math.sin(a)+math.sin(b))/2
        rho=math.sqrt(math.cos(a)**2+2*m*(math.sin(a)-math.sin(phi(y))))/m
        theta=m*phi(x+96)
        return (round(500+1010*rho*math.sin(theta),1),round(1010*rho*math.cos(theta)-1010,1))
    for s in reader.iterShapeRecords():
        k=s.record.as_dict()['GEOID']
        if k not in n['counties']: continue
        land[k]=round(float(s.record.as_dict()['ALAND'])/2589988.110336,3)
        parts=list(s.shape.parts)+[len(s.shape.points)]
        path=''
        for start,end in zip(parts,parts[1:]):
            pts=[]
            for x,y in s.shape.points[start:end]:
                pt=project(x,y)
                if not pts or pts[-1]!=pt:pts.append(pt)
            if len(set(pts))>=3:path+='M'+' '.join('%s,%s'%pt for pt in pts)+'Z'
        paths[k]=path
    assert len(paths)==3109
    print('CHECK map paths',sum(bool(x) for x in paths.values()))
    save('map',paths)
    save('land',land)
shapes()
fio=defaultdict(lambda:[None]*5)
w=openpyxl.load_workbook(io.BytesIO(get(FIO)),read_only=True,data_only=True)
rows=w['Supporting Underlying Metrics'].values
assert next(rows)[6:8]==('Premiums Per Policy','Nonrenewal Rate')
for r in rows:
    if not r[0] or not r[1]: continue
    z=str(int(r[0])).zfill(5)
    if z in n['postal'] or z in n['areas']:
        assert 2018<=r[1]<=2022
        fio[z][r[1]-2018]=[round(x,6) if (x:=number(r[j])) is not None else None for j in (6,7,3,4,5)]
assert len(fio)>24000
print('CHECK FIO',len(fio),'10462',fio.get('10462'))
save('insurance',fio)

hpi=defaultdict(dict)
sheet=openpyxl.load_workbook(io.BytesIO(get(HPI)),read_only=True,data_only=True).active
for j,r in enumerate(sheet.values):
    if j in [5,6,7,8,9]:print('CHECK HPI schema',str(r)[:240])
    code=str(r[2]).strip().zfill(5)
    if code not in n['counties'] or not str(r[3]).isdigit():continue
    yr=int(r[3])
    val=number(r[5])
    if val and yr>=1975:hpi[code][yr]=val
print('CHECK HPI',len(hpi),list(hpi['36005'].items())[-4:])
assert len(hpi)>2400 and len(hpi['36005'])>=15
save('history',hpi)
county=defaultdict(dict)
for r in csv.DictReader(get(POP).decode('latin1').splitlines()):
    code=r['STATE'].zfill(2)+r['COUNTY'].zfill(3)
    if code not in n['counties']:continue
    county[code]['pop']=[int(r['POPESTIMATE'+str(y)]) for y in range(2020,2026)]
    county[code]['domestic']=[int(r['DOMESTICMIG'+str(y)]) for y in range(2021,2026)]
    county[code]['international']=[int(r['INTERNATIONALMIG'+str(y)]) for y in range(2021,2026)]
for y in range(2021,2026):
    b=get(PERMIT.replace('2025',str(y))).decode('latin1')
    for r in csv.reader(b.splitlines()):
        if len(r)<17:continue
        code=r[1].strip().zfill(2)+r[2].strip().zfill(3)
        if code in n['counties'] and all(r[i].strip().isdigit() for i in [7,10,13,16]):
            county[code].setdefault('permits',{})[y]=sum(int(r[i]) for i in [7,10,13,16])
for y in [2019,2023]:
    z=zipfile.ZipFile(io.BytesIO(get(CBP.format(y=y,yy=y%100))))
    rows=csv.DictReader(io.TextIOWrapper(z.open(z.namelist()[0]),encoding='latin1'))
    for r in rows:
        k=r['fipstate'].zfill(2)+r['fipscty'].zfill(3)
        if k not in county:continue
        sector=r['naics'].strip()
        if sector=='------':
            county[k]['business'+str(y)]=[number(r[a]) for a in ['est','emp','ap']]
        elif y==2023 and re.fullmatch('[0-9]{2}----',sector):
            county[k].setdefault('industry',{})[sector[:2]]=number(r['est'])
for field in ('pop','permits','business2019','business2023','industry'):
    count=sum(field in v for v in county.values())
    print('CHECK',field,count)
    if count<2300: print("CHECK low coverage",field)
print('CHECK county sample',county['36005'])
save('county',county)
def extra():
    try:
        url='https://data.cms.gov/provider-data/api/1/metastore/schemas/dataset/items/xubh-q36u?show-reference-ids=false'
        meta=json.loads(get(url))
        url=next(x['downloadURL'] for x in meta['distribution'] if 'downloadURL' in x)
        assert url.startswith('https://data.cms.gov/')
        rows=csv.DictReader(io.StringIO(get(url).decode('utf-8-sig')))
        print('CHECK hospitals schema',rows.fieldnames)
        hospitals=defaultdict(list)
        for r in rows:
            code=r['ZIP Code'].zfill(5)
            if code in n['postal'] or code in n['areas']:hospitals[code].append([r['Facility Name'],r['Hospital Type'],r['Emergency Services']])
        print('CHECK hospitals',len(hospitals))
        save('hospitals',hospitals)
    except Exception as e:print('CHECK hospital gap',repr(e)[:250]);save('hospitals',{})
extra()
save('manifest',dict(date=str(datetime.date.today()),sources=sources,fingerprint=fingerprint))
