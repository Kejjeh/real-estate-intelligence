"""ACS 2020–24. Produce audited gross-rent and relocation baselines."""
import io, json, re, math, hashlib
from collections import defaultdict
from districts import DATA, BASE, fetch, HASHES
from concurrent.futures import ThreadPoolExecutor
import more
TARGETS='38300 17410 15380 40380 33340 19820 12580 41180 26900 32820 10580 45060 46540 42540 10900 17140 18140 45780 19430 10420 37980 40060 31140 28140 13820'.split()
def baseline(k):
    return json.JSONDecoder().raw_decode((DATA/(k+'.js')).read_text(encoding='utf-8-sig').split('=',1)[1])[0]
def scan(name,cols,geos):
    f=io.BytesIO(fetch(name,BASE+'acsdt5y2024-'+name.lower()+'.dat'))
    fields=f.readline().decode('utf-8-sig').upper().strip().split('|')
    indexes=[fields.index(f'{name}_{t}{k:03d}') for k in cols for t in 'EM']
    result=defaultdict(dict)
    for l in f:
        code=l[:3].decode('ascii')
        if code not in geos:continue
        a=l.rstrip(b'\r\n').split(b'|')
        key=a[0].split(b'US')[-1].decode()
        if len(key)!=(11 if code=='140' else 5):continue
        assert key not in result[code]
        result[code][key]=[int(a[i]) if a[i].isdigit() else None for i in indexes]
    print(name,[(k,len(d)) for k,d in result.items()])
    return result

def share(d,dm,x,xm):
    if not d or x is None:return None,None
    assert 0<=x<=d
    q=x/d
    if None in (dm,xm):return round(q*100,2),None
    v=xm*xm-(q*dm)**2
    if v<0:v=xm*xm+(q*dm)**2
    return round(q*100,2),round(100*math.sqrt(v)/d,2)
def create():
    ctx=baseline('context')
    groups=baseline('districts')
    counties={c['fips']:cbsa for cbsa in TARGETS for c in groups['rows'][cbsa]['counties']}
    with ThreadPoolExecutor(4) as pool:
        requests={name:pool.submit(scan,name,cols,geos) for name,cols,geos in [
        ('B08301',[1,10,19],['310']),('B08201',[1,2],['310']),('B28002',[1,4],['310']),
        ('B25032',[13,16],['871','860']),('B25031',[3,4,5],['871','860','140']),('B25024',[1,4,5],['140'])]}
        extra=pool.submit(more.build)
        maps={k:v.result() for k,v in requests.items()}
    for k in ('B08301','B28002','B25031','B25024'):
        assert HASHES[k]==ctx['hashes'][k]
    mobility={}
    for k,m in ctx['rows'].items():
        row={}
        for name,code,j in [('transit','B08301',2),('walked','B08301',4),('noCar','B08201',2),('broadband','B28002',2)]:
            v=maps[code]['310'][k]
            row[name],row[name+'Moe']=share(*v[:2],*v[j:j+2])
        assert row['broadband']==m['broadband']
        mobility[k]=row
    assert len(mobility)==387
    rent=maps['B25031']
    z=rent['860'] or rent['871']
    assert len(z)>30000
    ziprows={k:v for k,v in z.items() if any(v[0::2])}
    # Same vintage, all renter households. The bedroom-specific share is unknown.
    tenure=maps['B25032']['860'] or maps['B25032']['871']
    assert set(ziprows)<=tenure.keys()
    mix={k:list(share(*tenure[k])) for k in ziprows}
    print('RENT MIX',len(mix),{k:mix[k] for k in ['15210','15220','15207','14621','44114']})
    alltracts=defaultdict(list)
    for geoid,v in maps['B25024']['140'].items():
        if geoid[:5] not in counties or not v[0] or not (v[2] or v[4]):continue
        alltracts[counties[geoid[:5]]].append([geoid,*v,*rent['140'].get(geoid,[None]*6)])
    assert len(alltracts)==25
    print('RENT COVERAGE',len(ziprows),sum(map(len,alltracts.values())),{k:ziprows.get(k) for k in ['15210','14609','53210','44102','14216']})
    other=extra.result()
    assert {'10580','45060','46540','37980'}<=other.keys()
    # Fail closed if a previously released jurisdiction disappears upstream.
    existing=DATA/'localStudy.js'
    if existing.exists():
        prior=json.JSONDecoder().raw_decode(existing.read_text(encoding='utf-8-sig').split('window.LocalStudy=',1)[1])[0]
        assert prior.get('more',{}).keys()<=other.keys(), 'Investigate missing jurisdictions before replacing the snapshot'
        if 'B25032' in prior.get('hashes',{}):assert prior['hashes']['B25032']==HASHES['B25032']
    print('ROLLS',list(other))
    out={'Mobility':dict(year=2024,rows=mobility),'LocalStudy':dict(year=2024,hashes=HASHES,more=other,zips=ziprows,mix=mix,tracts=alltracts)}
    txt=''.join('window.'+name+'='+json.dumps(data,ensure_ascii=True,separators=(',',':')).replace('<','\\u003c')+';\n' for name,data in out.items())
    (DATA/'localStudy.js').write_text(txt,encoding='utf8')
if __name__=='__main__':create()
