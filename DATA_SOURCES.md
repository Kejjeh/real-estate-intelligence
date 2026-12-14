# Data sources and assumptions

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.

The December 13, 2026 benchmark contains 53 metros and uses a different data vintage for each variable. Its public figures are derived model estimates. The wider Census screen has separate coverage. Vendor extracts are local inputs. Check source terms before reuse. Revised histories and later anchors introduce hindsight. A release date, an observation period and the date of this snapshot can all differ.

## Additional December 13, 2026 evidence

- The [Detroit study](docs/areas.md) links the city assessor roll, neighborhood boundaries, aggregation logic and source run. Only grouped records and simplified outlines enter the site. The 2023–25 last-transfer distribution has a different geography, mix and time window from the metro estimate.
- The [Milwaukee sample](docs/deals.md#milwaukee-city-property-sample) uses the city’s extended property list for addresses, asking prices and permitted buyer types. Underwriting remains conditional on private estimates. Check current availability and sale terms at the source.
- The [replay](docs/replay.md) uses the frozen historical reconstruction. The [new model test](docs/validation.md) uses the same FHFA input digest as the broader geography file. Game shocks and portfolio examples are authored hypothetical events with no assigned frequency.
- The [question classifier](docs/analyst.md) uses authored example questions only. The application does not upload private queries or investment inputs.

- [Eight Census ACS tables](docs/context.md) provide the 11 housing and remote-work indicators, along with selected 90% margins. All 387 metropolitan codes match. The [county and tract guide](docs/districts.md) specifies boundaries, denominators, excluded observations and suppression. The wider [financial screen](docs/atlasstudy.md) uses these separate inputs without replacing the frozen sale-based history.
- [Government guidance for 53 markets](docs/checks.md) identifies city, county or state sources and property-level verification questions. A metropolitan area can contain multiple legal jurisdictions. These links replace the original general landlord prompts in the active interface.

## Local price and forecast extension

See the [field guide](docs/fieldwork.md) for sources and assumptions. The [HMDA public API](https://ffiec.cfpb.gov/documentation/api/data-browser/) provides 2025 origination values. [Redfin](https://www.redfin.com/news/data-center/) provides input to pooled two-to-four-unit estimates. [Data Provided by Zillow Group.](https://www.zillow.com/research/data/) The [property register](site/data/properties.js) gives the listing links. Weekly [FHFA](https://www.fhfa.gov/data/hpi/datasets) checks update the independent growth record while the comparison studies retain their original vintages.

## National data

Start with the [warehouse guide](docs/warehouse.md) for Census geography, public refreshes, gaps and optional private inputs. The [benchmark audit](docs/audit.md) covers reconciliation, sample sizes, checks and limitations. Public sources may be revised. Preserve vintage metadata before updating.

## Variable register

| Variable and source | Coverage | Classification | Construction and caveat |
|---|---|---|---|
| **Population** · [Census Vintage 2025](https://www.census.gov/data/datasets/time-series/demo/popest/2020s-total-metro-and-micro-statistical-areas.html) | July 2020–25 · annual | Federal estimate | Persons per CBSA. Rank the 50 states and DC by 2025 population, excluding divisions and territories. The 53-market study adds Buffalo, Rochester and Albany to the largest 50. Its remote-work screen assumes 750,000 residents and rent data. All pass. Verify work hours, internet, transport and neighborhood fit separately. |
| **Geography** · [TIGERweb metros](https://tigerweb.geo.census.gov/tigerwebmain/Files/acs25/tigerweb_acs25_metro_cbsa_us.html), [Divisions](https://tigerweb.geo.census.gov/tigerwebmain/Files/bas26/tigerweb_bas26_metdiv_2025_acs25_us.html) | 2025 delineations | Crosswalk | Census metropolitan CBSA codes and centers define the wider screen. Use a central division when FHFA splits a metro. Legacy FHFA / Redfin pairings include Washington 47764 / 47894, Cleveland 17410 / 17460, Tampa 45294 / 45300 and Atlanta 12054 / 12060. Zillow areas can differ from both. A shared city name does not ensure shared boundaries. |
| **Building price and sales** · [Redfin Data Center](https://www.redfin.com/news/data-center/downloads/) | Jan 2012–Nov 2026 · monthly | Pooled 2–4 units | Redfin Housing Market Tracker by Property Type, Multi-Family (2–4 Units), nonseasonally adjusted. Take the median of monthly median sale prices in dollars and sum reported sales from October–December. The snapshot uses September–November 2026. Birmingham has two months in 2013–15 and 2017. Equal month weights and changing unit counts can distort the duplex estimate. Fewer than 15 reported sales cannot confirm green. |
| **Resale value and early entry** · [FHFA HPI](https://www.fhfa.gov/data/hpi/datasets) | 2000 Q1–2026 Q3 · quarterly | Broad proxy | FHFA all-transactions HPI tracks single-family properties and includes refinance appraisals. Multiply entry by the change in Q4 index levels for each exit. For 2000–11 multiply the local index by the median price-to-index multiple from 2012–25. The alternate test applies the Q3 2026 multiple to all starts. Both backcasts use later observations. |
| **Rent per unit** · [Zillow Research](https://www.zillow.com/research/data/) | Dec 2015–Oct 2026 · monthly | Broad proxy | Use December smoothed, nonseasonally adjusted multifamily Zillow Observed Rent Index in dollars per month, starting December 2017 in Birmingham. The latest snapshot uses October 2026. Assume 90% of the index for an older duplex unit. Equivalent owner housing and collected rent use the same basis. Actual leases, size, condition and concessions can differ. |
| **Earlier rents** · [BLS CPI](https://www.bls.gov/cpi/), [FRED rent series](https://fred.stlouisfed.org/series/CUUR0000SEHA) | Dec 2000–first ZORI · annual | Backcast | Scale the first observed rent by the ratio of CPI-U rent of primary residence to its level at the anchor. Use December local series in 16 markets, including Washington–Baltimore and Los Angeles–Riverside proxies. Use the matching Census region in the remaining 37. A rent inflation index alone cannot supply a dollar rent. |
| **Rental vacancy** · [Census HVS](https://www.census.gov/housing/hvs/data/rates.html) | 2005–2026 Q3 · quarterly | Survey and backfill | Census HVS tables 4, 4a and 4b cover all rental structures in 75 markets. Average reported quarterly percentages each operating year. Substitute the pooled 2005–07 average before coverage. The investment snapshot uses 2024 through Q3 2026. The wider screen uses Q1–Q3 2026. Sampling error is material. A missing estimate remains unknown. |
| **Property tax** · [LendingTree](https://www.lendingtree.com/home/mortgage/real-estate-taxes-in-metropolitan-areas/), [NY counties](https://smartasset.com/taxes/new-york-property-tax-calculator), [CT counties](https://smartasset.com/taxes/connecticut-property-tax-calculator), [NYC rates](https://www.nyc.gov/site/finance/taxes/property-tax-rates.page), [NYC assessment](https://www.nyc.gov/site/finance/property/property-determining-your-assessed-value.page) | 2024 ACS and local tables | Current proxy | Divide median tax by median owner value in the LendingTree analysis for 49 metros. Use county proxies for Rochester, Albany and Hartford. New York uses 19.972% times a 6% Class 1 assessment share before caps. Apply to opening value each year. Add 15% for pure rentals as an exemption allowance. Confirm parcel classification, purchase reassessment and levies, especially four-unit properties. |
| **Annual property premium** · [Insurance.com](https://www.insurance.com/average-home-insurance-rates), [Triple-I landlord coverage](https://www.iii.org/article/coverage-for-renting-out-your-home) | 2026 dwelling table | State proxy | Interpolate the primary state’s annual quote using 85% of the current building price as coverage, bounded between $300,000 and $1 million. Multiply by 1.25 for a landlord policy. Replacement cost and underwriting can diverge. Flood, wind riders, earthquake, umbrella policies and unusual deductibles are unpriced. |
| **Historical insurance** · [Triple-I archive](https://www.iii.org/table-archive/21406), [NAIC / Triple-I](https://www.iii.org/fact-statistic/facts-statistics-homeowners-and-renters-insurance), [BLS via FRED](https://fred.stlouisfed.org/series/CUUR0000SEHD) | 2000–Nov 2026 · annual | National proxy | Scale the current premium by the historical national trend. Use HO-3 averages through 2023, then the BLS tenants’ and household insurance CPI relative to December 2023. The CPI segment does not capture local catastrophe repricing. |
| **Mortgage benchmark** · [Freddie Mac PMMS](https://www.freddiemac.com/pmms/pmms_archives), [Refinance costs](https://myhome.freddiemac.com/refinancing/costs-of-refinancing) | Jan 2000–Dec 10, 2026 · weekly | Conventional proxy | Use the final available 30-year PMMS percentage of each year for purchase and of each month for refinancing. December 10 snapshot at 7.23%. The owner case uses the survey directly as a proxy for FHA and the investor case adds 0.75 percentage points. Verify with a lender. |
| **FHA mortgage insurance** · [HUD historical review](https://www.glb.hud.gov/sites/documents/smfy2013mmifundactrevfwd.pdf#page=102), [Urban Institute](https://www.urban.org/sites/default/files/publication/22206/412993-Housing-Finance-At-A-Glance-A-Monthly-Chartbook.PDF#page=32), [HUD 2015](https://www.hud.gov/sites/default/files/documents/15-01ml.pdf), [HUD MIP](https://answers.hud.gov/FHA/s/article/What-is-the-FHA-Mortgage-Insurance-Premium-structure-for-forward-mortgage-loans) | 2000–2026 · case month | Simplified schedule | Use standard high-LTV bands at origination. The schedule below approximates dates, streamline terms, premium cancellation and high-balance pricing. Underwriting, refunds, short-lived risk-based pricing and loan-specific rules can differ. |
| **FHA eligibility** · [HUD limits](https://www.hud.gov/news/hud-no-25-145), [Handbook](https://archives.hud.gov/offices/adm/hudclips/handbooks/hsgh/4000-1/HB-4000-1-2025-08-13.pdf#page=191), [Down payment](https://www.hud.gov/sites/default/files/documents/doc_19737.pdf) | 2026 national limits | Partial screen | The standard duplex base-loan range spans $693,050–$1,599,375. The original screen blocks loans above that ceiling. County limits, appraisal, credit, reserves and building standards remain unverified. Historical financing is conditional. Three- and four-unit properties require separate self-sufficiency review. |
| **Stock alternative** · [Slickcharts](https://www.slickcharts.com/sp500/returns) | 2000–25 · annual | Total return proxy | S&P 500 calendar-year returns include reinvested dividends. Apply the twelfth root of each gross annual return every month. December buyers first earn the next year’s return. Actual monthly paths, fees, tracking error and dividend taxes can change the result. |
| **Operating and legal risks** · [EPA lead disclosure](https://www.epa.gov/lead/protect-your-family-lead-your-home-real-estate-disclosure) | Verify before signing | Judgment | Local licensing, deposits, rent increases, eviction procedures, disclosures and inspections can affect expenses and timing. Review city and state sources for the address. Check insurance bindability and ownership agreements. The benchmark does not price local law changes. |

## December 2026 benchmark

### Purchase and exit

Each purchase stands alone. Two equal co-owners share one of two equal units for the entire hold or rent both and maintain identical outside housing on either path. Acquisition costs are 3%, selling costs are 6%. All nominal dollars are measured at exit. No personal financial details enter the benchmark.

### Equal cash comparison

Invest down payment and acquisition costs on the renter side at closing. Apply the same market return to both funds. At month-end invest the entire cash saving on the cheaper side, including rent avoided, rent collected after vacancy and all financing and operating costs. No withdrawals. Subtract debt from net sale value, add the owner fund, subtract the renter fund and divide by two. Positive gaps win. A median averages the middle pair for an even count.

### Operating costs

Assume unpaid self-management. Budget the larger of 1.5% of opening value or $3,000 per year for maintenance and replacements, plus 0.30% for common costs. Scale the historical floor with local rent. Spend reserves monthly. Tenants cover in-unit utilities. Reset rents annually without caps. Omit delinquency, leasing charges, extraordinary work, association dues, moving costs, inflation adjustment, credit restrictions, income taxes, depreciation, recapture, capital gains and deductions.

### Loans

Use 360 monthly payments with no points. Both owners occupy the same unit, have no other FHA loan and pay 3.5% down throughout, including before the 2009 rule. Finance the initial upfront premium. Rental investors put down 25% with no mortgage insurance. Every refinance restarts the term at the remaining balance.

### Mortgage insurance at year-end

Standard upfront / annual percentages for 96.5% loan-to-value are 2.25 / 0.50 in 2000, 1.50 / 0.50 in 2001–07, 1.75 / 0.55 in 2008–09, 1.00 / 0.90 in 2010, 1.00 / 1.15 in 2011, 1.75 / 1.25 in 2012, 1.75 / 1.35 in 2013–14, 1.75 / 0.85 in 2015–22 and 1.75 / 0.55 from 2023. Case-month boundaries appear in the replay code.

### Insurance adjustments

Use declining principal excluding financed premiums. For January 2001–May 2013 originations stop after five years once scheduled principal reaches 78% of original value. Otherwise continue through repayment. From June 2012 add 0.25 points above $625,500, reduced to 0.20 points in April 2013. Use $726,200 from March 2023. At 95% LTV or less subtract 0.05 points from October 2008. From June 2012 the simplified streamline for loans through May 2009 charges 0.01% upfront and 0.55% annually.

### Historical refinancing

After seven payments check monthly for a drop of at least one percentage point. Refinance after that payment unless it is the last payment before sale. Interpolate year-end values linearly. Require at most 75% LTV for rentals. Owners switch to conventional at 80% or less, otherwise require active insurance and assume a streamline. Pay 3% of principal plus any new upfront premium in cash. No refunds, cash out or fee payback test.

### Future assumptions

Project annual price and rent growth of 3%, insurance growth of 4%, reserve floor growth of 3% and an 8% fund return. Hold origination rates constant. Stress rent by −10%, vacancy by +2 percentage points, premiums by +25%, maintenance by +0.5 points and the reserve floor by one-third. These are judgments.

### Legacy signals and timing

Green requires a per-owner gap of at least 5% of full price, a nonnegative stressed gap and adequate sales. Amber includes remaining gaps down to −5%. Worse gaps or a breached FHA ceiling are red. Sort by color then stressed gap divided by price then historical wins. Move 7.23% linearly to 5.75% base, 4.50% bull or 8% bear by 2030. Hold through 2036. Each waiting year raise price 2.5%, rent 3.5%, reserve floor 3% and premiums 4%. Keep tax, vacancy, coverage and limits fixed. Reprice a new ten-year hold each year. First qualifying dates are conditional. Base is the central judgment with no assigned probability.

### Break-even

Solve for the note rate or rent producing zero ending gap per owner, separately. Vary both tenant rent and avoided rent when changing unit rent. Gross annual yield is twelve times unit count times monthly unit rent divided by the whole price. Include the imputed owner unit. Divide the annual ratio by twelve for its monthly equivalent.

This register is generated from [the source definitions](site/registry.js). Update them there and run `node legacy/registry.cjs` to keep the page and document aligned.
