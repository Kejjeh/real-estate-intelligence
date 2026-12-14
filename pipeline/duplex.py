from acquire import get
for src in ('92f7-79yg','hpqg-ihzt'):
    r=get('https://data.buffalony.gov/resource/'+src+'.json',**{'$limit':1}).json()
    print(src,list(r[0]))
for name in ('Complaint_Violation_Notices','Current_Condemnations'):
    url='https://services3.arcgis.com/dty2kHktVXHrqO8i/arcgis/rest/services/'+name+'/FeatureServer'
    for layer in get(url,f='json').json()['layers']:
        data=get(url+'/'+str(layer['id']),f='json').json()
        print(name,layer['id'],data['name'],[f['name'] for f in data['fields']])
