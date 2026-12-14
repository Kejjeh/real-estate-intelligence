"""Probe the public portal metadata and render one map tile without storing it."""
from urllib.request import urlopen
from urllib.parse import urlencode
import json,math
item='https://www.arcgis.com/sharing/rest/content/items/a2050b09baff493aa4ad7848ba2fac00'
def load(url,**kwargs):
    with urlopen(url+'?'+urlencode(dict(f='json',**kwargs)),timeout=30) as stream:
        return json.load(stream)
data=load(item)
server=data['url']
assert server=='https://tiles.arcgis.com/tiles/KzeiCaQsMoeCfoCq/arcgis/rest/services/Regrid_Nationwide_Parcel_Boundaries_v1/MapServer'
layer=load(server)
print('Service',layer.get('capabilities'),layer.get('minLOD'),layer.get('maxLOD'),layer.get('tileInfo',{}).get('cols'))
lat,lon=40.42978,-79.98475
z=17
x=int((lon+180)/360*2**z)
y=int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)*2**(z-1))
with urlopen(f'{server}/tile/{z}/{y}/{x}',timeout=30) as f:
    body=f.read()
    print('Render',f.status,f.headers.get('Content-Type'),len(body))
    assert body[:4]==b'\x89PNG'
info=load(item+'/data')
print('Popup setup',str(info)[1700:3000])
for direction in ['forward','reverse']:
    r=load(item+'/relatedItems',relationshipType='Service2Data',direction=direction)
    print('Associated sources',[(v.get('type'),v.get('url'),v.get('access')) for v in r.get('relatedItems',[])])
    r=load(item+'/relatedItems',relationshipType='Service2Service',direction=direction)
    print('Associated service',[(v.get('type'),v.get('url'),v.get('access')) for v in r.get('relatedItems',[])])
