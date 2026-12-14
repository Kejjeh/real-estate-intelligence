# Independent check of the ten-year underwriting calculation

Run `node tests/independent.cjs` from the project root. The test reads 53 benchmark input rows and reconstructs both strategies and their Deal Room stress cases without calling application functions to build expected cash flows. It uses the same benchmark inputs, so an erroneous rent, rate, tax or valuation can pass every check.

## How the comparison works

- Compute the fixed payment from the sum of 360 monthly discount factors. At each month value the remaining scheduled payments to obtain the debt balance. The application instead subtracts principal from the previous balance.
- Discount signed monthly property cash plus avoided rent, per owner, directly to the purchase date at the assumed fund return. Include acquisition cash at time zero and net sale proceeds at month 120. Compound that present value to month 120 to compare with the application's separate account balances. Checks also cover the annual ledger, rent and premiums, interest, sale proceeds and cumulative deficit relative to renting.
- Verify the base and stress whole-dollar ceilings independently by testing the reported price and one dollar above it. Hold dollar expenses fixed while repricing percentage-based costs. Separate custom cases exercise two to four units, unequal rents, $25,000 of upfront work, zero interest and both FHA premium tiers.

## Reproducible reference case

The fixed two-unit case has a $183,000 price, $1,250 comparable monthly rent, 7.38% vacancy, 1.31% property tax, $1,425 annual insurance and 7.23% owner note. The [standard terms](finance.md) and [Deal Room downside rules](deals.md) supply the remaining inputs. The expected figures were also computed separately with 36-digit decimal arithmetic. Only loan figures apply to the whole building.

| Scenario | Monthly principal and interest | Debt after 120 payments | Annual NPV per owner | Monthly PV per owner | Final gap per owner |
|---|---:|---:|---:|---:|---:|
| Live in one | $1,223.33 | $155,016.41 | $40,374.55 | $41,411.36 | $89,404.01 |
| Live in one, stressed | $1,223.33 | $155,016.41 | $17,692.89 | $18,254.29 | $39,409.64 |
| Rent both | $1,005.18 | $120,352.49 | $33,667.81 | $34,883.43 | $75,310.71 |
| Rent both, stressed | $1,005.18 | $120,352.49 | $9,628.33 | $10,319.45 | $22,278.92 |

**Cash and housing differ.** The first row has a $380.22 average monthly property outflow per owner in year one. The $625 avoided rent per owner produces a $244.78 monthly economic advantage. Both owners must still fund the cash outflow. The model assumes both can make every contribution.

**Timing matters near a cutoff.** Annual NPV places the year's monthly flows at year-end. Monthly PV uses actual month ends. Both use 8% here. Only the monthly PV compounded for ten years matches the ending gap. At an annual discount rate different from the assumed fund return, the two measures also differ because of the chosen hurdle.

## Scope and limits

The December 2026 check covered 212 market scenarios and 12 additional cases. All 212 whole-dollar thresholds reconciled. The tests compare monetary results within half a cent, including the independent decimal anchors. Rounding an offer to the nearest thousand can still change the result.

Mortgage insurance follows the [HUD forward premium schedule](https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf#page=3) using the site's monthly approximation. [HUD's published calculation](https://www.hud.gov/hud-partners/housing-premium-calculation) uses an annual average balance and cent rounding. As a timing sensitivity only, leveling the monthly premiums within each year and rounding to cents changed the ten-year gap by at most $8.21 per owner in this benchmark run. That comparison holds the unrounded loan schedule fixed. Exact lender amounts can differ.

This arithmetic test covers immediate purchase, fixed 30-year debt, two equal owners, ten-year holds, pretax results and no refinance. It does not validate loan eligibility, local data, future returns, listing status, repair conditions, regulatory compliance, historical simulations, tax sensitivities, delayed purchases or partner exits. For an actual property, reconcile rent evidence, underwriting terms, inspection findings, reserves, tax and insurance documentation before relying on the result.
