"""Locate high-stock tracts for parcel map navigation. No parcel imagery is stored."""
from districts import DATA, table, fetch, HASHES
from collections import defaultdict
import json, io, zipfile, sys, base64, lzma
from urllib.request import urlopen

GAZ='https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_tracts_national.zip'

def build():
    districts=json.loads((DATA/'districts.js').read_text().split('=',1)[1].strip()[:-1])
    lookup={c['fips']:m for m,r in districts['rows'].items() for c in r['counties']}
    gaz=zipfile.ZipFile(io.BytesIO(fetch('gazetteer',GAZ)))
    names=gaz.namelist()
    with gaz.open(next(n for n in names if n.lower().endswith('.txt'))) as f:
        header=f.readline().decode('utf-8-sig').strip()
        sep='|' if '|' in header else '\t'
        print('Columns',header)
        ix=[header.split(sep).index(k) for k in ['GEOID','INTPTLAT','INTPTLONG','ALAND']]
        coords={}
        for line in f:
            k,y,x,land=[line.strip().split(sep.encode())[j] for j in ix]
            coords[k.decode()]=[round(float(y),5),round(float(x),5),int(land)]
    _,stock=table('B25024',['E001','E004','M004','E005','M005'])
    _,rent=table('B25031',['E004','M004'])
    for t in ['B25024','B25031']:assert HASHES[t]==districts['hashes'][t]
    counties=defaultdict(list)
    for geoid,(total,d,dm,f,fm) in stock.items():
        if geoid[:5] not in lookup or not total or geoid not in coords:continue
        y,x,land=coords[geoid]
        if land<=0:continue
        gross,margin=rent.get(geoid,(None,None))
        score=((d or 0)+(f or 0)*.5+total*.02)/(1+land/2000000)**.5
        counties[geoid[:5]].append((score,[geoid[5:],y,x,total,d,dm,f,fm,gross,margin]))
    rows={}
    for k in lookup:
        choices=sorted(counties[k],reverse=True)
        if not choices:print('Missing',k);continue
        rows[k]=[v for _,v in choices[:4]]
    print('Covered',len(rows),'tract starts',sum(map(len,rows.values())))
    assert len(rows)==len(lookup)==1186
    return dict(hashes=HASHES,rows=rows)

if __name__=='__main__':
    out=('window.ParcelStarts='+json.dumps(build(),separators=(',',':'))+';\n').encode()
    (DATA/'parcelStarts.js').write_bytes(out)
    if '--log' in sys.argv:
        enc=base64.b64encode(lzma.compress(out)).decode()
        for j in range(0,len(enc),3200):print('ANCHORZIP',j,enc[j:j+3200])
