# Partners and portfolio decisions

[Open the Pittsburgh study](https://kejjeh.github.io/real-estate-intelligence/#partners/28/owner) · [Calculation code](../site/partners.js) · [Tests](../tests/partners.cjs)

Two equal partners buy one modeled duplex. A and B can continue together, handle an interruption to scheduled cash contributions, buy out B, sell the entire portfolio early or move out of an initially shared unit. Each person has a matched renter account. The wealth advantage shown for each is proceeds from selling their property interest, plus their liquid account, less their own benchmark.

Use **One duplex** to match the original prospective study. It selects ten years, one property, no extra saving and no exit event. **Reset portfolio** restores a 25-year example with a buyout at the end of year five. Use the year selector to see the difference an earlier sale makes, then inspect the annual ledger. All controls are local and reset on leaving the page. Exports contain the assumption values you enter.

## Capital and acquisitions

- At closing, each owner supplies half of the down payment, buyer costs and any renovation budget. Each equivalent renter invests that cash. The owner starts with no additional cash buffer. The calculator does not assess borrowing capacity.
- Each partner deposits an illustrative $400 at each month-end into both paths. The owner account additionally earns or pays the difference in housing cost versus renting, including cash from other properties. Common outside housing cancels. Annual cash balances earn the selected fund rate, with monthly contributions compounded from their actual month-end dates.
- The default acquisition cap is four duplexes. After at least four years since the last purchase, both active owners must have enough at the next year’s opening to cover their share of closing cash and keep $5,000 per buyer. A shortfall defers the next attempt to the following year. The buffer is an expansion condition. A buyout or operating shock can exhaust it.
- Once A buys B out, only A funds expansion and earns property cash flows. B’s proceeds and subsequent deposits earn the assumed fund return. The owner of a previously shared unit consumes the full housing benefit after taking it over.
- The first purchase uses the chosen occupancy mode. Subsequent duplexes always rent both units. Each lot uses a fresh 30-year loan, standard [financial model](finance.md) expenses, rents and prices compounded from the initial market estimate, insurance at selected premium growth and common costs, repair floor and initial work grown at inflation. Future acquisitions assume the same note and financing rules as today. Each rental adds 0.75 percentage points to the base mortgage rate, 15% to the owner tax rate and 25% to insurance. Default self-management costs zero. The optional management charge is a percentage of collected rent.
- Buying costs 3%, selling costs 6%. No income taxes, refinancing, loan-limit constraints, lender or appraisal costs for partner transfers, unusual capital levies or management labor beyond the selected fee are included. Duplexes use the same local estimates for every purchase. There is no evidence that multiple available buildings simultaneously meet those terms.

## Reconciliation

Each duplex runs independently through the shared monthly [engine](../site/finance.js), with one accounting owner representing the full building. This keeps principal amortization, mortgage insurance, monthly contribution timing and housing savings consistent. Let D be the engine’s buyer-side fund less the corresponding renter fund at each year-end. At closing D equals negative closing cash. With annual fund return r as a fraction, **D at year t minus (1 + r) times D at year t − 1** is the year-end value of this year’s monthly cost differences. This isolates the operating effects. The portfolio records the closing and its financing separately, avoiding duplicate cash charges.

For each year, apply purchases first, credit annual growth and month-end deposits, add the shares of operating effects, settle the partner decision and then cover any remaining shortfall with a cash call. A call credits an equal deposit to that person’s benchmark. If funds cannot meet a shortfall, this projection simply assumes access to the required cash at year-end. This can overstate feasibility and misses interim liquidity problems. Track these amounts alongside final wealth.

The ledger reports annual rent, operating costs, mortgage payments including mortgage insurance and cash from operating all buildings. Income goal tracking uses monthly cash after operating expenses and debt service, divided by cumulative inflation at year-end. It excludes the value of living in the building. It refers to the whole portfolio. The first year above the target can be temporary. All other outputs are nominal pretax dollar values.

## Decision order

| Scenario | Treatment |
|---|---|
| Stay together | Split all property outlays, earnings and sale proceeds equally. |
| Missed payments | A covers B’s first six monthly deposits during the event year by default. A’s matched renter invests these amounts and B’s matched renter forgoes them. A also covers any remaining year-end shortfall for B. No repayment or change in ownership. Scheduled mortgage and operating costs still get paid. |
| Buy out B | After operations A pays B half of market value less outstanding debt across the portfolio, floored at zero. A assumes any underwater debt. No sale commission applies to the buyout. The year-end chart still deducts a commission for a hypothetical sale to a third party. The buyout assumes lender consent and release of B. |
| Sell early | At year-end, apply the selected price discount, then deduct a 6% selling fee and repay debt. Each partner receives half the net amount or covers half the deficit. No further acquisitions. Keep compounding both investment balances and adding savings until the common horizon. |
| Move out | Available for owner-occupants. At the start of the next year both owners live elsewhere. Both units become rentals and the tax and policy multipliers apply. The original mortgage remains in force. |

A’s gain can come at B’s expense when the two owners have unequal contributions. Compare the **joint change vs. staying** in the scenario table to see how much wealth changes across both people. With one building and fixed operating assumptions, an internal equity transfer alone should conserve joint wealth. Different expansion paths, sale discounts and changes in occupancy can affect it.

## Tests

Run `node tests/partners.cjs` from the project root. For browser-form testing with jsdom available, set the environment variable `TEST_UI=1` before running. Checks include the 106 original prospective ten-year gaps, interim exit accounting, buyout and missed-deposit conservation, sale timing, conversion, negative equity, cash shortages and an independently calculated two-building amortization example. The optional form tests also load all 53 cities, edit the decision year and verify the export row count.

The underlying [source register](../DATA_SOURCES.md) explains the geographic and property-category proxies. [Data Provided by Zillow Group.](https://www.zillow.com/research/data/) [Redfin Data Center](https://www.redfin.com/news/data-center/) supplies market inputs.
