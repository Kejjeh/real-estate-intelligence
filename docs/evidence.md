# How strong is the evidence for each city?

[Cities](https://kejjeh.github.io/real-estate-intelligence/#cities/28/rental) · [Source register](../DATA_SOURCES.md) · [Calculation](../site/evidence.js) · [Tests](../tests/evidence.cjs)

The data confidence grade describes the depth and geographic fit of the inputs used for a metro comparison. It stays the same across financing choices. A strong sample can support an unfavorable investment result. A profitable scenario can rest on a small sample.

**These are judgment calls.** The grade measures relative evidence among the 53 investment markets. A score of 90 gives no probability of making money. A score of 100 still relies on several broad proxies. Only those markets with the full benchmark receive this grade. General Census profiles and individual listings do not inherit one.

## December 13, 2026 snapshot

| Grade | Points | Markets | Interpretation |
|---|---:|---:|---|
| A · Strong | 85–100 | 8 | Deeper sales evidence and greater geographic overlap |
| B · Moderate | 60–84 | 28 | Some coverage or geographic compromises |
| C · Limited | 35–59 | 14 | Local comparable sales deserve particular attention |
| D · Sparse | 0–34 or fewer than 15 sales | 3 | A small sample can easily change the result |

### All 53 markets by grade

- **A** · Buffalo, Cleveland, Houston, Milwaukee, Minneapolis, Pittsburgh, Providence, San Diego.
- **B** · Albany, Austin, Boston, Chicago, Cincinnati, Columbus, Dallas, Detroit, Grand Rapids, Hartford, Indianapolis, Kansas City, Los Angeles, Miami, New York, Philadelphia, Phoenix, Portland, Riverside, Rochester, Sacramento, San Antonio, San Francisco, San Jose, Seattle, St. Louis, Tampa, Virginia Beach.
- **C** · Baltimore, Charlotte, Denver, Fresno, Jacksonville, Louisville, Memphis, Nashville, Oklahoma City, Orlando, Raleigh, Richmond, Salt Lake City, Washington.
- **D** · Atlanta, Birmingham, Las Vegas.

## Scoring rules

| Input | Points | How the calculation works |
|---|---:|---|
| Recent Redfin sales | 0–60 | Sum reported two- to four-unit sales for September through November 2026. Use 60 for at least 150, 40 for 50–149, 20 for 15–49 and zero for fewer than 15. The last group is always D. |
| Geographic alignment | 0–20 | Add 10 if the benchmark FHFA code equals the Census metro code and another 10 if the Redfin code equals it. Code agreement only checks nominal coverage. |
| Early rent evidence | 0–10 | Award 10 for local CPI rent histories, 5 for the Washington–Baltimore or Los Angeles–Riverside shared series and zero for a regional series. |
| Owner tax geography | 0–10 | Award 10 for the metro tax proxy. Rochester, Albany and Hartford rely on counties, and New York uses a city assumption. These four receive zero here. |

Recent sales receive the greatest weight because the building price sets the debt, closing cash and value at sale. Sales counts can identify thin evidence even though they cannot reveal the dispersion of sale prices. Sample bands do not measure renovation quality, type mix or selection bias. The benchmark uses a median of monthly medians, so a high volume month does not have greater influence on price.

The FHFA series covers a metro division in 13 of the 53 markets. Redfin and FHFA codes differ from one another in Atlanta, Cleveland, Tampa and Washington. Some differences can reflect older definitions. Equal codes cannot ensure identical boundaries across time or matching Zillow geographies. The geographic penalty is intentionally conservative.

The rent component applies to reconstructed early rents. The local multifamily Zillow series starts in 2015 for 52 markets and 2017 for Birmingham. Earlier levels are estimated by scaling the first rent observation with the CPI rent series. Of the 16 markets with local or shared early series, four use the shared codes A311 or A421. The remaining 37 use a Census region. The common discount to 90% of the multifamily index is an assumption for all 53 markets.

Local tax rates vary with exemptions, classification, parcel history and reassessment. Even a geographically matched metro estimate can miss a large reset after a sale. A local estimate can be better for a specific property than a metropolitan one. The tax component rewards geographic consistency with the comparison unit.

All markets use state insurance estimates, a broader rental vacancy survey, a single-family price index and pooled small-building prices. These common limitations do not affect relative points. The Detroit neighborhood pilot and Milwaukee municipal offers do not replace metro inputs. No grade certifies owner occupancy, unit legality, loan eligibility, condition, leases, landlord rules, insurance availability or personal suitability.

## Evidence-backed opportunities

The sorting index starts with the selected strategy’s stressed ten-year advantage per owner as a percentage of the **entire building price**. Subtract 0 points for A, 5 for B, 10 for C or 15 for D. Higher values rank first within the applicable selection. A negative margin becomes more negative when evidence is weaker. Multiplication by a fractional weight could have inadvertently favored weak evidence on losing deals.

For example, Detroit has 40 points for sales, zero for the two division codes, 10 for early rent history and 10 for tax geography. Its B subtracts five points. Pittsburgh has 60, 20, zero and 10 respectively. Its A makes no deduction. In the pure rental snapshot their adjusted indices are approximately 19 apiece. Treat a small difference as a practical tie. The penalty is an illustrative search preference with no empirical return interpretation.

The signal, dollar projections, historical wins, break-evens and original ranks stay unchanged. The grades do not model uncertainty intervals or adjust rents, prices or forecasts.

## Review the next update

After updating the frozen investment sample, review the sales period and bands, area-code changes, CPI mappings, tax exceptions and proxy assumptions. Update the city list and the expected counts in the tests. Run `node tests/evidence.cjs` from the project root. Missing sales bands or unsupported metros should stay outside the graded set.

[Redfin Data Center](https://www.redfin.com/news/data-center/) · [Data Provided by Zillow Group.](https://www.zillow.com/research/data/)
