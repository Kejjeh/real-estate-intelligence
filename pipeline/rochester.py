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

def check(i):
    url=blocks+str(i)
    meta=requests.get(url,params={'f':'json'},timeout=45).json()
    fields={0:'SBLNumber,StreetNumber,StreetName,Milestone,Status,TotalOpenViolations,CaseOpenDate,CaseResolvedDate,ExtractDate',
            1:'SBL,SiteAddress,CaseStatus,ViolationStatus,ViolationCategory,ViolationCitedDate,HealthAndSafety,ImportDate',
            3:'ParcelID,BISSBL,HSE_NUM,STREET,IssuedDate,ExpirationDate,Status,Milestone,RESUNITS,ImportDate',
            10:'SBL,FullAddress,IssuedDate,PermitStatus,LegalUse,PermitType,ExportDate'}[i]
    street='STREET' if i==3 else 'StreetName'
    where=' OR '.join("(UPPER("+street+") LIKE '%"+s+"%' AND "+('HSE_NUM' if i==3 else 'StreetNumber')+"='"+str(n)+"')" for n,s in target.items())
    print('LAYER',i,[f['name'] for f in meta['fields']][:5])
    data=list(query(url,where,fields))
    print('RESULT',i,len(data),json.dumps(data[:3]))
if __name__=='__main__':
    print('PARCEL',json.dumps(list(parcels())))
    with ThreadPoolExecutor(4) as pool:
        for t in [pool.submit(check,i) for i in [0,1,3,10]]:
            if t.exception():print('REVIEW',t.exception())
