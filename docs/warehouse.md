# Geography and source warehouse

The 2026-12-13 screen covers all 387 metropolitan statistical areas in the 50 states and DC on the Census 2025 list. Of these, 196 had at least 250,000 residents. Population chooses the order. The screen makes no claim about affordability, livability, financing eligibility or profitability. The separate investment study still requires local multi-unit prices, rents, costs and verified financing assumptions.

## Public inputs and definitions

| Source | Coverage in this build | How to read it |
|---|---|---|
| [Census Vintage 2025 population](https://www2.census.gov/programs-surveys/popest/tables/2020-2025/metro/totals/cbsa-met-est2025-pop.xlsx) | 2,322 annual observations, July 2020 through July 2025 | Latest estimated residents and cumulative five-year change. Use the July 2020 estimate as the base. Exclude Puerto Rico and micropolitan areas. |
| [Census TIGERweb ACS 2025](https://tigerweb.geo.census.gov/tigerwebmain/Files/acs25/tigerweb_acs25_metro_cbsa_us.html) and [divisions](https://tigerweb.geo.census.gov/tigerwebmain/Files/bas26/tigerweb_bas26_metdiv_2025_acs25_us.html) | 387 G3110 areas, 13 parent-to-division substitutions | Reviewed CBSA codes and geographic centers rounded to five decimals in `pipeline/centroids.csv`. These are map markers. Census names join one-to-one to the population workbook. |
| [FHFA quarterly all-transactions metro HPI](https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv) | 43,870 area-quarters for 410 metro or division series from 2000 Q1 through 2026 Q3, four null levels | This single-family repeat-transactions index includes refinance appraisals. It proxies changes in property values. It cannot establish a median duplex sale price. |
| Census HVS rental vacancy [2005–14](https://www.census.gov/housing/hvs/data/rates/tab4a_msa_05_2014_rvr.xlsx), [2015–25](https://www.census.gov/housing/hvs/data/rates/tab4b_msa_15_25_rvr.xlsx), [2026](https://www.census.gov/housing/hvs/data/rates/tab4_msa_26_rvr.xlsx) | 75 survey markets per quarter. 6,600 slots include 89 blank or nonnumeric estimates, including 75 unreleased Q4 2026 cells | Current figure is the unweighted mean of 2026 Q1–Q3 survey percentages. The original quarterly margins of error stay in the warehouse. Rental vacancy across all structures can differ materially from downtime on a specific duplex. |

Use the actual display dates in `window.Coverage` after a refresh. `asOf` is the import date. It is distinct from each series' last observation and release dates. The build uses revised histories. It does not reconstruct the information set available on a historical purchase date. This screen's 2026 vacancy window differs from the original study's longer averaging window.

### Geographic limits

FHFA matches 373 complete metropolitan geographies by code and name. Another 13 use a single division listed in `DIV` in the builder. The division can omit large parts of the parent metro. Eagle Pass, TX (20580) has no matched FHFA series. These classifications are explicit in every row. Four suppressed HPI levels remain null, including Ithaca in 2022 Q4. Growth uses the actual endpoint quarters.

The HVS series links markets using unique primary city and state labels with explicit spelling corrections. Historical boundaries and survey membership change. The source label is retained and 40 unmatched historical observations stay unlinked. For 312 metros the current vacancy estimate is unavailable. No state or national value is filled in. This release has no constant-boundary county or ZIP crosswalk.

### Browser fields

| Columns | Meaning |
|---|---|
| `id`, `n`, `full`, `lat`, `lon` | Five-digit CBSA string, short label, official metro name and map coordinates |
| `rank`, `pop`, `pop5` | Population rank, residents and cumulative five-year percent change |
| `hid`, `fh`, `quality` | FHFA series ID, area name and geographic match class |
| `hpiYoY`, `hpi5` | One-year percent change and annualized five-year percent change. The latter is 100 × ((latest / level 20 quarters earlier) ^ 0.2 − 1). |
| `vac`, `vacN` | YTD mean vacancy in percent and number of observations. Zero observations always gives a null rate. |

## Rebuild

Run these commands from the repository root using Python 3.11 or newer. Choose a persistent warehouse directory outside the repository to keep revision history.

```sh
python -m pip install -r pipeline/requirements.txt
python pipeline/build.py --root ../metro-warehouse --fetch
python -m unittest discover -s tests -p 'test_warehouse*.py' -v
```

For an offline public rebuild put the five files linked in the population, FHFA and HVS rows above in one directory with their original basenames. Supply the date the files were received.

```sh
python pipeline/build.py --root ../metro-warehouse --input ../downloads --received 2026-12-13
```

The public fetch reads only those five federal files. Geography is pinned and reviewed separately. A changed membership list, changed spreadsheet layout, implausible values, duplicate or skipped periods, declining latest quarter or missing required coverage stops the build. Scripts verify source bytes and stage each revision before replacing the public export. Check the diff before release. An older source is blocked even if the import date is newer. If a refresh fails, fix the upstream URL or schema and rerun with reviewed inputs. Keep the prior deployed file in the meantime. In 2027 add the new HVS annual workbook, update the year checks, and review Vintage 2026 population, TIGER geography, labels and tests together. Annual rollovers require human review.

### Revision layout

- `raw/<sha256>/<basename>` stores immutable original files. Keep write access limited and never publish this directory.
- `revisions/<date>-<fingerprint>/manifest.json` records file URLs, visibility, digests, row counts, missing counts, and hashes of geography and transform code.
- `standardized/*.parquet` within each revision contains typed source tables. `analytic/screen.parquet` and `analytic/history.parquet` contain the latest screen and the joined quarterly observations. `metro.duckdb` includes source tables and views. These local products remain outside Pages.
- `market_history` includes the 386 matched price geographies. Population repeats across quarters in each estimate year. Never sum repeated annual totals. `price_changes` computes year-over-year index changes.
- `site/data/coverage.js` is the public allowlist with federal-file hashes and source dates. Automated runners need durable storage outside the checkout to retain warehouse revisions across runs.

### Optional local series

Append `--private` only to an offline import with authorized copies of [Freddie Mac PMMS](https://www.freddiemac.com/pmms/docs/PMMS_history.csv), [Zillow multifamily ZORI](https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_mfr_sm_month.csv) and the [Redfin Data Center](https://www.redfin.com/news/data-center/downloads/) monthly 2–4-unit metro extract for January 2012 through November 2026. The required basenames are in `acquire` and `PRIVATE`. This option adds `pmms`, `zori`, `sales` and an exploratory `candidate_months` join locally. Never deploy these files, views or raw observations. The December 2026 offline public and private runs produced identical public exports.

The candidate join uses short labels and identical month ends only. Vendor regions may be divisions or use other boundaries. Median prices can move sharply with thin sales or changes in property mix. ZORI covers a broader rental stock. Confirm geographic equivalence, unit mix, release dates and transaction counts before using any matched month in a model. Do not silently backfill the pre-vendor years, treat missing sales as zero, or infer tax, insurance or landlord rules from this screen.

## Refresh and recovery

The **Review data refresh** workflow runs with read-only repository permissions. Pushing a change to the workflow on main tests the public candidate path. A manual run also checks vendor sources. The manual retrain option forces a refit even if FHFA bytes are unchanged.

| UTC schedule | Work |
|---|---|
| Fridays at 14:19 | Check PMMS schema, rate range, duplicate weeks and freshness within 18 days in memory. |
| Monthly on the 22nd at 15:26 | Check PMMS, ZORI within 85 days and Redfin landing-page availability. Rebuild the public sources independently. |
| March, June, September and December on the 7th at 15:39 | Refresh government files, compare SHA-256 digests to the released data, and refit models if the FHFA source differs. |
| April 15 at 15:42 | Repeat the public build and flag annual geography, series, tax, insurance and law reviews. |

Read the job summary and failures in Actions. A vendor check logs the latest observation date and checksum only. Redfin freshness needs manual confirmation from the authorized export. These checks do not revise legacy rents, prices, rates or the 53-market historical analysis. Each public build checks the age of the observed periods independently of download date. A delay beyond two quarters for HPI or HVS, or two calendar years for population, blocks the candidate. The refit uses `--keep-aux --release-guard` to preserve the separately sourced auxiliary studies and apply model checks. The workflow verifies that the model and screen reference identical FHFA bytes.

A successful public job retains just the two candidate scripts and `report.json` for 30 days. The report lists current and prior hashes, row counts and missingness. Runner-local raw files, DuckDB and Parquet are disposable. Use the local build for long-term revision archives. Vendor monitoring is independent and may fail even when an artifact exists. Review both jobs, investigate unexpected changes, and run the full release tests before promoting the two scripts together by reviewed commit. No job in this workflow publishes to Pages, changes repository data or sends reminders outside Actions. For rollback, revert the release commit and run the normal Pages checks.

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.
