"""Inspect the city's public data schemas before selecting fields."""
import requests
root = 'https://maps.cityofrochester.gov/server/rest/services/Open_Data'
def read(url, **opts):
    r = requests.get(url, params=dict(f='json', **opts),timeout=35)
    r.raise_for_status()
    d=r.json()
    if 'error' in d: raise ValueError(d['error'])
    return d
def fields(path):
    print('SCHEMA',path,[f['name'] for f in read(root+'/'+path)['fields']])
if __name__=='__main__':
    fields('Tax_Parcels_Open_Data/FeatureServer/0')
    services = read(root)['services']
    for s in services:
        if s['type']=='FeatureServer':
            print('LAYER',s['name'])
            if any(w in s['name'].lower() for w in ('violat','occupan','permit','complian','inspec','certificate','vacant')):
                path=s['name'].split('/')[-1]+'/FeatureServer'
                for a in read(root+'/'+path)['layers']:
                    fields(path+'/'+str(a['id']))
