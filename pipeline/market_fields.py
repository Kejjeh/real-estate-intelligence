from market_sources import *
import csv,io,zipfile,collections,itertools
URLS={"pit":"https://data.wprdc.org/dataset/2b3df818-601e-4f06-b150-643557229491/resource/9a1c60bd-f9f7-4aba-aeb7-af8c3aaa44e5/download/assessments.csv","sales":"https://data.wprdc.org/datastore/dump/5bbe6c55-bce6-4edb-9d04-68edeb6bf7b1","mke":"https://data.milwaukee.gov/dataset/562ab824-48a5-42cd-b714-87e205e489ba/resource/0a2c7f31-cd15-4151-8222-09dd57d5f16d/download/mprop.csv","ms":"https://data.milwaukee.gov/dataset/7a8b81f6-d750-4f62-aee8-30ffce1c64ce/resource/f4b2cf5c-8a7d-4299-bc3b-b2d976c80fc5/download/armslengthsales_2026_valid_20261202.csv","st":"https://static.stlouis-mo.gov/open-data/assessor/Parcels-CSV-1997-Current.zip","ss":"https://static.stlouis-mo.gov/open-data/ASSESSOR/sales_history.zip","cle":"https://gis.cuyahogacounty.gov/server/rest/services/CCFO/Parcel_Fabric_Taxparcels/FeatureServer/0","ind":"https://gis.indy.gov/server/rest/services/MapIndy/MapIndyProperty/MapServer/10","mem":"https://scgis.shelbycountytn.gov/serverhigh/rest/services/Parcel/CERTParcel/MapServer/0","roc":"https://maps.cityofrochester.gov/server/rest/services/Open_Data/Tax_Parcels_Open_Data/FeatureServer/0","bal":"https://baltegis.baltimorecity.gov/mapping/rest/services/CityView/RealProperty_OB/FeatureServer/0"}
def read(k):
 url=URLS[k]
 if k in ['st','ss']:
  z=zipfile.ZipFile(io.BytesIO(get(url).content))
  print(k,z.namelist()[-9:])
  name=sorted(n for n in z.namelist() if n.lower().endswith('csv'))[-1]
  fh=z.open(name)
 else:
  stream=rq.get(url,stream=True,timeout=50)
  stream.raise_for_status()
  stream.raw.decode_content=True
  fh=stream.raw
 it=io.TextIOWrapper(fh,encoding='utf-8-sig',errors='replace')
 header=next(it)
 delim=max(',|;\t',key=header.count)
 fields=next(csv.reader([header],delimiter=delim))
 print(k,'fields',','.join(fields))
 rows=list(itertools.islice(csv.reader(it,delimiter=delim),25000))
 print(k,'types',[(f,collections.Counter(r[i] for r in rows if len(r)>i).most_common(10)) for i,f in enumerate(fields) if re.search('USE|STYLE|TYPE|CLASS|UNIT|SALEDATE|SALE_DATE|VALID|SALEDESC|PROP_TYPE|PROPERTYTYPE|NBHD|NEIGH|^PRICE|DESCR|BUILDINGTYPE|MUNICODE|SOLD',f,re.I) and not re.search('ADDRESS|OWNER|HOUSE|STREET|COMMUNITY|BASEMENT',f,re.I)][:12])
def scan(k):
 try:
  if k in ['pit','sales','st','ss','mke','ms']:read(k)
  elif k in URLS:probe(URLS[k])
  elif k=='city':
   for term in ['property','foreclosure']:
    print('CITY',[(z['name'],z['title']) for z in js('https://data.milwaukee.gov/api/3/action/package_search',q=term,rows=60)['result']['results']])
  elif k=='buff':
   print('BUFF',[(r['resource']['id'],r['resource']['name']) for r in js('https://api.us.socrata.com/api/catalog/v1',domains='data.buffalony.gov',q='property',limit=30)['results']])
  elif k=='ny':
   print('NY',js('https://data.ny.gov/resource/7vem-aaz7.json',**{'$select':'roll_year,municipality_name,property_class_description,count(*)','$group':'roll_year,municipality_name,property_class_description','$where':"municipality_name in ('Buffalo','Rochester') and property_class='220'",'$order':'roll_year desc','$limit':4}))
  else:probe(k)
 except Exception as e:print('FAILED',k,str(e)[:200])
with ThreadPoolExecutor(7) as pool:list(pool.map(scan,list(URLS)+['ny','city','buff','Detroit Land Bank sale','Milwaukee city houses for sale','Land Bank for sale properties Cleveland','LRA available St Louis','Pittsburgh Land Bank available','https://gis.indy.gov/server/rest/services/OpenData/OpenData_Boundaries/FeatureServer/3']))
