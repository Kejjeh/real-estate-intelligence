"""Reconcile the five advertised duplexes in the Dec 14 ZIP snapshot. No owner or occupant fields."""
import requests, json, datetime, re, time, sys
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
root = 'https://maps.cityofrochester.gov/server/rest/services/Open_Data/Tax_Parcels_Open_Data/FeatureServer/0'
blocks = 'https://maps.cityofrochester.gov/arcgis/rest/services/NBD/Building_Blocks_Code_Enforcement/FeatureServer/'
target = {16:'CARTHAGE',82:'AVENUE C',544:'REMINGTON',597:'AVENUE D',88:'FAIRBANKS'}
def query(url,where,fields,geo=False):
    for attempt in range(3):
        try:
            return list(fetch(url,where,fields,geo))
        except requests.RequestException:
            if attempt==2: raise
            time.sleep(2**attempt)

def fetch(url,where,fields,geo):
    r=requests.get(url+'/query',params=dict(f='json',where=where,outFields=fields,returnGeometry=str(geo).lower(),geometryPrecision=6,outSR=4326),timeout=55)
    r.raise_for_status()
    d=r.json()
    if 'error' in d: raise ValueError(d['error'])
    assert not d.get('exceededTransferLimit')
    for item in d['features']:
        a=item['attributes']
        if geo:
            xy=max(item['geometry']['rings'],key=len)[:-1]
            a['center']=[round(sum(v)/len(v),5) for v in zip(*xy)]
        for k,v in a.items():
            if isinstance(v,(int,float)) and abs(v)>10000000000 and 'date' in k.lower():
                a[k]=datetime.datetime.fromtimestamp(v/1000,datetime.timezone.utc).date().isoformat()
        yield a

def parcels():
    where="ZIP5='14621' AND ("+' OR '.join("UPPER(SITEADDRESS) LIKE '%"+s+"%'" for s in target.values())+")"
    cols='PARCELID,PRINTKEY,SITEADDRESS,ZIP5,CLASSCD,CLASSDSCRP,NORESUNITS,CURRENT_TOTAL_VALUE,CURRENT_TAXABLE_VALUE,SALE_DATE,SALE_PRICE,VALID,MultiSale,LOT_FRONTAGE'
    for a in query(root,where,cols,True):
        label=a['SITEADDRESS'].strip().upper()
        if any(re.match('^0*'+str(n)+r'\b',label) and s in label for n,s in target.items()):
            yield a

keys=["09163000020210000000","09173000040440000000","09179000030620000000","10528000010450000000","10621000010050000000"]
columns = {
 0:'SBLNumber,CaseNumber,Status,Milestone,TotalOpenViolations,CaseOpenDate,ExtractDate',
 1:'SBL,CaseNumber,ViolationKey,ViolationStatus,ViolationCitedDate,ViolationAbatedDate,ViolationCategory,HealthAndSafety,CodeViolation,ImportDate',
 3:'ParcelID,BISSBL,HSE_NUM,STREET,IssuedDate,EffectiveDate,ExpirationDate,Status,Milestone,RESUNITS,ImportDate',
 8:'SBL20,CurrentTax,TrueTax,RunDate',
 10:'SBL,IssuedDate,PermitStatus,LegalUse,PermitType,ExportDate'}
def records(i):
    clause=" IN ("+",".join("'"+k+"'" for k in keys)+")"
    field=columns[i].split(',')[0]
    where=field+clause+(' OR BISSBL'+clause if i==3 else '')
    rows=list(query(blocks+str(i),where,columns[i]))
    return i,rows

def snapshot():
    properties=list(parcels())
    assert sorted(a['PARCELID'] for a in properties)==keys
    with ThreadPoolExecutor(4) as pool:
        data=dict(pool.map(records,columns))
    result=[]
    for a in sorted(properties,key=lambda a:a['PARCELID']):
        k=a['PARCELID']
        assert a['CLASSCD']=='220' and a['NORESUNITS']==2 and a['ZIP5']=='14621'
        assert a['CURRENT_TOTAL_VALUE']>0 and a['CURRENT_TAXABLE_VALUE']>0
        def select(i):
            return [r for r in data[i] if r[columns[i].split(',')[0]]==k]
        [cert]=select(3)
        [bill]=select(8)
        assert cert['BISSBL']==k and cert['RESUNITS']==2 and bill['CurrentTax']>0
        cases=select(0)
        active={c['CaseNumber']:int(c['TotalOpenViolations']) for c in cases if c['Status'].strip().lower().startswith('open')}
        assert len(set(c['CaseNumber'] for c in cases))==len(cases)
        assert all(c['CaseNumber'] in active or int(c['TotalOpenViolations'])==0 for c in cases)
        cited=[v for v in select(1) if v['CaseNumber'] in active and not v['ViolationAbatedDate']]
        assert len({v['ViolationKey'] for v in cited})==len(cited)
        assert all(sum(v['CaseNumber']==c for v in cited)==n for c,n in active.items())
        assert all(v['ViolationKey'] and str(v['ViolationStatus'] or '').strip().lower()!='abated' for v in cited)
        permits=select(10)
        dates=[p['IssuedDate'] for p in permits if p['IssuedDate']]
        result.append(dict(address=a['SITEADDRESS'],key=a['PRINTKEY'],center=a['center'],
            assessed=a['CURRENT_TOTAL_VALUE'],taxable=a['CURRENT_TAXABLE_VALUE'],front=a['LOT_FRONTAGE'],
            transfer=a['SALE_DATE'],amount=a['SALE_PRICE'],multi=a['MultiSale'],valid=a['VALID'],
            certificate=cert['Status'],milestone=cert['Milestone'],expires=cert['ExpirationDate'],
            certDate=cert['ImportDate'].strip(),caseDates=sorted(set(c['ExtractDate'] for c in cases)),
            openCases=sorted(active),violations=sum(active.values()),health=sum(v['HealthAndSafety']=='Yes' for v in cited),
            categories=sorted(set(v['ViolationCategory'] for v in cited if v['ViolationCategory'])),
            city=bill['CurrentTax'],base=bill['TrueTax'],billDate=bill['RunDate'],
            permitRows=len(permits),lastIssued=max(dates,default=None)))
    return result

if __name__=='__main__':
    rows=snapshot()
    for r in rows: print('STUDY',json.dumps(r,separators=(',',':')))
    path=Path(__file__).resolve().parents[1]/'site/data/rochester.js'
    js='window.RochesterRecords='+json.dumps(rows,separators=(',',':')).replace('<','\\u003c')+';'
    if '--write' in sys.argv:
        path.write_text(js+'\n',encoding='utf8')
    elif path.exists() and path.read_text(encoding='utf8').strip()!=js:
        print('::warning::Source snapshot changed. Review before replacing the dated study.')
