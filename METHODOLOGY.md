# Methodology and evidence boundaries

Each analysis answers a different question. Use the study to find markets worth researching and the local calculator to check an individual deal. A metro price and a metro rent cannot establish the rent on a particular building.

## 1. Reconstruct historical cohorts

A simulation buys each December beginning in 2000. Ten-year starts stop in 2015 because the final complete calendar return is 2025. Each starts from scratch. There is no chained portfolio or dependence on previous purchases for capital. The owner and rental screens use identical property paths. Two owners share every payment and distribution equally.

- **Entry and exit.** Use a median of monthly 2–4 unit sale medians when available. Backcast earlier entries with the matching broader FHFA series. Index the individual hold to the entry price. Deduct 6% at sale and pay off principal.
- **Financing.** Charge the last available annual PMMS rate, plus 0.75 percentage points for rentals. Apply historical FHA premiums and a 3.5% resident down payment, even when actual historical eligibility might differ. Investors put down 25%. Origination cost is 3%. Refinance at the first monthly qualifying one-point decline after seasoning, including fees and loan-to-value tests. See [financing schedule](DATA_SOURCES.md).
- **Rent.** Owner-occupants use one unit and collect the other rent. Both owners share one equivalent unit on the renter path. Investors hold outside housing equal. Vacancies affect tenant rent only. Unit rent equals 90% of the broad rent benchmark with earlier CPI reconstruction. Rents and assessments can differ substantially by neighborhood.
- **Equal investment.** At purchase the renter invests the cash required by the buyer. Every month both investment balances earn the same fund return. At month-end the household spending less invests its cash advantage. The fund reinvests dividends. The constant monthly growth factor is (1 + annual total return) raised to 1/12. Actual market timing within the year is lost.
- **Result.** Subtract debt at sale, add the buyer's fund and subtract the renter's fund. Divide by the number of equal owners. A strictly positive gap wins. Report nominal sale-date dollars and overlapping cohort counts. Backtests can span 1–25 years. See the [independent checks](docs/audit.md).

The private reference file is used as data only, including when a reader elects to load it in Backtesting to inspect full ledgers. It is absent from the repository. The comparison uses revised histories, modern cost estimates, interpolated values, a selected surviving metro panel and broad property proxies. No inference treats overlapping cohorts as independent. Reconstructing a positive outcome establishes neither availability nor predictive skill.

## 2. Underwrite a purchase

The December 2026 snapshot uses September–November pooled sale estimates, October rent and the December 10 mortgage benchmark. The public calculations round model prices to $1,000, discounted rent to $10 and estimated premiums to $25. Rebuild using `node legacy/screen.cjs /private/Home-buying.html` only after checking the authorized local snapshot and its digest. Regenerate `node models/paths.cjs` after any relevant model or input change.

The screening assumptions are two equal units, two equal people, self-management and a 10-year sale, 3% annual rent and price growth, 4% insurance growth, a 1.5% repair allowance with a $3,000 initial floor, 0.3% for common expenses, and 8% total fund return. Hold the original note. The investor surcharge is 15% for tax and 25% for premiums. No federal or state income tax adjustment enters the published ranks.

The case-specific [financial engine](docs/finance.md) supports changed terms, delayed entry, single-family through four-unit buildings, co-ownership, buyouts and sensitivity to income tax. It uses level monthly debt service and includes financed upfront insurance. A zero-rate loan divides principal by periods. Otherwise the payment equals principal × monthly rate ÷ (1 − (1 + monthly rate) raised to the negative count of months). Prospective refinancing uses the quote and timing specified. The tax mode applies simplified federal assumptions and an adjustable state overlay. Local rules, loss treatment and actual eligibility need separate verification.

## 3. Decide what passes

Tenant gross yield divides scheduled rent from the leased units by price. Full potential yield includes the market rent of any occupied units. Effective yield deducts vacancy and collection losses. Operating income and property cash flow exclude rent saved. Adding rent saved gives the economic benefit used for cash matching. A parity rate, purchase price, unit rent or appreciation rate solves for a zero gap with the remaining assumptions fixed. The maximum offer can also incorporate a cash-flow floor, target gap or return hurdle. See [reverse underwriting and private comparables](docs/property.md).

Green requires at least 5% of building price in advantage per owner, nonnegative joint stress, adequate reported volume and no national financing ceiling breach. Amber extends to a deficit of 5%. Red covers larger deficits or a ceiling breach. Volume requires 15 sales over the price window. Rank by color, stressed gap divided by price and historical wins. All are judgment thresholds. See [shocks and rate paths](DATA_SOURCES.md) and [rank changes](docs/results.md). The additional downside screen requires positive alternate historical medians, at least 12 wins, a nonnegative first-year edge and a positive simulated 10th percentile.

### Evidence quality and alternative strategies

[Evidence grades](docs/evidence.md) measure how much support each of the 53 studies has from actual sales, consistent geography, historical rent coverage and local tax inputs. The optional ranking adjusts stressed advantage per dollar within signal groups. Financial results remain unchanged.

The [four-way comparison](docs/compare.md) shows sharing a unit, leasing both units, occupying separate units and converting to rental use. For separate units, the cost of consuming a second unit changes the answer. Report both equivalent housing and one shared rental as benchmarks.

The [387-metro price test](docs/atlasstudy.md) holds a hypothetical budget constant and uses [Census rent and vacancy measures](docs/context.md). The [county and tract view](docs/districts.md) adds evidence on variation inside every metro. Distinguish these survey estimates from the 53 sale-supported cases. Neither a test price nor an ACS owner-occupied value represents a duplex sale.

## 4. Separate research from projections

The [model cards](MODEL_CARDS.md) describe 21 annual validation blocks, a geographic holdout, signed feature contributions, classification metrics and exploratory market groups. The supervised price study concerns a broad annual housing index. It cannot establish the probability that an individual duplex beats equities over ten years. The [risk simulator](docs/risk.md) resamples centered annual shocks and applies specified adverse events. Probabilities shown there describe paths under the selected assumptions.

## 5. Review sources and changes

The [warehouse](docs/warehouse.md) records source bytes and separates private inputs from candidate summaries. The [data register](DATA_SOURCES.md) explains missingness, vintage limits and proxies. New source files require checks on rights, publication dates, matching, revisions, prior release comparisons and model performance. The [roadmap](ROADMAP.md) lists unfilled gaps and priorities.

[Redfin](https://www.redfin.com/news/data-center/) · [Data Provided by Zillow Group.](https://www.zillow.com/research/data/)
