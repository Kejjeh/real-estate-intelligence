"""Check official open-data metadata and schemas. Excludes owner records."""
import requests as rq, re,sys
from bs4 import BeautifulSoup
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin
def get(url,**args):
 r=rq.get(url,params=args,timeout=35)
 r.raise_for_status()
 return r
def js(url,**args):return get(url,**args).json()
def probe(name):
 if name in ['property-assessments','real-estate-sales','mprop','property-sales-data']:
  host='data.milwaukee.gov' if name in ['mprop','property-sales-data'] else 'data.wprdc.org'
  d=js('https://'+host+'/api/3/action/package_show',id=name)['result']
  print(name,d.get('license_title'),[(a['name'],a['url'],a.get('size')) for a in d['resources'][:8]])
 elif name=='ny':
  d=js('https://data.ny.gov/api/views/7vem-aaz7.json')
  print(name,[c['fieldName'] for c in d['columns']])
 elif name in ['189','263','offers','cle']:
  url={'cle':'https://myplace.cuyahogacounty.gov/','offers':'https://city.milwaukee.gov/dcd/city-real-estate/cityhouses/extendedlisting'}.get(name,'https://www.stlouis-mo.gov/data/datasets/distribution.cfm?id='+name)
  soup=BeautifulSoup(get(url).content,'html.parser')
  if name=='offers':
   print(name,[(tr.get_text(" ",strip=True)[:150]) for tr in soup.select("tr")[:14]],soup.get_text(' ',strip=True)[-2400:])
  else:print(name,[(a.get_text(strip=True)[:25],urljoin(url,a['href'])) for a in soup.select('a[href]') if re.search(r'Download|CSV|zip|\.csv|Data File|Bulk',str(a),re.I)][:15])
 elif name.startswith('http') or name=='bal':
  if name=='bal': name=js('https://www.arcgis.com/sharing/rest/content/items/64110b108565433d8da40dd0e422064e',f='json')['url'].split('/FeatureServer')[0]+'/FeatureServer/0'
  d=js(name,f='json')
  print(name,d.get('name'),[a['name'] for a in d.get('fields',[])],d.get('error'),[(a['id'],a['name']) for a in d.get('layers',[])][:25])
 else:
  d=js('https://www.arcgis.com/sharing/rest/search',q=name+' type:"Feature Service"',num=9,f='json')
  print(name,[(a['title'],a['owner'],a.get('url')) for a in d['results']])
def safe(k):
 try:probe(k)
 except Exception as e: print(k,'FAILED',str(e)[:170])
if __name__=='__main__':
 with ThreadPoolExecutor(6) as pool:
  list(pool.map(safe,sys.argv[1:] or ['property-assessments','real-estate-sales','mprop','property-sales-data','ny','189','263','offers','cle','bal','Cuyahoga parcels','Marion County Indiana parcels','Shelby County TN parcels','Rochester NY parcels','Milwaukee parcels','Buffalo NY assessment','Pittsburgh property assessments','https://services2.arcgis.com/VqPd1Ybcc46AvijK/ArcGIS/rest/services/Parcels_Service/FeatureServer/0','https://gis.indy.gov/server/rest/services/OpenData/OpenData_Boundaries/FeatureServer']))
