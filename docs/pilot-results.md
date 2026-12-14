# Five-market screen, December 14, 2026

[Open the Rochester rent screen](https://kejjeh.github.io/real-estate-intelligence/#rents/54/owner) · [Inspect sales](https://kejjeh.github.io/real-estate-intelligence/#areas/54/owner) · [Rent methodology](rents.md) · [Building assumptions](diligence.md)

**No property is cleared for an offer.** See the [recent-price and forced-sale audit](window-audit.md) before using these pooled estimates. The research question is where to collect better evidence. Two-bedroom apartments, $150 in tenant utilities and $25,000 in initial work are uniform assumptions. Survey rents describe occupied housing in 2020–24. Transfer prices pool distinct years and buildings. None of these combinations identifies a particular listing. Reproduce the snapshot at [319c9cb](https://github.com/Kejjeh/real-estate-intelligence/tree/319c9cbcc820dd7a604fef8426e4bcf47dd7776b).

## How much of the apparent upside survives?

In 140 ZIP areas with at least five qualifying sales we could compute both rent thresholds. Six lacked a sufficiently precise two-bedroom rent proxy. Of the remaining 134, the low rent proxy met or exceeded the stressed fund parity threshold in four areas under owner occupancy and one under pure rental. For a duplex, flag fewer than ten qualifying sales, an estimated duplex share below 10% of renter households, or an unavailable or highly uncertain share. Those are judgment rules. A larger sample can still be biased.

| Local source geography | Comparable ZIP areas | Live in one | Rent both | Live in one without either flag | Rent both without either flag |
|---|---:|---:|---:|---:|---:|
| Pittsburgh, Allegheny County | 46 | 2 | 0 | 0 | 0 |
| Milwaukee city | 24 | 0 | 0 | 0 | 0 |
| Rochester city | 13 | 1 | 0 | 1 | 0 |
| Cleveland, Cuyahoga County | 36 | 1 | 1 | 0 | 0 |
| Buffalo city | 15 | 0 | 0 | 0 | 0 |

**Pittsburgh** ZIP areas 15207 and 15220 each had seven qualifying transfers. Their low monthly proxies exceeded their owner thresholds by $2 and $64, respectively. The duplex share was below 7% in both areas.

**Cleveland** ZIP area 44114 had the largest apparent margin. The two-bedroom gross rent estimate covered many housing types. Only an estimated 1.36% of renter households occupied duplexes, with a margin of 2.09 percentage points. The rent proxy is particularly weak here.

**Rochester** ZIP area 14621 had 288 two-family transfers in the screened city sample with a median of $85,000. They include 50 from 2023, 73 from 2024, 94 from 2025 and 71 from 2026. The last-transfer source omits earlier transactions when a property sells again. The two-bedroom monthly gross rent estimate was $1,087 with a $38 margin. After subtracting $150 and $38, the low reference is $899 per unit. The pre-stress requirement was $855 live-in or $933 as a pure rental. A $44 cushion can disappear with small cost changes.

## Recheck Rochester under a broader range of costs

Select ZIP 14621 and choose **Test low rent and repair costs**. Both owners share unit 1 in the live-in strategy. Equal rent is assigned to both units and the alternative housing cost. The illustration uses 7.23% owner financing, 7.98% investor financing, 5.22% vacancy and an 8% annual fund return. Tax and insurance are unverified placeholders. Planning includes one offline month and 15% above the initial work estimate. Severe includes four offline months, 50% above estimated work, a $15,000 shock, falling prices and additional cost and rent stress. These scenarios have different assumptions from the ZIP filter. They have no assigned probabilities.

| Strategy and case | Purchase cash each | Year 1 monthly property cash each | Year 1 monthly avoided housing each | Ten-year difference vs fund each |
|---|---:|---:|---:|---:|
| Live in one, planning | $17,138 | −$208 | $412 | +$41,209 |
| Live in one, flat prices | $17,138 | −$208 | $412 | +$27,470 |
| Live in one, severe | $21,513 | −$415 | $270 | −$55,033 |
| Rent both, planning | $26,275 | +$220 | $0 | +$30,553 |
| Rent both, flat prices | $26,275 | +$220 | $0 | +$16,814 |
| Rent both, severe | $30,650 | −$136 | $0 | −$68,090 |

The severe live-in case requires a cumulative property cash contribution of up to $50,687 per owner over the hold in addition to purchase cash. It excludes the value of housing and assumes interim surpluses stay available. That figure is distinct from the ending wealth difference. Do not add them together. The model omits personal tax effects and cannot establish a safe maximum loss.

For an actual building, check legal use and condition, obtain comparable signed leases and a current rent roll, reconcile all taxing jurisdictions, secure written financing and insurance terms for the intended use, and price the inspection scope. Resolve who carries a vacancy, repair overrun, default or early exit in a written co-owner agreement. None of these steps is inferred from a ZIP result.

