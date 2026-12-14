"""Publish only reconciled county totals from the 2025 ORPTS roll."""
import json
from collections import defaultdict
from pathlib import Path
from more import NY, counties, request

METROS = '28880 13780 28740 24020 48060 27060 21300'.split()
TARGET = Path(__file__).resolve().parents[1] / 'site/data/nyCounts.js'


def counts():
    lookup = counties('New York', METROS)
    assert set(lookup.values()) == set(METROS) and len(lookup) == 10
    fields = {c['fieldName']:c['dataTypeName'] for c in request('https://data.ny.gov/api/views/7vem-aaz7.json')['columns']}
    year = '2025' if fields['roll_year']=='number' else "'2025'"
    codes = "220,230" if fields['property_class']=='number' else "'220','230'"
    names = ','.join("'"+name+suffix+"'" for name in sorted(lookup) for suffix in ('',' COUNTY'))
    where = f'roll_year={year} and property_class in ({codes}) and upper(county_name) in ({names})'

    def grouped(by):
        return request(NY, **{'$select':by+',count(*) as n', '$where':where,
                              '$group':by, '$order':by, '$limit':10000})

    def tally(rows):
        out = defaultdict(int)
        for row in rows:
            name = row['county_name'].upper().removesuffix(' COUNTY')
            code = str(row['property_class'])
            assert name in lookup and code in ('220','230') and int(row['n'])>0
            out[name,code] += int(row['n'])
        return out

    result = tally(grouped('county_name,property_class'))
    assert result == tally(grouped('county_name,property_class,municipality_code'))
    assert sum(result.values()) == int(request(NY, **{'$select':'count(*) as n','$where':where})[0]['n'])
    out = {}
    for name,cbsa in sorted(lookup.items()):
        two,three = result[name,'220'],result[name,'230']
        assert two>0 and three>0, name
        out.setdefault(cbsa,[]).append([name.title()+' County',two,three,None])
    assert all(sum(r[1] for r in rows)>=100 for rows in out.values())
    return 'window.NYCounts='+json.dumps(out,sort_keys=True,separators=(',',':'))+';'


if __name__=='__main__':
    import sys
    js = counts()
    print(js)
    if '--write' in sys.argv:
        TARGET.write_text(js+'\n',encoding='utf8')
    elif TARGET.exists() and TARGET.read_text(encoding='utf8').strip()!=js:
        raise SystemExit('Counts changed. Review upstream revisions before updating.')
