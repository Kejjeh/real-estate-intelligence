# Deal Room and inventory screening

Compare privately sourced offers and prior Property Analyzer saves against the same rent-and-invest framework. The default board consists of **53 modeled examples** based on the benchmark. Those prices are statistical estimates. The examples do not represent available homes, comparable evidence, appraisals or validated chances of profit.

The separate [Acquisitions tab](acquisitions.md) appends observations across imports and preserves the first forecast. The session replacement rules below apply only to Deal Room.

## Getting from a listing to an offer

1. Choose the financing strategy and metro before importing. Each strategy keeps a separate board.
2. Use the inventory header to prepare a UTF-8 CSV of records that you may analyze. The file limit is 2 MB and 500 rows. Use opaque deal IDs where possible. A malformed row rejects the entire new batch and preserves the earlier board. Re-import replaces that strategy's prior batch, comparisons and pending reviews of those records.
3. Set an optional price cap, minimum year-one monthly edge per owner, minimum ending gap per owner and minimum stress gap per owner. Search and hide nonmatches. Rank results by stress gap, base gap, monthly edge, gross yield, or price. Check owner count and holding period when ranking existing snapshots.
4. Select the first property by its name. Press Compare on the second property. Read the offer, annual assumptions and cash needs together. The report link and votes use the first selected property.
5. Verify the unit count, leases, actual operating expenses, work needed and availability outside this app before relying on a result.

### CSV dictionary

```csv
id,cbsa,date,price,units,rent,rent1,rent2,rent3,rent4,tax,insurance,utilities,reno,rate,down,vacancy
```

| Field | Definition and treatment |
|---|---|
| id | Required unique local label within a metro. The address column is an alternative. Long labels are shortened to 85 characters. |
| price, units | Required building price from $10,000 to $100 million. Require a whole number of units from one through four. |
| rent | Monthly dollars for a typical unit, needed for any unit without an individual rent. Enter values from $1 to $500,000. |
| rent1 through rent4 | Monthly rent per unit or, for the occupied first unit, rent avoided on equivalent housing. Vacant units need a supported potential rent and a separate vacancy assumption. Tenant rents are averaged and multiplied by leased units in the financial model. |
| cbsa | Optional five-digit code from the 53 supported metros. Missing codes retain the metro selected at import, even if the page selection changes. |
| date | Optional YYYY-MM-DD, printed for review. No listing freshness or active status is inferred. |
| tax, insurance, utilities | Annual tax percentage, annual premium and monthly common utilities. Without overrides, use the metro tax rate and estimated premium including rental surcharges. Utilities default to 0.30% of asking price each year. Enter final adjusted amounts to override. |
| reno | Upfront building cost. Default zero. No added resale value assumed. |
| rate, down | Final note rate and down payment percentages. Missing fields use the strategy defaults. Minimum 25% down for investors and 3.5% for live-in scenarios. |
| vacancy | Percentage of potential tenant rent lost, defaulting to the selected metro. |

Optional Property Analyzer columns such as ZIP, year, condition, source and URL are ignored in batch scoring. If kind is present, use subject rows. Closed sales or signed lease comparables belong in the individual analyzer. CSV monetary amounts can have a leading dollar sign and properly quoted thousands separators. Percentages use plain percentage points.

## Financial logic

The board calls [the financial engine](finance.md) with the supplied price and terms. New inventory starts with a ten-year hold, two equal co-owners, 8% fund return, 3% price and rent growth, self-management and no refinance. The watchlist uses saved property terms for the current strategy and recomputes against current board hurdles. Existing individual targets do not carry over. Gross yield annualizes every unit's rent including equivalent rent for the shared unit.

The downside case follows [Property Analyzer](property.md). Reduce tenant and equivalent rents by 10%, increase vacancy by 3 percentage points up to 100%, increase the premium and upfront work by 25%, and reduce annual price growth by 2 points. The city ranking uses a different operating stress. Neither is a probability estimate.

The offer ceiling takes the smallest available ceiling across the price cap, base ending-gap and monthly requirements, and any required stress gap. A blank base requirement uses parity for the offer. Filters check only explicitly entered limits, so a record may pass the selected filters but have an offer ceiling below asking. A missing solution can indicate a bound of the numerical search. Rents and dollar quotes remain fixed while tax and maintenance percentages track price. Check the loan amount, re-assessment and repair bids separately.

## Two independent ratings

- For one device, the first reviewer chooses 1–5, then passes the device with that vote concealed. The second vote reveals both. Nothing prevents one person from acting twice.
- For separate devices, the first reviewer votes and downloads an invitation. Keep that page open and send the file through a trusted channel. The other reviewer opens Deal Room, imports the invitation, reviews the numbers, and sends the downloaded reply file back. Import the reply in the original tab. A matching outstanding review code is required. A second reply is rejected.
- The invitation contains a random 96-bit review code, city, strategy, example flag and an allowlist of numeric model assumptions. It omits vote one, street address or private label, ZIP, notes, source links, negotiation thresholds, private contacts and property coordinates. The reply contains a version, type, code and rating. Numbers can still be sensitive. Files are unencrypted, unauthenticated and editable. Share only authorized, reviewed content.
- Board records, comparisons and votes stay in tab memory. Refreshing closes outstanding invitations. Existing Property Analyzer watchlist data and deliberately saved threshold rules use origin-local storage and can be read by users or scripts with access to the same browser origin. Clear imports and votes affects both strategy boards, while Reset filters followed by Save alert rules clears saved thresholds for the active strategy.
- Alerts are local match counts on opening, filtering and import. No server, push subscription, account, email, notification delivery or unattended listing collector is involved.

## Milwaukee city property sample

The [city’s extended listing](https://city.milwaukee.gov/dcd/city-real-estate/cityhouses/extendedlisting) provided the asking prices, addresses and buyer categories for eight city-owned properties checked on December 13, 2026. Six permitted investor interest and two were listed for owner occupants only. The rental view hides those two. These are selected leads, with no claims about market representativeness, legal unit counts, condition or ongoing availability. Treat a paired street number as an address, never proof of two legal units.

Check the [city’s purchase terms](https://city.milwaukee.gov/dcd/city-real-estate/cityhouses), individual listing and required work. The pilot requires user estimates of legal units, monthly unit rent, repairs, annual tax and insurance before handing a record to the board. Check the replacement confirmation first. The list is a dated snapshot. To refresh it, check each row against the city, record a new date, review investor eligibility, update site/offers.js and test the handoff in tests/studio.cjs.

## Public inventory access and limits

Checked December 13, 2026. The [HUD public sale directory](https://www.hud.gov/topics/homes_for_sale), [Detroit property programs](https://detroitmi.gov/how-do-i/find-information/properties), [Pittsburgh Land Bank](https://pghlandbank.org/pilot-residential-rehab-for-sale/) and [City of Rochester](https://www.cityofrochester.gov/departments/neighborhood-and-business-development/city-rochester-city-owned-real-estate) are provided for lead discovery. Verify restrictions, bid timing, property type, eligibility, status and asking terms directly. Land bank and government offerings may require owner occupancy or rehabilitation commitments.

The [HUD federal catalog](https://catalog.data.gov/dataset/fha-single-family-reo-properties-for-sale) points to the [SF_REO layer](https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/SF_REO/FeatureServer/0). Its observed description gave December 2025 coverage, and the field list lacked an asking price, legal unit count and lease evidence. A later feed modification timestamp cannot establish current marketability. No automated pricing records were taken from this layer. The [NAR IDX policy](https://www.nar.realtor/about-nar/policies/internet-data-exchange-idx) describes limited electronic display through participating MLS arrangements. No such authorized live feed was supplied. The CSV path supports lawfully supplied updates without scraping listings or exposing credentials.

## Checks

Run `node tests/deals.cjs` for formula reconciliation against all 106 strategy cases, offer and stress requirements, invalid and duplicate rows, watchlist mapping and handoff redaction. With jsdom installed, set `TEST_UI=1` for a second-browser vote round trip using synthetic test inputs.

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/).
