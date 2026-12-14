"""Build a small, reproducible, public-only listing monitor. No broker credentials."""
import json, re, sys, math
from datetime import date, datetime
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parents[1]
FORMATS={28:('PA/Pittsburgh',r'[0-9]{4}[A-Z0-9][0-9]{11}','152'),41:('WI/Milwaukee',r'[0-9]{10}','532'),
         35:('OH/Cleveland',r'[0-9]{8}','441'),51:('NY/Buffalo',r'[0-9]{16}','142'),54:('NY/Rochester',r'[0-9]{20}','146')}
FIELDS=set('market address zip parcel ask event status beds occupancy tax url'.split())

def check(ok):
    if not ok:raise ValueError('Invalid watch input. Check the observation contract.')

def valid_day(d):
    check(type(d)==str and date.fromisoformat(d).isoformat()==d)
    return d

def validate(batch,today):
    check(set(batch)=={'date','checked','rows'})
    stamp=valid_day(batch['date'])
    check('2026-12-14'<=stamp<=today)
    checked=batch['checked']
    check(type(checked)==list and all(type(i)==int for i in checked) and len(set(checked))==len(checked) and set(checked)<=set(FORMATS))
    check(type(batch['rows'])==list and len(batch['rows'])<=40)
    seen=set()
    for a in batch['rows']:
        check(set(a) in (FIELDS,FIELDS|{'prior'}))
        i=a['market']
        check(type(i)==int and i in checked)
        place,pattern,prefix=FORMATS[i]
        check(re.fullmatch(pattern,a['parcel']) and re.fullmatch(prefix+r'[0-9]{2}',a['zip']))
        check(re.fullmatch(r"[0-9]{1,6}[A-Z0-9 -]{0,8} [A-Za-z0-9 .'-]{1,56}",a['address']))
        check(type(a['ask'])==int and 1000<=a['ask']<=100000000)
        check(a['tax'] is None or type(a['tax'])==int and 0<a['tax']<=1000000)
        check(valid_day(a['event'])<=stamp and a['event']>='2000-01-01')
        check(a['status'] in ('listed','pending','off','sold','conflict'))
        check(a['occupancy'] in ('unknown','occupied','one vacant','vacant','conflict'))
        b=a['beds']
        check(b is None or type(b)==list and len(b)==2 and all(type(n)==int and 1<=n<=4 for n in b))
        check(re.fullmatch(r'https://www\.redfin\.com/'+place+r"/[a-zA-Z0-9.'-]+-"+a['zip']+r"(?:/unit-[a-zA-Z0-9-]+)?/home/\d{4,13}",a['url']))
        if 'prior' in a:
            before,price=a['prior']
            check('2000-01-01'<=valid_day(before)<a['event'] and type(price)==int and 1000<=price<=100000000)
        for k in [(i,a['parcel']),(i,a['address'].upper()),a['url'].split('/')[-1]]:
            check(k not in seen)
            seen.add(k)

def history(batches,today):
    rows={}; coverage={}
    for b in batches:
        validate(b,today)
        stamp=b['date']
        for i in b['checked']:coverage[i]=stamp
        for a in b['rows']:
            k=(a['market'],a['parcel'])
            old=rows.get(k)
            if old:check(old['seen']<stamp)
            events=old['events'][:] if old else []
            record=[stamp,a['ask'],a['status'],a['event']]
            if not events or events[-1][1:]!=record[1:]:events.append(record)
            rows[k]={**a,'first':old['first'] if old else stamp,'seen':stamp,'events':events[-8:]}
    return dict(date=batches[-1]['date'],coverage=coverage,rows=sorted(rows.values(),key=lambda a:(a['seen'],a['market'],a['parcel']),reverse=True))

def rochester(keys):
    import rochester as r
    from acquire import date as sale_date
    from duplex import in_list
    clause=in_list(keys)
    sites=r.query(r.root,'PARCELID'+clause,'PARCELID,SITEADDRESS,ZIP5,CLASSCD,NORESUNITS,CURRENT_TOTAL_VALUE,SALE_DATE,SALE_PRICE')
    info={i:r.query(r.blocks+str(i),r.columns[i].split(',')[0]+clause,r.columns[i]) for i in [0,1,3,8]}
    for a in sites:
        k=a['PARCELID']
        def matches(i):return [v for v in info[i] if v[r.columns[i].split(',')[0]]==k]
        active=[v for v in matches(0) if str(v['Status']).lower().startswith('open')]
        open_ids={c['CaseNumber'] for c in active}
        items=[v for v in matches(1) if v['CaseNumber'] in open_ids and not v['ViolationAbatedDate']]
        consistent=(len({v['ViolationKey'] for v in items})==len(items)
            and all(v['ViolationKey'] and str(v['ViolationStatus'] or '').strip().lower()!='abated' for v in items)
            and all(sum(v['CaseNumber']==c['CaseNumber'] for v in items)==int(c['TotalOpenViolations']) for c in active))
        cert=matches(3)
        bills=matches(8)
        result=dict(key=k,address=a['SITEADDRESS'].strip().upper(),zip=a['ZIP5'],kind=a['CLASSCD'],units=a['NORESUNITS'],
            transfer=sale_date(a['SALE_DATE']),amount=a['SALE_PRICE'],reviewCases=[v['CaseNumber'] for v in active],
            violations=sum(int(v['TotalOpenViolations']) for v in active),
            health=sum(v['HealthAndSafety']=='Yes' for v in items) if consistent else None,
            caseDates=sorted({str(v['ExtractDate'])[:10] for v in active}))
        if len(cert)==1:
            result.update(certificate=cert[0]['Status'],milestone=cert[0]['Milestone'],expires=cert[0]['ExpirationDate'],certUnits=cert[0]['RESUNITS'])
        if len(bills)==1 and bills[0]['CurrentTax'] and a['CURRENT_TOTAL_VALUE']:
            result['netTax']=math.ceil(bills[0]['CurrentTax']+a['CURRENT_TOTAL_VALUE']*.006935701)
        yield result

def refresh(i,keys):
    import duplex as d
    sources={28:d.pit,41:lambda keys:d.mke(keys,False),35:d.cle,51:d.buf,54:rochester}
    keep=set('key address zip kind units transfer amount beds netTax reviewCases notices lead condemnations registry inspections unitField violations health caseDates certificate milestone expires certUnits'.split())
    result={}
    for start in range(0,len(keys),12):
        for a in sources[i](keys[start:start+12]):
            check(a['key'] in keys and a['key'] not in result)
            result[a['key']]={k:v for k,v in a.items() if k in keep}
    return result

def build(today):
    data=[]
    for p in sorted((ROOT/'observations').glob('*.json')):
        b=json.loads(p.read_text(encoding='utf8'))
        check(b['date']==p.stem)
        data.append(b)
    out=history(data,today)
    out['run']=today
    out['failed']=[]
    with ThreadPoolExecutor(5) as pool:
        tasks={}
        for i in FORMATS:
            keys=[v['parcel'] for v in out['rows'] if v['market']==i and (date.fromisoformat(today)-date.fromisoformat(v['seen'])).days<=30 and v['status'] not in ('off','sold')][:75]
            if keys:tasks[i]=pool.submit(refresh,i,keys)
        for i,f in tasks.items():
            try:found=f.result()
            except Exception as e:
                print('::warning::Parcel review unavailable',i,type(e).__name__,str(e)[:155])
                out['failed'].append(i)
                continue
            for row in out['rows']:
                if row['market']==i and row['parcel'] in found:
                    row['record']=found[row['parcel']]
                    print('MATCH',row['address'],json.dumps(row['record'],separators=(',',':')))
    return out

if __name__=='__main__':
    today=datetime.now(ZoneInfo('America/New_York')).date().isoformat()
    out=build(today)
    js='window.ListingSnapshot='+json.dumps(out,ensure_ascii=True,separators=(',',':'),allow_nan=False).replace('<','\\u003c')+';'
    (ROOT/'site/data/listingWatch.js').write_text(js+'\n',encoding='utf8')
    print('Watch snapshot',len(out['rows']),out['date'],out['failed'])
