# Property analyzer

## Scope

This desk estimates the maximum offer for a building given the selected metro, occupancy strategy, entered lease terms and hurdle rates. It can also estimate a sale value and typical per-unit rent from voluntarily supplied transaction records. The starting price and rent represent metro assumptions. No individual listing is implied.

The desk makes no outbound requests. It does not scrape or contact a listing URL. Reference links open only on a deliberate click and include no user-supplied fields. The assessor, recorder and assessment-roll links for Detroit, Shelby County, Allegheny County, Monroe County NY, Cuyahoga County, Philadelphia, Indianapolis, Hamilton County OH and Albany County NY cover the indicated jurisdictions only. A live property feed, national assessor integration, automated legal classification and automated lease verification remain unavailable.

## Local workflow

1. Choose the city and occupancy strategy. Enter an ID or address and verified property details, or download the CSV header and import a file.
2. In the live-in case the first unit is occupied by the owners. Enter its equivalent rent first, then the rents collected from other units. In the rental case all units generate rent. The common engine uses their arithmetic mean times the leased count because all share the same growth and vacancy schedule.
3. Replace seed expenses with actual building quotes. The property desk consumes final insurance dollars and final tax rates. Its defaults already include any investor adjustments. Confirm utility responsibility and the rental agreement. Text notes are for your records and do not change the calculation.
4. Set the minimum terminal wealth advantage, first-year monthly savings or cash flow and annual discount hurdle. Negative flow targets allow an intentional subsidy. Choose whether both scenarios must pass.
5. Save a snapshot if desired. Saved watchlist comparisons retain assumptions and key outputs as of the save date. Reopen in the same city and strategy to recalculate. For privacy, use local IDs, avoid private links, and avoid shared browser profiles.

## CSV contract

Use a UTF-8, comma-delimited file up to 4 MB, with one header and at most 10,000 observations. Quote fields containing commas, line breaks or quotes, doubling embedded quotation marks. Keep ZIPs as five-character text. Column order can vary. Additional or duplicate headers are rejected.

| Column | Meaning |
| --- | --- |
| kind | subject, sale or rent. At most one subject per file |
| address | Local ID or street address. Use a consistent ID across transactions |
| zip | Five-digit ZIP code |
| units | Total dwellings, integer 1–4 |
| sqft, beds, baths | Typical unit area in square feet, bedroom and bathroom counts. Do not enter building totals |
| price | Subject asking price or closed building sale in dollars |
| rent | Monthly dollars for a signed lease or optional common rent assumption for the subject |
| date, source | Required for comparables. ISO date YYYY-MM-DD and short source identifier |
| condition | Optional poor, fair, good or updated |
| year | Optional year of construction |
| lat, lon | Optional pair of decimal degree coordinates. Required to use the radius filter |
| url | Optional subject listing reference. Only HTTPS without credentials. Query parameters and fragments are dropped on save |
| rent1, rent2, rent3, rent4 | Subject unit-specific monthly dollars overriding common rent |
| tax, insurance, utilities, reno | Subject annual percentage of price, annual coverage dollars, monthly utilities dollars and initial work dollars |
| rate, down | Subject note rate and down payment in percentage points |

Rows with missing mandatory evidence or invalid fields trigger a row-level warning. Missing subject assumptions inherit city defaults. An imported subject starts a new local deal. Files containing only comparable evidence keep the current subject. Each import replaces the in-memory comparable set for this market and strategy. Reloading clears all imported evidence.

## Comparable model

The nearest-neighbor calculation is descriptive. The investigator chooses verified closed building sales and signed leases. Asking prices and unverified ads should not be substituted. No external source or accuracy validation of private files is implied.

* Filter by kind, exact unit count, observation date through the selected cutoff, lookback window, area and bed-count tolerance. Exclude the target ID, and use the most recent eligible observation per normalized alphanumeric ID and ZIP.
* Geography defaults to an identical ZIP. A positive radius replaces ZIP matching with great-circle distance using supplied coordinate pairs. No geocoding occurs.
* The score is a Euclidean distance in seven dimensions. They are the log ratio of per-unit area divided by 0.20, bedroom difference, 1.5 times bath difference, construction-year gap divided by 30 capped at 2, condition mismatch indicator, elapsed fraction of the lookback and fraction of the selected radius. The last term is zero in ZIP-only mode. Missing year or condition on either side contributes 0.5 in that dimension.
* For each market type, take up to the selected K and weight raw observed values by 1 / (1 + distance). With fewer than three matches, withhold the estimate. Estimates at K = 3, 5 and 10 require at least that many matches. Distance and sample-size settings are judgment and have not been tuned on held-out property-level data.
* No automated price adjustment for renovations, condition, time, concessions or property rights. An estimate is not an appraisal. It does not overwrite the asking price, rent roll or reserve assumptions.

The local error check uses up to the twenty most recent distinct eligible comparison IDs per type. For each test case, repeat the distance matching against the file using its own physical characteristics and a cutoff one calendar day earlier. The test property's ID is excluded. Compare K of 3, 5 and 10 on the same set of cases with at least ten qualifying earlier observations. Display mean absolute error in dollars only when five or more cases can be evaluated. This is a local diagnostic, conditional on the selected pool. It does not tune K or validate generalization to another region. Observations can share prior transactions.

## Underwriting interpretation

The shared finance engine evaluates the asking price and solves for the highest price meeting all specified targets in its search range. When both base and stress must pass, the smaller of the two ceilings binds, provided both have solutions. Owner-occupied savings include avoided rent. The IRR and discount hurdle use the same owner cash flows as the Landlord tab. Eligibility, FHA rent tests, cash availability and lender constraints require independent verification.

The stress case reduces both leased and equivalent rents 10%, adds three percentage points of vacancy up to 100%, lowers appreciation two percentage points, and raises initial work and annual insurance 25%. The separate renovation ceiling solves for the initial work budget at the asking price meeting the terminal base-case gap. This uses the linear effect of upfront dollars in the pretax engine without changing resale value. It ignores the NPV and first-year spending limits. Reserve need tracks peak cumulative shortfall versus renting before sale. Neither scenario carries a statistical probability.

## Storage and testing

Only explicitly saved snapshots are written to the browser's localStorage under the key `rei:underwriting:v1`. Anyone using the same browser profile and scripts on the same origin can read them. Saved data is not encrypted. No local inputs are encoded in links, exports, telemetry or the public repository. Remove saved rows individually or clear site storage to erase them.

Run `node tests/property.cjs`. Set TEST_UI=1 with jsdom installed for extra interaction checks. Test-only synthetic records exercise dates, quoted CSV, duplicate handling, ZIP and distance restrictions, exclusion of subject and future records, estimates and controls. They do not populate the website.

