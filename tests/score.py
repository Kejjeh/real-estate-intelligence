import datetime as dt,sys,json,hashlib
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'pipeline'))
import score
# Leakage check. Moving every observation after cutoff cannot change fitted coefficients.
t=2020*4+3
series=[{q:80+(q%41)+i/10 for q in range(1987*4,2026*4)} for i in range(53)]
expected=score.fit(series,t)
for s in series:
    for q in s:
        if q>t:s[q]*=2
assert score.fit(series,t)==expected
# Exercise scoring, including late arrivals and immutability across revisions.
s=score.js('score')
original=score.js
oldpath=score.D
import tempfile
with tempfile.TemporaryDirectory() as tmp:
    score.D=Path(tmp)
    for name in ['coverage.js','markets.js']:
        (score.D/name).write_bytes((oldpath/name).read_bytes())
    v=s['book'][0]
    horizon=v['t']+6
    fake={'book':[dict(v,rows={k:r[:2] for k,r in v['rows'].items()})],'last':v['t']}
    (score.D/'score.js').write_text('window.ForecastBook='+json.dumps(fake)+';')
    data=json.JSONDecoder().raw_decode((score.D/'coverage.js').read_text().split('window.Coverage.metros=')[1])[0]
    raw=(''.join(f'City,{m[9]},{(j-1)//4},{(j-1)%4+1},{80+j%33},0\n' for m in data if m[9] for j in range(1987*4,horizon+1))).encode()
    day=dt.date(horizon//4,(horizon%4)*3+1,15)
    r=score.make(raw,day)
    assert len(r['book'])==2 and all(len(z)==5 for z in r['book'][0]['rows'].values())
    (score.D/'score.js').write_text('window.ForecastBook='+json.dumps(r)+';')
    revised=score.make(raw.replace(b',90,0',b',104,0'),day)
    assert revised['book']==r['book']
print('Chronological fit, forecast lock, maturity and revision checks passed.')
