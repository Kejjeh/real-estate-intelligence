ACS='https://www2.census.gov/programs-surveys/acs/summary_file/{y}/table-based-SF/data/5YRData/acsdt5y{y}-{t}.dat'
FIO='https://home.treasury.gov/system/files/311/Supporting_Underlying_Metrics_and_Disclaimer_for_Analyses_of_US_Homeowners_Insurance_Markets_2018-2022.xlsx'
HPI='https://www.fhfa.gov/hpi/download/annual/hpi_at_county.xlsx'
RUCC='https://www.ers.usda.gov/media/5768/2023-rural-urban-continuum-codes.csv?v=51619'
PRISM='https://services.nacse.org/prism/data/get/us/4km/{v}/{year}'
SHAPE='https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_county_5m.zip'
PLACES='https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_place_national.zip'
TRACT='https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_tracts_national.zip'
POP='https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv'
CBP='https://www2.census.gov/programs-surveys/cbp/datasets/{y}/cbp{yy}co.zip'
PERMIT='https://www2.census.gov/econ/bps/County/co2025a.txt'

if __name__=='__main__':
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
        list(pool.map(inspect,[HPI,RUCC,POP,PERMIT,CBP.format(y=2024,yy=24),ACS.format(y=2024,t='b25103'),ACS.format(y=2024,t='b28002'),'https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/counties/totals/co-est2025-alldata.csv','https://www2.census.gov/programs-surveys/acs/summary_file/2020/data/5YRData/acsdt5y2020-b01003.dat']))