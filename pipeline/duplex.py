"""Re-query only public property facts. No party names or mailing fields are published."""
from acquire import arc, get, rows, U, date, num
from concurrent.futures import ThreadPoolExecutor
from collections import Counter
import json
from pathlib import Path

PIT = ['0013P00003000000','0013A00006000000','0095M00015000000']
MKE = ['3102602000','2840522000','2830655000']
CLE = ['13514048','13426002','13420012']
BUF = ['0906700002022000','0903900003022000','0797900007010000']

def record(key,address,z,kind,value,area,beds,day,price,xy=None,**extra):
    return dict(key=key,address=' '.join(address.upper().split()),zip=str(z)[:5],kind=kind,
                assessed=num(value),sqft=num(area),beds=num(beds) if beds else None,
                transfer=date(day) if not str(day).startswith('9999') else '',
                amount=num(price) or None,xy=[round(float(v),5) for v in xy] if xy else None,**extra)

def pit():
    found={}
    for a in rows(get(U['pit']).content):
        k=a['PARID'].strip()
        if k in PIT:
            assert k not in found
            found[k]=record(k,a['PROPERTYHOUSENUM']+' '+a['PROPERTYADDRESS'],a['PROPERTYZIP'],
                a['USEDESC'].strip(),a['COUNTYTOTAL'],a['FINISHEDLIVINGAREA'],a['BEDROOMS'],a['SALEDATE'],
                a['SALEPRICE'],saleClass=a['SALEDESC'].strip(),year=a['TAXYEAR'])
    res=get('https://data.wprdc.org/api/3/action/package_show',id='parcel-centroids-in-allegheny-county-with-geographic-identifiers').json()['result']['resources']
    url=next(r['url'] for r in res if r['format'].upper()=='CSV')
    assert url.startswith('https://data.wprdc.org/')
    for row in rows(get(url).content):
        d={k.lower().replace('_',''):v for k,v in row.items() if k}
        k=(d.get('parid') or d.get('parcelid') or d.get('pin') or '').strip()
        if k in found:
            found[k]['xy']=[round(float(v),5) for v in (d.get('longitude') or d.get('long') or d.get('lon') or d.get('x'),d.get('latitude') or d.get('lat') or d.get('y'))]
    cases={k:set() for k in PIT}
    for a in rows(get('https://data.wprdc.org/datastore/dump/70c06278-92c5-4040-ab28-17671866f81c').content):
        k=a['parcel_id'].strip()
        if k in found:
            cases[k].add((a['casefile_number'],a['status']))
            if a['status']!='Closed':print('CHECK',k,a['casefile_number'],a['status'],a['investigation_date'])
        elif any(a['address'].upper().startswith(s) for s in ['2112 ABEL','1511 SAINT PATRICK','1511 ST PATRICK','53 CARRICK AVE']):print('ALIAS',k,a['status'])
    for k in PIT:
        found[k]['reviewCases']=sorted({n for n,s in cases[k] if s!='Closed'})
        found[k]['caseStatus']=dict(Counter(s for _,s in cases[k]))
        yield found[k]

def mke():
    found={}
    for a in rows(get(U['mke']).content):
        k=a['TAXKEY'].strip().zfill(10)
        if k in MKE:
            assert k not in found
            address=' '.join(a[s].strip() for s in ['HOUSE_NR_LO','SDIR','STREET','STTYPE'])
            found[k]=record(k,address,a['GEO_ZIP_CODE'],a['NR_UNITS'].strip()+' units',a['C_A_TOTAL'],
                            a['BLDG_AREA'],a['BEDROOMS'],a['CONVEY_DATE'],None,year=a['YR_ASSMT'])
    for r in get('https://data.milwaukee.gov/api/3/action/package_show',id='property-sales-data').json()['result']['resources']:
        if r['name'] not in ('2023','2024','2025','2026') or not r['url'].startswith('https://data.milwaukee.gov/'):continue
        for a in rows(get(r['url']).content):
            b={k.lower().replace('_',''):v for k,v in a.items() if k}
            k=b['taxkey'].strip().zfill(10)
            if k in found and num(b['units'])==2 and date(b['saledate'])==found[k]['transfer']:
                found[k]['amount']=num(b['saleprice']) or None
    U['geom']='https://milwaukeemaps.milwaukee.gov/arcgis/rest/services/property/parcels_mprop/MapServer/2'
    for a in arc('geom',"TAXKEY IN ('3102602000','2840522000','2830655000')",'TAXKEY',True):
        found[a['taxkey'].strip().zfill(10)]['xy']=a['xy']
    yield from found.values()

def clechecks():
    base='https://services3.arcgis.com/dty2kHktVXHrqO8i/arcgis/rest/services/'
    results={k:{} for k in CLE}
    for service,cols in [('Complaint_Violation_Notices','DW_Parcel,PARCEL_NUMBER,V_PERMIT_ID,ACTIVE_VIOLATION,RECORD_STATUS,ISSUE_DATE'),
                         ('Current_Condemnations','DW_Parcel,Parcel_Number,Active_Condemnation,Condemnation_Date'),
                         ('Lead_Safe_Certificates','')]:
        root=base+service+'/FeatureServer/0'
        if not cols:
            print('LEAD',[v['name'] for v in get(root,f='json').json()['fields']])
            continue
        ids=','.join("'"+v+"'" for v in CLE+[v[:3]+'-'+v[3:5]+'-'+v[5:] for v in CLE])
        a=get(root+'/query',f='json',where=f"DW_Parcel IN ({ids}) OR PARCEL_NUMBER IN ({ids})",outFields=cols,returnGeometry='false').json()
        print('CHECKCITY',a if 'features' not in a else len(a['features']))
        assert not a.get('exceededTransferLimit')
        for item in a['features']:
            row={k.lower():v for k,v in item['attributes'].items()}
            print('CLEVELAND',row)
    return results

def cle():
    checks=clechecks()
    cols='parcel_id,par_addr_all,parcel_zip,tax_luc_description,tax_assessed_total,cur_tax_year,net_tax_total,last_transfer_date,last_sales_amount,total_res_liv_area'
    for a in arc('cle',"parcel_id IN ('13514048','13426002','13420012')",cols,True):
        yield record(a['parcel_id'],a['par_addr_all'].split(',')[0],a['parcel_zip'],a['tax_luc_description'],
                     a['tax_assessed_total'],a['total_res_liv_area'],None,a['last_transfer_date'],a['last_sales_amount'],
                     a['xy'],year=str(a['cur_tax_year']),netTax=a['net_tax_total'])

def buf():
    where="sbl in ('0906700002022000','0903900003022000','0797900007010000')"
    cols='sbl,print_key,address,zip_code_5_digit,property_class_code,number_of_units,of_beds,total_living_area,total_value,latitude,longitude,deed_date,sale_price'
    data=get(U['buf'],**{'$select':cols,'$where':where}).json()
    events=get('https://data.buffalony.gov/resource/ivrf-k9vm.json',**{'$select':'sbl,case_number,status,date,uniquekey','$where':where,'$limit':5000}).json()
    assert len(events)<5000
    reg=get('https://data.buffalony.gov/resource/hpqg-ihzt.json',**{'$where':where,'$select':'sbl,licstatus,expdttm,statusdttm,milestone'}).json()
    print('REG',reg)
    print('INSP',[col['fieldName'] for col in get('https://data.buffalony.gov/api/views/92f7-79yg.json').json()['columns']][:24])
    for a in data:
        k=a['sbl']
        batch=[e for e in events if e['sbl']==k]
        assert len(set(e['uniquekey'] for e in batch))==len(batch)
        cases=set((e['case_number'],e['status']) for e in batch)
        yield record(k,a['address'],a['zip_code_5_digit'],a['property_class_code'],a['total_value'],a['total_living_area'],
                     a['of_beds'],a.get('deed_date'),a.get('sale_price'),[a['longitude'],a['latitude']],printKey=a['print_key'],
                     unitField=a.get('number_of_units'),reviewCases=sorted({n for n,s in cases if s=='ACTIVE'}),
                     caseStatus=dict(Counter(s for _,s in cases)),
                     activeYears=sorted(set(e['date'][:4] for e in batch if e['status']=='ACTIVE')))

if __name__=='__main__':
    out={}
    with ThreadPoolExecutor(4) as pool:
        futures=[pool.submit(list,g()) for g in (pit,mke,cle,buf)]
        for f in futures:
            try:
                for row in f.result():
                    assert row['key'] not in out
                    out[row['key']]=row
                    print('ROW '+json.dumps(row,sort_keys=True))
            except Exception:
                import traceback
                traceback.print_exc()
    assert set(out)==set(PIT+MKE+CLE+BUF)
    file=Path(__file__).resolve().parents[1]/'site/data/duplex.js'
    if file.exists():
        saved=json.loads(file.read_text(encoding='utf-8').strip().removeprefix('window.DuplexRoll=').removesuffix(';'))
        assert saved==out,'Public fields changed. Reconcile each row and update the dated study manually.'
