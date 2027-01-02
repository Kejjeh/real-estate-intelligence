# Housing and fund comparison

Landlord and Buy vs Rent share each city and strategy draft. The first emphasizes the building. The second compares renting throughout, buying now and delaying purchase until a specified year, all with the same exit date. These controls describe deterministic scenarios. The historical reconstruction remains separate. No returns, financing terms, insurance quotes or tax treatment are guaranteed.

## Inputs

All rates are percentage points. A rate of 6 means 6%. All money is in US dollars. Input defaults are judgments unless linked to the metro data or official rules below.

| Input | Starting assumption |
| --- | --- |
| Building | Two equal units, two equal owners sharing one unit, ten-year horizon. Price, per-unit rent, tax, annual insurance, vacancy and mortgage rate start from the selected metro proxy. Unit count can change from one to four. Replace building price and expense quotes when changing size. |
| Resident financing | 3.5% down with FHA insurance, 30-year fixed. Annual and upfront premiums follow the forward mortgage schedule below. |
| Rental financing | All units rented, 25% down, conventional note 0.75 percentage points higher. Property tax multiplied by 1.15 and insurance by 1.25 once when loading defaults. Enter final adjusted values in these fields. |
| Entry and exit | 3% closing costs on price, zero points on base debt, 6% sale costs against exit value. Initial work and cash reserve start at zero. Reserves earn zero and return at sale. No added resale value from improvements. |
| Growth | Price and rent rise 3% annually, insurance 4%, inflation 3%. Property taxes reprice annually with market value. No tax caps or reassessment delays. |
| Operations | Greater of 1.5% of opening value and a $3,000 annual floor for maintenance. Common expenses start at 0.3% of initial metro price annually. These dollar bills, the repair floor and recurring work rise with inflation. No major work by default. A nonzero amount triggers at the end of every selected interval, initially eight years. |
| Leasing | Vacancy applied to scheduled rents, then unpaid rent on the remainder. Zero extra nonpayment, management, turnover and leasing fees by default. Management charges use collected rent. Annual turnover costs equal monthly gross scheduled rent times turnover share times months of rent lost per turn. Avoid duplicating downtime already in vacancy. |
| Fund | S&P 500 total-return proxy, 8% nominal with distributions reinvested, no fees or tracking error. Constant monthly factor of 1.08 raised to 1/12. NPV discount rate also starts at 8%. |
| Timing | Buy immediately. Optional delay preserves the exit date. If no delay is selected, the comparison also tests a two-year wait, limited to allow at least one year of ownership. The delayed note starts at the current strategy rate. |
| Optional events | Refinance, conversion, partner buyout and income taxes are off at baseline. No owner labor cost, rent regulation, extraordinary assessment, forced sale, casualty or loan default is modeled. |

## Cash matching

1. At purchase the renter invests the buyer's down payment, closing costs, points, work and reserves. Each partner contributes an equal share. FHA upfront insurance joins debt. It is excluded from cash at closing.
2. Every month the owner receives collected rent less operations, principal, interest and mortgage insurance. Add the rent saved on the shared unit once for the household. The occupied unit can have its own comparable rent. Zero uses the same market rent as other units. In a pure rental, both households pay identical housing costs elsewhere, so these cancel.
3. At month end an owner advantage goes to the owner's side fund. A deficit goes to the renter's fund. Existing balances compound before contributions. Required additional cash is assumed available. The largest negative monthly difference and deepest cumulative deficit measure cash pressure relative to renting. They exclude entry cash, sale proceeds and portfolio returns.
4. Net proceeds equal exit value less selling costs, balance and applicable tax, plus reserves. Divide by remaining owners, add the continuing owner's side fund and subtract the corresponding renter fund. Positive gap favors buying. Divide by cumulative inflation from today for a real-dollar comparison.
5. Before a delayed purchase both paths rent and invest identically. Common wealth cancels. Today's equivalent capital discounts entry cash at the fund return. Price, rent, premiums and inflation-linked costs grow during the wait. Fixed dollar entry work and reserves do not. With tax sensitivity enabled, pre-purchase fund taxes are omitted.

## Debt and strategy events

Monthly interest equals opening balance times annual note divided by 1,200. The amortizing payment uses the annuity formula, or straight principal for a zero rate. Payment stops at payoff. Initial PITI includes mortgage insurance. Financed LTV includes the financed premium.

- Standard FHA uses 1.75% financed upfront. Annual premiums use the [HUD rate and duration table](https://www.hud.gov/sites/dfiles/OCHCO/documents/2023-05hsgml.pdf#page=3) by original LTV, term and $726,200 base-loan threshold. The baseline 96.5% LTV and 30-year term imply 0.55% annually in the lower size tier and 0.75% above it. The monthly approximation applies the annual rate to the opening balance excluding financed premium, divided by twelve. At least 10% down ends the annual charge after eleven years or earlier payoff.
- Warnings use [2026 national floor and standard ceiling](https://www.hud.gov/news/hud-no-25-145) by unit count. Check the actual county, exceptions, occupants, credit, appraisal, income, reserves, property condition and [HUD underwriting rules](https://www.hud.gov/sites/dfiles/OCHCO/documents/40001-hsgh-Update-17.pdf#page=195). The simplified three- and four-unit screen compares 75% of all potential rent with initial PITI. An appraiser's deduction can be higher. The calculator permits hypothetical combinations a lender may reject.
- Conventional loans under 20% down use adjustable private insurance of 0.6% of base principal annually until the opening balance reaches 78% of original price. This approximates a [common residential PMI rule](https://www.consumerfinance.gov/ask-cfpb/when-can-i-remove-private-mortgage-insurance-pmi-from-my-loan-en-202/). Confirm investor, occupancy and lender-specific terms independently.
- An optional refinance tests one year-end quote before sale. Defaults are year three, a 5% note, 3% of remaining debt in cash and the full original term restarted. Require at least a one-point rate decline and at most 80% LTV for residents or 75% otherwise. A qualifying refinance ends mortgage insurance. No savings test, cash out, blended loan, approval model or extra quote is assumed.
- Conversion applies after the selected holding year. The occupied unit starts collecting its comparable rent, avoided rent ends, tax rises 15% and premium rises 25%. The original loan continues. Confirm occupancy obligations.
- An optional equal partner exit transfers one share of positive equity including reserves, before hypothetical sale costs, to the departing partner at year end. Remaining owners split this payment and subsequent cash flows. Negative equity triggers no reimbursement. There is no transfer tax, debt requalification, liability release or basis step-up. Results follow one continuing owner.

## Optional tax illustration

The defaults of 22% ordinary, 15% capital gain, 25% depreciation-related gain, zero state overlay, 20% land and $250,000 exclusion per eligible owner are adjustable sensitivities. They cannot determine a household's tax liability.

Annual taxable rent is positive income less management, the leased share of operating costs and interest, and straight-line depreciation. Use equal unit areas and allocate building basis from purchase plus initial work over 27.5 years. A converted unit uses the lower of allocated basis and market value on conversion, excluding land. No current loss credit or carryforward. Gain after selling costs uses the original basis. The occupied portion can receive the exclusion if occupied two of the last five years. Depreciation-related taxable gain is capped by depreciation and positive gain on adjusted basis. Fund gains above contributions are taxed at exit. The state rate is added to all three rates.

Consult [IRS Publication 527](https://www.irs.gov/publications/p527), [Publication 523](https://www.irs.gov/publications/p523) and [Topic 409](https://www.irs.gov/taxtopics/tc409). This simplification omits mid-month conventions, passive losses, itemization, annual dividend taxes, holding-period differences, buyout basis effects, nonqualified use, improvements after purchase, exact eligibility tests and state conformity. State-specific rules require separate review.

## Reading the metrics

- NOI is collected rent less operations and management before financing, tax on income and major work. It excludes rent saved. Cap rate divides first-year NOI by entry price. Debt coverage divides by principal, interest and mortgage insurance.
- Monthly edge averages the first twelve ownership months. Cash-on-cash return divides the annual cash flow excluding rent avoided by entry cash. The separate return including rent saved adds the value of housing consumed. The difference is zero when all units are leased. Annual IRR and NPV use entry cash and year-end savings including final sale. NPV is measured at purchase. An IRR search with no unique detected sign crossing returns a blank. Multiple is positive annual net flows over absolute negative flows, including entry and final sale. Total return is multiple less one, expressed as a percentage. These annual summaries differ from monthly portfolio compounding.
- Parity varies one input while holding dollar costs fixed. Search rates from 0% to 40%, post-entry appreciation from -25% to 40%, monthly rent from zero to the greater of $20,000 and ten times current rent, and current price from $100 to the greatest of $500,000, four times price or 350 times total monthly market rent. Use 48 intervals and then 38 bisections at the first detected boundary from the preferred end. Narrow feasible pockets can be missed and tier changes can produce jumps. A dash indicates no boundary found. Full potential yield annualizes rent across all units over today's price. Tenant gross yield uses the annualized scheduled rent on leased units only. Effective yield deducts vacancy and unpaid rent. See [four occupancy strategies](compare.md).
- A constrained offer can also require a minimum gap, minimum first-year monthly edge and nonnegative NPV at a target return. The first profitable exit is the earliest annual liquidation with a nonnegative gap. A sale cancels a refinance or buyout planned for the same date. The annual ledger keeps the refinance fee in that year so later balances reconcile, and a note gives the gap from selling instead. The result may turn negative again.

## Local use and verification

Saved deals use the browser profile only when explicitly saved. Forget saved removes that city and strategy. Reset restores metro defaults in the draft. Annual CSV and Excel files download locally. Building fields cover the entire property. Flow, transfer, equity, sale, stock, extra and gap cover one continuing owner. Each sale field is an alternative exit, never a recurring distribution.

Run `node tests/finance.cjs` and `node tests/export.cjs` from the project root. Tests cover amortization, cash matching, optional events, taxes, parity, ZIP integrity and spreadsheet cell typing. The unrounded baseline forward projection reconciles both strategies across 53 metro inputs with the legacy engine at 3% growth and no rate change. Rounded displayed inputs can produce differences.

