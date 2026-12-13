"""Fast static release checks using only the Python standard library."""
from pathlib import Path
import json
import sys

repo=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(repo/'models'))
from series import SERIES

txt=(repo/'site/data/lab.js').read_text(encoding='utf-8')
assert txt.startswith("window.LabData=") and txt.strip().endswith(";")
r=json.loads(txt.split('=',1)[1].strip()[:-1])
testyears=r['end']-r['start']+1
assert r['start']==2006 and testyears>=21
assert len(r['groups'])==53 and r['n']==testyears*53
assert set(SERIES)==set(r['groups'])==set(r['points'])==set(r['near'])==set(r['analogues'])
assert len(set(SERIES.values()))==53
assert len(r['diagnostics'])==6 and 2<=r['k']<=7
assert all(s[0]>=4 for s in r['stats'].values())
assert sum(s[0] for s in r['stats'].values())==53
assert r['history'][str(r['end'])]==r['groups']
for c,g in r['groups'].items():
    assert str(g) in r['names']
    assert len(r['near'][c])==5 and all(n!=c for n,d in r['near'][c])
    a=r['attribution'][c]
    assert len(a)==10 and abs(sum(a[:8])-a[8])<.00016
    assert len(r['analogues'][c])==10
    assert all(1990<=y<=r['end']-2 and d>=0 for _,y,d,_ in r['analogues'][c])
assert len(r['profiles'])==len(r['features'])==7
for s in [*r['models'].values(),*r['geo'].values()]:
    assert len(s['annual'])==testyears
    assert abs(s['mae']-sum(s['annual'])/testyears)<.00002
    assert s['rmse']>=s['mae']>=0
for c in r['classification'].values():
    tn,fp,fn,tp=c['matrix']
    assert tn+fp+fn+tp==r['n'] and fn+tp==r['negatives']
    assert sum(b[2] for b in c['bins'])==r['n']
    assert 0<=c['brier']<=1 and 0<=c['auc']<=1
assert 0<r['coverage']<=1
assert 0<r['width']
assert all(y>=0 for b in r['aux'].values() for y in b['models'].values())
print('OK: historical model summaries, SHAP reconciliation, grouping and temporal exclusions')

