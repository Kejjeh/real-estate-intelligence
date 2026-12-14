from market_sources import *
from sources import URLS
import csv,io,zipfile
def check(k):
 try:
  if k in ('buf','bs'):
   print(k,[c['fieldName'] for c in js('https://data.buffalony.gov/api/views/'+URLS[k].split('/')[-1])['columns']])
  elif k in ('lra','ms','mke','ss','st'):
   b=get(URLS[k]).content
   if b[:2]==b'PK':
    z=zipfile.ZipFile(io.BytesIO(b))
    b=z.read(sorted(n for n in z.namelist() if n.endswith('.csv'))[-1])
   it=csv.DictReader(io.StringIO(b.decode('utf-8-sig','replace')))
   ks={'lra':it.fieldnames,'ms':['taxkey','Sale_date','Units','Sale_price','PropType','Style'],'mke':['TAXKEY','NR_UNITS','BLDG_TYPE','LAND_USE','C_A_CLASS','GEO_ZIP_CODE','GEO_TRACT'],'ss':['ParcelNumber','SalesDate','Occupancy','CDANeighborhood','SalesPrice'],'st':['PARCEL10','PARCEL9','HANDLE','NBRHD','NUMUNITS','LANDUSE1','ASRCLASS1']}[k]
   import collections
   rows=[tuple(d.get(f) for f in ks) for d in it if k!='mke' or d['NR_UNITS']=='2']
   print(k,len(rows),rows[:3])
   if k=='lra':print('LRA',ks,[collections.Counter(r[i] for r in rows).most_common(5) for i in range(len(ks)) if len(set(r[i] for r in rows))<60])
  elif k in ['cle','ind','bal','roc']:
   for key in {'cle':['tax_luc_description'],'ind':['PROPERTY_SUB_CLASS_DESCRIPTION'],'bal':['DWELUNIT'],'roc':['CLASSDSCRP','VALID','MultiSale']}[k]:
    a=js(URLS[k]+'/query',f='json',where='1=1',outFields=key,returnDistinctValues='true',returnGeometry='false')
    vals=[str(next(iter(d['attributes'].values()))) for d in a.get('features',[])]
    print(k,key,len(vals),a.get('error'),[v for v in vals if re.search('FAM|DUP|UNIT|DWELL',v.upper())][:40] or vals[:15])
  elif k=='pit':
   print('PIT',[(d['name'],d['title']) for d in js('https://data.wprdc.org/api/3/action/package_search',q='parcel',rows=35)['result']['results']][:30])
  elif k=='det':probe(URLS[k])
  else:probe(k)
 except Exception as e:print('FAILED',k,str(e)[:240])
with ThreadPoolExecutor(6) as p:list(p.map(check,['cle','ind','bal','roc','buf','bs','pit','det','lra','mke','ms','ss','st','Allegheny County Parcels','Memphis property assessment','https://services2.arcgis.com/PWJUSsdoJDp7SgLj/ArcGIS/rest/services/TaxParcelQuery/FeatureServer/0','https://services1.arcgis.com/YuVBSS7Y1of2Qud1/arcgis/rest/services/Tennessee_Property_Boundaries_Public_Use/FeatureServer/0']))
