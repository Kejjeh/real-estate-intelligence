# Detroit neighborhood evidence

[Explore the map](https://kejjeh.github.io/real-estate-intelligence/#areas/14/owner) · [Source run](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49169905193) · [Script](../pipeline/neighborhoods.py)

The Detroit pilot asks where the assessor identifies two-unit stock, how much observed transfers vary within neighborhoods and which rents would be necessary for a hypothetical purchase. The global strategy switch selects owner occupancy or pure rental. This supplemental study appears under the [national parcel explorer](parcels.md) when the selected metro is Detroit. The neighborhood sample covers Detroit city only. The national rankings do not use these observations.

## What the data show

The December 13, 2026 retrieval contains 16,876 parcels coded TWO FAMILY and 876 coded DUPLEX. Of these 17,752 parcels, 15,835 report a single building. Codes and building counts cannot establish the number of legal, occupied or habitable units. Keep HALF DUPLEX, INCOME BUNGALOW, THREE FAMILY and FOUR FAMILY out of the main two-unit profile. The comparison table separately describes three- and four-family parcels.

A total of 4,150 two-unit records carry a last transfer from calendar years 2023–25. Only 1,878 cleared the price range. The median among those records is $84,000 with the middle half between $40,000 and $150,000. Across the entire two-unit roll, 15,883 usable construction years put the median at 1924. The latest parcel modification recorded for this group is May 26, 2026. That field records changes to parcels and cannot establish how recently every field was refreshed.

| City neighborhood | Two-unit records | Eligible transfers | Lower quartile | Median | Upper quartile |
|---|---:|---:|---:|---:|---:|
| Dexter-Linwood | 1,141 | 158 | $28,900 | $64,000 | $134,400 |
| Midwest | 1,086 | 118 | $22,500 | $43,000 | $79,900 |
| Oakman Blvd Community | 878 | 111 | $55,500 | $85,000 | $125,000 |
| Bagley | 557 | 92 | $129,000 | $178,500 | $242,500 |

The examples illustrate dispersion. A repair budget can exceed the difference between two neighborhood medians. Buyers need verified sales, unit condition, code status, parcel tax estimates, binding insurance quotes and actual leases before underwriting a property. Treat the price range as descriptive. This study cannot order neighborhoods by expected return, safety or desirability.

## Sources and permissions

- [City of Detroit Office of the Assessor parcel file](https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/parcel_file_current/FeatureServer/0) and [field descriptions](https://baseunits.detroitmi.gov/base-unit/parcel). The current roll is mutable. The original release date for each row is unavailable.
- [City of Detroit neighborhood polygons](https://services2.arcgis.com/qvkbeam7Wirps6zC/arcgis/rest/services/Current_City_of_Detroit_Neighborhoods/FeatureServer/0) from the same retrieval date. The city identifies neighborhoods. Shapes provide context only. They are generalized at 32 projected meters in Web Mercator and rounded for a diagram, so small gaps and overlaps can occur.
- The [city's public information guidance](https://detroitmi.gov/departments/law-department/submit-foia-request) describes its open data as public domain. The [Detroit portal](https://data.detroitmi.gov/) is the official source. These are independently transformed aggregate statistics and simplified outlines with attribution. No agency endorsement is implied. Recheck access and usage terms before changing sources.
- The [metro finance assumptions](finance.md) and [data register](../DATA_SOURCES.md) govern the rent calculation. The Detroit city roll and the metropolitan figures use different property classes, dates, selection rules and geographic boundaries.

## Reproducible selection and reliability

Request public attributes over the ArcGIS REST API without names, contact details, addresses, parcel identifiers, deeds or parcel coordinates. A temporary service object number is used only in memory for duplicate checks. Verify field names, allowed stock codes, total counts before and after paging, distinct service rows and valid neighborhood joins. A service row is a parcel record. More than one parcel can be transferred in a common transaction.

- City totals use every matching record. Neighborhoods require at least 25 matching records each. The 96 displayed areas account for 17,079 records. Each mapped exactly after stripping punctuation, whitespace and capitalization into one of 205 city outlines. The remaining 673 parcels have smaller or unreported areas. No demographic variables enter the analysis.
- The last sale field is a single current-roll observation. A more recent transfer can overwrite an earlier one. The panel loses resales, changed parcel definitions and old records that disappeared. It cannot measure total sales volume or historical appreciation. Restrict dates to 2023-01-01 through 2025-12-31. Keep nominal prices from $10,000 through $2,000,000, inclusive. These judgment thresholds filter very small and extreme transfers while potentially removing legitimate deals. Transactions can still include distressed, related-party and bundled sales.
- Publish inclusive 25th, 50th and 75th percentiles for at least 15 retained transfers, rounded to $100. Only 33 neighborhoods qualify. Other price cells stay blank. Parcel observations use the latest published neighborhood labels regardless of transfer date.
- Physical medians require at least 10 usable observations each. Keep reported years built from 1700 to 2026, total floor areas 200 to 20,000 square feet, and current assessments $1 to $3,000,000. Round to a year, ten square feet and $100 respectively. Each count is available in the CSV. Assessed value, taxable value and transaction price differ.
- The calculator begins at the selected historical median when reportable. Otherwise it labels and uses the Detroit metro price estimate. It solves the local financial engine for rent at parity, holding a $25,000 building repair allowance and metro tax, vacancy and insurance assumptions unless edited. Only the price, repairs, tax and premium fields can be replaced here. Rent is a modeled requirement, never an observed local rent.

## Rebuild and review

Run from the repository root with Python 3.11+ and Node 24. The public source can change between runs. The report and regression tests deliberately check this reviewed snapshot. Review counts, sample screens, source terms, dates and join accuracy before accepting a different release.

```sh
python pipeline/neighborhoods.py
node tests/areas.cjs
```

The [review workflow](../.github/workflows/areas.yml) also supports manual runs. The script emits only summary values and simplified city shapes to the data artifact. No candidate is automatically promoted. Start a new review if the release schema, coverage or source categories change. UI testing with jsdom is available via the TEST_UI environment variable.
