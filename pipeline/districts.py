"""Produce public HUD ZIP rent summaries. Run from the repository root."""
from __future__ import annotations

import base64
import collections
import hashlib
import io
import json
import lzma
import re
import sys
import gzip
import urllib.request
from pathlib import Path
from statistics import median, quantiles

from openpyxl import load_workbook

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / 'site/data'
FILES = [(2027, 'https://www.huduser.gov/portal/datasets/fmr/fmr2027/FY27_safmrs.xlsx'),
         (2026, 'https://www.huduser.gov/portal/datasets/fmr/fmr2026/fy2026_safmrs_revised.xlsx')]
# The HUD names may reflect an earlier delineation of the same principal city.
OLD = {'17410': '17460', '45300': '45300'}


def read_js(file):
    return json.loads((DATA / file).read_text(encoding='utf-8-sig').split('=', 1)[1].strip().strip(';'))


def fetch():
    for yr, url in FILES:
        for address in (url,url.replace('www.huduser.gov','huduser.gov')):
            try:
                with urllib.request.urlopen(address, timeout=45) as r:
                    body = r.read(20000000)
                    print('HUD download',r.url, r.status,r.headers.get('Content-Type'),len(body))
                if body[:2] == b'\x1f\x8b':
                    body = gzip.decompress(body)
                if body[:2] != b'PK':
                    print('Expected workbook',repr(body[:230]))
                    continue
                return yr, url, body
            except (ValueError, OSError) as e:
                print('Source inaccessible', yr, str(e))
    raise RuntimeError('No HUD file')


def norm(v):
    return re.sub(r'[^A-Z0-9]', '', str(v).upper())


def load(body):
    wb = load_workbook(io.BytesIO(body), read_only=True, data_only=True)
    print('Sheets', wb.sheetnames)
    table = collections.defaultdict(lambda: collections.defaultdict(set))
    for sheet in wb:
        it = iter(sheet.values)
        for _ in range(10):
            row = next(it, None)
            if not row:
                break
            print('Header check', str(row)[:750])
            fields = [norm(x) for x in row]
            if any('ZIP' in x for x in fields):
                break
        else:
            continue
        if not row or not any('ZIP' in x for x in fields):
            continue
        idx = next(i for i, f in enumerate(fields) if 'ZIP' in f)
        sample = next(it)
        print('Sample', str(sample)[:700])
        code = next(i for i, v in enumerate(sample) if str(v).startswith(('METRO', 'NCNTY')))
        area = next((i for i, x in enumerate(fields) if 'NAME' in x and 'COUNTY' not in x), None)
        if area is None:
            area = next(i for i, v in enumerate(sample) if isinstance(v, str) and ', ' in v)
        price = []
        for bed in range(5):
            choices = [i for i, f in enumerate(fields) if '90' not in f and '110' not in f
                       and (f'{bed}BR' in f or f'{bed}BED' in f or 'FMR'+str(bed) == f[-4:])]
            if len(choices) != 1:
                raise ValueError(('Ambiguous bedroom field', fields, choices))
            price.append(choices[0])
        print('ZIP, code, area, rents', idx, code, area, price)
        from itertools import chain
        for r in chain([sample], it):
            cd = str(r[code]).strip()
            if not cd.startswith('METRO'):
                continue
            z = str(r[idx]).split('.')[0].zfill(5)
            if not re.fullmatch(r'\d{5}', z):
                continue
            vals = tuple(int(float(r[i])) for i in price)
            assert all(100 <= v <= 18000 for v in vals), (cd, z, vals)
            table[(cd, str(r[area]).strip())][z].add(vals)
        break
    assert len(table) > 250
    return table


def build():
    yr, url, body = fetch()
    table = load(body)
    core = {c['cbsa']: c['n'] for c in read_js('markets.js')}
    text = (DATA / 'coverage.js').read_text(encoding='utf-8-sig').split('window.Coverage.metros=', 1)[1]
    metros = {c[0]: c[1] for c in json.JSONDecoder().raw_decode(text)[0]}
    rows = {}
    for key, place in metros.items():
        city, state = place.rsplit(', ', 1)
        city = norm(city.split('-')[0])
        def named(group):
            label = group[1]
            return (norm(label).startswith(city) and
                    state.split('-')[0] in label.split(',')[-1].strip().split(' ')[0].split('-'))
        direct = [k for k in table if k[0][5:10] == key]
        matches = [k for k in direct if named(k)]
        if not matches and key in core:
            matches = [k for k in table if named(k)]
        if not matches and key in OLD:
            matches = [k for k in table if k[0][5:10] == OLD[key]]
        if not matches:
            matches = direct
        if not matches:
            print('No match', key, place)
            continue
        primary = max(matches, key=lambda k: (len(table[k]), k))
        cd, label = primary
        z = [[k, *next(iter(a))] for k, a in sorted(table[primary].items()) if len(a) == 1]
        if len(z) < 2:
            continue
        if key in core:
            print('Core', key, place, '=>', cd, label, len(z))
        lo, mid, hi = [], [], []
        for arr in list(zip(*z))[1:]:
            a, b, c = quantiles(arr, n=4, method='inclusive')
            lo.append(a)
            mid.append(b)
            hi.append(c)
        rows[key] = dict(name=label, codes=[cd], z=z, lo=lo, mid=mid, hi=hi)
    print('Missing study metros', core.keys() - rows.keys())
    print('Selected', len(rows), 'HUD areas with', sum(len(a['z']) for a in rows.values()), 'ZIP rows')
    if core.keys() - rows.keys():
        print('Candidates', sorted(k[1] for k in table if len(table[k]) > 50))
    return dict(year=yr, source=url, sha=hashlib.sha256(body).hexdigest(), rows=rows)


if __name__ == '__main__':
    data = build()
    output = ('window.Districts=' + json.dumps(data, ensure_ascii=True, separators=(',', ':')) + ';\n').encode()
    (DATA / 'districts.js').write_bytes(output)
    if '--log' in sys.argv:
        encoded = base64.b64encode(lzma.compress(output, preset=7)).decode()
        print('Published data SHA-256', hashlib.sha256(output).hexdigest(), 'characters', len(encoded))
        for i in range(0, len(encoded), 3600):
            print('ZIPDATA', i, encoded[i:i+3600])
    assert all(c['cbsa'] in data['rows'] for c in read_js('markets.js'))
