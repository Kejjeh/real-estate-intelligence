"""Check open rent, parcel and mobility data before building the local cost study."""
import requests,io,openpyxl,concurrent.futures as cf
def check(url):
 try:
  r=requests.get(url,timeout=65);r.raise_for_status()
  if url.endswith('.xlsx'):
   b=openpyxl.load_workbook(io.BytesIO(r.content),read_only=True,data_only=True)
   print('HUD',b.sheetnames, list(b.active.values)[:2][:2].__str__()[:950])
  elif 'milwaukee.gov' in url: print('MKE',[(v['format'],v['url']) for v in r.json()['result']['resources']][:6])
  elif 'arcgis' in url:
   d=r.json()
   print(url,[(a['name'],a['type']) for a in d.get('fields',[])][:65],d.get('error'))
 except Exception as e:print('FAIL',str(e)[:180])
with cf.ThreadPoolExecutor(5) as pool:list(pool.map(check,['https://www.huduser.gov/portal/datasets/fmr/fmr2027/FY27_safmrs.xlsx','https://data.milwaukee.gov/api/3/action/package_show?id=parcel-outlines','https://services2.arcgis.com/s1wgJQKbKJihhhaT/arcgis/rest/services/Milwaukee_County_Parcels_Property_Information_view/FeatureServer/0?f=json','https://services2.arcgis.com/saWmpKJIUAjyyNVc/arcgis/rest/services/SCLB/FeatureServer/0?f=json']))
