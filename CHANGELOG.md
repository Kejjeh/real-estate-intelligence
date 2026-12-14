# Release history

## December 13, 2026 · Property evidence and forecast tracking

- Added four views to bring the total to 29. See the [field guide](docs/fieldwork.md) for methodology, evidence and caveats.
- Restored both markets on Draft links. Added a home-page tour, a social preview and independent ballots for 2–10 markets using separate browsers. Each public case can be linked without including private edits.
- Tested 12 advertised properties, seven with sale prices. Added a sensitivity test for 11 historical or listed tax amounts. Unverified vacancy, occupancy, insurance, work and lease inputs remain explicit.
- Added 365 pooled sale estimates, 18 financed duplex valuation fallbacks and four survey scenarios. The screening rules withhold colors for 76 metros. Kept all previous sales studies and equivalent-budget screens separate.
- Replayed 8,106 annual growth forecasts and opened a forward record of 386 index forecasts and 106 long-term investment calls. Added a weekly FHFA ledger update, a quarterly HMDA review and on-page freshness checks.
- Added mobile WebKit and Chromium replay tests and six automated accessibility checks. Physical devices, assistive technology and real-world property documents still need separate verification.

## December 13, 2026 · Occupancy and coverage

- Expanded to 25 views. [Compare four strategies](docs/compare.md) in 53 investment markets and in 387 [Census scenarios](docs/atlasstudy.md). Changed tenant yield to count only units offered for rent. Kept the full-potential figure separately. The cash-on-cash measure excludes owner housing savings. The underlying 106 two-strategy wealth estimates reconcile to the earlier release.
- Added independent [evidence grades and a ranking option](docs/evidence.md), local decision summaries, checks for all 53 markets linked to [government sources](docs/checks.md) and exports. Replaced the remaining generic legal prompts in the active profiles.
- Reconciled 11 indicators across 387 metros and matched housing stock in 1,186 counties. Used [ACS tract distributions](docs/districts.md) after HUD ZIP workbook requests returned empty responses. Individual parcel analysis remains specific to Detroit.
- The [release run](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49176888178) checks financing, grades, all 774 Census break-even prices, 1,548 Census comparisons, 212 sale-based cases, inventory, reports and the phone and desktop layouts. An expanded production check found that two headings matched the test for the page title in Duplex Draft. The corrected selector distinguishes the application heading from the current game round. [Public browser test](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49177168010).

## December 13, 2026 · Investment studio

- Added a [two-person walkthrough](docs/studio.md) to the original application, with all twelve prior views and nine new ones. Added the Duplex Draft, annual historical play, the analyst, partner scenarios, the Deal Room, a 3D unit diagram and PDF reports.
- Published a [Detroit evidence pilot](docs/areas.md) and eight [dated Milwaukee city offers](docs/deals.md#milwaukee-city-property-sample). Keep actual offers separate from 53 modeled metro examples. No automated national listing service or cloud vote database is connected.
- Tested 6,989 additional metro-years in a separate [model experiment](docs/validation.md). A gain in average absolute error did not translate into a better ranking of cities. Study estimates do not modify purchase signals.
- The [release](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49171300823) reconciled 21,730 historical purchase and sale paths, 106 base and stress report cases, all original benchmark checks, and exports in both desktop and mobile Chromium. The [public site check](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49171663889) played all five rounds, checked the portfolio reset, selected the 2007–10 validation window and handed a four-unit draft to a report at both viewport sizes.
- The [refresh review](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49171663956) checked public sources and the paired coverage and model digests. A new FHFA file now requires regenerated validation summaries before promotion.

## December 13, 2026 · First public release

- Preserved the supplied 53-market benchmark in derived form and reproduced 3,392 primary and alternate ten-year outcomes. Corrected the lower bound on investor break-even rates. Rounding the public scenarios preserved all 106 signals.
- Expanded the metro context to 387 Census profiles and 386 FHFA series, with division substitutions and missing HVS data visible in the crosswalk.
- Added twelve responsive views, local underwriting, watchlists, CSV and Excel export, 34,450 reconstructed historical holds, conditional risk paths and separate model studies.
- Verified 140 inputs to the common shock matrix before release. Regenerated 1,060,000 paths and the stricter shortlist after reconciling two mortgage-rate shocks.
- The first browser job rejected the default runner operating system before publication. Pinning Ubuntu 24.04 restored browser support. The [release and browser checks](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49166366077) passed at 1440×960 and 390×844. [Public data and vendor checks](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49166366053) also passed on a push trigger. The production review opened all twelve views, switched modes, verified four strict rental passes and checked a completed Pittsburgh simulation.
- Added an independent public browser check for future releases, covering filters, map controls, risk charts, edited assumptions, dark mode and a print-to-PDF smoke test. It keeps no browser data or report files.
- The source vintage, exclusions, private inputs and outstanding coverage are documented in [the roadmap](ROADMAP.md) and [methodology](METHODOLOGY.md).
- The [independent live check](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49166830886) passed at both screen sizes, including a completed simulation, map filtering and recalculation in a new session. Chromium produced a 52,000-byte PDF in memory.
- Added the combined operating stress and $25,000 repair sensitivity to [market findings](docs/results.md). Only Pittsburgh and Detroit retain positive rental gaps under that combination.
