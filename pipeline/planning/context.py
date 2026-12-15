from base import *
import openpyxl
RURAL='https://www2.census.gov/geo/docs/reference/ua/2020_UA_COUNTY.xlsx'
FIN='https://www2.census.gov/programs-surveys/gov-finances/tables/2023/2023_Individual_Unit_Files.zip'
def hospitals():
    url='https://data.cms.gov/provider-data/data.json'
    ds=next(d for d in json.loads(get(url))['dataset'] if d.get('identifier')=='xubh-q36u')
    link=next(d['downloadURL'] for d in ds['distribution'] if 'downloadURL' in d and ('csv' in d['downloadURL'].lower() or 'csv' in str(d.get('mediaType'))))
    print('CHECK CMS file',link)
    assert link.startswith('https://data.cms.gov/')
    rows=csv.DictReader(io.StringIO(get(link).decode('utf-8-sig')))
    print('CHECK CMS',rows.fieldnames)
    result={}
    for r in rows:
        k=r['ZIP Code'].zfill(5)
        if k in n['postal'] or k in n['areas']:result.setdefault(k,[]).append([r['Facility Name'],r['Hospital Type'],r['Emergency Services'],r['Facility ID'].strip().zfill(6)])
    print('CHECK hospitals',len(result))
    return result
try:hosp=hospitals()
except Exception as e:print('CHECK CMS error',repr(e));hosp={}
w=openpyxl.load_workbook(io.BytesIO(get(RURAL)),read_only=True,data_only=True)
rural={}
for sh in w.worksheets[:2]:
    for r in sh.iter_rows(min_row=2,max_row=4000,max_col=13,values_only=True):
        if not r[0]:continue
        key=str(r[0]).zfill(2)+str(r[1]).zfill(3)
        if key in n['counties'] and r[4]:
            rural[key]=round(100*(1-(r[11] or 0)/r[4]),3)
print('CHECK rural',len(rural))
z=zipfile.ZipFile(io.BytesIO(get(FIN)))
def rows(pattern):
    return z.read(next(f for f in z.namelist() if pattern in f)).decode('latin1').splitlines()
gov={}
for r in rows('Fin_PID'):
    k=r[:2]+r[3:6]
    if r[2]=='1' and k in n['counties']:
        gov[r[:12]]=[k,r[12:76].strip(),{}]
for r in rows('FinEstDAT'):
    if r[:12] in gov and r[12:15] in ['49U','64V','T01','F44','F80','F87','F91','F89','I89','I91','I92','I93','I94','I95','I96','I97','I98','I99']:
        gov[r[:12]][2][r[12:15]]=[int(r[15:27]),r[-1]]
print('CHECK gov',len(gov),list(gov.values())[:2])
assert len(rural)==3109 and len(gov)>1500
BDS='https://www2.census.gov/programs-surveys/bds/tables/time-series/2023/bds2023_st_cty.csv'
CMS='https://data.cms.gov/data.json'

def turnover():
    result={}
    rows=csv.DictReader(io.StringIO(get(BDS).decode('utf-8-sig')))
    print('CHECK BDS',rows.fieldnames)
    def integer(x):
        return int(x) if x.isdigit() else None
    for a in rows:
        r={k.lower():v.strip() for k,v in a.items()}
        if not r['year'].isdigit() or not 1978<=int(r['year'])<=2023:continue
        k=r['st'].zfill(2)+r['cty'].zfill(3)[-3:]
        if k in n['counties']:result.setdefault(k,{})[r['year']]=[integer(r[f]) for f in ('estabs_entry','estabs_exit','emp','estabs')]
    return result
def prior(table,i):
    data=get(ACS.format(y=2021,t=table))
    rows=csv.reader(io.TextIOWrapper(io.BytesIO(data),encoding='utf-8-sig'),delimiter='|')
    h=next(rows)
    indexes=[h.index(f'{table.upper()}_{a}{i:03}') for a in 'EM']
    out={}
    for row in rows:
        if not row or not row[0].startswith('0500000US'):continue
        k=row[0][-5:]
        if k in n['counties']:out[k]=[int(row[j]) if row[j].isdigit() else None for j in indexes]
    return out
def financial():
    candidates=[]
    for ds in json.loads(get(CMS))['dataset']:
        if 'hospital provider cost report' not in ds.get('title','').lower():continue
        for d in ds.get('distribution',[]):
            link=d.get('downloadURL','')
            if not link.startswith('https://data.cms.gov/') or '.csv' not in link.lower():continue
            print('CHECK cost url',link[:160])
            match=re.search(r'202[234]',link+' '+d.get('title','')+' '+ds['title'])
            if match:candidates.append((int(match[0]),link))
    if not candidates:return {}
    y,url=max(candidates)
    rows=csv.DictReader(io.StringIO(get(url).decode('utf-8-sig',errors='replace')))
    print('CHECK cost fields',rows.fieldnames[:24],[x for x in rows.fieldnames if 'net income' in x.lower() or 'net patient' in x.lower()])
    def full(a):return re.sub('[^a-z0-9]','',a.lower())
    cols={full(k):k for k in rows.fieldnames}
    def col(*names):return next(cols[x] for x in names if x in cols)
    code=col('providercnn','providerccn','providerid','providernumber','ccn')
    income=col('netincome','netincomefromservicetopatientstotal','netincomeorloss')
    end=col('fyenddate','fiscalyearenddate','fiscalyearendingdate')
    res={}
    for r in rows:
        k=r[code].strip().zfill(6)
        val=r[income].replace(',','').strip()
        if re.fullmatch(r'-?\d+(\.\d+)?',val) and r[end]:
            res.setdefault(k,[]).append([r[end],round(float(val))])
    return {k:v[0] for k,v in res.items() if len(v)==1}
extras={}
for key,fn in [('turnover',turnover),('tax21',lambda:prior('b25103',1)),('school21',lambda:prior('b14001',2)),('cost',financial)]:
    try:
        extras[key]=fn()
        print('CHECK new series',key,len(extras[key]))
    except Exception as e:
        print('CHECK missing optional series',key,repr(e)[:150])
        extras[key]={}
history={k:{y:v[2:] for y,v in rows.items()} for k,rows in extras['turnover'].items()}
print('CHECK historical BDS',len(history),history.get('36005',{}).get('2023'))
assert len(history)>2700 and history['36005']['2023'][0]>100000
save('business',history)
extras['turnover']={k:{y:v[:2] for y,v in rows.items() if int(y)>=2019} for k,rows in extras['turnover'].items()}
save('context',dict(**extras,date=str(datetime.date.today()),sources=sources,rural=rural,gov={k:[name,x] for k,name,x in gov.values()},hosp=hosp))
