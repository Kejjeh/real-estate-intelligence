# Research and release plan

The study compares equal monthly contributions to housing and an index fund, with matched housing consumption. Keep historical reconstructions separate from experiments and forward scenarios. Block unsupported predictions.

| Phase | Work | Release condition |
|---|---|---|
| 0 | Freeze the original 53-market comparison | Reconcile 1,696 ten-year results and preserve alternative assumptions |
| 1 | Build the geography and source warehouse | Trace vintages, missing values and division substitutions |
| 2 | Model housing strategies | Independently reconcile debt, opportunity costs, expenses and sale |
| 3 | Fit regressions and panel models | Distinguish explanatory fits from predictions |
| 4 | Compare learning methods | Report holdout errors against naive alternatives |
| 5 | Group markets | Test stability and state which features drive the groups |
| 6 | Simulate risk | Verify seeded paths, quantiles and loss definitions |
| 7 | Check validity | Exclude future labels, document revised data and withhold unsupported probabilities |
| 8 | Analyze properties | Protect local inputs and identify comparable records |
| 9 | Deliver 12 accessible views | Test routing, responsive tables and exports |
| 10 | Deploy only verified static files | Check Pages, tracked data, refresh gates and recovery |

See README for actual coverage and outstanding work. Never commit private inputs or raw vendor archives. New sources must pass a redistribution review before inclusion.

## First release · December 13, 2026

Use this assessment alongside the checks above. A calculation that runs with proxies is a limited implementation. Experiments do not set the purchase signal.

| Phase | Status | Evidence and remaining work |
|---|---|---|
| 0 · Audit | Implemented with limited data | All 1,696 benchmark and 1,696 alternate ten-year runs and 318 crossing dates reproduced. Source series and ledgers checked. Some manual cost inputs cannot be independently reconstructed from the available files. |
| 1 · Warehouse | Implemented with limited data | Python, DuckDB, SQL and Parquet pipeline. 387 metro profiles, 386 HPI series, 75 vacancy means, 53 small-multifamily screens. Missing transaction-level unit types, historical boundary chains, neighborhood economics and many public cost series. |
| 2 · Finance | Implemented with limited data | Monthly cash flows and account matching, 1–40 year horizons, origination, chosen refinance, conversion, delays, buyouts and parity offers. Income taxes are sensitivities. State-specific rules, individual credit eligibility, points pricing and detailed asset schedules remain unresolved. |
| 3 · Regression | Experimental | Linear, penalized, fixed-effects and logistic analyses are fitted on metro histories. Expense and parcel panels and calibrated ten-year events remain unsupported. |
| 4 · Machine learning | Experimental | Time-ordered and geographic evaluations, trees, forests, boosting, analogues, SHAP and error charts. Property comparables require local input. No automated appraisal or lease forecast. |
| 5 · Segmentation | Experimental | Six price features, PCA, K-means, Ward, mixtures and density diagnostics, historical assignments and stability. Changes in supply, local income, liquidity and employment are absent. |
| 6 · Risk | Experimental | 10,000 joint paths per case, 16 presets and reproducible sensitivity checks. Local and event assumptions are judgment. Price bands under-cover. No fully estimated multivariate rental, cost and rate forecast. |
| 7 · Validation | Implemented with limited data | Expanding tests, rolling spatial holdout, blocked error comparisons and suppression of unsupported probabilities. Revised data limit real-time validity. Point-in-time vintages and independent cycles remain scarce. |
| 8 · Property | Implemented with limited data | Private CSV, lease roll, nearby records, K sensitivity, historical errors, offer constraints and browser watchlist. Authorized automated parcel and listing data are unavailable. |
| 9 · Website | Implemented with limited data | Twelve views, interactive maps and charts, CSV, native Excel, print, local storage and filtered views. Map resolution stops at metros. Risk simulation assumes equal partners. Shared URLs carry public selection only. |
| 10 · Publishing | Implemented with limited data | Pages delivery is gated by release and browser tests. Read-only source monitors and candidate builds publish review artifacts. Manual promotion and periodic regulatory review remain necessary. Scheduled recurrence needs observation over time. |

## Expansion · December 13, 2026

[Play the example](docs/studio.md) · [Phase checklist](docs/expansion.md) · [Tested release](https://github.com/Kejjeh/real-estate-intelligence/actions/runs/49171300823)

| Phase | Delivered | Scope and remaining work |
|---|---|---|
| 11 · Design | 21 views, search, five-round Duplex Draft and 3D Explorer | The diagram explains unit economics. It does not reconstruct a particular building. |
| 12 · Historical play | [Time Machine](docs/replay.md), solo and two-player, 21,730 reconciled paths | Historical revisions and later anchors limit interpretation. |
| 13 · Local evidence | [Detroit pilot](docs/areas.md), 96 neighborhoods and 17,752 two-unit records | Only 33 neighborhoods support price distributions. Legal use, leases and building condition require separate evidence. |
| 14 · Deal discovery | [Milwaukee sample and authorized CSV import](docs/deals.md) | Eight dated municipal offers. No nationwide listing feed or automated appraisal. |
| 15 · Joint ownership | [Partner exits, capital calls and multiple acquisitions](docs/partners.md) | Equal starting interests. Lender approval, acquisition availability and legal treatment remain outside the model. |
| 16 · Model testing | [Geographic validation](docs/validation.md) for 6,989 additional metro-years | The blend improved average error but had lower rank correlation than persistence. Revised indexes remain a constraint. |
| 17 · Language interface | [Local analyst](docs/analyst.md), nine English intents and exact financial calculations | Requests outside the supported question types need other evidence. |
| 18 · Collaboration | Private board, paired voting, review files, local threshold rules | No synchronized accounts, identity verification or off-site notifications. |
| 19 · Reports and checks | PDF memo, Excel ledger, public browser checks and automatic reconciliations | Independently verify leases, loans, contractor estimates, taxes, insurance and sale conditions before acting. |

## Occupancy and market coverage · December 13, 2026

The release expands the workspace to 25 views. The [four-way comparison](docs/compare.md) uses 53 sale-based market profiles or a separate 387-metro test budget. The [ACS review](docs/context.md) covers local housing and remote-work measures in every metro. [Tract distributions](docs/districts.md) and county comparisons provide within-metro evidence. The app now reports tenant income, avoided housing costs and cash returns separately. Every investment profile includes an [evidence grade](docs/evidence.md), a stress explanation and a [government source](docs/checks.md). Historical sale reconstruction remains limited to the 53 studies. Full parcel evidence, individual insurance quotes and tenancy records remain outstanding.

## Priorities

1. **Check the rent and price pair.** Build permissioned matched sales, rent rolls and unit counts in Detroit, Pittsburgh, Memphis and Rochester. Attach condition, year built, renovation invoices and transaction dates. Test whether the original margins survive matched comparisons.
2. **Measure geographic costs.** Add historical county FIPS crosswalks, city rules, parcel assessment resets, FEMA exposure, bindable insurance and FHA eligibility. Keep neighborhood inputs descriptive and avoid demographic steering.
3. **Expand only with verified inputs.** Add HUD FMR and ACS bedroom-specific rent, housing supply, permits, employment and income series with release dates. Resolve divisions and municipal boundaries. Preserve time-stamped revisions and verify each license before adding investment screens.
4. **Re-evaluate predictive skill.** Refit from authentic vintages, compare time and geographic holdouts, preregister error thresholds and monitor calibration. Add richer forecast families only if they beat basic comparators. Do not manufacture independent decades by counting overlapping periods.
5. **Strengthen operations.** Test other browser engines and assistive technology. Track source drift, improve tax and insurance change logs, archive validated release manifests and repeat a rollback exercise.

## Coverage deliberately left open

Broad housing, equity and rent series support the current study. Listing-level AVMs, full deal-level deed history, verified crime, broadband, healthcare and transit metrics, alternative cash, bond and REIT benchmark histories, ground-truth tenancy records and parcel-level legal decisions are outstanding. A static site cannot securely retain provider credentials. Data needing keys or nonpublic licenses should be acquired and reviewed outside the published site.
