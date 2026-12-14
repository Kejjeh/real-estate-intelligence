# How live duplex discovery would work

**Design proposal for a licensed listing feed.** The [Acquisitions pilot](acquisitions.md) now tracks public St. Louis inventory changes and user-supplied prices and outcomes locally. The [public explorer](https://kejjeh.github.io/real-estate-intelligence/#areas/28/owner) already maps parcels and prices hypothetical deals. A listing feed, private processing service and alerts are still to be connected.

## Example trip through the system

A hypothetical duplex lists for $235,000. Based on the available leases, taxes, insurance and initial work, suppose your model gives a $232,000 base ceiling and a $210,000 stressed ceiling. Today's ask is $25,000 over the stressed threshold. Keep it on watch.

A cut to $208,000 crosses the stressed threshold. The alert would show the $2,000 margin, changes since the first observation, data quality, link to the source and the assumptions that could erase the margin. If the only rent evidence were a tract median, the result would stay in a review queue until someone verifies the actual units and rents.

If a qualifying sale later appears at $206,000, record that it closed $4,000 below the original stressed ceiling. Preserve that first calculation, even if rates moved after listing. A sale below the ceiling says nothing by itself about hidden defects or future performance.

## What has to run

1. **Connect permitted sources.** Agree on active, pending, closed and historical coverage, retention, display and refresh terms with one or more providers. [RESO explains where API access comes from](https://www.reso.org/ht-faq/new-faq-question-156/). Track coverage and freshness by metro. Display unavailable or stale separately from zero matches.
2. **Collect changes privately.** A scheduled worker would pull modified records at the permitted frequency, for example hourly. Store credentials and licensed records off the public site. Keep a per-source checkpoint and retry safely after failures. Reconcile the full active inventory periodically so missing records get investigated.
3. **Identify the property.** Match on jurisdiction and parcel ID, then normalized address with coordinates as a cross-check. Keep relistings connected. Flag partial interests, a single half-duplex, bundled lots and conflicting unit counts for review. Boundary images alone cannot classify buildings.
4. **Price both strategies.** Verify a whole duplex, collect rent by unit, occupancy, taxes after transfer, insurance, vacancy and initial work. Timestamp each input and distinguish observations from proxies. Use current financing quotes and eligibility checks before treating an offer as actionable. Compute base and stressed ceilings for both living in one unit and leasing both. Keep housing savings separate from tenant cash. Route three- and four-unit buildings to their own assumptions.
5. **Watch the gap.** Recalculate when ask, rent evidence, financing or costs change. Sort by stressed ceiling less asking price. Separate price cuts from changes driven by assumptions. Suppress duplicates, pause stale records, and alert only on opted-in events. Provide dated evidence and the biggest uncertainty beside each result.
6. **Measure outcomes.** Freeze dated snapshots as permitted. Match later verified arm's-length sales. Report the share closed at or below the original ceiling, median difference, days to close and unresolved cases by metro and strategy. Show pending, withdrawn, expired and missing outcomes separately. Do not count a disappearance as a sale.

## Release conditions

Keep the public site limited to permitted fields and aggregate results. Serve restricted data only to authorized users. Compare incoming records to the source, sample the parcel matches, check for duplicate alerts, and simulate a feed outage before enabling notifications. Start with metros where both current listings and later closing records can be verified. Expand based on measured feed coverage, independently of the 387-metro parcel map.
