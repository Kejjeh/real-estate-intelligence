"""Summarize a Buffalo ZIP-grouped transfer extract at the source vintage."""
from collections import defaultdict
from datetime import date
from statistics import median


def aggregate(result):
    now = date.fromisoformat(result['asof'])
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
    return dict(asof=result['asof'],rows=out)


if __name__=='__main__':
    import json
    from acquire import buffalo
    data = buffalo()['zipWindow']
    print('window.BuffaloWindow='+json.dumps(data,sort_keys=True,separators=(',',':'))+';')
