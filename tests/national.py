"""Check geographic joins, explicit gaps, model pairs and plausible units."""
import json, hashlib
from pathlib import Path
n=json.loads(Path('site/national.json').read_text())
g=json.loads(Path('site/climate.json').read_text())
places={p+k:v[1:] for p,group in [('c','counties'),('z','areas')] for k,v in n[group].items()}
assert hashlib.sha256(json.dumps(places,sort_keys=True).encode()).hexdigest()==g['fingerprint']
assert set(g['values'])==set(places)
assert len(n['counties'])==3109 and len(n['areas'])>=33300
assert '00501' in n['postal'] and '00501' not in n['areas']
assert n['overlaps']['14201']==['36029']
assert len(n['overlaps'])>=33000 and len(n['risk'])>=3100
assert len(n['postal'])>=40317 and all(len(k)==5 and k.isdigit() for k in n['postal'])
assert len(g['models'])==3
for key,v in g['values'].items():
    assert len(v)==38
    assert all(x is None or -70<x<150 for x in v[:26:2])
    assert all(x is None or 0<=x<300 for x in v[1:26:2])
    assert all(-15<x<40 for x in v[26:])
    if None not in v[:26]:
        assert abs(sum(v[3:26:2])-v[1])<1.5
for prefix in ['c','z']:
    subset=[v for k,v in g['values'].items() if k.startswith(prefix)]
    complete=sum(None not in v for v in subset)
    print('Complete climate profiles',prefix,complete,len(subset))
    assert complete>=.95*len(subset)
print('Sample 14201',g['values']['z14201'])
