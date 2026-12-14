# What survives a change in price window?

[Inspect local rents](https://kejjeh.github.io/real-estate-intelligence/#rents/54/owner) · [First pass](pilot-results.md) · [Building cash flows](diligence.md) · [Tests](../tests/decision.cjs)

## Results on December 14, 2026

To reproduce the counts, run `node qa/pilot.cjs` from the repository root. The original release is [c54797b](https://github.com/Kejjeh/real-estate-intelligence/tree/c54797b06cf203ab5a4106e490d2629a8383327b). Use its data files with the [audit script](../qa/pilot.cjs) for this exact snapshot. Scheduled updates may change these figures.

No building has passed due diligence. These calculations combine historical transfers, a 2020–24 all-building rent survey, two equal owners, two bedrooms per unit, $150 of monthly tenant utilities, $25,000 of initial work, and proxy operating and financing costs. All amounts below are nominal and before personal income taxes.

| Geography | Usable pooled ZIP screens | Recent median available | At least 10 recent locations and no sample or mix flag | Live-in clears both screens in that subset | Rental clears both |
| --- | ---: | ---: | ---: | ---: | ---: |
| Allegheny County | 46 | 12 | 3 | 0 | 0 |
| Milwaukee city | 24 | 23 | 17 | 0 | 0 |
| Rochester city | 13 | 13 | 12 | 1 | 0 |
| Cuyahoga County | 36 | 27 | 17 | 0 | 0 |
| Buffalo city | 15 | 0 | 0 | — | — |
| Total | 134 | 75 | 49 | 1 | 0 |

The overlapping windows share records. They test sensitivity, not out-of-sample performance. The selected five jurisdictions do not represent all neighborhoods or investment opportunities. No probability of success can be inferred. Buffalo's latest mapped transfer in the release is September 22, 2025. A fresh download can contain old transactions. In Cleveland ZIP 44114 the low reference clears both thresholds, but just five recent locations qualify and the rent proxy poorly represents duplexes.

## Rochester 14621

Select 14621 on the Local rents page. Of 288 transfers with an $85,000 pooled median, 72 recent mapped locations have a $94,000 median. The $899 low proxy is $1,087 gross rent less a $38 survey margin and $150 for utilities. The live-in requirement rises from $855 to $897 per unit before stress. At the new median, the remaining $2 per unit is consistent with a tiny $406 modeled ten-year lead versus the fund per owner while consuming $289 of property cash per owner per month in the first year. Renting both requires $979 per unit. These narrowly defined ZIP stress tests assume equal units, no offline months and no management fee.

Choose **Test recent median with low rent**. The separate building model starts from $94,000 and $899. Replace all placeholders before relying on it. The planning and severe cases have different assumptions from the ZIP stress test. The severe scenario includes the month 24 shock even if the owners exit then.

| Per owner | Live in one | Rent both |
| --- | ---: | ---: |
| Planning monthly cash in year one | −$251 | +$183 |
| Planning ten-year gap vs fund | +$34,598 | +$23,742 |
| Severe purchase cash including work | $21,805 | $31,910 |
| Severe monthly cash in year one | −$458 | −$174 |
| Severe total funding through ten-year sale | $77,931 | $41,566 |
| Severe ten-year gap vs fund | −$63,772 | −$77,070 |
| Alternate severe exit after 24 months, net proceeds | −$1,918 | +$8,667 |

Negative sale proceeds mean extra cash to clear the modeled loan and sale expenses. Funding is cash committed over time. The wealth difference includes the opportunity cost of that money. Never add those measures. Actual results can be worse, including if a partner cannot contribute. The $2 margin is too small to support a purchase decision.

## Computation and review

- Compare each historical price with the median of the 365 calendar dates ending on source retrieval. Require the same direct site ZIP, a qualifying mapped transfer, and at least five separate rounded coordinate pairs. Use the newest observation per pair and exclude conflicting prices on that date. Rounding can merge buildings. Geocoding, changing building mix, nonmarket transactions and last-sale censoring can shift the median. Buffalo uses a separate grouped export from the same print-key join. Its aggregate must agree with the retrieval date, pooled count and median.
- The count of 49 further requires ten recent locations, ten pooled sales, and the [rent composition screen](rents.md). The 5% headroom label is a warning threshold chosen for review. It is not an error bound. Always verify concessions, collections, utility obligations, nearby comparable signed leases and actual asking prices.
- The comparable-sales panel removes each of the selected transfers once and recomputes the median. With just five records it withholds the reduced estimates. The relocation panel separately tests whether removing each single weighted factor changes the rounded preference. Unrated items and dealbreakers block that conclusion.
- For each strategy use the building worksheet to sum annual dollar estimates of local, county, school and other charges less confirmed credits. Reconcile the primary annual premium and extra policies separately. These manual figures require evidence. Use zero only where appropriate and avoid double counting combined bills. Editing clears confirmations.
- Management is a percentage of collected rent. Scheduled replacement is a nominal bill in the chosen month, outside the recurring budget, initial work and separate stress failure. Funding through exit equals starting cash plus the largest cumulative property deficit, checking both before and after sale. Assume surpluses remain available for bills. Exclude avoided rent. The fund comparison instead reinvests monthly differences. A 24-month sale uses the balance after payment 24 and two years of price change. Personal expenses, taxes on income and gains, lender reserves and affordability are separate.
- Run `node tests/decision.cjs` for the independent scheduled payment and early-exit tests, `node tests/rents.cjs` for both sides of rent thresholds and `node tests/independent.cjs` for the benchmark valuation checks. Arithmetic agreement does not validate source inputs.

## Coverage and monitoring

Nine original area studies, ten supplemental rolls and seven additional New York county summaries cover 26 distinct metros. Only 19 belong to the initial 25-tract study. Memphis, Louisville, Birmingham, Allentown, Scranton and Akron still lack qualifying assessor coverage here. Seven studies have mapped public transfers. Individual county coverage varies.

The [state final rolls](https://data.ny.gov/d/7vem-aaz7) provide 26,044 class 220 and 4,019 class 230 rows in ten additional counties across Binghamton, Elmira, Glens Falls, Ithaca, Kingston, Kiryas Joel–Poughkeepsie–Newburgh and Watertown. The [builder](../pipeline/ny_counts.py) checks municipal subtotals, county groups and the combined total. Run it with no arguments to detect changes and with `--write` only after review. Counts are coded roll rows. These data do not establish legal unit count or current listings.

Acquisitions links to external city searches in the five pilot markets. For provider updates each buyer must separately save the same filters. The site sends no private searches, invitations or push notifications. [Authorized CSV monitoring and calendar reminders](alerts.md) work locally. A changed preview requires another confirmation. Review reminders can now be scheduled for any open record, including a new listing.
