import json
from pathlib import Path
def data(k):return json.loads(Path('atlas-data/'+k+'.json').read_text())
n=json.loads(Path('site/national.json').read_text())
g=json.loads(Path('site/climate.json').read_text())
a=data('areas')
sim=data('models')
assert data('manifest')['fingerprint']==g['fingerprint']==sim['fingerprint']
assert len(data('map'))==len(n['counties'])==3109
assert len(data('context')['rural'])==3109
assert len(data('insurance'))>24000 and round(data('insurance')['10462'][4][0])==2448
assert len(data('history'))>2500 and len(data('county'))==3109
assert len(a['rows'])==len(g['values']) and len(a['places'])>30000
assert a['rows']['z10462'][0]>10000 and a['rows']['c36005'][0]>1000000
assert len(sim['models'])==3 and [m['name'] for m in sim['models']]==g['models']
counts=[0,0]
for path in Path('atlas-data').glob('state-*.json'):
    s=json.loads(path.read_text())
    counts[0]+=len(s['tracts'])
    counts[1]+=len(s['rows'])-len(s['tracts'])
assert counts[0]>80000 and counts[1]==len(a['places'])
seen=set()
def mean(v):return sum(v)/len(v)
diff=0
for path in Path('atlas-data').glob('years-*.json'):
    for k,(temp,rain,ix) in json.loads(path.read_text()).items():
        assert k not in seen and len(temp)==len(rain)==35 and len(ix)==3
        seen.add(k)
        assert all(x is None or -7000<x<14000 for x in temp)
        assert all(x is None or 0<=x<50000 for x in rain)
        for i,(m,j) in enumerate(zip(sim['models'],ix)):
            baseline=mean(m['baseline'][j][4:34])
            for s in range(2):
                for h,start in enumerate((2041,2071)):
                    vals=m['scenarios'][s][j][start-2015:start-2015+20]
                    assert len(vals)==20
                    diff=max(diff,abs((mean(vals)-baseline)/100-g['values'][k][26+i*4+2*s+h]))
assert seen==set(g['values']) and diff<.16,diff
print('CHECK climate paths',len(seen)*12,'max deviation F',diff,'tracts and places',counts)
