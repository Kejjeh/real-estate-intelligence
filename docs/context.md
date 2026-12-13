# Housing and remote work across metropolitan areas

[Source run](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49175522260) · [Builder](../pipeline/context.py) · [Checks](../tests/context.cjs)

All 387 metros match all eight source tables. The December 13, 2026 retrieval supplies all 11 indicators in every metro. For New York–Newark–Jersey City, B25103 reports the open-ended code 10001, meaning **$10,000+**. Its tax margin is unavailable. Keep that bound visible and avoid a precise effective tax rate there. The other 386 tax medians have a margin of error.

The context layer uses the U.S. Census Bureau’s [2020–2024 American Community Survey five-year summary files](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/). Estimates describe the full five-year period. Dollar amounts use 2024 purchasing power. The [table-based summary file guide](https://www.census.gov/programs-surveys/acs/data/summary-file.2024.html) explains estimate and margin columns.

The pipeline matches whole metros by five-digit CBSA code from Census summary level 310. Some price indexes use a narrower geographic division. Compare them with care. The ACS layer supports screening for housing stock, rent levels and remote work. It cannot determine a duplex sale price, lease, loan qualification or underwriting signal.

## Field guide

| Field | Census detailed table and calculation | How to read it |
|---|---|---|
| Monthly rent, 1 BR, 2 BR | [B25031](https://api.census.gov/data/2024/acs/acs5/groups/B25031.html) lines 001, 003 and 004 | Median gross rent for cash-paying renter-occupied housing, including applicable tenant utility costs. This differs from current advertised rent and from what an owner receives. |
| Owner value | [B25077](https://api.census.gov/data/2024/acs/acs5/groups/B25077.html) line 001 | Median reported value for owner-occupied homes of all types. Do not treat this as a two-unit transaction price. |
| Annual tax | [B25103](https://api.census.gov/data/2024/acs/acs5/groups/B25103.html) line 001 | Median real estate taxes paid for owner-occupied units. Dividing by median value gives a broad proxy. The two medians describe different distributions. Exemptions and reassessment can change an actual bill. |
| Housing stock | [B25024](https://api.census.gov/data/2024/acs/acs5/groups/B25024.html) lines 001, 004 and 005 | All units, units in two-unit buildings, and units in three- or four-unit buildings. The small-building count sums the last two. Counts describe housing units, including vacant units. Building counts and listing availability are separate questions. |
| Rental vacancy | [B25004](https://api.census.gov/data/2024/acs/acs5/groups/B25004.html) line 002 divided by lines 002 and 003 plus [B25003](https://api.census.gov/data/2024/acs/acs5/groups/B25003.html) line 003 | Available-for-rent units as a percentage of rental stock, including rented but unoccupied and renter-occupied units in the denominator. See the [Census definition](https://www2.census.gov/library/publications/2025/demo/acs-61.pdf#page=23). Keep separate from the more recent Housing Vacancy Survey series. |
| Broadband | [B28002](https://api.census.gov/data/2024/acs/acs5/groups/B28002.html) line 004 divided by 001 | Percent of households with a broadband subscription of any kind. This includes cellular service. Check the connection offered at the address. |
| Work from home | [B08301](https://api.census.gov/data/2024/acs/acs5/groups/B08301.html) line 021 divided by 001 | Percent of workers age 16 and older who worked from home. Hybrid commuting and changes since 2024 limit its interpretation. |

The public file retains Census [90% margins of error](https://www2.census.gov/programs-surveys/acs/tech_docs/accuracy/MultiyearACSAccuracyofData2024.pdf) for median gross rent, two-bedroom gross rent, median value, tax and units in two-unit buildings. Sampling uncertainty is especially important for uncommon building types. The rates and combined stocks are calculated from estimates. No margins are implied for those derived figures. Missing or suppressed source values remain null.

## Reproduction

Run from the repository root with Python 3 and Node. The pipeline uses the standard library, streams the eight public tables and retains SHA-256 fingerprints. It needs no API key. A failed check calls for review of the source vintage, code mapping and affected fields.

```sh
python pipeline/context.py --check
node tests/context.cjs
```

To prepare a new file for review, omit the check flag. Inspect the results and geography changes before promotion. The review workflow can emit compressed public estimates in its run log so the committed file can be checked byte for byte.
