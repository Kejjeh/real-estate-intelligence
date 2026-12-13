"""ACS county and tract evidence for every metro. Run from the repository root."""
import base64
from collections import defaultdict
import hashlib
import io
import json
import lzma
from pathlib import Path
import re
from statistics import quantiles
import sys
import time
import urllib.request

from openpyxl import load_workbook

DATA = Path(__file__).resolve().parents[1] / 'site/data'
LIST = 'https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx'
BASE = 'https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/'
HASHES = {}


def fetch(name, url):
    for i in range(3):
        try:
            with urllib.request.urlopen(url, timeout=90) as stream:
                body = stream.read()
            HASHES[name] = hashlib.sha256(body).hexdigest()
            return body
        except OSError:
            if i == 2:
                raise
            time.sleep(3)


def delineation(ids):
    wb = load_workbook(io.BytesIO(fetch('list', LIST)), read_only=True, data_only=True)
    out = {}
    for i, row in enumerate(wb.active.values):
        if i < 5:
            print('Geography', row[:13])
        if str(row[0]) not in ids:
            continue
        fips = str(row[9]).zfill(2) + str(row[10]).zfill(3)
        assert re.fullmatch(r'[0-9]{5}', fips) and fips not in out, row
        out[fips] = (str(row[0]), f'{row[7]}, {row[8]}')
    print('County count', len(out))
    assert len(out) > 900
    return out


def table(code, fields):
    raw = io.BytesIO(fetch(code, BASE + f'acsdt5y2024-{code.lower()}.dat'))
    names = raw.readline().decode('utf-8-sig').upper().strip().split('|')
    ix = [names.index(f'{code}_{v}') for v in fields]
    tracts = {}
    counties = {}
    for line in raw:
        if line[:3] not in (b'050', b'140'):
            continue
        row = line.rstrip(b'\r\n').split(b'|')
        ident = row[0].split(b'US')[-1].decode()
        if len(ident) not in [5, 11] or not ident.isdigit():
            continue
        dest = counties if len(ident) == 5 else tracts
        if ident in dest:
            raise ValueError(row[0])
        dest[ident] = [int(row[j]) if row[j].isdigit() else None for j in ix]
    print(code, 'Counties', len(counties), 'tracts', len(tracts))
    assert len(counties) > 3100 and len(tracts) > 70000
    return counties, tracts


def summary(records):
    # Exclude missing median or margin, and an estimated margin over 30%.
    vals = sorted(v for v, m in records if v and m is not None and m <= v * .30)
    result = [len(records), len(vals), None, None, None]
    if len(vals) >= 5:
        result[2:] = [round(v) for v in quantiles(vals, n=4, method='inclusive')]
    return result


def build():
    text = (DATA / 'coverage.js').read_text(encoding='utf-8-sig').split('window.Coverage.metros=', 1)[1]
    ids = {c[0] for c in json.JSONDecoder().raw_decode(text)[0]}
    cross = delineation(ids)
    county, tracts = table('B25031', ['E003', 'M003', 'E004', 'M004'])
    stock, _ = table('B25024', ['E001', 'E004', 'M004', 'E005', 'M005'])
    groups = defaultdict(list)
    for geoid, record in tracts.items():
        groups[geoid[:5]].append(record[2:])
    rows = {}
    metro_tracts = defaultdict(list)
    for fips, (metro, name) in sorted(cross.items()):
        if fips not in county or fips not in stock or not groups[fips]:
            print('Missing', metro, fips, name)
            continue
        entry = dict(name=name, fips=fips, rent=county[fips], stock=stock[fips], q=summary(groups[fips]))
        rows.setdefault(metro, dict(counties=[]))['counties'].append(entry)
        metro_tracts[metro].extend(groups[fips])
    for metro, entry in rows.items():
        entry['q'] = summary(metro_tracts[metro])
    print('Missing metros', ids - rows.keys())
    print('Counts', len(rows), sum(len(r['counties']) for r in rows.values()), sum(r['q'][0] for r in rows.values()))
    assert ids == rows.keys() and len(ids) == 387
    assert sum(len(r['counties']) for r in rows.values()) == len(cross)
    return dict(year=2024, hashes=HASHES, rows=rows)


if __name__ == '__main__':
    data = build()
    output = ('window.Districts=' + json.dumps(data, ensure_ascii=True, separators=(',', ':')) + ';\n').encode()
    (DATA / 'districts.js').write_bytes(output)
    if '--log' in sys.argv:
        encoded = base64.b64encode(lzma.compress(output, preset=7)).decode()
        print('Published data SHA-256', hashlib.sha256(output).hexdigest(), 'characters', len(encoded))
        for i in range(0, len(encoded), 3600):
            print('TRACTDATA', i, encoded[i:i+3600])
