# Comparable sales

[Explore Pittsburgh](https://kejjeh.github.io/real-estate-intelligence/#areas/28/owner) · [Transfer sources](acquisitions.md) · [Implementation](../site/matches.js) · [Tests](../tests/matches.cjs)

Use this panel to check the observed prices of nearby duplex transfers. A useful comparison requires a similar property, a relevant market and independently verified sale conditions. The [Fannie Mae selection guide](https://selling-guide.fanniemae.com/sel/b4-1.3-08/comparable-sales) and [adjustment guide](https://selling-guide.fanniemae.com/sel/b4-1.3-09/adjustments-comparable-sales) explain factors a professional should consider. The screens and thresholds below are our research judgments. They carry no lender endorsement.

## Read the initial result

1. The center defaults to the Census tract starting point. Move the map center onto the building or use a private subject. Enter the total floor area of the entire duplex and construction year when known. Check how each jurisdiction defines floor area and effective age.
2. Confirm the source geography and freshness. A map can extend beyond the available sales. Changing the map changes the comparison center while the Census figures refer to the selected tract. Imported subject coordinates pin this panel separately. Map symbols continue to show the public source.
3. Look at dates and individual transactions, including unusually cheap or expensive observations. Prices are nominal. No model here adjusts for local market movement, concessions, occupied status, renovation quality, tenant income, title issues, flood exposure, lot size or neighborhood boundaries.
4. Confirm every candidate against deeds, listing history, independent comparables and an inspection. The output describes observed transfers. It cannot establish market value, a maximum bid or whether a purchase qualifies for financing. No price is copied to the offer calculator.

## Matching

- The public sample uses two-unit records from the [acquisition pipeline](../pipeline/acquire.py). Allegheny County filters for VALID SALE. Milwaukee's source screens for arm's-length sales where those records can be mapped. Other local records can include related parties, bundled transfers, distress sales or current use classifications that differ from the use at sale. A newer record can displace an older one in a last-transfer source. Missing records can be systematic.
- The as-of date is the browser's local calendar date. Lookback choices are 180, 365, 540 and 730 days. A transfer stays eligible through the final included day. There is no automatic expansion of the requested window.
- Both sources limit prices to $10,000–$2 million. This removes some extreme values, can exclude legitimate sales and can bias results in either direction. The similarity ranking never uses the dollar amount. Distances use the haversine formula with a 3,959 mile radius. Choose a straight-line radius of 0.25, 0.5, 1 or 2 miles. Road access, waterways and other barriers require a separate check.
- Skip points within 0.01 mile of the subject and records with the same private property ID plus ZIP. Retain the most recent transfer per coordinate rounded to four decimal places and per private property ID plus ZIP. Conflicting same-day observations at one rounded point can remove that location. Apply the optional physical filters after choosing the latest observation, so an older sale cannot replace an ineligible recent sale at the same point. Rounded points can merge neighboring buildings or fail to catch moved centroids. Check actual parcel identifiers before using a transaction.
- Entering floor area or year activates tolerances of ±20% or ±20 years, respectively. Both filters discard missing values in an active field. Recorded areas outside 300–30,000 ft² and dates of construction after sale or before 1700 count as missing. With neither dimension entered, the panel describes nearby activity only.
- Rank by the square root of the sum of squared differences. Divide distance by radius, days by lookback, area difference by 20% of target area and construction-year difference by 20. Omit inactive dimensions. Lower ranks are closer. Resolve ties by recency, then proximity, then coordinate key. Select up to nine observations and give each equal weight. Price per square foot is reported individually without extrapolating to the subject.
- Five observations are required for the median and middle half. Compute inclusive linear quantiles at positions (n − 1) × 0.25, 0.50 and 0.75 in sorted prices. The middle half measures sample spread. It cannot be used as a forecast interval. The panel flags spreads over 40% of the median and samples whose newest observed sale is over 180 days old.

## Historical price check

For up to 20 recent local properties meeting the filters, repeat the same selection at the historical location using only strictly earlier transfer dates. Retain the selected radius, lookback and active filters. With size or year filtering enabled, each historical target's recorded characteristics replace the current subject's values for its replay. The test excludes the target's approximate point, its private ID when present, same-day transactions and all later transactions. It uses only the selected source.

A test scores when the historical comparison has at least five eligible sales. The panel reports how often that happens. Show error summaries only when at least ten tests and at least half the attempted tests score. The reported medians are:

- Absolute difference in dollars between the prior comparison median and the observed transfer.
- Absolute difference divided by observed sale price, expressed as a percentage.
- Signed difference in dollars, with a positive value indicating overstatement.

This is a retrospective check inside today's extract. Updated classifications, corrected records and the absence of sales later replaced in last-transfer files prevent reconstruction of a true historical release. Nearby target properties may draw from many of the same earlier sales. Missing tests can be the hardest cases. The results cannot establish future accuracy.

## Private data in any metro

Use an authorized CSV with the following header.

```csv
kind,date,address,zip,units,sqft,beds,baths,year,price,lat,lon,source
```

Use sale or subject in the first column. Supply a stable opaque property ID in address, a five-digit ZIP, two units, whole-building square feet, total bedroom and bathroom counts, price and coordinates. Construction year is optional. Every sale needs a source and calendar date in YYYY-MM-DD format. Include a maximum of 2,000 sales and one optional subject in a file up to 4 MB. Multiple sales of a property must have different dates.

Imported rows replace the public comparison sample until cleared or the page is left. The imported subject's price does not affect rankings or error estimates. The app processes the import locally. Files and printouts can contain identifying details. Keep them private. The map's optional external imagery has its [own privacy considerations](parcels.md).

Run `node tests/matches.cjs` from the repository root for synthetic boundary tests, actual public-source checks and replay leakage checks.
