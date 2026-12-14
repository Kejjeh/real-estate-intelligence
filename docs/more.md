# Additional assessor screens

These summaries supplement the detailed acquisition studies. Counts describe coded roll rows or parcel features. They cannot establish legal occupancy, available inventory, rent, condition or market value. The county list comes from the same metropolitan crosswalk used in the [districts study](districts.md). Only the named state contributes to cross-state regions. Sources vary in use definitions and effective dates. Avoid comparing unadjusted assessed amounts across municipalities.

## New York

The [2025 local assessment rolls](https://data.ny.gov/d/7vem-aaz7) supply two- and three-family class records by municipality within Albany, Rensselaer, Saratoga, Schenectady and Schoharie counties for the Albany metro, Madison, Onondaga and Oswego counties for Syracuse, and Herkimer and Oneida counties for Utica. Municipality codes separate similarly named places. Classes [220 and 230](https://www.tax.ny.gov/pdf/publications/orpts/manuals/vol6/rfv_propclasscodes.pdf) identify two- and three-family year-round residences. They exclude apartment and generic mixed-use codes. Count rows and verify the source total against stable ordered pages. Where a total assessed value field is available, report the median of positive values only for localities with at least ten two-family values and at least 90% coverage. Local assessment levels vary. An assessed amount cannot substitute for the next tax bill or a transaction price.

## Ohio

The Ohio [statewide parcel service](https://services2.arcgis.com/MlJ0G8iWUyC7jAmu/ArcGIS/rest/services/OhioStatewidePacels_full_view/FeatureServer/0) provides land use and export date. [Ohio rule 5703-25-10](https://codes.ohio.gov/ohio-administrative-code/rule-5703-25-10) defines codes 520 and 530 for two- and three-family dwellings. The query groups features by code at source for the core counties Lucas, Hamilton, Montgomery and Franklin. Only explicit 520 and 530 prefixes count. Local custom codes are excluded. Missing classes or counties do not establish zero supply. Individual contributors have different export vintages, so no common roll year is assigned. The service omits assessed values.

The state service returned no qualifying Summit records. For Akron, try the [Summit County Fiscal Office SC705 parcel export](https://fiscaloffice.summitoh.net/data-downloads). The local screen requires an explicit parcel identifier and use-code field. Count unique parcels under 520 or 530 and stop on conflicting classifications. No assessed amounts or common roll year are inferred.

## Philadelphia

The [Philadelphia Office of Property Assessment](https://opendataphilly.org/datasets/philadelphia-properties-and-assessment-history/) supplies a potential current snapshot. The script groups explicit residential family, duplex or triplex descriptions by ZIP and excludes ambiguous, mixed, commercial and vacant labels. This is a partial screen. Condo and broad multifamily codes do not establish the unit count. OPA market values are administrative estimates. The query requires a residential prefix and an explicit duplex or triplex suffix. It computes a median across qualifying records per ZIP and unit type at source. The same positive-value coverage rule applies as in New York.

## Kansas City and Richmond

For Kansas City, the [Jackson County, Missouri Ascend table](https://jcgis.jacksongov.org/arcgis/rest/services/ParcelViewer/ParcelsAscendRelate/FeatureServer/2) supplies the number of families on residential records in the Missouri part of the study. Require two or three families, positive residential and zero commercial assessment. Use the site ZIP. Page by property ID and reject conflicting duplicate property records. If identical rows recur, confirm the property count independently with the service before using them. The year is omitted if multiple tax years occur. Counts describe assessor records and cannot verify how many independent dwelling units a building contains.

Richmond uses the [city assessor's September 23, 2026 public property workbook](https://www.rva.gov/assessor-real-estate/data-request). Use the explicit residential primary use codes 160 and 161 for two-family buildings built as such or converted, plus any explicit residential three-family primary use labels. The style field groups duplexes, triplexes and four-unit properties together and cannot distinguish them. Use site ZIPs beginning 232 and the first total assessment field. This is a dated snapshot, with the year referring to the workbook. The download includes other columns, which are discarded without publication. The city may supersede or remove the file. In either location use the positive-value rule above before displaying any median.

## Reproduction

Run `python pipeline/more.py` with Python 3.11 or later and the requests and openpyxl packages. The function `build()` returns public aggregates by CBSA. No owner names, parcel identifiers or street addresses are exported. Unavailable sources and markets below 100 observed two-family records are omitted. Check the run logs for coverage gaps and retain the retrieval date with the release. Blank values indicate missing evidence.
