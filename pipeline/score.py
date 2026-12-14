"""Rolling forecasts and append-only first-observed outcomes, using only public FHFA data."""
import csv, json, datetime as dt, hashlib, io, sys, statistics, urllib.request
from pathlib import Path
D=Path(__file__).resolve().parents[1]/'site/data'
URL='https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv'
def js(name):
    return json.JSONDecoder().raw_decode((D/(name+'.js')).read_text(encoding='utf-8-sig').split('=',1)[1])[0]
def period(t):return f'{(t-1)//4} Q{(t-1)%4+1}'
def change(panel,t):
    if t not in panel or t-4 not in panel:return None
    return 100*(panel[t]/panel[t-4]-1)
def fit(core,t):
    # Annual features through t-8, labels through t-2. No test geography is used.
    pairs=[(change(p,j),change(p,j+6)) for p in core for j in range(t-8,1989*4,-4)]
    pairs=[(x,y) for x,y in pairs if x is not None and y is not None]
    assert len(pairs)>300
    n=len(pairs)
    mx=sum(x for x,y in pairs)/n
    my=sum(y for x,y in pairs)/n
    b=sum((x-mx)*(y-my) for x,y in pairs)/sum((x-mx)**2 for x,y in pairs)
    return my-b*mx,b

def make(raw,today):
    old=js('score') if (D/'score.js').exists() else {'book':[],'last':0}
    metros=json.JSONDecoder().raw_decode((D/'coverage.js').read_text().split('window.Coverage.metros=')[1])[0]
    keys={str(m[9]):m[0] for m in metros if m[9]}
    panel={k:{} for k in keys.values()}
    assert len(panel)==386
    for name,key,y,q,v,se in csv.reader(io.StringIO(raw.decode('latin1'))):
        if key not in keys or v=='-':continue
        t=int(y)*4+int(q)
        p=panel[keys[key]]
        assert t not in p and 0<float(v)<100000 and 1<=int(q)<=4
        p[t]=float(v)
    latest=max(max(p) for p in panel.values())
    assert latest>=max(old['last'],2026*4+3)
    now=today.year*4+(today.month-1)//3+1
    assert 0<now-latest<=2, 'Stale or future index'
    core={r['cbsa'] for r in js('markets')}
    train=[panel[k] for k in sorted(core)]
    stats={k:[] for k in panel}
    # Fixed Q3 information sets. Q1-to-Q1 outcomes end 18 months later.
    for t in range(2004*4+3,latest-5,4):
        a,b=fit(train,t)
        for k,p in panel.items():
            x,y=change(p,t),change(p,t+6)
            if x is not None and y is not None:
                stats[k].append([round(v,3) for v in [(t+6-1)//4,a+b*x,x,y]])
    for group in (core,set(panel)-core):
        rows=[v for k in group for v in stats[k]]
        print('Held-out observations',len(rows),'MAEs',*[round(statistics.mean(abs(r[j]-r[3]) for r in rows),3) for j in (1,2)],round(statistics.mean(abs(3-r[3]) for r in rows),3))
    # Roll up local historical errors. Retain annual predictions for inspection.
    (D/'holdout.js').write_text('window.Holdout='+json.dumps(stats,separators=(',',':'),allow_nan=False)+';\n',encoding='utf8')
    # No use of later revisions to replace a released prediction or first matched outcome.
    book=old['book']
    digest=hashlib.sha256(raw).hexdigest()
    for vintage in book:
        t=vintage['t']
        if latest<t+6:continue
        for k,row in vintage['rows'].items():
            if len(row)!=2:continue
            y=change(panel[k],t+6)
            if y is not None:row.extend([round(y,3),today.isoformat(),digest])
    if latest>old['last'] and latest+2>now:
        a,b=fit(train,latest)
        rows={k:[round(a+b*x,3),round(x,3)] for k,p in panel.items() if (x:=change(p,latest)) is not None}
        assert len(rows)>=380
        book.append(dict(t=latest,issued=today.isoformat(),start=period(latest+2),end=period(latest+6),sha=digest,rows=rows))
    assert book
    return dict(last=latest,through=period(latest),checked=today.isoformat(),sha=digest,book=book)
if __name__=='__main__':
    today=dt.date.today()
    raw=Path(sys.argv[1]).read_bytes() if len(sys.argv)>1 else urllib.request.urlopen(URL,timeout=120).read()
    result=make(raw,today)
    (D/'score.js').write_text('window.ForecastBook='+json.dumps(result,separators=(',',':'),allow_nan=False)+';\n',encoding='utf8')
