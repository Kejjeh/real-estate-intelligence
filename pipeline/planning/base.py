from sources import *
import requests, io, csv, zipfile, json, datetime, hashlib, re, time
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
out=Path('atlas-data')
out.mkdir(exist_ok=True)
sources={}
def get(url):
    for attempt in range(2):
        try:
            r=requests.get(url,timeout=110)
            r.raise_for_status()
            sources[url]=hashlib.sha256(r.content).hexdigest()
            return r.content
        except Exception:
            if attempt: raise
            time.sleep(2)
def save(name,x):
    (out/(name+'.json')).write_text(json.dumps(x,allow_nan=False,separators=(',',':')))
n=json.loads(Path('site/national.json').read_text())
keys={p+k:v[1:] for p,g in [('c','counties'),('z','areas')] for k,v in n[g].items()}
fingerprint=hashlib.sha256(json.dumps(keys,sort_keys=True).encode()).hexdigest()
