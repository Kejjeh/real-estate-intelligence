# Forecasts and risk

Each click runs **10,000 conditional paths** for two equal co-owners and one purchase. A reported win share counts simulated paths with a strictly positive ending gap against renting and investing. It is sensitive to assumed returns, local variation and event chances. The results provide scenario comparisons. No probability calibration, underwriting or forward validation is implied.

## Inputs and common shocks

Start with the selected metro’s rounded building price, discounted monthly unit rent, owner tax percentage, estimated annual owner policy, historic vacancy estimate and conventional mortgage benchmark. The default horizon is ten years, adjustable from one through thirty. Use the same seed, horizon, strategy and block length to compare a controlled change. The default seed is 20261213. The generator uses the Mulberry32 recurrence. A second run with identical inputs repeats the sequence.

The default annual assumptions are 3% price growth, 3% rent growth, 4% premium growth, 8% fund total return, 2.5% inflation and 3% growth in the maintenance minimum. Draw a random starting year uniformly from 2006–25 and take three consecutive observations. Wrap past 2025 to 2006. Draw another starting year at each block boundary. The UI also offers one, five and ten years. Keeping the seven components together preserves some historical co-movement. Longer blocks repeat fewer regimes. Twenty observations provide little information on extremes.

| Shock | Source and transformation |
|---|---|
| Price | Cross-sectional median of annual percentage changes in Q4 FHFA all-transactions levels across the original 53 markets. A single-family proxy. |
| Rent | Median annual percentage change in reconstructed December unit rents across the same markets. CPI proxies precede multifamily ZORI. |
| Vacancy | Median annual metro HVS rental vacancy level in percentage points. |
| Mortgage rate | December-to-December percentage point change in the final 30-year PMMS observation. |
| Premium | Annual percentage change in the national HO-3 series and subsequent insurance CPI proxy. |
| Inflation | December-to-December percentage change in [BLS CPI-U, all items, U.S. city average](https://www.bls.gov/regions/mid-atlantic/data/consumerpriceindexhistorical_us_table.htm), unadjusted, also [CPIAUCNS](https://fred.stlouisfed.org/series/CPIAUCNS). |
| Fund | Calendar-year S&P 500 total return including dividends. |

See the [source register](../DATA_SOURCES.md). Subtract each column’s 20-year average, round deviations to the nearest half point and center again. The first pass rounded the mortgage shocks for 2018 and 2020 incorrectly. The released matrix corrects them and checks all 140 components against the source transformations. Only rounded deviations enter the kernel.

Add independent, triangular local shocks to price, rent and vacancy. For each shock take the difference of two independent uniform draws and multiply by the square root of six. Scale that result by 2.7, 1.4 and 2.9 percentage points respectively, then by 0, 0.5, 1 or 2 for the selected local variation. These are common dispersion assumptions. They do not estimate a particular city’s volatility. The fixed path omits local and common shocks and all random events, except for a prescribed recession sequence. Even with local variation off, the full simulation retains common shocks and random events.

## Annual sequence and event judgments

Apply the following changes to the full building. Cash and wealth outputs are divided equally. The [benchmark assumptions](../DATA_SOURCES.md) cover units, taxes, reserves, transaction fees and costs omitted from the study.

1. Start with 3% buyer costs and either 3.5% down for occupants or 25% down for investors. Use 360 monthly payments. Investors add 0.75 percentage points to the note, 15% to tax and 25% to insurance. Occupants finance 1.75% upfront MIP and pay annual MIP of 0.55%, or 0.75% above $726,200, on declining principal excluding the initial premium. Financing availability is assumed.
2. At each year’s start draw a 3% chance of a permanent 20% relative tax-rate increase. Multiple resets compound. Use current-year vacancy, bounded to 0–100%, on leased units only. A 5% chance of missed rent removes three months of one leased unit’s vacancy-adjusted rent. Double that chance, capped at 100%, when the price shock including local variation is below −5 points or the common fund shock is below −20 points. The trigger uses shocks before scenario overrides.
3. Spread annual property tax, premiums, 0.30% common expenses and the larger of 1.5% of opening value or a $3,000 initial maintenance floor over twelve months. A 5% annual major repair chance adds the larger of $7,500 indexed to cumulative inflation or 5% of opening value to the first month. Event shocks can stack. The maintenance floor grows by 3% plus the common inflation shock.
4. Each month apply the twelfth root of the gross fund return to both accounts. The renter starts with the full down payment and closing cash invested. Deposit net housing savings into the owner account or an equal contribution to the renter account if owning costs more. Owner housing savings include imputed rent on one unit only for occupants. In the rental strategy identical outside housing cancels. Both accounts receive the same return, including dividends. No tax, leakage, borrowing limit or forced stock withdrawals.
5. Revalue the property at year-end. A 1% annual partner exit chance causes an early sale. Sell at 6% expenses, adding 2% if earlier than planned. Deduct outstanding debt. Positive proceeds enter the buyer’s fund. If closing requires more cash, match it in the renter fund. After sale only fund returns and inflation continue through the chosen horizon.
6. If holding, update the market quote by the rate shock plus 20% of the gap back toward the original benchmark. Apply scenario adjustments and bound future quotes to 1–20%. A drop of at least one point from the note prompts a refinance check at year-end. Require at most 80% loan-to-value for occupants or 75% for investors. A separate 25% annual denial draw can block it. On success pay 3% of balance, match that cash in the renter account, remove MIP and reset the same balance to 30 years. Further checks are possible. The [historical replay](audit.md) instead checks monthly and includes streamline refinancing.
7. Increase rents and premiums for the next operating year. Apply inflation through the horizon, including after a forced sale. Percentage changes in compound growth factors have a −95% floor. All frequency and override settings are judgment calls.

## Presets

| Preset | Override |
|---|---|
| Base | Listed assumptions and random shocks. |
| Housing bull / bear | Add or subtract 2 points of price growth and 1 point of rent growth. Bull subtracts 1 point of vacancy. Bear adds 2. |
| Severe recession | Impose the 2008–10 joint shock rows and 4 extra vacancy points for the first three years. Resume the block sequence afterward. |
| Housing crash | Override first three property returns with −15%, −10% and −3%. |
| Stagnant values | Set property growth to zero throughout. |
| Elevated / falling rates | Elevated adds 2 points to the starting and long-run benchmark. Falling subtracts 1 additional point from each of the first three annual quote updates. |
| Strong / weak stocks | Add or subtract 5 percentage points annually. |
| Stock crash | Set the first fund return to −40%. |
| Insurance crisis | Double the premium in year two, then grow that amount normally. |
| Partner withdrawal | Force sale by year three. A shorter planned hold ends as scheduled. |
| Large repair | Also spend 10% of purchase price at the start of year two if still held. |
| Extended vacancy | One leased unit produces no income for all of year one. |
| Refinance denied | Suppress refinance attempts. Blocked-attempt incidence then reads zero. |

## Metrics and tests

- Ending gap equals owner wealth less renter wealth per owner. At interim dates include hypothetical net sale equity. An earlier actual sale keeps both balances invested. The median real gap uses each path’s own cumulative inflation.
- Annual P5, P10, P25, P50, P75, P90 and P95 use linear interpolation at rank (n − 1) × q. The mean of the lowest 500 gaps summarizes the worst 5%. The downside ratio divides the mean by the root mean square of the negative part of all gaps. It is a dollar-gap summary, with no annualization.
- Nominal purchase loss means sale proceeds plus cumulative net housing cash flow fall short of initial cash, excluding investment returns. A negative gap can occur even when the property has a nominal gain. Deficit means cumulative housing flow before sale is negative. Underwater compares gross property value to debt, excluding selling costs. Drawdown measures the largest year-end peak-to-trough decline from purchase through sale.
- Required reserve is the maximum of zero and the cumulative shortfall versus renting at each month-end, after refinancing charges and at sale, excluding initial cash. Positive cash flow offsets later deficits in this metric. It excludes personal living costs and does not independently model cash access. P95 is a model percentile.
- Sensitivities move one input down and up along the fixed path. The two results show changes to the ending gap. They do not estimate causal effects.

Run `node tests/risk.cjs` from the repository root. Each preset is exercised with 10,000 paths for each strategy. Tests also cover repeated seeds, quantile order, histogram totals, end-wealth identities, a hand-calculated one-year case, refinance denial, forced exit and agreement between the unshocked baseline and the separate finance engine. With the original private snapshot run `node legacy/check_shocks.cjs /private/Home-buying.html` to reconstruct all seven inputs. No raw vendor files are distributed.

The synthetic regression fixture uses a $300,000 property, $1,500 monthly rent per unit, $2,200 annual premium, 6% vacancy, 1.5% tax and a 7.23% benchmark. The default seed yields an owner-occupied median gap of $28,239 and a pure-rental median gap of $16,925. These values are reproducibility checks for invented inputs.


[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.
