from market_sources import *
from sources import URLS
import csv,io,zipfile,collections
def data(k):
 z=zipfile.ZipFile(io.BytesIO(get(URLS[k]).content))
 return csv.DictReader(io.TextIOWrapper(z.open(next(v for v in z.namelist() if v.endswith('2025.csv'))),encoding='utf-8-sig',errors='replace'))
def match():
 a=[r for r in data('st') if r['NUMUNITS']=='2']
 b=[r for r in data('ss')]
 print('SS',collections.Counter(v['Occupancy'] for v in b).most_common(20))
 print('PAR',[[r[k] for k in ['HANDLE','PARCEL10','PARCEL9','CITYBLOCK','PARCEL','NUMUNITS']] for r in a[:10]])
 print('SALE',[(v['ParcelNumber'],v['SalesDate'],v['Occupancy']) for v in b if 'Two' in v['Occupancy']][:5])
 lookup={v['ParcelNumber']:v['Occupancy'] for v in b}
 for expr in ['HANDLE','PARCEL10','PARCEL9','CITYBLOCK+PARCEL','PARCEL10+0','0+PARCEL10','PARCEL9+00','00+PARCEL9','CITYBLOCK+PARCEL+0']:
  c=collections.Counter(lookup.get(''.join(r.get(k,k) for k in expr.split('+'))) for r in a)
  print(expr,c.most_common(4))
def bal():
 r=js(URLS['bal']+'/query',where='DWELUNIT=2 AND SALEPRIC>10000',outFields='SALEDATE',resultRecordCount=15,returnGeometry='false',f='json')
 print('DATES',str(r)[-820:])
def pit():
 for url,f in [(URLS['pit'],'PARID'),('https://data.wprdc.org/dataset/2536e5e2-253b-4c58-969d-687828bb94c6/resource/3fab7152-3f11-4788-8372-4c33f86ea813/download/parcel_centroids_2025_march.csv','PIN')]:
  with rq.get(url,stream=True,timeout=30) as r:
   it=csv.DictReader(io.TextIOWrapper(r.raw,encoding='utf-8-sig',errors='replace'))
   d=next(it)
   print('ID',f,re.sub('[0-9]','0',d[f]),str(d.get('LONG'))[:4])
with ThreadPoolExecutor(6) as p:
 for f in [match,bal,pit]:p.submit(f).add_done_callback(lambda x:print(x.exception()))
 list(p.map(safe,['Shelby County Memphis Parcels','Memphis Land Use','Shelby parcel Memphis Tennessee land use','Shelby County TN Land Use','https://gisdata.alleghenycounty.us/arcgis/rest/services/OPENDATA/Parcels/MapServer/0']))
