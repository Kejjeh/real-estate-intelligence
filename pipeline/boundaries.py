"""Convert Vega's US atlas into local SVG state outlines and matching metro points.
Usage: python pipeline/boundaries.py /path/to/us-10m.json
Source: https://github.com/vega/vega-datasets/blob/main/data/us-10m.json
Notice: site/atlas-license.txt. Alaska and Hawaii are repositioned insets.
"""
from math import radians, sin, cos, sqrt, hypot
from pathlib import Path
import json
import sys

dest=Path(__file__).resolve().parents[1]/'site'/'data'
t=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
packed=(dest/'coverage.js').read_text(encoding='utf8').split('window.Coverage.metros=')[1]
rows,keys=packed.split('.map(row=>Object.fromEntries(')
data={'metros':[dict(zip(json.loads(keys.split('.map((key')[0]),row)) for row in json.loads(rows)]}
sx,sy=t['transform']['scale']
tx,ty=t['transform']['translate']
lines=[]
for arc in t['arcs']:
    line=[]
    x=y=0
    for u,v in arc:
        x+=u
        y+=v
        line.append((x*sx+tx,y*sy+ty))
    lines.append(line)
def project(lon,lat,st):
    if st==2:
        return (132+((lon+154+180)%360-180)*3.6,492-(lat-63)*6.6)
    if st==15:
        return (289+(lon+157)*11,515-(lat-20)*12)
    n=(sin(radians(29.5))+sin(radians(45.5)))/2
    c=cos(radians(29.5))**2+2*n*sin(radians(29.5))
    r=lambda a:sqrt(c-2*n*sin(radians(a)))/n
    a=radians(lon+96)*n
    return 477+1125*r(lat)*sin(a),293+1125*(r(lat)*cos(a)-r(37.5))
def ring(indices,st):
    out=[]
    for i in indices:
        a=lines[i] if i>=0 else reversed(lines[~i])
        for u,v in a:
            if st==15 and u < -162: continue
            x,y=project(u,v,st)
            if not out or hypot(x-out[-1][0],y-out[-1][1])>1:
                out.append((x,y))
    if len(out)<3:return ''
    return 'M'+' '.join(f'{x:.1f},{y:.1f}' for x,y in out)+'Z'
paths=[]
for g in t['objects']['states']['geometries']:
    st=int(g['id'])
    if st>56:continue
    polygons=g['arcs'] if g['type']=='MultiPolygon' else [g['arcs']]
    paths.append(''.join(ring(r,st) for p in polygons for r in p))
points={}
for m in data['metros']:
    state=2 if m['n'].endswith('AK') else 15 if m['n'].endswith('HI') else 0
    points[m['id']]=[round(z,1) for z in project(m['lon'],m['lat'],state)]
assert len(points)==len(data['metros']) and all(0<x<960 and 0<y<580 for x,y in points.values())
(dest/'atlas.js').write_text('window.Atlas='+json.dumps(dict(paths=paths,points=points),separators=(',',':'))+';\n',encoding='utf8')
print(len(paths),len(points))



