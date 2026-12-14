# Duplex watch

[Live in one](https://kejjeh.github.io/real-estate-intelligence/#acquire/54/owner/watch) · [Rent both](https://kejjeh.github.io/real-estate-intelligence/#acquire/54/rental/watch) · [Transaction evidence](transaction-evidence.md) · [Initial property audit](shortlist.md)

## December 14, 2026 baseline

The first discovery batch includes 12 public listings, including a repeat check on 597 Avenue D. The [original 17-property audit](shortlist.md) remains dated and separate. These samples cannot measure the prevalence of profitable buildings. Prices are historical observations on public listing pages, which may be cached. Confirm availability, sale terms and permission to occupy independently.

| Market | Logged | Financial screens | Initial findings |
|---|---:|---:|---|
| Pittsburgh | 2 | 1 | 104 Solar fell from $225,000 to $220,000 in its listing history. 1685 Perrysville has contingent status, an open question about bedrooms and a case to check. |
| Milwaukee | 2 | 1 | 2854 N 51st matches the two-unit roll. Tax history and DNS clearance are unresolved. The tax estimate uses the metro proxy. 2972 N 51st was removed November 17. |
| Cleveland | 2 | 1 | 2700 Hood reports one vacant unit. 3224 W 43rd has conflicting bedroom evidence and no matching current lead record in this pull. |
| Buffalo | 3 | 0 | 162 14th has a pending event after a price change. Grant lacks a bedroom split. The city class at 1967 Niagara is 210. Resolve the unit count before modeling. |
| Rochester | 3 | 0 | Clifford is pending. Clifford and Champlain have open cases. Avenue D has an approved exemption with applicability to a new buyer unresolved. |

The three properties with usable scenarios all trail the fund in both strategies at the lower survey rents. Amounts are per equal owner. Cash excludes upfront work, acquisition and avoided housing costs. A gap is the ten-year difference after sale against renting equivalent housing and investing at 8%.

| Property | Ask | Live-in monthly cash | Live-in gap | Both rented monthly cash | Both rented gap |
|---|---:|---:|---:|---:|---:|
| [104 Solar](https://www.redfin.com/PA/Pittsburgh/104-Solar-St-15212/home/74650648) | $220,000 | −$832 | −$53,076 | −$306 | −$68,226 |
| [2854 N 51st](https://www.redfin.com/WI/Milwaukee/2854-N-51st-St-53210/unit-2856/home/207296274) | $160,000 | −$639 | −$38,872 | −$209 | −$54,045 |
| [2700 Hood](https://www.redfin.com/OH/Cleveland/2700-Hood-Ave-44109/home/66580269) | $179,900 | −$789 | −$75,510 | −$381 | −$88,916 |

The [Clifford listing](https://www.redfin.com/NY/Rochester/1527-Clifford-Ave-14609/home/79421388) describes $21,600 annual rent at a $75,000 ask. Rochester's December 12 case total of 37 reconciled to distinct unabated items, 17 flagged for health or safety. The certificate field was pending. At [340 Champlain](https://www.redfin.com/NY/Rochester/340-Champlain-St-14611/home/201410945), the case total of 11 did not reconcile. The active certificate does not settle those cases. Both need updated notices, reinspection results and contractor pricing. The dated [baseline records](../site/data/listingWatch.js) preserve those observations. See the [Rochester source register](rochester.md) and [other four source registers](shortlist.md).

## How monitoring works

1. A scheduled public web search looks for new sale pages, price movements and changes to known listings in all five cities. It samples citywide results and rotates ZIP searches. Results depend on public indexing and access. There is no licensed MLS connection, broker outreach or automated site scraping. The scan can miss private, newly listed, withdrawn or unindexed properties.
2. A dated [public batch](../observations/2026-12-14.json) contains only the matching sale facts. A market search date means that a search was made. Individual addresses keep their own observation dates. A property missing in a later scan is never treated as sold. Seven days without a new sighting removes it from current results. Use All observations to see older rows. Check the scan date, market coverage and [failed runs](https://github.com/Kejjeh/real-estate-intelligence/actions) if the update is late.
3. Each batch triggers [validation and publication](../.github/workflows/pages.yml). The builder combines dated observations by market and exact parcel key. It preserves first seen, last checked and up to eight distinct price, event and status changes. Listing history shows a documented earlier ask from the same offering. Observed changes use a previous logged ask. A relist or changed sale terms can explain either difference. No price change is inferred from a deed, valuation, rent or tax bill.
4. The [public roll check](../pipeline/watch.py) re-queries up to 75 recent parcels per market in groups of 12, last seen within 30 days, newest observations first. Unmatched, stale, failed and unprocessed records remain held. A market outage is shown separately. Evidence on the public page is the latest build. The checked-in JS is the initial offline fixture. Listing changes remain in dated files. Public agency responses can change between builds.
5. Verify the status, address, ZIP, parcel, two-family use, unit split and later transfers. Hold conflicting or incomplete data. A reported fully occupied property is withheld for move-in. Advertised vacancy is unverified. Pittsburgh cases, Cleveland notices, lead and condemnation data, Buffalo rental and case history and Rochester cases and certificates inform additional holds. Registry fields can conflict. Milwaukee municipal enforcement is unconfirmed. Assessments and apparent absence of cases do not demonstrate legal use.
6. Financial screens apply the [building model](diligence.md) with the 2020–24 ZIP gross rent less $150 for utilities and the survey margin. Unit 1 is hypothetical owner space. Expenses include 8% management, $150 shared bills per month, annual upkeep at the greater of $3,000 or 1.5% of ask, one month offline and $25,000 work before overruns. Use the largest available listing history, metro estimate and local tax field. Rochester includes estimated county and water capital components. Tax and financing figures can be wrong after acquisition. Verify alternative housing and unit assignment. No advertised rent counts as collected.
7. A screen is permission to investigate only. Open Due diligence, compare the planning, flat, severe and forced-sale cases, then follow the [two-owner checklist](transaction-evidence.md). No purchase is approved. Download any existing private review before importing another property.

## Data contract

Each new observation file uses the New York date in `observations/YYYY-MM-DD.json`. Follow the [baseline](../observations/2026-12-14.json) exactly. Only public sale facts are accepted. Never enter saved deals, names, contacts, private documents or authentication material. No freeform descriptions. The builder rejects duplicate parcel, address or home IDs within a batch, malformed links, future dates and unknown fields.

- Market codes are 28 Pittsburgh, 35 Cleveland, 41 Milwaukee, 51 Buffalo and 54 Rochester. The checked list includes only searched cities. Each market has its own city URL prefix and ZIP prefix.
- Parcel keys retain leading zeros. Pittsburgh uses 16 characters, Cleveland 8 digits, Milwaukee 10 digits, Buffalo 16 digits after the municipal prefix and Rochester 20 digits after the prefix. Never fabricate or pad uncertain IDs. Use the direct public Redfin property link for the listing facts.
- Event is the latest relevant sale-listing event date. Ask is the last documented asking price. Use listed, contingent, pending, conflict, off or sold. Reopen each listing using a fresh lookup, compare its current banner against the sale history and prefer the newest corroborated event. Retain unresolved conflicts. Do not mistake rental ads for sale offers.
- Beds is an explicit pair of 1–4 bedrooms per unit or null. Occupancy is unknown, occupied, one vacant, vacant or conflict. Tax is a positive annual figure or null. Prior is optional and requires an earlier advertised price and date in the same offering.
- At most 40 rows per day. An unavailable source stays unknown. Never copy old observations to advance their date.

Run `python tests/watch.py`, `python pipeline/watch.py` with requests installed, and `node tests/watch.cjs` to reproduce validation, current records and financial holds. CI also checks the application at desktop and phone widths. Published calculations do not authenticate leases or predict investment returns.
