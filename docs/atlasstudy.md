# A common price test for 387 metros

[Survey inputs](context.md) · [Financial engine](finance.md) · [Code](../site/atlasstudy.js) · [Tests](../tests/atlasstudy.cjs)

The question is how large a purchase price a hypothetical duplex could support under the same assumptions across all metropolitan areas. The unit of comparison is one of two equal partners. All 387 metros have a break-even price in each strategy with the default assumptions. No observed duplex price or investment signal is inferred. The separate 53-market analysis uses a different source for rents and includes pooled sale prices.

## Reading the page

Set one building test price, monthly utility allowance per unit, annual owner premium and owner mortgage rate. Apply them to all metros. Select a row to see the assumptions and survey evidence. The toolbar strategy changes every financial result. Search by name, state abbreviation or CBSA. Click column headings to sort. CSV and Excel include the current selection of rows and applied assumptions. Applied settings persist in page memory across metro and strategy changes. A reload discards them.

**The break-even price is independent of the test price.** It estimates the highest price at which ownership finishes at least level with renting and investing after ten years. The test price drives the displayed initial cash, property cash flow, yields and ten-year wealth gap. An area with a large price threshold may also have much higher asking prices.

## Inputs and limits

- Assume two equally rentable two-bedroom units. Gross rent comes from B25031 in the 2020–24 American Community Survey, expressed in 2024 dollars. Deduct an illustrative $150 monthly per unit to approximate tenant-paid utilities. This does not identify the utility split on a lease. The same amount after deduction values owner housing. No market update is applied. A deduction that leaves zero or negative rent suppresses the financial scenario.
- Use the [survey vacancy ratio](context.md) across rental structures. It applies only to tenant rent. Unit counts and subscription estimates describe housing and households, with no assertion about an individual building, lease, employer, or connection speed.
- Divide median annual owner tax by median owner value to obtain a rough rate. These medians describe all owner housing. They do not establish a property’s assessment or its tax bill after purchase. New York’s open-ended $10,000+ observation uses the $10,000 lower endpoint. A higher bill lowers both the break-even price and the modeled gap. The export flags this observation.
- Set a common $2,500 annual insurance premium as a scenario assumption. Verify an actual replacement-cost quote and any exclusions. Owner occupancy uses the 7.23% December study rate proxy, 3.5% down and the platform’s FHA insurance approximations. Renting both units adds 0.75 percentage points, uses 25% down, and increases tax and insurance by 15% and 25%, respectively. Model every loan for 30 years with no refinancing. Prices remain conditional on financing availability. No county limits or property eligibility tests enter this scenario.
- Costs include 3% at purchase, 6% at sale, 1.5% of annual opening value for upkeep with a $3,000 initial floor, and annual common expenses of 0.3% of purchase price. Prices, rents, common expenses and the upkeep floor grow 3% each year. Premiums rise 4%. Assume self-management, no extraordinary initial work and no income tax. Compare matched funds at an assumed 8% annual return using the [monthly engine](finance.md).

## Calculations

Tenant gross yield divides 12 times the monthly rent proxy times the number of leased units by the test price. Effective yield subtracts vacancy loss. Net operating income subtracts operating costs, before debt service. Per-owner monthly cash flow subtracts debt service and mortgage insurance and divides the first year’s net cash by 24. Cash-on-cash annualizes that flow and divides by closing cash per partner. Monthly advantage adds rent avoided, equal to half the rent proxy when the owners share one unit and zero when both units are rented.

The price search recomputes common costs, debt, insurance tiers, repair limits and tax for each candidate price. It bisects the range from $1,000 to $5 million to within a cent. At a mortgage insurance tier boundary the threshold can be a step rather than an exact tie. The 774 default cases each passed a test of the ending wealth gap within five cents of zero, with a positive outcome $1 below and a negative outcome $1 above the threshold. Out-of-range prices and unavailable inputs remain unpriced. Survey margins of error apply to survey inputs only. They do not bound investment outcomes.

