"""Generate static point estimates. No remote calls from the comparison view."""
import numpy as np, pandas as pd, xarray as xr, requests, json, hashlib, io, zipfile, datetime
from rasterio.io import MemoryFile
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
data=json.loads(Path('site/national.json').read_text())
places={prefix+k:v[1:] for prefix,group in [('c','counties'),('z','areas')] for k,v in data[group].items()}
lat,lon=np.array(list(places.values())).T
fingerprint=hashlib.sha256(json.dumps(places,sort_keys=True).encode()).hexdigest()
cache=Path('grid-cache/climate.json')
if cache.exists() and json.loads(cache.read_text())['fingerprint']==fingerprint:
    Path('site/climate.json').write_bytes(cache.read_bytes())
    print('Reused validated point grid')
    quit()
sources={}
def prism(pair):
    var,i=pair
    month=f'{i:02d}' if i else ''
    url=f'https://data.prism.oregonstate.edu/normals/us/4km/{var}/monthly/prism_{var}_us_25m_2020{month}_avg_30y.zip'
    for attempt in range(3):
        try:
            r=requests.get(url,timeout=60)
            r.raise_for_status()
            z=zipfile.ZipFile(io.BytesIO(r.content))
            name=next(x for x in z.namelist() if x.lower().endswith('.tif'))
            with MemoryFile(z.read(name)) as mem,mem.open() as ds:
                assert ds.crs.is_geographic
                col,row=(~ds.transform)*(lon,lat)
                a=ds.read(1,masked=True).astype(float)[row.astype(int),col.astype(int)].filled(np.nan)
                a=a*1.8+32 if var=='tmean' else a/25.4
                assert np.isfinite(a).mean()>.95
                sources[url]=hashlib.sha256(r.content).hexdigest()
                return a
        except Exception as e:
            if attempt==2: print('PRISM gap',url,repr(e))
    return np.full(len(lat),np.nan)
with ThreadPoolExecutor(3) as pool:
    normal=np.array(list(pool.map(prism,[(v,i) for i in range(13) for v in ['tmean','ppt']]))).T
print('PRISM full series',np.isfinite(normal).all(axis=1).sum())
catalog='https://storage.googleapis.com/cmip6/pangeo-cmip6.csv'
models={}
def climatology(url,windows):
    print('Reading',url)
    ds=xr.open_zarr(url,consolidated=True,chunks=None,storage_options={'token':'anon'})
    a=ds.tas
    assert a.attrs['units']=='K'
    yi=np.abs(a.lat.values[:,None]-lat).argmin(axis=0)
    xi=np.abs(a.lon.values[:,None]-(lon%360 if a.lon.max()>180 else lon)).argmin(axis=0)
    result=[]
    for start,end in windows:
        b=a.sel(time=slice(str(start),str(end))).isel(lat=slice(yi.min(),yi.max()+1),lon=slice(xi.min(),xi.max()+1)).transpose('time','lat','lon')
        assert len(b.time)==12*(end-start+1)
        val=np.average(b.values,weights=b.time.dt.days_in_month.values,axis=0)
        points=val[yi-yi.min(),xi-xi.min()]
        assert np.isfinite(points).all() and 230<points.min() and points.max()<330
        result.append(points)
    return np.array(result)
scenarios=['historical','ssp245','ssp585']
r=requests.get(catalog,timeout=120)
r.raise_for_status()
sources[catalog]=hashlib.sha256(r.content).hexdigest()
df=pd.read_csv(io.BytesIO(r.content),low_memory=False)
df=df[(df.table_id=='Amon')&(df.variable_id=='tas')&(df.member_id=='r1i1p1f1')&df.experiment_id.isin(scenarios)]
for model in ['GFDL-ESM4','MRI-ESM2-0','MPI-ESM1-2-HR','CanESM5','IPSL-CM6A-LR','MIROC6','BCC-CSM2-MR']:
    if len(models)==3: break
    for grid,group in df[df.source_id==model].groupby('grid_label'):
        urls=dict(zip(group.experiment_id,group.zstore))
        if not all(k in urls for k in scenarios): continue
        try:
            base=climatology(urls['historical'],[(1985,2014)])
            future=np.vstack([climatology(urls[s],[(2041,2060),(2071,2090)]) for s in scenarios[1:]])
            models[model]=((future-base)*1.8).T
            sources[model]=urls
            print('Model complete',model)
            break
        except Exception as e: print('Model gap',model,repr(e)[:350])
print('Final models',list(models))
assert len(models)>=1 and np.isfinite(normal[:,0]).mean()>.95
all_values=np.column_stack([normal,*models.values()])
values={k:[round(float(x),1) if np.isfinite(x) else None for x in row] for k,row in zip(places,all_values)}
out=json.dumps(dict(fingerprint=fingerprint,date=str(datetime.date.today()),models=list(models),sources=sources,values=values),allow_nan=False,separators=(',',':'))
Path('site/climate.json').write_text(out)
if len(models)==3 and len(sources)==30:
    cache.parent.mkdir(exist_ok=True)
    cache.write_text(out)
