"""Compare selected public parcels. Do not export personal or mailing fields."""
from acquire import get, rows, U, date
from concurrent.futures import ThreadPoolExecutor
import json

def emit(k,a):
    print(k+' '+json.dumps(a,sort_keys=True))

def pit():
    for a in rows(get(U['pit']).content):
        if a['PARID'].strip() in ('0013P00003000000','0013A00006000000'):
            emit('PIT',{k:a[k] for k in 'PARID PROPERTYHOUSENUM PROPERTYADDRESS PROPERTYZIP USEDESC COUNTYTOTAL SALEDATE SALEPRICE SALEDESC BEDROOMS FINISHEDLIVINGAREA TAXYEAR ASOFDATE'.split()})

def mke():
    for a in rows(get(U['mke']).content):
        if a['TAXKEY'].strip().zfill(10) in ('3102602000','2840522000','2830655000'):
            emit('MKE',{k:a[k] for k in 'TAXKEY HOUSE_NR_LO HOUSE_NR_HI SDIR STREET STTYPE NR_UNITS YR_ASSMT C_A_TOTAL BLDG_AREA BEDROOMS GEO_ZIP_CODE BI_VIOL RAZE_STATUS CONVEY_DATE'.split()})

def buf():
    q="zip_code_5_digit='14215' AND upper(street) in ('ROMA','SCHRECK','CLARENCE','DUNLOP','ROMA AVE','SCHRECK AVE','CLARENCE AVE','DUNLOP AVE')"
    cols='sbl,print_key,address,zip_code_5_digit,property_class_code,number_of_units,of_beds,total_living_area,total_value,latitude,longitude,deed_date,sale_price'
    data=get(U['buf'],**{'$select':cols,'$where':q}).json()
    print("length",len(data))
    for a in data:
        if a['address'].split()[0] in ('129','33','77','41'):emit('BUF',a)
def cle():
    cols='parcel_id,myplaceppn,par_addr_all,parcel_zip,tax_luc_description,tax_assessed_total,cur_tax_year,net_tax_total,last_transfer_date,last_sales_amount,total_res_liv_area'
    for n in [11118,9110,9622,8511]:
        data=get(U['cle']+'/query',where=f"parcel_zip='44105' and parcel_addr='{n}'",outFields=cols,returnCentroid='true',returnGeometry='false',outSR=4326,f='json').json()
        for a in data.get('features',[data]):emit('CLE',a)
def codes():
    for src in ('https://data.wprdc.org','https://data.milwaukee.gov'):
        data=get(src+'/api/3/action/package_search',q='violations',rows=60).json()['result']['results']
        print('CODES',[(r['name'],r['title']) for r in data if any(x in r['name'] for x in ('pli','code','violat','enforce','order'))])
    data=get('https://data.buffalony.gov/resource/ivrf-k9vm.json',**{'$limit':1}).json()
    print('BUFFIELD',list(data[0]))
if __name__=='__main__':
    with ThreadPoolExecutor(5) as pool:
        for f in [pool.submit(g) for g in (pit,mke,buf,cle,codes)]:
            try:f.result()
            except Exception as e:print(type(e),str(e)[:400])
