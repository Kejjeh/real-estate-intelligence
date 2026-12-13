# Counties and census tracts

[Open Detroit](https://kejjeh.github.io/real-estate-intelligence/#districts/14/owner) · [Rebuild script](../pipeline/districts.py) · [Source run](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49175712701)

## Scope

All 387 metros, including the 53 detailed investment markets, have a distribution of two-bedroom gross rents across census tracts. The December 2026 build covers 1,186 counties and county equivalents. Their 121,332,512 housing units reconcile with the independently retrieved metro totals, including separate checks for units in duplexes and in buildings with two to four units. Changing the occupancy strategy cannot change the survey sample. The investment model keeps its own historical and current rent assumptions.

## Sources and calculations

- Use the Census Bureau’s [July 2023 delineations, List 1](https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2023/delineation-files/list1_2023.xlsx) to join five-digit state and county identifiers to CBSA codes. The leading five digits of each tract’s 11-digit identifier give its county. Every county belongs to exactly one included metro. The list includes independent cities and planning regions where applicable.
- Use [2020–24 ACS table B25031](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b25031.dat) for median monthly gross rent of one-bedroom and two-bedroom renter units paying cash rent, cells 003 and 004. Gross rent includes contract rent and applicable utilities and fuels. Dollar amounts are in 2024 dollars. Listings today can differ by age, quality, unit type, concessions and lease terms.
- Use [ACS table B25024](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b25024.dat) for total housing units, units in two-unit buildings and units in three- or four-unit buildings, cells 001, 004 and 005. Compute the small-building share using the latter two divided by all units. These are housing units, including vacancies. The survey cannot establish legal use, parcels for sale or the price of a duplex.
- Use [90% margins of error](https://www2.census.gov/programs-surveys/acs/tech_docs/accuracy/ACS_Accuracy_of_Data_2024.pdf) from corresponding M columns. Missing or special negative codes are unavailable. Show reported county estimates and available margins as published. Ignore a tract when the two-bedroom estimate is missing or nonpositive, the margin is missing, or the margin exceeds 30% of that estimate. This threshold is an analyst judgment.

## Interpreting the distribution

41,639 of 70,440 tracts satisfy the display rule. For each county and metro, sort eligible two-bedroom tract medians and report inclusive, linearly interpolated 25th, 50th and 75th percentiles rounded to whole dollars. Every retained tract receives one vote, regardless of renter population. A minimum of five tracts is required. All 387 metros qualify. Of the 1,186 counties, 307 have too few qualifying tracts for a range. Five have no reported county two-bedroom median. Per-county selections show the number retained. Missing values remain blank or marked with a dash.

For example, Detroit has 663 qualifying tracts among 1,356. The middle half of their medians lies between $1,077 and $1,458 per month. The midpoint is $1,249. The separately tabulated metro household median is $1,254. The two figures differ because their populations and weights differ. The tract band describes dispersion across the included tracts. It is neither a confidence interval nor the distribution of individual leases.

The default county has the largest number of housing units. There is no neighborhood desirability score. Selection can favor areas with larger renter samples. Do not use a county or tract statistic as a substitute for verified leases, current property taxes or an insurance quote. The [Detroit assessor study](areas.md) remains separate.

## Verification

Run from the repository root with Python 3.11+ and openpyxl 3.1.5.

```sh
python pipeline/districts.py
node tests/districts.cjs
```

The data file stores source SHA-256 digests. The test compares both table digests with those of the national context layer, verifies county uniqueness and exact stock totals for every CBSA, checks the number of eligible tracts and tests spreadsheet column consistency. With jsdom installed, set the environment variable TEST_UI to 1 for all 387 interactive views. A source revision requires independent review before updating these assertions.

