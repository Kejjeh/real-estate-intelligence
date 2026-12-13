# Which duplex markets still clear the hurdle?

**December 13, 2026 · 53 US metros · Two equal owners · Ten years**

**Start with Detroit, Pittsburgh, Memphis and Rochester.** All four pass the more demanding screen below for living together in one unit and for renting out both. Cleveland, Indianapolis and Philadelphia also pass when the owners live there. These are places to collect leases, inspection reports and lender quotes. The metro model cannot show that a typical building at the assumed price actually earns the assumed rent.

Detroit leads both rankings. The public model pairs a $140,000 building with $1,240 monthly rent per unit. Pittsburgh has a smaller gross yield but a larger sales sample, a lower insurance estimate and the largest stressed rental-only dollar gap. A search prioritizing evidence about comparable sales could reasonably start in Pittsburgh.

[Live-in ranking](#live-in-ranking) · [Rental ranking](#rental-ranking) · [Inputs and sources](../DATA_SOURCES.md) · [Historical audit](audit.md) · [Property analysis](property.md)

## What changed since the historical study?

A positive gap means a continuing owner finishes ahead of renting equivalent housing and investing the same cash in an S&P 500 total-return fund. All gaps are nominal dollars **per owner at sale**. The historical results simulate completed purchases. The current screen projects ten years using stated assumptions.

| Measure | Live in one unit | Rent both |
| --- | ---: | ---: |
| Historical wins across 848 metro and year pairs | 583 (68.8%) | 511 (60.3%) |
| Historical median across those pairs | +$32,875 | +$18,434 |
| Metros with positive historical median | 35 | 27 |
| Metros winning all 16 historical holds | 20 | 15 |
| Positive gap in the current base case | 17 | 14 |
| Median base gap across 53 metros | −$41,447 | −$75,295 |
| Median stressed gap across 53 metros | −$108,907 | −$138,805 |
| Green / Amber / Red | 9 / 12 / 32 | 7 / 10 / 36 |
| Pass the additional risk screen | 7 | 4 |

Every current base winner had a positive historical median. **18 live-in and 13 rental markets** with positive historical medians now show a negative base gap. Historical sale dates, prices, fund returns and financing all differ from the forward scenario, so the difference between the two medians cannot isolate the effect of mortgage rates.

**Entry year mattered.** Each row below pools 53 metros and four December purchase dates. Later purchases benefit from a different housing and stock cycle. Overlapping holds share up to nine years of outcomes and are strongly dependent across markets. These percentages describe the reconstruction. They cannot establish an individual purchase's chance of success.

| Entry years | Live-in wins / 212 | Median gap | Rental wins / 212 | Median gap |
| --- | ---: | ---: | ---: | ---: |
| 2000–03 | 128 | +$11,462 | 121 | +$6,529 |
| 2004–07 | 93 | −$12,642 | 78 | −$21,080 |
| 2008–11 | 157 | +$44,471 | 116 | +$9,335 |
| 2012–15 | 205 | +$129,904 | 196 | +$99,383 |

The last completed ten-year sale is December 2025. The historical engine incorporates the modeled FHA premiums at origination and checks for a refinance after a one-point drop, subject to eligibility assumptions. Current base cases hold the note constant. The risk simulation allows eligible refinancing under uncertain rates.

## A stricter shortlist

This extra test is an analyst judgment. It leaves the published traffic lights unchanged. Require all of the following for each strategy separately.

- A green signal and at least 12 of 16 historical wins.
- Positive median historical gaps in three separate reruns using a different price anchor, rent at 75% of the area benchmark, and $25,000 of extra work at purchase.
- A nonnegative first-year monthly advantage after housing costs and a positive tenth-percentile gap under the default risk simulation.

The table covers every market green under either strategy. Each pair shows **live-in / rent both**. Monthly edge includes rent saved when occupied. P10 is the tenth percentile of modeled ending gaps. Tail is the average of the worst 5% of outcomes, so a positive tail can coexist with individual losses.

| Market | Monthly edge | P10 gap | Worst 5% mean | Passes |
| --- | ---: | ---: | ---: | --- |
| Detroit, MI | +$335 / +$349 | +$41,171 / +$32,719 | +$10,726 / +$6,310 | Both |
| Memphis, TN | +$244 / +$257 | +$29,403 / +$17,823 | +$4,421 / −$2,243 | Both |
| Pittsburgh, PA | +$245 / +$318 | +$30,886 / +$24,171 | +$1,903 / −$1,643 | Both |
| Rochester, NY | +$171 / +$242 | +$20,674 / +$11,142 | −$3,693 / −$11,072 | Both |
| Cleveland, OH | +$119 / +$179 | +$12,970 / +$2,946 | −$6,899 / −$16,385 | Live-in |
| Indianapolis, IN | +$107 / +$180 | +$10,089 / −$2,994 | −$12,125 / −$26,636 | Live-in |
| Philadelphia, PA | +$47 / +$192 | +$3,841 / −$10,465 | −$24,446 / −$45,546 | Live-in |
| Albany, NY | −$35 / +$108 | −$8,751 / −$24,117 | −$33,117 / −$59,049 | Neither |
| Cincinnati, OH | −$45 / +$77 | −$10,943 / −$24,937 | −$32,437 / −$56,061 | Neither |

Only Detroit has a positive worst-5% mean for both strategies. Even there, the model can materially overstate margins if inexpensive buildings are concentrated in lower-rent neighborhoods. Cleveland's rental case passes P10 but its median historical gap falls to −$4,060 with the extra work. Indianapolis and Philadelphia fall short on rental P10. Albany and Cincinnati are green as residences but start with a monthly disadvantage and a negative P10.

The simulation uses the [risk engine](../site/sim.js) with 10,000 paths per strategy and market, 1,060,000 paths total, seed 20261213 and three-year blocks of centered joint shocks from 2006–25. The same seed improves comparability. Prices, rent and vacancy also get local shocks. Repairs, lost collections, property-tax increases, refinance denial and partner departures use judgmental frequencies. The simulation varies common expenses with value and permits early sale. Its outcomes differ from the fixed screen. **These are conditional scenarios. No calibrated market probabilities or machine-learning rankings enter this shortlist.** See the [model cards](../MODEL_CARDS.md) for the separate statistical work.

### What to verify first

| Market | Why it appears | First checks on a real building |
| --- | --- | --- |
| Detroit | 21.26% gross yield, 50–149 reported sales | Match occupied rents to the same block. Reprice [post-transfer taxes](https://detroitmi.gov/node/63381), [compliance](https://detroitmi.gov/departments/buildings-safety-engineering-and-environmental-department-bseed/bseed-divisions/property-maintenance/tenant-rental-property/rental-certificate) and insurance against the modeled $3,075 annual owner premium. |
| Pittsburgh | 150+ sales, $1,425 annual owner premium, +$34,927 stressed rental gap | Check [registration](https://www.pittsburghpa.gov/Business-Development/Permits-Licenses-and-Inspections/Licensing/Registrations), flood exposure, sewer condition and achievable lease terms. |
| Memphis | 19.23% gross yield despite 11.11% modeled vacancy | Just 15–49 sales. Obtain a collections ledger, bindable wind and hail coverage and review [Tennessee rules](https://www.tn.gov/attorneygeneral/working-for-tennessee/consumer/resources/laws.html). |
| Rochester | 5.22% vacancy helps absorb a 2.36% tax estimate | Confirm assessed value, [occupancy and lead requirements](https://www.cityofrochester.gov/departments/neighborhood-and-business-development/when-certificate-occupancy-required) and [New York coverage](https://ag.ny.gov/publications/new-york-state-good-cause-eviction-law). |
| Cleveland | 150+ sales, $167,000 entry estimate | Price [lead compliance](https://www.clevelandohio.gov/city-hall/departments/public-health/programs-services/lead-safe/submit-application), roof and mechanical work before relying on the margin. |
| Indianapolis | +$107 monthly live-in advantage | Verify the rented share's tax classification, [registration](https://www.indy.gov/activity/landlord-registration-program) and coverage deductibles. |
| Philadelphia | Largest historical median under both strategies | The current live-in monthly edge is just $47. Confirm legal unit count, [licensing and inspection](https://www.phila.gov/media/20251021084729/Partners-in-Good-Housing-2025.09.22-FINAL.pdf#page=4) and parcel taxes. |

## Where the rankings diverge

History ranks the **median dollar gap**. The current ranking prioritizes the signal, then **stressed gap as a percentage of price**, then historical wins. Spearman rank correlation is 0.753 for live-in and 0.730 for rentals. Comparing different scoring rules highlights where historical reputation could mislead. Dollar scale, leverage and the change in denominator also move ranks. This is a diagnostic with no claim about fair value.

| Market | Live-in history → current | Rental history → current | Interpretation |
| --- | ---: | ---: | --- |
| Austin, TX | 17 → 47 | 21 → 49 | Largest live-in fall, tied for largest rental fall. |
| Dallas, TX | 22 → 51 | 23 → 51 | Drops 29 live-in places and 28 rental places. |
| Houston, TX | 25 → 50 | 29 → 50 | A positive historical live-in median now accompanies a negative forward gap. |
| Nashville, TN | 3 → 19 | 3 → 20 | Third historically on both measures but outside the current green group. |
| New York, NY | 50 → 32 | 51 → 28 | Largest climb for both strategies, yet both current gaps are negative. |
| Chicago, IL | 43 → 26 | 44 → 25 | Relative improvement still leaves both gaps below zero. |
| Cleveland, OH | 16 → 5 | 18 → 5 | Largest rental climb among positive current gaps. |
| Memphis, TN | 12 → 2 | 14 → 3 | Climbs into the top three in both strategies. |
| Louisville, KY | 27 → 15 | 24 → 16 | Largest live-in climb among positive current gaps, but joint stress erases the advantage. |

## How sensitive are the results?

Each row changes one assumption across all 53 current cases per strategy. The dollar figure is the median **change** in ending gap. Counts refer to positive gaps after the change. The base counts are 17 and 14. Rent affects both the tenant's payment and the cost of equivalent housing. A $25,000 bill costs each owner $12,500 initially, or $26,987 at sale after ten years of 8% compounding.

| Single change | Live-in change | Positive | Rental change | Positive |
| --- | ---: | ---: | ---: | ---: |
| Rent per unit −10% | −$27,878 | 14 | −$26,717 | 9 |
| Upfront work +$25,000 | −$26,987 | 12 | −$26,987 | 9 |
| Annual appreciation 3% → 1% | −$38,736 | 12 | −$37,712 | 9 |
| Annual fund return 8% → 10% | −$17,998 | 15 | −$32,705 | 10 |
| Mortgage rate +1 percentage point | −$29,054 | 15 | −$22,348 | 11 |
| Insurance +25% | −$7,197 | 16 | −$8,997 | 12 |
| Vacancy +2 percentage points | −$2,898 | 17 | −$5,796 | 12 |

**Joint stress** combines rent −10%, vacancy +2 percentage points, premiums +25%, annual maintenance rising from 1.5% to 2% of value and a floor rising from $3,000 to $4,000. It leaves nine positive live-in gaps and seven positive rental gaps. All green markets survive each single change above in isolation. The joint stress does not include slower appreciation, a large renovation bill or a higher fund return. The individual rows cannot be added to estimate a combined result.

## What if the building also needs immediate work?

Apply the combined operating stress and add a $25,000 outlay at closing without resale credit. This is an additional judgment test. The costs of deferred work may be far higher. The rerun below uses unrounded cash flows for both strategies.

| Metro | Live-in gap per owner | Rental gap per owner |
| --- | ---: | ---: |
| Detroit | +$29,135 | +$6,862 |
| Pittsburgh | +$24,162 | +$7,940 |
| Memphis | +$13,291 | −$9,271 |
| Rochester | +$7,791 | −$9,745 |

Those are all markets with a positive result for either strategy under this combination. For a pure rental, only Pittsburgh and Detroit remain positive. Their remaining margin is small enough for an incorrect lease estimate or a major structural problem to erase it. Check the asking price against nearby sales of the same building type and compare actual leases with the assumed per-unit rent before using a parity price.

## How to read the rankings

The model uses the 50 largest US metros by 2025 population plus Buffalo, Rochester and Albany. All pass the study's broad remote-work filter. Neighborhood suitability, service quality and work hours remain individual checks. Each transaction assumes a duplex, with two equal owners sharing a unit or renting out both, 3% acquisition costs, 6% selling costs and unpaid self-management. The live-in case puts 3.5% down with FHA insurance at a 7.23% note. The rental case puts 25% down at 7.98% and raises tax and insurance estimates by 15% and 25%. At each month-end the side spending less invests the difference. The fixed projection assumes 3% annual price and rent growth, 4% premium growth and an 8% fund return including dividends. [Full cash-flow assumptions](finance.md)

- **Wins** gives the percentage of 16 completed ten-year holds with a positive gap. **Historical** is their median ending gap. **Base** and **Stress** show a new ten-year purchase at the December 2026 snapshot.
- **Yield** equals 24 times monthly unit rent divided by price, counting both units before expenses and vacancy. Divide by 12 for the monthly building ratio. **Parity note / yield** gives the mortgage rate and annual gross yield that separately bring the gap to zero. A missing rate means no boundary in the 0% to 40% search.
- **Green** requires a base gap per owner of at least 5% of the full building price, a nonnegative stress gap and at least 15 sales. **Amber** covers remaining base gaps down to −5% of price. **Red** applies below that or above the standard FHA ceiling for the live-in case. The ceiling blocks San Francisco. Check county limits separately. The thin samples in Atlanta, Birmingham and Las Vegas cannot qualify for green.
- **First green** shows the first qualifying purchase year under **base / bull / bear** rate paths. Now means 2026 for all three. A dash means no qualifying purchase through 2036. Each delay starts a fresh ten-year hold. The benchmark moves linearly to 5.75% / 4.50% / 8.00% by 2030 and then stays there. Before purchase, prices rise 2.5% a year, rent 3.5%, maintenance floors 3% and insurance 4%. Investor notes retain the 0.75-point spread. The dates are conditional judgments with no assigned odds.

By 2036 the number of markets qualifying at least once is **16 / 24 / 9** for residents and **12 / 14 / 7** for rentals. This includes those already green. Under the central path, Baltimore, Milwaukee, Buffalo and Virginia Beach first qualify in 2028 as live-in purchases. Albany first qualifies as a rental in 2028. A first green date does not guarantee a better result from waiting. The Buy vs Rent view holds the sale date constant for that comparison.

## Live-in ranking

| Rank | Metro | Wins | Historical | Yield | Base | Stress | Parity note / yield | Signal | First green |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1 | Detroit, MI | 100.0% | +$75,447 | 21.26% | +$97,581 | +$56,121 | 16.77% / 12.61% | Green | Now |
| 2 | Memphis, TN | 100.0% | +$51,785 | 19.23% | +$79,446 | +$40,278 | 14.97% / 12.17% | Green | Now |
| 3 | Pittsburgh, PA | 100.0% | +$77,715 | 16.39% | +$89,404 | +$51,148 | 13.96% / 10.39% | Green | Now |
| 4 | Rochester, NY | 100.0% | +$62,997 | 16.48% | +$74,672 | +$34,778 | 12.81% / 11.57% | Green | Now |
| 5 | Cleveland, OH | 100.0% | +$36,353 | 15.81% | +$60,112 | +$23,495 | 12.22% / 11.40% | Green | Now |
| 6 | Indianapolis, IN | 100.0% | +$67,429 | 14.47% | +$65,623 | +$24,606 | 11.70% / 10.49% | Green | Now |
| 7 | Philadelphia, PA | 100.0% | +$86,202 | 13.10% | +$73,972 | +$23,920 | 10.73% / 10.03% | Green | Now |
| 8 | Albany, NY | 100.0% | +$58,010 | 12.65% | +$53,275 | +$5,993 | 9.93% / 10.31% | Green | Now |
| 9 | Cincinnati, OH | 100.0% | +$44,237 | 12.30% | +$43,344 | +$1,833 | 9.74% / 10.11% | Green | Now |
| 10 | Baltimore, MD | 93.8% | +$66,956 | 11.20% | +$42,406 | −$11,484 | 8.97% / 9.69% | Amber | 2028 / 2027 / — |
| 11 | Milwaukee, WI | 100.0% | +$34,795 | 11.82% | +$31,667 | −$10,591 | 8.95% / 10.31% | Amber | 2028 / 2027 / — |
| 12 | Buffalo, NY | 100.0% | +$49,957 | 12.77% | +$26,215 | −$13,637 | 8.81% / 11.35% | Amber | 2028 / 2028 / — |
| 13 | Virginia Beach, VA | 75.0% | +$51,271 | 10.61% | +$31,216 | −$21,153 | 8.48% / 9.51% | Amber | 2028 / 2028 / — |
| 14 | Birmingham, AL | 100.0% | +$34,189 | 11.80% | +$22,389 | −$20,022 | 8.56% / 10.60% | Amber | — / — / — |
| 15 | Louisville, KY | 100.0% | +$16,568 | 12.16% | +$20,144 | −$22,957 | 8.52% / 11.04% | Amber | 2030 / 2028 / — |
| 16 | Columbus, OH | 100.0% | +$62,180 | 10.49% | +$7,433 | −$36,018 | 7.60% / 10.17% | Amber | 2030 / 2029 / — |
| 17 | Charlotte, NC | 100.0% | +$54,994 | 10.20% | +$6,590 | −$45,281 | 7.52% / 9.95% | Amber | 2033 / 2029 / — |
| 18 | Atlanta, GA | 100.0% | +$52,628 | 9.27% | −$10,147 | −$63,142 | 6.85% / 9.60% | Amber | — / — / — |
| 19 | Nashville, TN | 100.0% | +$77,348 | 9.34% | −$8,961 | −$62,974 | 6.89% / 9.64% | Amber | — / 2030 / — |
| 20 | Grand Rapids, MI | 62.5% | +$30,543 | 9.42% | −$15,504 | −$66,624 | 6.59% / 9.96% | Amber | — / 2030 / — |
| 21 | St. Louis, MO | 100.0% | +$23,798 | 10.40% | −$9,185 | −$53,807 | 6.74% / 10.82% | Amber | — / 2030 / — |
| 22 | Riverside, CA | 56.3% | +$30,415 | 8.28% | −$41,447 | −$117,550 | 6.23% / 9.11% | Red | — / 2030 / — |
| 23 | Fresno, CA | 43.8% | −$10,863 | 7.96% | −$41,404 | −$94,911 | 5.84% / 9.12% | Red | — / 2033 / — |
| 24 | Minneapolis, MN | 56.3% | +$14,116 | 9.10% | −$29,893 | −$85,444 | 6.11% / 10.05% | Red | — / 2034 / — |
| 25 | Kansas City, MO | 62.5% | +$11,623 | 9.65% | −$23,311 | −$71,205 | 6.15% / 10.58% | Red | — / 2035 / — |
| 26 | Chicago, IL | 37.5% | −$18,492 | 9.71% | −$39,147 | −$104,502 | 5.97% / 10.77% | Red | — / 2034 / — |
| 27 | Hartford, CT | 43.8% | −$13,683 | 9.16% | −$65,810 | −$126,655 | 5.06% / 10.95% | Red | — / — / — |
| 28 | Tampa, FL | 75.0% | +$17,877 | 10.28% | −$38,590 | −$106,857 | 5.71% / 11.58% | Red | — / — / — |
| 29 | Raleigh, NC | 37.5% | −$8,990 | 7.75% | −$72,156 | −$127,257 | 4.66% / 9.91% | Red | — / — / — |
| 30 | Sacramento, CA | 43.8% | −$17,796 | 6.73% | −$128,777 | −$200,118 | 4.23% / 9.19% | Red | — / — / — |
| 31 | Providence, RI | 37.5% | −$23,276 | 7.32% | −$118,215 | −$191,573 | 4.34% / 9.69% | Red | — / — / — |
| 32 | New York, NY | 37.5% | −$48,493 | 7.36% | −$201,504 | −$319,497 | 4.25% / 9.81% | Red | — / — / — |
| 33 | Richmond, VA | 50.0% | +$1,348 | 6.77% | −$105,775 | −$163,218 | 4.14% / 9.34% | Red | — / — / — |
| 34 | Boston, MA | 37.5% | −$14,160 | 6.79% | −$216,506 | −$321,321 | 3.75% / 9.62% | Red | — / — / — |
| 35 | Phoenix, AZ | 43.8% | −$19,828 | 6.21% | −$126,009 | −$183,677 | 3.63% / 9.19% | Red | — / — / — |
| 36 | San Antonio, TX | 93.8% | +$24,298 | 8.94% | −$63,040 | −$108,907 | 4.10% / 11.60% | Red | — / — / — |
| 37 | Portland, OR | 68.8% | +$5,911 | 6.14% | −$153,916 | −$216,622 | 3.33% / 9.34% | Red | — / — / — |
| 38 | Los Angeles, CA | 50.0% | −$2,219 | 5.69% | −$293,679 | −$397,133 | 2.87% / 9.20% | Red | — / — / — |
| 39 | Oklahoma City, OK | 62.5% | +$6,613 | 7.90% | −$77,661 | −$124,114 | 3.49% / 11.01% | Red | — / — / — |
| 40 | Las Vegas, NV | 43.8% | −$23,575 | 5.27% | −$188,244 | −$249,135 | 2.56% / 9.07% | Red | — / — / — |
| 41 | Orlando, FL | 50.0% | +$6,060 | 8.15% | −$122,545 | −$200,039 | 3.29% / 11.40% | Red | — / — / — |
| 42 | Washington, DC | 37.5% | −$30,535 | 5.23% | −$320,322 | −$409,722 | 1.94% / 9.46% | Red | — / — / — |
| 43 | San Jose, CA | 18.8% | −$107,505 | 4.73% | −$586,634 | −$737,052 | 1.80% / 9.00% | Red | — / — / — |
| 44 | San Diego, CA | 31.3% | −$55,858 | 4.84% | −$432,081 | −$544,810 | 1.72% / 9.22% | Red | — / — / — |
| 45 | Salt Lake City, UT | 37.5% | −$10,556 | 4.62% | −$254,016 | −$318,960 | 1.67% / 9.06% | Red | — / — / — |
| 46 | Seattle, WA | 31.3% | −$42,970 | 4.98% | −$327,059 | −$412,523 | 1.64% / 9.43% | Red | — / — / — |
| 47 | Austin, TX | 100.0% | +$35,518 | 6.96% | −$151,065 | −$209,289 | 2.09% / 11.20% | Red | — / — / — |
| 48 | Denver, CO | 50.0% | +$1,109 | 5.59% | −$238,274 | −$319,512 | 1.81% / 9.92% | Red | — / — / — |
| 49 | Miami, FL | 50.0% | +$8,961 | 7.48% | −$230,058 | −$342,169 | 2.22% / 11.56% | Red | — / — / — |
| 50 | Houston, TX | 93.8% | +$17,945 | 6.72% | −$162,839 | −$220,397 | 1.67% / 11.26% | Red | — / — / — |
| 51 | Dallas, TX | 100.0% | +$28,497 | 6.43% | −$189,932 | −$252,406 | 1.36% / 11.18% | Red | — / — / — |
| 52 | San Francisco, CA | 0.0% | −$306,838 | 3.86% | −$781,258 | −$928,658 | 0.39% / 9.18% | Red | — / — / — |
| 53 | Jacksonville, FL | 31.3% | −$29,291 | 6.61% | −$192,939 | −$267,590 | 1.12% / 11.52% | Red | — / — / — |

## Rental ranking

| Rank | Metro | Wins | Historical | Yield | Base | Stress | Parity note / yield | Signal | First green |
| ---: | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| 1 | Detroit, MI | 100.0% | +$58,806 | 21.26% | +$78,124 | +$33,848 | 17.95% / 13.99% | Green | Now |
| 2 | Pittsburgh, PA | 100.0% | +$69,378 | 16.39% | +$75,311 | +$34,927 | 15.37% / 11.13% | Green | Now |
| 3 | Memphis, TN | 100.0% | +$34,343 | 19.23% | +$59,431 | +$17,716 | 15.54% / 13.62% | Green | Now |
| 4 | Rochester, NY | 100.0% | +$54,283 | 16.48% | +$59,797 | +$17,241 | 13.81% / 12.44% | Green | Now |
| 5 | Cleveland, OH | 100.0% | +$22,875 | 15.81% | +$45,828 | +$6,794 | 12.94% / 12.33% | Green | Now |
| 6 | Indianapolis, IN | 100.0% | +$53,232 | 14.47% | +$47,904 | +$4,151 | 12.24% / 11.42% | Green | Now |
| 7 | Philadelphia, PA | 100.0% | +$72,291 | 13.10% | +$56,725 | +$4,056 | 11.48% / 10.66% | Green | Now |
| 8 | Albany, NY | 100.0% | +$49,067 | 12.65% | +$38,341 | −$11,886 | 10.51% / 10.93% | Amber | 2028 / 2027 / — |
| 9 | Cincinnati, OH | 100.0% | +$30,591 | 12.30% | +$29,844 | −$14,368 | 10.24% / 10.75% | Amber | 2029 / 2028 / — |
| 10 | Baltimore, MD | 75.0% | +$52,186 | 11.20% | +$26,948 | −$30,213 | 9.42% / 10.21% | Amber | 2030 / 2029 / — |
| 11 | Milwaukee, WI | 100.0% | +$28,928 | 11.82% | +$14,858 | −$29,730 | 9.03% / 11.08% | Amber | 2032 / 2029 / — |
| 12 | Virginia Beach, VA | 68.8% | +$38,213 | 10.61% | +$13,218 | −$41,785 | 8.67% / 10.12% | Amber | 2033 / 2029 / — |
| 13 | Buffalo, NY | 100.0% | +$38,280 | 12.77% | +$517 | −$40,881 | 8.02% / 12.74% | Amber | — / 2031 / — |
| 14 | Columbus, OH | 100.0% | +$49,422 | 10.49% | −$8,290 | −$54,319 | 7.44% / 10.86% | Amber | — / 2035 / — |
| 15 | Birmingham, AL | 93.8% | +$23,761 | 11.80% | −$2,111 | −$47,030 | 7.82% / 11.92% | Amber | — / — / — |
| 16 | Louisville, KY | 81.3% | +$7,168 | 12.16% | +$1,719 | −$45,076 | 8.12% / 12.06% | Amber | — / — / — |
| 17 | Charlotte, NC | 100.0% | +$39,913 | 10.20% | −$11,854 | −$67,354 | 7.30% / 10.66% | Amber | — / — / — |
| 18 | Atlanta, GA | 100.0% | +$34,455 | 9.27% | −$28,953 | −$84,737 | 6.56% / 10.25% | Red | — / — / — |
| 19 | Riverside, CA | 62.5% | +$11,831 | 8.28% | −$56,074 | −$136,624 | 6.22% / 9.43% | Red | — / — / — |
| 20 | Nashville, TN | 100.0% | +$65,328 | 9.34% | −$30,148 | −$87,227 | 6.47% / 10.40% | Red | — / — / — |
| 21 | Grand Rapids, MI | 68.8% | +$18,033 | 9.42% | −$30,664 | −$85,334 | 6.32% / 10.51% | Red | — / — / — |
| 22 | Fresno, CA | 37.5% | −$22,893 | 7.96% | −$52,004 | −$108,622 | 5.69% / 9.45% | Red | — / — / — |
| 23 | Minneapolis, MN | 56.3% | +$5,235 | 9.10% | −$48,077 | −$107,440 | 5.61% / 10.67% | Red | — / — / — |
| 24 | St. Louis, MO | 75.0% | +$12,324 | 10.40% | −$28,697 | −$76,606 | 5.97% / 11.76% | Red | — / — / — |
| 25 | Chicago, IL | 25.0% | −$44,329 | 9.71% | −$64,016 | −$133,483 | 5.27% / 11.49% | Red | — / — / — |
| 26 | Kansas City, MO | 43.8% | −$600 | 9.65% | −$44,959 | −$96,059 | 5.22% / 11.53% | Red | — / — / — |
| 27 | Hartford, CT | 37.5% | −$38,708 | 9.16% | −$88,211 | −$152,824 | 4.13% / 11.61% | Red | — / — / — |
| 28 | New York, NY | 37.5% | −$115,823 | 7.36% | −$220,213 | −$344,706 | 3.69% / 10.11% | Red | — / — / — |
| 29 | Sacramento, CA | 37.5% | −$35,258 | 6.73% | −$145,494 | −$220,673 | 3.52% / 9.59% | Red | — / — / — |
| 30 | Providence, RI | 31.3% | −$45,597 | 7.32% | −$136,839 | −$214,870 | 3.56% / 10.11% | Red | — / — / — |
| 31 | Richmond, VA | 37.5% | −$15,514 | 6.77% | −$123,047 | −$183,382 | 3.23% / 9.88% | Red | — / — / — |
| 32 | Boston, MA | 31.3% | −$64,477 | 6.79% | −$228,131 | −$339,008 | 3.14% / 9.83% | Red | — / — / — |
| 33 | Raleigh, NC | 37.5% | −$23,795 | 7.75% | −$92,662 | −$151,467 | 3.60% / 10.64% | Red | — / — / — |
| 34 | Phoenix, AZ | 43.8% | −$18,907 | 6.21% | −$142,972 | −$203,714 | 2.57% / 9.74% | Red | — / — / — |
| 35 | Portland, OR | 43.8% | −$9,758 | 6.14% | −$171,157 | −$236,973 | 2.22% / 9.82% | Red | — / — / — |
| 36 | Los Angeles, CA | 37.5% | −$36,860 | 5.69% | −$300,553 | −$409,454 | 2.07% / 9.37% | Red | — / — / — |
| 37 | Tampa, FL | 56.3% | +$6,263 | 10.28% | −$75,295 | −$149,639 | 4.03% / 12.97% | Red | — / — / — |
| 38 | Las Vegas, NV | 43.8% | −$38,743 | 5.27% | −$203,809 | −$267,772 | 1.23% / 9.55% | Red | — / — / — |
| 39 | San Jose, CA | 6.3% | −$134,844 | 4.73% | −$584,617 | −$742,496 | 0.76% / 9.05% | Red | — / — / — |
| 40 | Washington, DC | 31.3% | −$109,236 | 5.23% | −$330,029 | −$423,722 | 0.68% / 9.72% | Red | — / — / — |
| 41 | San Diego, CA | 25.0% | −$105,018 | 4.84% | −$439,383 | −$557,709 | 0.48% / 9.42% | Red | — / — / — |
| 42 | San Antonio, TX | 68.8% | +$6,815 | 8.94% | −$89,691 | −$138,805 | 1.98% / 12.97% | Red | — / — / — |
| 43 | Seattle, WA | 18.8% | −$56,248 | 4.98% | −$336,013 | −$425,684 | 0.27% / 9.70% | Red | — / — / — |
| 44 | Salt Lake City, UT | 37.5% | −$19,502 | 4.62% | −$269,972 | −$337,994 | 0.03% / 9.53% | Red | — / — / — |
| 45 | Oklahoma City, OK | 37.5% | −$9,446 | 7.90% | −$100,573 | −$150,857 | 1.45% / 12.14% | Red | — / — / — |
| 46 | San Francisco, CA | 0.0% | −$464,411 | 3.86% | −$786,561 | −$939,995 | — / 9.39% | Red | — / — / — |
| 47 | Denver, CO | 25.0% | −$26,283 | 5.59% | −$266,735 | −$354,593 | — / 10.60% | Red | — / — / — |
| 48 | Orlando, FL | 43.8% | −$10,034 | 8.15% | −$160,244 | −$245,404 | 0.99% / 12.59% | Red | — / — / — |
| 49 | Austin, TX | 68.8% | +$11,843 | 6.96% | −$183,385 | −$245,504 | — / 12.43% | Red | — / — / — |
| 50 | Houston, TX | 37.5% | −$3,555 | 6.72% | −$194,857 | −$256,328 | — / 12.49% | Red | — / — / — |
| 51 | Dallas, TX | 75.0% | +$9,986 | 6.43% | −$223,620 | −$290,409 | — / 12.35% | Red | — / — / — |
| 52 | Miami, FL | 37.5% | −$20,740 | 7.48% | −$287,329 | −$410,617 | — / 12.80% | Red | — / — / — |
| 53 | Jacksonville, FL | 18.8% | −$56,395 | 6.61% | −$232,757 | −$314,889 | — / 12.86% | Red | — / — / — |

## Original and public estimates

The public version rounds building prices to $1,000, discounted rents to $10 and annual premiums to $25 before rerunning the model. Against the original input precision, **all 106 current signals agree**. The median absolute change in base gap is $360 for residents and $344 for rentals. Maximum changes are $1,293 and $1,272. All live-in ranks agree. Minneapolis moves from 24th to 23rd and St. Louis from 23rd to 24th among rentals. No other rental rank changes.

The revised rate solver searches the actual investor note down to 0%. The older search added a 0.75-point spread to a nonnegative benchmark, hiding four positive thresholds below 0.75%. See the [reconciliation](audit.md) for the original precision values. A mathematical threshold can lie far outside available financing terms.

### Evidence and limitations

- [Published markets](../site/data/markets.js) supplies the current inputs, scores, gross yields, thresholds, signal years and single-variable sensitivities. [Screen construction](../legacy/screen.cjs) documents the formulas. [Historical outcomes](../site/data/history.js) supplies 16 ten-year gaps for each market and strategy. Results use one vote per observation.
- [Redfin](https://www.redfin.com/news/data-center/downloads/) supplies pooled two- to four-unit sale prices. The snapshot uses the median of monthly medians for September–November 2026. [Zillow](https://www.zillow.com/research/data/) supplies October multifamily rent, discounted to 90%. These are separate samples. A duplex-only median, matched lease and inspection could change the order.
- [FHFA](https://www.fhfa.gov/data/hpi/datasets) supplies broad home-price paths, [BLS](https://www.bls.gov/cpi/) supplies earlier rent trends and [Census HVS](https://www.census.gov/housing/hvs/data/rates.html) supplies vacancy across rental structures. Historical backcasts use later anchors. Geographic boundaries and housing types can differ. Historical tax and insurance paths rely on proxies. See the [source register](../DATA_SOURCES.md) and [geography guide](warehouse.md).
- [Freddie Mac](https://www.freddiemac.com/pmms/pmms_archives) supplies the December 10 rate proxy. Verify [FHA limits](https://www.hud.gov/news/hud-no-25-145), terms, insurance, local law, capital work, ownership arrangements and actual rent before making an offer. No individual's finances enter the calculations.

### Reproduce the additional screen

Run the following JavaScript in Node from the project root. The checked-in data and risk engine suffice. The two strategy indices select live-in first and rental second.

```js
global.window = global
require('./site/data/markets.js')
require('./site/data/history.js')
const risk = require('./site/sim.js')
for (const i of [0, 1]) {
  const ranked = [...Markets].sort((a, b) => a.cases[i].rank - b.cases[i].rank)
  for (const city of ranked) {
    const c = city.cases[i]
    const h = LegacyHistory.rows[city.id][i].gaps[9]
    const wins = h.filter(g => g > 0).length
    const paths = risk.simulate(risk.defaults(city, Boolean(i)), 10000)
    const p10 = paths.bands.at(-1)[1]
    const pass = c.sig === 'Green' && wins >= 12 &&
      Math.min(c.alt, c.lower, c.rehab) > 0 && c.first >= 0 && p10 > 0
    console.log(i, c.rank, city.n, wins, c.gap, c.stress, p10, paths.tail, pass)
  }
}
```

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.
