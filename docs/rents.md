# Local rent evidence

[Open the screen](https://kejjeh.github.io/real-estate-intelligence/#rents/28/owner) · [Data builder](../pipeline/local_study.py) · [Calculations](../site/rents.js) · [Reproduction tests](../tests/rents.cjs)

[Read the five-market results and Rochester stress test](pilot-results.md) · [Check recent prices and forced sale exposure](window-audit.md)

Start with a city, unit size, tenant utilities and initial work. The five priority markets show qualifying areas in the city or county data. Transfers are historical. Other metros have different coverage. See the [assessor and transfer criteria](acquisitions.md), [additional roll coverage](more.md) and [comparable sales guide](matches.md).

## Geography and measurement

The Census Bureau's [2024 five-year ACS](https://api.census.gov/data/2024/acs/acs5/groups/B25031.html) covers 2020–24. B25031 provides median gross rents by bedroom count for occupied rentals, including some utility costs. B25024 counts housing units in structures of each size. Neither series describes a specific building. There are 23,611 [ZIP Code Tabulation Areas](https://www.census.gov/programs-surveys/geography/guidance/geo-areas/zctas.html) with usable data for at least one selected size. Matching on a five-digit mailing ZIP approximates geography. Tracts are a separate lens. We do not assign a tract's rents to a ZIP or assume a mailing ZIP has the same boundary as a ZCTA.

The 25-market study retains 9,901 tracts with estimated small multifamily stock. Other metros have selected tract starting points. Unavailable bedroom cells remain blank. The tract and ZIP samples mix apartments, duplexes and other buildings. No automatic rent inflation adjustment is applied.

We show the published estimate and 90% survey margin. Subtract tenant-paid utilities to estimate a contract rent proxy. Subtract the margin as well for the low reference. Suppress the proxy if the margin exceeds 30% of the estimate, is unavailable or leaves a nonpositive low value. This threshold is judgment. Neither the margin nor the low reference estimates a prediction interval for a particular lease.

## From a ZIP to an individual property

The area screen requires at least five eligible historical sales for a price. At that median price we solve for the minimum whole-dollar monthly rent per unit that matches the fund over ten years after the [Deal Room](deals.md) stress. Both units have the same rent. Owner occupancy includes equivalent housing once. For a rental that housing benefit is zero. The fund assumption is 8% annually. Rent falls by 10%, vacancy increases by three percentage points, initial work and insurance rise by 25% and annual appreciation drops by two percentage points. Other metro costs remain proxies. Zero difference in ending wealth does not imply positive operating cash flow.

For ZIP 15210, the two-bedroom gross rent is $933 with a $123 margin. Subtracting illustrative utilities of $150 gives $783 and a low reference of $660. Enter at least three similar, distinct signed leases observed within the last 180 days for a separate median. Verify concessions, included utilities, collections and unit condition. These entries stay in the page and are cleared when the chosen market, ZIP or bedroom count changes.

The [building review](diligence.md) accepts a starting price, rent and work amount. It has its own downtime, repair, tax, insurance and financing assumptions. Replace each with dated property evidence and set equivalent housing independently. Never add the initial work twice. The severe case is a sensitivity test, with no assigned probability.


## Does the local rent describe a duplex?

Use [Census B25032](https://api.census.gov/data/2024/acs/acs5/groups/B25032.html), renter households in two-unit structures divided by all renter households, for a building-mix diagnostic. The percentage uses all bedroom counts. Its approximate 90% margin in percentage points uses the Census subset proportion formula and ratio fallback when the radicand is negative. This cannot identify actual leases or adjust the estimated rent. We flag shares under 10%, unknown shares, a margin at least as large as the estimate or less than ten sales. These are conservative judgment rules. The screen moves flagged areas below the other rows while retaining the raw result for inspection.

For instance, in Cleveland ZIP area 44114 the estimate is 1.36% with a margin of 2.09 percentage points. The ZIP's rent is a weak substitute for a duplex lease even though the numerical comparison looks favorable. In Rochester ZIP area 14621 the estimate is 20.87% with a 4.35 percentage point margin. Still verify the particular unit and nearby leases.
