# Phase 0 · Reproducing the December 2026 benchmark

The original Home buying analysis remains a fixed reference. Its 53 metros use 2025 population ranks, including Buffalo, Rochester and Albany beyond the top 50. The 750,000-person and rent-data screen is a broad judgment about remote-work feasibility. It measured neither neighborhood safety nor internet service. A separate [warehouse](warehouse.md) covers more markets. An unmodeled city carries no inferred investment result.

## Findings

The prior file contained **simulated** histories. All 1,696 primary and 1,696 alternate-anchor ten-year outcomes reproduce to the cent. The initial reconciliation of loan, cash-flow and investment ledgers had a largest absolute difference below $0.000001. The 106 baseline forward results reproduce the prior dollar-rounded base and stress gaps, signal and ranking, together with all 318 scenario crossing years. The private forward check uses the original inputs at their supplied precision. Public estimates using rounded inputs can differ. Nine owner-occupied markets were green, 12 amber and 32 red. For pure rentals the counts were 7, 10 and 36.

The original investor break-even solver searched a benchmark rate starting at zero and then added a 0.75 percentage point spread. It missed four low but positive **note-rate** solutions. Solving the actual note rate from zero gives Washington 0.697%, San Diego 0.483%, Seattle 0.267% and Salt Lake City 0.044% with the original inputs. These are mathematical thresholds, far below the snapshot quote. All 106 break-even rents agree to the cent. The original rate thresholds agree to 0.0001 percentage points when applying the old floor.

Each strategy has 53 × 16 = 848 completed ten-year tests. The table pools metro and vintage outcomes with equal weight. Medians are nominal dollars at sale per owner. The number in parentheses is the count of cases that changed winner against the first row. Ten-year gaps retain guard digits for computing medians. For example the Riverside pure-rental median rounds to $11,831. Averaging the two cent-rounded export values first would give $11,832.

| Single change | Live in one, wins | Median gap | Rent both, wins | Median gap |
|---|---:|---:|---:|---:|
| Baseline | 583 (0) | +$32,875 | 511 (0) | +$18,434 |
| Anchor entry to current estimate and FHFA | 550 (63) | +$25,416 | 479 (74) | +$7,727 |
| Keep original note | 590 (17) | +$34,734 | 500 (11) | +$16,870 |
| Use 75% of area rent for both sides | 474 (109) | +$8,631 | 392 (119) | −$5,173 |
| Add $25,000 up front per property, no resale uplift | 454 (129) | +$5,118 | 362 (149) | −$10,570 |

Rental outcomes are especially sensitive to rent quality and deferred work. A rate drop can trigger a late refinance with fees exceeding the remaining payment savings. There is no future-rate foresight in that rule. Two adjacent ten-year windows share nine years. The same market shocks and benchmark returns affect many cities. Win rates describe simulations and cannot be interpreted as independent trials or calibrated probabilities.

## What was checked

| Comparison | Number | Interpretation |
|---|---:|---|
| Population at the supplied rank, recent vacancy average | 106 | Population uses July 2025. Recent vacancy spans 2024 to Q3 2026. |
| Annual HPI and vacancy | 2,862 | Includes early vacancy substitutions and partial 2026. |
| Monthly rate endpoints and final yearly quotes | 351 | Last available weekly survey of each month through December 10, 2026. |
| Sales medians, latest monthly medians and sales volumes | 2,385 | 795 market and year combinations. The volume check follows the supplied convention for unreported counts. |
| Reconstructed entry prices | 636 | Before 2012 each market uses a later anchor. |
| Direct rent index levels | 634 | Before applying the discount for older stock. |
| Rent reconstructions, tax lookups and premium calculations | 903 | Optional check against the supplied auxiliary tables. It verifies transformations. Independent transcription accuracy remains open. |

The eight downloaded files support 6,974 checks. Including the auxiliary tables gives 7,877. The [annual total return table](https://www.slickcharts.com/sp500/returns) agreed for 2000–25. The [December 10 PMMS](https://www.freddiemac.com/pmms/pmms_archives) quote was 7.23%. See the [source register](../DATA_SOURCES.md) for premium rules and dates. None of these checks establishes historical loan eligibility. The original geographic substitutions, FHA conventions, manual tax and insurance proxies, law flags and price-to-rent matching still require judgment.

## Reproduction

Run from the repository root with Node.js. The first command needs only public files. Subsequent commands require authorized local copies held outside the checkout.

```sh
node tests/audit.cjs
node tests/audit.cjs /private/Home-buying.html
node legacy/build.cjs /private/Home-buying.html --check
node legacy/check_forward.cjs /private/Home-buying.html
python legacy/verify_sources.py /private/Home-buying.html /private/sources --auxiliary /private/auxdata.json
```

The Python cross-check uses pandas 2.2+ and openpyxl. Omit the auxiliary flag to independently check only the downloaded files. Supply a dedicated directory containing the historical extracts below. Revised extracts may lead to differences.

- `cbsa-met-est2025-pop.xlsx`
- `hpi_at_metro.csv`
- `Metro_zori_uc_mfr_sm_month.csv`
- `PMMS_history.csv`
- `redfin_property_types_monthly_all_metros_multi_family_2_4_units_key_metrics_2012_Jan_to_2026_Nov.csv`
- `tab4_msa_26_rvr.xlsx`, `tab4a_msa_05_2014_rvr.xlsx`, `tab4b_msa_15_25_rvr.xlsx`

The importer extracts a single JSON value, validates its structure and matches its SHA-256 digest before publishing derived history. It never interprets supplied HTML or JavaScript. The browser ledger accepts that exact dataset on secure origins and retains it only in memory. The Node build without `--check` rewrites `site/data/history.js`. A different input revision requires a new audit, digest, fixture and version. The tests compare frozen checksums of outcome tuples from the prior standalone model. Re-running the historical source checks without the local copies is not possible.

## History definition and extensions

Buy in December, first cash flow in January. For a ten-year hold, sales end in December 2010–25. Purchases from 2016–25 lack a ten-year result. The partial 2026 snapshot is a decision scenario. Tests for 1–25 years reuse the same monthly engine and include exactly 26 minus the hold length completed starts per metro and strategy. The resulting 34,450 outcomes include extensions beyond the original ten-year study. Holds longer than ten years continue the simplified mortgage insurance rules and remain exploratory.

For each independent purchase the renter invests the down payment and acquisition cash. Both sides earn the same returns on invested balances. At each month-end the side with the lower cost invests the difference. Compare sale proceeds after 6% selling costs and debt payoff plus the owner fund less the renter fund. Split by two. Winning requires a strictly positive difference. When both units are rented, equivalent outside housing cancels. Only tenancy receipts face vacancy. A property drawdown compares each year-end value with the previous peak including purchase. No intrayear peak is inferred.

The [source and assumptions register](../DATA_SOURCES.md) specifies the benchmark. Broad HPI exit paths, revised backcasts, current tax rates carried into the past and future-dated anchors create hindsight bias. The exercise cannot establish what an investor could have found, financed or predicted at the time. A genuine out-of-sample test requires date-stamped source vintages, financing limits and independent property records.


[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.
