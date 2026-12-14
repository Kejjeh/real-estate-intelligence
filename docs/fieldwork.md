# From the screening model to individual properties

[Local prices](https://kejjeh.github.io/real-estate-intelligence/#pricing/14/rental) · [12 listings](https://kejjeh.github.io/real-estate-intelligence/#proof/28/owner) · [Shared shortlist](https://kejjeh.github.io/real-estate-intelligence/#ballot/14/owner) · [Prediction record](https://kejjeh.github.io/real-estate-intelligence/#score/14/owner)

## Three comparisons

1. Cities uses 53 frozen studies with a common three-month window, metro-specific historical reconstructions and modeled insurance.
2. Local prices tests 387 metros with the same operating rules and a variable sales window. This maximizes local coverage at the expense of timing comparability. A national $2,500 premium makes the exercise less reliable in high-risk locations.
3. All 387 metros and Census scenarios still hold the test price constant for an equal-budget comparison. The [Census guide](context.md) explains the survey years, tax cap and sample uncertainty.

The screen models two equal owners and two equivalent units. See [the calculator](../site/finance.js) and [source register](../DATA_SOURCES.md). Price, cash flow and loan eligibility can differ for actual buildings. Signal colors are judgment. They carry no calibrated probability.

## Sale estimates and mortgage values

- Use the nonseasonally adjusted monthly [Redfin Data Center](https://www.redfin.com/news/data-center/downloads/) Multi-Family (2–4 Units) series through November 2026. Match by published geography codes, reusing the 53 reviewed mappings including central divisions. Use the shortest of 3, 12 and 36 months with three observed monthly medians and at least 15 reported sales. The 36-month window may have fewer sales. Weight months equally and round to $1,000. Prices pool 2–4 units and are modeled as a duplex.
- Drop monthly medians below $25,000 as a plausibility rule. Exclude an entire series if the median for the last three months of available observations within September–November is below that threshold. This catches Tyler, Columbia MO, Joplin and Jefferson City. The rule can exclude genuinely low prices. It leaves 160 short, 156 annual and 49 longer estimates. Gaps between observed months are possible.
- For 18 markets without usable sales use 2025 median financed duplex property value. Hilton Head Island, Houma, Lexington Park and Wildwood use a hypothetical price equal to the ACS median owner-occupied home value. No green signal is available on either fallback.
- [HMDA data browser](https://ffiec.cfpb.gov/documentation/api/data-browser/) supplies public modified loan data. Download the national 2025 unit subset, retain originated first-lien site-built purchases, exclude missing, exempt or nonpositive values and join by county to the [district crosswalk](districts.md). Count loans, not unique buildings. No borrower attributes or loan-level records enter the site. Quartiles use inclusive interpolation with a minimum of ten records per group. Coverage is 349 duplex and 365 pooled 2–4 unit medians. Property value is the collateral value used by the lender. It may differ from consideration and omits unfinanced transactions. Some metros have unusual ranges and small samples. A twofold disagreement between available sale and duplex medians forces review.
- Use 90% of October 2026 multifamily ZORI for 374 exact city/state matches. [Data Provided by Zillow Group.](https://www.zillow.com/research/data/) A name match may span different boundaries. The other 13 use ACS two-bedroom gross rent less $150 monthly utilities. Use ACS vacancy and tax/value ratios for all 387. Taxes at the $10,001 top code use $10,000. Apply investment surcharges of 15% tax and 25% premium.
- Of 387 markets, 311 qualify for a color. The others display Review. Green requires a positive gap after cutting rents and avoided rent 10%, adding two vacancy points, raising the premium 25% and increasing repairs by 0.5 points with a $4,000 floor. Amber leads only at baseline and red trails. See the [implementation](../site/research.js). Local taxes, catastrophic insurance, lender and legal checks remain outstanding even on green rows.

## Twelve property checks

The [case register](../site/data/properties.js) links to each sale history and listing description. Six Detroit and six Pittsburgh-area examples were selected for published rents, including a Carnegie property. Seven are closed sales and five use asking prices including one pending listing. Dates differ. Use advertised base rents or prior rents where identified. A combined rent is split equally. A single household leasing both units or an occupied building may prevent the hypothetical move-in. The test assumes the owners take the cheaper unit. Both unit rents count in rental mode.

Compare the original metro signal with a rerun using the subject building’s price and rents. Hold the operating rules, interest rates, metro tax rate and insurance constant. Recalculate common costs and upkeep on purchase price. Among seven closed transactions, the stressed per-owner gap stays positive in five owner-occupancy cases and two rental cases. This measures sensitivity to inputs. Selection bias, atypical transfers and missing leases preclude treating these proportions as success probabilities.

Historical bills or listed annual taxes are provided separately for 11 of the 12 properties. As a sensitivity test, substituting reported taxes produces eight owner and five rental passes in that group. The substitution treats these bills as year-one amounts without an investment surcharge. Verify reassessment, occupancy rights, rent receipts, property condition, contractor estimates, insurance quotes, zoning and financing before relying on any specific case. The interface allows substitution of purchase price, tax, insurance and initial work. The inputs stay in the current view.

## Independent ballots

Lock picks on 2–10 metros, then send the invitation to a different browser profile. The guest returns a plain-text reply code. Paste it to reveal consensus and send the return code back. The browser checks the random round identifier, ordered metro codes, strategy, vote count and allowed values. Anyone with a code can read or modify it. This is an informal voting aid without authentication or live sync. Saved choices use same-origin local storage. Clearing storage loses access to a locked vote. Real duplex links include a public property index. A reload discards all private edits. Draft links include two city IDs and the financing mode, always restarting before the first reveal.

## Forecast protocol

The rolling test predicts [FHFA all-transactions index](https://www.fhfa.gov/data/hpi/datasets) growth over four quarters, beginning two quarters after the feature quarter. Fit an intercept and slope by least squares on annual index growth for the original 53 series. Each Q3 fit starts with same-quarter years in 1990 and uses features through eight quarters before the forecast cutoff. Outcomes end at least two quarters before cutoff. Missing pairs drop out. The 333 additional series never participate in estimation. Eagle Pass has no matched index. This is a revised-data reconstruction, with correlated years, geographic proxies and a modern market selection rule.

The first test spans Q1 endings in 2006–26. Average absolute errors in percentage points are observation-weighted.

| Historical sample | Cases | Regression | Repeat latest growth | Fixed 3% |
| --- | ---: | ---: | ---: | ---: |
| Original markets | 1,113 | 4.484 | 5.140 | 5.178 |
| Outside training geography | 6,993 | 4.138 | 4.656 | 4.778 |

Each eligible new quarter issues a forecast for a future four-quarter interval. The first 386 forecasts cover 2027 Q1 to 2028 Q1. Future updates retain each issued forecast, source digest and first paired observation, including the outcome digest and match date. Incomplete labels stay pending. Later revisions may change the replay. A weekly [workflow](../.github/workflows/forecast.yml) stages and tests the two public FHFA outputs. Scheduled and manual runs record them, followed by the Pages tests. Push runs exercise data retrieval without writing. Backdated issues are skipped. A stale index or failed checks stop publication. [Tests](../tests/score.py) exercise time cutoffs and simulated maturity, independently of the public data.

The [106 investment calls](../site/data/calls.js) retain the 13 December 2026 signals, gaps, stress gaps and original commit. Their separate horizon ends 13 December 2036. Require a reviewed reconstruction of realized rent, mortgage, costs, sale and matched total-return fund ledgers before entering a result keyed by CBSA and strategy index. Do not infer investment wins from home-price growth alone. Publish supporting evidence with the result. Missing outcomes stay pending.

## Rebuild and review

Run python pipeline/lending.py 2025 for the public aggregates. Run python pipeline/benchmarks.py PATH with a private directory containing the approved 2012–26 Redfin and Zillow extracts described in the [warehouse guide](warehouse.md). Only derived scenario inputs are committed. Annual HMDA vintage changes require review and a simultaneous benchmark rebuild. Run python pipeline/score.py with an optional local FHFA CSV, then python tests/score.py and node tests/release.cjs.

HMDA candidates run quarterly in April, July and October. The [review workflow](../.github/workflows/refresh.yml) covers vendor freshness checks, federal source rebuilds and model candidates. These remain separate from the weekly FHFA forecast refresh. Updating vendor terms, annual inputs or legal assumptions requires review. Freshness thresholds are monitoring judgments and use the device date.
