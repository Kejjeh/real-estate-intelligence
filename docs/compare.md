# Four strategies for the same duplex

[Open the comparison](https://kejjeh.github.io/real-estate-intelligence/#compare/14/owner) · [Finance engine](finance.md) · [Source assumptions](../DATA_SOURCES.md) · [Tests](../tests/compare.cjs)

Choose a study metro. Change the sale year, the final year living in the building before conversion and the operating conditions. The table at the bottom applies the same choices across all 53 study metros. CSV and Excel downloads contain 212 rows, one for each market and strategy. Settings stay in the current page session. Reloading resets them.

## Strategies

| Purchase | Occupancy | Financing and costs |
|---|---|---|
| Share one unit | Both partners share one unit. A tenant rents the other. | Owner assumptions throughout. |
| Rent both units | Tenants rent both. The partners share a comparable rental elsewhere. | Investor assumptions throughout. |
| One unit each | Each partner occupies a unit. No tenant income. | Owner assumptions throughout, conditional on the lender accepting this arrangement. |
| Share, then rent | Start in one unit. After the selected year, both owners move into one equivalent outside rental. | Keep the original owner loan. Increase the property tax rate by 15% and premium by 25% starting in the first year fully rented. No separate moving or conversion fee. |

Each purchase splits all initial funds, income, expenses and sale proceeds evenly. The illustration uses 3.5% down and FHA-style mortgage insurance for live-in buyers. The pure rental uses 25% down and a 0.75 percentage point note premium. Actual borrower, property, occupancy, move-out, tax and insurance conditions require verification. An owner loan above the national duplex ceiling cannot lead. The test does not establish county eligibility. All alternatives are hypothetical and pre-tax. The sale year only determines when the investment closes. If sale occurs at or before move-out, the two shared alternatives coincide.

## Why there are two housing comparisons

The matched comparison measures the value of ownership relative to renting the same amount of space. Owners taking one unit each avoid **two** full rents, while the other strategies assume a single shared home. A direct ranking of matched gaps would reward a strategy for having a more expensive rental alternative.

The headline compares every path to the same starting decision. **What if both partners kept renting one unit together and investing?** The matched and common estimates agree for three paths. For the separate units path, subtract half a unit's rent per person every month, grown at 3% annually and compounded from each month-end to sale at the assumed fund return. This accounts for the cost of additional housing consumption once. Its nonfinancial value remains a personal choice.

The owner fund receives any monthly advantage over equivalent renting. The matched renter fund receives the cash needed at closing and any savings when renting costs less. At each sale, subtract the outstanding balance and selling expenses, split the proceeds, add the owner fund and deduct the matched renter fund. Then apply the housing adjustment above. The growth on extra closing cash is illustrated separately in the headline and already enters the funds. First parity is the earliest year-end sale within ten years with a nonnegative outcome. Later sales can reverse the result.

## Reading the metrics

- **Potential gross yield** equals annual market rent on both units divided by price. **Tenant gross yield** uses scheduled rent only from units leased out. **Effective tenant yield** uses receipts after modeled vacancy. None deducts expenses.
- **NOI** is tenant receipts less operating costs for the entire building. It excludes saved rent and debt service. An owner-occupied property's tenant-only NOI can be negative.
- **Monthly property cash flow per owner** is NOI less principal, interest and mortgage insurance, divided by 24. This is a monthly average for two equal owners. **Cash on cash** divides annual property cash flow by cash at closing. The next row includes avoided rent to show the additional economic benefit.
- **Net housing cost** is outside rent per person less property cash flow. When living inside the building, outside rent is zero. A negative cost is a surplus. The common monthly benefit equals half a shared unit's market rent less this cost.
- **Operating stress** cuts both tenant and equivalent market rent by 10%, adds two vacancy points, raises the insurance premium by 25% and increases upkeep from 1.5% with a $3,000 floor to 2% with a $4,000 floor. Conversion surcharges compound on top. No probability is assigned.

## What the comparison shows

The December 2026 snapshot with a year-ten sale and move-out after year two puts sharing one unit first in 17 markets. Renting and investing leads in 36. Under operating stress the counts are nine and 44. These counts compare projected dollars only. A separate signal tests multiple conditions and the evidence grade evaluates input quality.

Sharing enjoys an inherent advantage over two strategies under these assumptions. Moving out replaces a full unit of saved rent with rent subject to vacancy and adds costs. Taking one unit each gives up tenant receipts in exchange for privacy. Neither modeled result identifies what separate space or moving away is worth to an individual. Compare a specific building and actual housing options before making a decision.

For example, the Detroit estimate gives each owner a $97,581 advantage for sharing one unit and $78,124 for renting out both after ten years. The separate-units estimate shows $108,941 ahead of renting two comparable units. Against sharing one rental, it is $16,717 behind. A year-two conversion puts each person $81,901 ahead of sharing a rental. These values describe the published model and do not constitute forecasts for a specific property.

Run `node tests/compare.cjs` for a direct monthly reconstruction of the common benchmark, original case checks, conversion tests, housing adjustments and exports. Set `TEST_UI=1` with jsdom available to check controls and report handoffs.

## Common-price scenarios

The [387-metro version](https://kejjeh.github.io/real-estate-intelligence/#scenarios/14/owner) uses the same four paths and [Census price-test inputs](atlasstudy.md), with all 1,548 cases available for export under the default assumptions. The common price, insurance, utility allowance and interest rate can be edited in All 387 metros. A high utility deduction that leaves zero or negative rent excludes those cases until adjusted. The same national loan ceiling screen applies to the live-in cases. Census tables report the margin of error for two-bedroom gross rent. That margin is not an investment confidence grade.

The common-price exercise is useful for asking how the same budget fares at local rent levels. It cannot establish whether a unit is available at that budget. The original 53 studies use separate price and rent data, so estimates for those cities will differ.
