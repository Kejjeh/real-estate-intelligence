from acquire import get
for src,cols in [('92f7-79yg','sbl,address,compdttm,resultdttm,result'),('hpqg-ihzt','sbl,address,licstatus'),('ivrf-k9vm','sbl,address,status')]:
    args={'$select':cols,'$where':"upper(address) like '41 DUNLOP%' OR upper(address) like '129 ROMA%' OR upper(address) like '77 CLARENCE%'"}
    data=get('https://data.buffalony.gov/resource/'+src+'.json',**args).json()
    print(src,len(data))
    for r in data[:5]:print('ADDRESS',r)
