"""Produce aggregate ZIP sensitivity inputs without publishing another parcel file."""
from acquire import buffalo, TODAY
import json
from collections import defaultdict
from datetime import date
from statistics import median
from pathlib import Path

target = Path(__file__).resolve().parents[1]/'site/data/buffaloWindow.js'


def create():
    from acquire import summary
    import acquire

    def capture(records,scope,quality,sources,coords=False,sales=None):
        part = summary(records,scope,quality,sources,True,sales)
        if scope=='Buffalo city by ZIP':
            result.update(part)
        return part

    result = {}
    acquire.summary = capture
    try:
        buffalo()
    finally:
        acquire.summary = summary

    now = date.fromisoformat(TODAY)
    combined = defaultdict(list)
    for label,day,price,year,area,y,x in result['samples']:
        combined[label].append((day,price,y,x))
    out = {}
    for label,rows in combined.items():
        allrows = next(a for a in result['areas'] if a[0]==label)
        if allrows[7]<5:
            continue
        assert len(rows)<=allrows[7]
        points = {}
        count = 0
        for day,price,y,x in sorted(rows,reverse=True):
            if not 0 <= (now-date.fromisoformat(day)).days < 365:
                continue
            count += 1
            prev = points.setdefault((y,x),(day,price))
            if prev[0]==day and prev[1]!=price:
                points[y,x]=(day,None)
        values=[p for d,p in points.values() if p]
        out[label[4:]]=[allrows[7],allrows[8],len(rows),len(values),count-len(values),median(values) if len(values)>=5 else None]
    assert len(out)>=10
    return 'window.BuffaloWindow='+json.dumps(dict(asof=TODAY,rows=out),sort_keys=True,separators=(',',':'))+';'


if __name__=='__main__':
    import sys
    js = create()
    print(js)
    if '--write' in sys.argv:
        target.write_text(js+'\n',encoding='utf8')
