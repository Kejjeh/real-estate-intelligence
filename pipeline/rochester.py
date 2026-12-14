"""Reconcile the five advertised duplexes in the Dec 14 ZIP snapshot. No owner or occupant fields."""
import requests, json, datetime, re
from concurrent.futures import ThreadPoolExecutor
root = 'https://maps.cityofrochester.gov/server/rest/services/Open_Data/Tax_Parcels_Open_Data/FeatureServer/0'
blocks = 'https://maps.cityofrochester.gov/arcgis/rest/services/NBD/Building_Blocks_Code_Enforcement/FeatureServer/'
target = {16:'CARTHAGE',82:'AVENUE C',544:'REMINGTON',597:'AVENUE D',88:'FAIRBANKS'}
def query(url,where,fields,geo=False):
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
if __name__=='__main__':
    properties=list(parcels())
    assert sorted(a['PARCELID'] for a in properties)==keys
    print('PARCEL',json.dumps(properties))
    with ThreadPoolExecutor(4) as pool:
        for i,rows in pool.map(records,columns):
            for k in keys:
                data=[d for d in rows if k in d.values()]
                print('RESULT',i,k,len(data),json.dumps(data if i not in (1,10) else data[:1]))
                if i==1:
                    print('CODES',k,json.dumps([[d['ViolationKey'],d['HealthAndSafety'],d['CodeViolation'],d['ViolationAbatedDate']] for d in data][:80]))
