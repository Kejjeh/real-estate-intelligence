ACS='https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/data/5YRData/acsdt5y{y}-{t}.dat'
FIO='https://home.treasury.gov/system/files/311/Supporting_Underlying_Metrics_and_Disclaimer_for_Analyses_of_US_Homeowners_Insurance_Markets_2018-2022.xlsx'
HPI='https://www.fhfa.gov/hpi/download/annually/hpi_at_bdl_county.xlsx'
RUCC='https://www.ers.usda.gov/data-products/rural-urban-continuum-codes'
PRISM='https://services.nacse.org/prism/data/get/us/4km/{v}/{year}'
SHAPE='https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_5m.zip'
PLACES='https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip'
TRACT='https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_tracts_national.zip'

import requests,re,io,zipfile,openpyxl,concurrent.futures
def inspect(url):
    try:
        r=requests.get(url,timeout=60)
        out=[url,r.status_code,len(r.content),r.url]
        if r.ok:
            if 'xlsx' in url:
                w=openpyxl.load_workbook(io.BytesIO(r.content),read_only=True,data_only=True)
                for sh in w:
                    out.append([sh.title,sh.max_row,str(list(sh.iter_rows(max_row=10,values_only=True)))[:1100]])
            elif r.content.startswith(b'PK'):
                z=zipfile.ZipFile(io.BytesIO(r.content))
                out.append(z.namelist()[:6])
                if 'Gaz' in url:out.append(z.read(z.namelist()[0])[:260])
            elif 'ers.usda' in url:out.append(re.findall('href="([^"]+csv[^"]*)"',r.text,re.I)[:4])
            else:out.append(r.content[:260])
        print('RESULT',out)
    except Exception as e:print('RESULT',url,repr(e)[:220])
with concurrent.futures.ThreadPoolExecutor(4) as pool:
    list(pool.map(inspect,[FIO,HPI,RUCC,PRISM.format(v='tmean',year=2025),SHAPE,PLACES,TRACT,ACS.format(y=2024,t='b19013'),ACS.replace('table-based-SF/','').format(y=2019,t='b01003'),ACS.format(y=2019,t='b01003'),'https://www2.census.gov/programs-surveys/acs/summary_file/2019/data/5YRData/acsdt5y2019-b01003.dat','https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/documentation/Geos20245YR.txt','https://www.ncei.noaa.gov/pub/data/monthly/nclimgrid/']))
