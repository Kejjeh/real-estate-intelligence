"""Compare selected public parcels. Do not export personal or mailing fields."""
from acquire import get, rows, U, date
from concurrent.futures import ThreadPoolExecutor
import json

def emit(k,a):
    print(k+' '+json.dumps(a,sort_keys=True))

def pit():
    for a in rows(get(U['pit']).content):
        if a['PARID'].strip() in ('0095M00015000000',):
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
        if False:emit('BUF',a)
def cle():
    from acquire import arc
    cols='parcel_id,myplaceppn,par_addr_all,parcel_zip,tax_luc_description,tax_assessed_total,cur_tax_year,net_tax_total,last_transfer_date,last_sales_amount,total_res_liv_area'
    for a in arc('cle',"tax_luc_description in ('2-FAMILY PLATTED LOT','3-FAMILY PLATTED LOT')",cols,True):
        if str(a['parcel_zip']).startswith('44105') and any(n in str(a['par_addr_all']) for n in ('11118','9110','8511','9622')):emit('CLE',a)
def codes():
    src='https://data.wprdc.org'
    data=get(src+'/api/3/action/package_show',id='pittsburgh-pli-violations-report').json()['result']['resources']
    for r in data:
        print('CODES',r['name'],r['url'])
        if r['format']=='CSV' and r['url'].startswith(src):
            print('COLUMNS',rows(get(r['url']).content).fieldnames)
def bc():
    data=get('https://data.buffalony.gov/resource/ivrf-k9vm.json',**{'$select':'sbl,address,case_number,status,date,code', '$where':"upper(address) like '33 SCHRECK%' OR upper(address) like '41 DUNLOP%' OR upper(address) like '129 ROMA%' OR upper(address) like '77 CLARENCE%'"}).json()
    print("CODES",len(data))
    for a in data[:12]:emit('BC',a)
def mkesales():
    for r in get('https://data.milwaukee.gov/api/3/action/package_show',id='property-sales-data').json()['result']['resources']:
        if r['name'] not in ('2023','2024','2025','2026') or not r['url'].startswith('https://data.milwaukee.gov/'):continue
        for a in rows(get(r['url']).content):
            b={k.lower().replace('_',''):v for k,v in a.items() if k}
            if b['taxkey'].strip().zfill(10) in ('3102602000','2840522000'):emit('MS',[b[k] for k in ['taxkey','saledate','saleprice','units']])
if __name__=='__main__':
    with ThreadPoolExecutor(5) as pool:
        for f in [pool.submit(g) for g in (pit,cle,codes,bc,mkesales)]:
            try:f.result()
            except Exception as e:print(type(e),str(e)[:400])
