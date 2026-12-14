"""Build public property summaries. Raw rolls stay on the ephemeral runner."""
from sources import URLS as U
from pathlib import Path
import requests, csv, time, io, zipfile, re, json, sys, traceback, statistics as stats, collections, datetime as dt, math, base64,lzma
from concurrent.futures import ThreadPoolExecutor
from zoneinfo import ZoneInfo
PATH=Path(__file__).resolve().parents[1]/'site/data/acquired.js'
TODAY=dt.datetime.now(ZoneInfo('America/New_York')).date().isoformat()
START='2023-01-01'
def get(url,**params):
    for i in range(3):
        try:
            r=requests.get(url,params=params,timeout=110)
            r.raise_for_status()
            return r
        except requests.RequestException:
            if i==2:raise
            time.sleep(3+i*4)
def rows(b):
    return csv.DictReader(io.TextIOWrapper(io.BytesIO(b),encoding='utf-8-sig',errors='replace'))
def num(x):
    try:return int(float(str(x).replace('$','').replace(',','').strip()))
    except:return 0
def date(x):
    if not x:return ''
    if isinstance(x,(int,float)) and x>10000000000:return dt.datetime.fromtimestamp(x/1000,dt.timezone.utc).date().isoformat()
    for f in ('%Y-%m-%d','%m-%d-%Y','%m/%d/%Y','%Y%m%d','%m%d%Y','%m/%d/%y'):
        try:return dt.datetime.strptime(str(x).split(' ')[0].split('T')[0],f).date().isoformat()
        except ValueError:pass
    return ''
def field(x):
    return re.sub(r'[^a-zA-Z0-9 .,#()&/-]',' ',str(x or '')).strip()[:72]
def arc(k,where,fields,geo=False):
    url=U[k]+'/query'
    def query(**params):
        d=get(url,f='json',where=where,**params).json()
        if 'error' in d:raise ValueError(str(d['error'])[:190])
        return d
    ids=query(returnIdsOnly='true')
    pk=ids['objectIdFieldName']
    seen=set()
    expected=set(ids['objectIds'])
    assert 0<len(expected)<180000,(k,len(expected))
    while len(seen)<len(expected):
        data=query(outFields=pk+','+fields,orderByFields=pk,resultOffset=len(seen),resultRecordCount=1800,
                   returnGeometry='true' if geo else 'false',geometryPrecision=5,outSR=4326)
        assert data['features']
        for f in data['features']:
            a={k.lower():v for k,v in f['attributes'].items()}
            oid=a[pk.lower()]
            assert oid not in seen
            seen.add(oid)
            if geo:
                rings=(f.get('geometry') or {}).get('rings',[])
                if rings:
                    pts=max(rings,key=len)[:-1]
                    if pts:a['xy']=[round(stats.mean(v),5) for v in zip(*pts)]
            yield a
    assert seen==expected
def med(nums):
    v=[a for a in nums if a and a>0]
    return round(stats.median(v)) if v else None
def record(area,u,year=0,size=0,value=0,when='',price=0,xy=None):
    y=num(year);s=num(size)
    return [field(area) or 'Unassigned',num(u),y if 1700<=y<=int(TODAY[:4]) else 0,s if 300<=s<=30000 else 0,num(value),[(date(when),num(price))] if when else [],xy]
def summary(records,scope,quality,sources,coords=False,sales=None):
    groups=collections.defaultdict(list)
    for r in records:
        if r[1] in [2,3,4]:groups[r[0]].append(r)
    areas=[];samples=[];trends=collections.Counter()
    for label,group in sorted(groups.items()):
        counts=[sum(r[1]==n for r in group) for n in [2,3,4]]
        two=[r for r in group if r[1]==2]
        hits=[]
        if sales is not None:two=two+[record(label,2,when=d,price=p) for d,p in sales[label]]
        for r in two:
            for d,p in sorted(set(r[5])):
                if START<=d<=TODAY and 10000<=p<=2000000:
                    hits.append(p);trends[d[:4]]+=1
                    if coords and r[6]:
                        x,y=r[6][:2]
                        if -126<x<-65 and 25<y<50:samples.append([label,d,p,r[2],r[3],round(y,4),round(x,4)])
        years=[med([p for r in two for d,p in set(r[5]) if d[:4]==str(year) and d<=TODAY and 10000<=p<=2000000]) if sum(d[:4]==str(year) and d<=TODAY and 10000<=p<=2000000 for r in two for d,p in set(r[5]))>=5 else None for year in (2023,2025)]
        areas.append([label,*counts,*[med([r[j] for r in group if r[1]==2]) if counts[0]>=5 else None for j in [2,3,4]],len(hits),med(hits) if len(hits)>=5 else None,*years])
    assert sum(a[1] for a in areas)>50
    print('RESULT',scope,len(areas),[sum(a[i] for a in areas) for i in [1,2,3,7]],trends,len(samples),flush=True)
    return dict(scope=scope,asof=TODAY,quality=quality,sources=sources,areas=areas,samples=samples)


def pittsburgh():
    stock={}
    url='https://data.wprdc.org/api/3/action/package_show'
    centroid='parcel-centroids-in-allegheny-county-with-geographic-identifiers'
    for a in rows(get(U['pit']).content):
        u={'TWO FAMILY':2,'THREE FAMILY':3,'FOUR FAMILY':4}.get(a['USEDESC'].strip())
        if u:
            area='ZIP '+a['PROPERTYZIP'][:5] if a['PROPERTYZIP'][:5].isdigit() else a['MUNIDESC']
            stock[a['PARID'].strip()]=record(area,u,a['YEARBLT'],a['FINISHEDLIVINGAREA'],a['COUNTYTOTAL'])
    assert len(stock)>10000
    for a in rows(get(U['sales']).content):
        if a['SALEDATE'][:4]<'2023' or a['SALEDESC'].strip()!='VALID SALE':continue
        r=stock.get(a['PARID'].strip())
        if r:r[5].append((date(a['SALEDATE']),num(a['PRICE'])))
    res=get(url,id=centroid).json()['result']['resources']
    res=next(r for r in res if r['format'].upper()=='CSV')
    print('CENTROIDS',res['url'])
    if res['url'].startswith('https://data.wprdc.org/'):
        it=rows(get(res['url']).content)
        print('COLUMNS',it.fieldnames)
        for a in it:
            d={k.lower().replace('_',''):v for k,v in a.items() if k}
            key=(d.get('parid') or d.get('parcelid') or d.get('pin') or '').strip()
            if key in stock:
                try:
                    xy=[float(d.get('longitude') or d.get('long') or d.get('lon') or d.get('x')),float(d.get('latitude') or d.get('lat') or d.get('y'))]
                    if -81<xy[0]<-79 and 39<xy[1]<41:stock[key][6]=xy
                except (ValueError,TypeError):pass
    print('PIT locations',sum(bool(r[6]) for r in stock.values()))
    data=summary(stock.values(),'Allegheny County · ZIP','County VALID SALE only. Current family use and size are joined to transfers by parcel. County assessed value.',['https://data.wprdc.org/dataset/'+s for s in ['property-assessments','real-estate-sales',centroid]],True)

    data['points']=[[round(r[6][1]*10000),round(r[6][0]*10000),r[1],r[2],r[3],r[4]] for r in stock.values() if r[6]]
    assert len(data['points'])>15000
    return data

def milwaukee():
    stock={}
    for a in rows(get(U['mke']).content):
        if num(a['NR_UNITS']) in (2,3,4) and num(a['C_A_CLASS'])==1:
            stock[a['TAXKEY'].strip().zfill(10)]=record('ZIP '+a['GEO_ZIP_CODE'][:5],a['NR_UNITS'],a['YR_BUILT'],a['BLDG_AREA'],a['C_A_TOTAL'])
    res=get('https://data.milwaukee.gov/api/3/action/package_show',id='property-sales-data').json()['result']['resources']
    for d in res:
        if not re.fullmatch(r'20\d\d',d['name']) or d['name']<'2023' or not d['url'].startswith('https://data.milwaukee.gov/'):continue
        it=rows(get(d['url']).content)
        print('MKE',d['name'],it.fieldnames)
        for a in it:
            b={k.lower().replace('_',''):v for k,v in a.items() if k}
            r=stock.get(b['taxkey'].strip().zfill(10))
            if r and num(b['units'])==r[1]:r[5].append((date(b['saledate']),num(b['saleprice'])))
    U['geom']='https://milwaukeemaps.milwaukee.gov/arcgis/rest/services/property/parcels_mprop/MapServer/2'
    try:
        coords={}
        for pt in arc('geom',"NR_UNITS in (2,3,4) AND C_A_CLASS='1'",'TAXKEY',True):
            if pt.get('xy'):coords[pt['taxkey'].strip().zfill(10)]=pt['xy']
        assert len(coords)>20000
        for code,r in stock.items():r[6]=coords.get(code)
    except Exception as e:
        print('::warning::Milwaukee geometry unavailable',repr(e)[:240])
    data=summary(stock.values(),'Milwaukee city · ZIP','MPROP class 1, 2–4 units. City arm’s-length sales matched by tax key and unit count. Current assessment.',['https://data.milwaukee.gov/dataset/'+k for k in ['mprop','property-sales-data']]+[U['geom']],True)
    return data

def louis():
    z=zipfile.ZipFile(io.BytesIO(get(U['st']).content))
    filename=sorted(k for k in z.namelist() if k.endswith('.csv'))[-1]
    stock={}
    for a in rows(z.read(filename)):
        if num(a['NUMUNITS']) in (2,3,4) and a['LANDUSE1'].startswith('11'):
            stock[a['HANDLE']]=record('District '+a['NBRHD'],a['NUMUNITS'],a['BDG1YEAR'],a['BDG1AREA'],a['ASMTTOTAL'])
    z=zipfile.ZipFile(io.BytesIO(get(U['ss']).content))
    sold=collections.defaultdict(list)
    for k in z.namelist():
        if not re.search('20[2-9][0-9].csv$',k) or k[-8:-4]<'2023':continue
        for a in rows(z.read(k)):
            r=a['Occupancy']=='Two Family Unit'
            if not r or a['SalesTransactionType'].strip() not in ('','As-Is Open Market','Bldg. Rehabbed prior to sale'):continue
            try:d=dt.datetime.strptime(a['SalesDate'][:15],'%a %b %d %Y').date().isoformat()
            except ValueError:d=date(a['SalesDate'])
            sold['District '+a['CDANeighborhood']].append((d,num(a['SalesPrice'])))
    return summary(stock.values(),'St. Louis city · neighborhood ID','Residential land use 11xx, '+filename[-8:-4]+' units and assessed values. Independent two-family transfers by CDA district include unflagged sales, as-is open market and prior rehab. Confirm terms.',['https://www.stlouis-mo.gov/data/datasets/distribution.cfm?id=189','https://www.stlouis-mo.gov/data/datasets/dataset.cfm?id=31'],sales=sold)
def buffalo():
    def data(k,cols):
        for off in range(0,250000,40000):
            a=get(U[k],**{'$select':cols,'$order':':id','$limit':40000,'$offset':off}).json()
            yield from a
            if len(a)<40000:return
        raise ValueError('Review page limit')
    stock={}
    zipcodes={}
    for a in data('buf','print_key,zip_code_5_digit,neighborhood,property_class_code,number_of_units,year_built,total_living_area,total_value,longitude,latitude'):
        u={'220':2,'230':3}.get(str(a.get('property_class_code')))
        if not u and num(a.get('number_of_units'))==4 and num(a.get('property_class_code'))==411:u=4
        if u:
            xy=[float(a.get(k) or 0) for k in ('longitude','latitude')]
            if u==2 and re.fullmatch('142[0-9]{2}',str(a.get('zip_code_5_digit'))):zipcodes[a['print_key']]=str(a['zip_code_5_digit'])
            stock[a['print_key']]=record(a.get('neighborhood'),u,a.get('year_built'),a.get('total_living_area'),a.get('total_value'),xy=xy)
    for a in data('bs','print_key,sale_date,sale_price,class_code'):
        r=stock.get(a.get('print_key'))
        if r and str(a.get('class_code'))=='220':r[5].append((date(a.get('sale_date')),num(a.get('sale_price'))))
    result=summary(stock.values(),'Buffalo city · neighborhood','2026 roll, classes 220/230 and four-unit 411. Class 220 sales by print key. Check terms.',['https://data.buffalony.gov/d/'+k for k in ['4t8s-9yih','tndx-c4xz']],True)

    byzip=summary([['ZIP '+v,*stock[k][1:]] for k,v in zipcodes.items()],'Buffalo city by ZIP','Same class 220, grouped by situs ZIP.',[],True)
    from buffalo_check import aggregate
    result['zipWindow']=aggregate(byzip)
    result['zips']=byzip['areas']
    return result

def city(k):
    specs={
    'det':("use_code_description in ('TWO FAMILY','DUPLEX','THREE FAMILY','FOUR FAMILY')",'neighborhood,use_code_description,year_built,total_floor_area,amt_assessed_value,sale_date,amt_sale_price','Detroit city · neighborhood','Assessor type. Last transfer only.'),
    'roc':("CLASSDSCRP in ('2 Family Residential','3 Family Residential')",'CLASSDSCRP,ZIP5,CURRENT_TOTAL_VALUE,SALE_DATE,SALE_PRICE,MultiSale','Rochester city · ZIP','Two- and three-family classes. Last transfer excluding known multi-sales.'),
    'cle':("tax_luc_description in ('2-FAMILY PLATTED LOT','3-FAMILY PLATTED LOT')",'tax_luc_description,parcel_zip,last_transfer_date,last_sales_amount,tax_assessed_total,total_res_liv_area','Cuyahoga County · ZIP','Two- and three-family platted lots. Last transfer only.'),
    'bal':('DWELUNIT IN (2,3,4)','DWELUNIT,NEIGHBOR,YEAR_BUILD,STRUCTAREA,FULLCASH,SALEDATE,SALEPRIC','Baltimore city · neighborhood','Dwelling count can include mixed use. Full cash value. Last transfer only.'),
    'ind':("PROPERTY_SUB_CLASS_DESCRIPTION in ('RES TWO FAMILY PLATTED LOT-520','RES THREE FAMILY PLATTED LOT-530')",'PROPERTY_SUB_CLASS_DESCRIPTION,ZIPCODE,ASSESSORYEAR_TOTALAV','Marion County · ZIP','Platted lot classes 520/530. Total assessment only. No sales in this source.')}
    where,cols,scope,note=specs[k]
    a=[]
    for d in arc(k,where,cols,k!='ind'):
        if k=='det':r=record(d['neighborhood'],{'THREE FAMILY':3,'FOUR FAMILY':4}.get(d['use_code_description'],2),d['year_built'],d['total_floor_area'],d['amt_assessed_value'],d['sale_date'],d['amt_sale_price'])
        if k=='roc':r=record('ZIP '+str(d['zip5'])[:5],d['classdscrp'][0],0,0,d['current_total_value'],d['sale_date'],0 if num(d['multisale']) else d['sale_price'])
        if k=='cle':r=record('ZIP '+str(d['parcel_zip'])[:5],d['tax_luc_description'][0],0,d['total_res_liv_area'],d['tax_assessed_total'],d['last_transfer_date'],d['last_sales_amount'])
        if k=='bal':r=record(d['neighbor'],d['dwelunit'],d['year_build'],d['structarea'],d['fullcash'],d['saledate'],d['salepric'])
        if k=='ind':r=record('ZIP '+str(d['zipcode'])[:5],3 if '530' in d['property_sub_class_description'] else 2,0,0,d['assessoryear_totalav'])
        r[6]=d.get('xy')
        a.append(r)
    return summary(a,scope,note,[U[k]],True)


def inventory():
    leads=[]
    for d in rows(get(U['lra']).content):
        if d['PropertyType']=='Building' and num(d['NbrOfUnits']) in (2,3,4):
            leads.append([field(d['ParcelId']),field(d['Address']),field(d['NeighborhoodName']),num(d['NbrOfUnits'])])
    assert 0<len(leads)<2000 and len(set(d[0] for d in leads))==len(leads)
    print('LRA',len(leads),leads[:2])
    return dict(source=U['lra'],asof=TODAY,leads=leads)
def memphis():
    from memphis import tracts
    values=tracts()
    assert len(values)>80
    return dict(asof=TODAY,tracts=values)
jobs={'45':memphis,'28':pittsburgh,'41':milwaukee,'51':buffalo,'23':louis,'feed':inventory}
for i,k in [('14','det'),('22','bal'),('54','roc'),('35','cle'),('33','ind')]:jobs[i]=lambda k=k:city(k)
def build(k):
    try:return k,jobs[k]()
    except Exception:
        print('ERROR',k,traceback.format_exc()[-800:],flush=True)
        return k,None
def save(data):
    out=('window.Acquired='+json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')+';\n').encode()
    PATH.write_bytes(out)
    if '--log' in sys.argv:
        s=base64.b64encode(lzma.compress(out)).decode()
        for j in range(0,len(s),3500):print('DATAZIP',j,s[j:j+3500])
if __name__=='__main__':
    data=json.loads(PATH.read_text().split('=',1)[1].strip()[:-1]) if PATH.exists() else {}
    subset=[k for k in sys.argv[1:] if k in jobs] or list(jobs)
    with ThreadPoolExecutor(5) as pool:
        for k,d in pool.map(build,subset):
            if not d:
                if k not in data or subset==['feed']:raise RuntimeError('Missing source '+k)
                print('::warning::Retaining prior snapshot for '+k)
                continue
            if k=='feed':
                prev=data.get(k,{})
                history=prev.get('history',[])
                if prev and prev['leads']!=d['leads']:
                    history.append([prev['asof'],prev['leads']])
                d['history']=history[-365:]
                d['first']=prev.get('first',TODAY)
            elif k!='45':
                assert all(len(a)==11 and a[1]>=0 for a in d['areas'])
                if k!='33':assert sum(a[7] for a in d['areas'])>20
                if k in data:
                    assert sum(a[1] for a in d['areas'])>=sum(a[1] for a in data[k]['areas'])*.75
            data[k]=d
    print('BATCH',list(data))
    save(data)

