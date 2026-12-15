from base import *
import numpy as np, xarray as xr
from rasterio.io import MemoryFile
lat,lon=np.array(list(keys.values())).T
years=range(1991,2026)
def annual(pair):
    var,y=pair
    url=PRISM.format(v=var,year=y)
    b=get(url)
    z=zipfile.ZipFile(io.BytesIO(b))
    file=next(k for k in z.namelist() if k.lower().endswith('.tif'))
    with MemoryFile(z.read(file)) as mem,mem.open() as ds:
        assert ds.crs.is_geographic
        col,row=(~ds.transform)*(lon,lat)
        vals=ds.read(1,masked=True).astype(float)[row.astype(int),col.astype(int)].filled(np.nan)
        vals=vals*1.8+32 if var=='tmean' else vals/25.4
        assert np.isfinite(vals).mean()>.95
        return np.rint(vals*100)
def model(url,start,end):
    ds=xr.open_zarr(url,consolidated=True,chunks=None,storage_options={'token':'anon'})
    a=ds.tas
    assert a.attrs['units']=='K'
    yi=np.abs(a.lat.values[:,None]-lat).argmin(axis=0)
    xi=np.abs(a.lon.values[:,None]-(lon%360 if a.lon.max()>180 else lon)).argmin(axis=0)
    b=a.sel(time=slice(str(start),str(end))).isel(lat=slice(yi.min(),yi.max()+1),lon=slice(xi.min(),xi.max()+1)).transpose('time','lat','lon')
    assert np.array_equal(b.time.dt.year.values,np.repeat(np.arange(start,end+1),12))
    assert np.array_equal(b.time.dt.month.values,np.tile(np.arange(1,13),end-start+1))
    v=b.values.reshape(-1,12,*b.shape[1:])
    w=b.time.dt.days_in_month.values.reshape(-1,12,1,1)
    av=(v*w).sum(axis=1)/w.sum(axis=1)
    cells,ix=np.unique(np.array([yi,xi]).T,axis=0,return_inverse=True)
    vals=av[:,cells[:,0]-yi.min(),cells[:,1]-xi.min()].T
    assert np.isfinite(vals).all() and 230<vals.min() and vals.max()<330
    coords=np.array([a.lat.values[cells[:,0]],a.lon.values[cells[:,1]]])
    return np.rint(((vals-273.15)*1.8+32)*100).astype(int),ix.flatten(),coords
grid=json.loads(Path('site/climate.json').read_text())
assert grid['fingerprint']==fingerprint
models=[]
idx=[]
def scenarios():
    for name in grid['models']:
        urls=grid['sources'][name]
        past,ix,coords=model(urls['historical'],1981,2014)
        paths=[]
        for s in ['ssp245','ssp585']:
            fut,idx2,coords2=model(urls[s],2015,2099)
            assert np.array_equal(ix,idx2) and np.allclose(coords,coords2)
            paths.append(fut.tolist())
        models.append(dict(name=name,baseline=past.tolist(),scenarios=paths,source=urls))
        idx.append(ix)
        print('CHECK model',name,len(past))
with ThreadPoolExecutor(3) as pool:
    sim=pool.submit(scenarios)
    hist=np.array(list(pool.map(annual,[(v,y) for v in ['tmean','ppt'] for y in years]))).T
    print('CHECK PRISM',hist.shape,np.isfinite(hist).all(axis=1).sum())
    sim.result()
assert len(models)==3
# Shards by first two digits. Keep browser loads proportional to selections.
shards={}
for i,key in enumerate(keys):
    vals=[int(x) if np.isfinite(x) else None for x in hist[i]]
    shards.setdefault(key[:3],{})[key]=[vals[:len(years)],vals[len(years):],[int(ar[i]) for ar in idx]]
for shard,rows in shards.items():save('years-'+shard,rows)
save('models',dict(start=1981,models=models,prismStart=years.start,end=years.stop-1,access=str(datetime.date.today()),sources=sources,fingerprint=fingerprint))
