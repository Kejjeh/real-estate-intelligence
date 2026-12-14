# Relocation evidence and two independent scorecards

[Compare Pittsburgh with Milwaukee](https://kejjeh.github.io/real-estate-intelligence/#move/28/owner) or choose any of 387 metro areas. Select the first market from the page toolbar and the second from the comparison selector or the sortable table. The geographic and survey comparison works without entering personal details.

## Keep the decisions separate

A promising building and a place where both people would thrive are different questions. Metro figures establish context only. No demographic profile, neighborhood popularity, private owner preference or score is used to adjust the financial model. Commute shares describe observed behavior and cannot identify a walkable block. A high share of households without a vehicle can reflect financial constraints. A broadband subscription can be cellular. Confirm service and travel from the actual home.

Choose one candidate block per metro. Compare grocery and clinic access, evening trips home, an airport ride and actual return trips to New York. Ask each owner to set importance from 1 to 5 for each of the eleven dimensions. All start at 3. A weight of zero removes that factor from the owner's comparison. Rate each block from 1 to 5 or flag a dealbreaker. An owner who wants to disregard an earlier dealbreaker should explicitly revisit that rating or weight. Each owner can change the other's entries in this shared browser. These are personal judgments.

With positive total weight, a complete score equals 20 times the sum of weight times rating divided by total included weight. Scores are rounded to whole points for display. An active dealbreaker blocks that person's score entirely. If a rating is missing, the displayed lower and upper bounds count it as zero and five respectively, divided by the unchanged full weight. Endpoints round outward. These are sensitivity bounds, without probabilistic meaning. With no active weights there is no score. There is no winner until both owners have completed both cities, and each person's preferences are shown separately. A narrow lead is a reason to examine tradeoffs.

The optional monthly worksheet totals five user-entered amounts per owner. Divide yearly costs by 12 first. Include car depreciation or an alternative car budget, avoiding double counting. Obtain an independent tax estimate after verifying payroll and work-location rules. Missing and invalid inputs suppress totals. A completed total excludes housing and all costs outside the five rows. The site never adds it to a modeled property return. Costs, ratings and weights stay in page memory and disappear on reload. No entry is included in the shared link. The link restores only the toolbar metro and strategy.

## Data definitions

The 2020–24 five-year [ACS summary files](https://www.census.gov/programs-surveys/acs/data/summary-file.2024.html) use CBSA geography. Survey percentages use the full respective table universe.

| Indicator | Numerator and universe |
|---|---|
| Any broadband subscription | [B28002](https://api.census.gov/data/2024/acs/acs5/groups/B28002.html) line 004, all households |
| Transit, walking and work from home | [B08301](https://api.census.gov/data/2024/acs/acs5/groups/B08301.html) lines 010, 019 and 021 respectively, workers age 16 and older |
| No vehicle available | [B08201](https://api.census.gov/data/2024/acs/acs5/groups/B08201.html) line 002, all households |
| Two-bedroom gross rent | [B25031](https://api.census.gov/data/2024/acs/acs5/groups/B25031.html) line 004, median gross rent with applicable utilities for cash-paying units in 2024 dollars |
| Distance to New York | Great-circle miles from the project’s [metro centers](../pipeline/centroids.csv) to CBSA 35620, using a 3,958.76-mile earth radius. For orientation only. |

Where available, the comparison shows 90% survey margins of error. The ratio margins are approximate and expressed in percentage points. Sorting uses the underlying estimates and does not test statistical differences. Missing entries sort last in either direction. Small differences can be sampling noise. See the [housing and remote-work definitions](context.md).

## Pilot route and climate references

Route examples were reviewed December 14, 2026. They do not guarantee frequency, connections, accessibility or service on a chosen day. Check [date-specific train schedules](https://www.amtrak.com/timetables.html), local transit alerts and actual door-to-door costs. Snowfall figures are annual 1991–2020 normals in inches. A station average cannot resolve lake-effect variation, conditions on a specific block, future weather or the cost of maintenance.

| Metro | Transit to airport | New York rail option | Annual snowfall and source |
|---|---|---|---|
| Pittsburgh | [PRT 28X](https://www.rideprt.org/services/airport-service) | [Pennsylvanian](https://www.amtrak.com/routes/pennsylvanian-train.html) | [44.1 · NOAA USW00094823](https://www.ncei.noaa.gov/access/services/data/v1?dataset=normals-monthly-1991-2020&endDate=9996-12-31&format=pdf&startDate=0001-01-01&stations=USW00094823#page=3) |
| Milwaukee | [MCTS GreenLine](https://www.ridemcts.com/routes-schedules/greenline) | [Hiawatha](https://www.amtrak.com/Hiawatha-train) to Chicago, then check a [Lake Shore Limited](https://www.amtrak.com/routes/lake-shore-limited-train.html) connection | [48.7 · NOAA USW00014839](https://www.ncei.noaa.gov/access/services/data/v1?dataset=normals-monthly-1991-2020&endDate=9996-12-31&format=pdf&startDate=0001-01-01&stations=USW00014839#page=3) |
| Rochester | [RTS 23](https://www.myrts.com/Monroe/Maps-Schedules) | [Empire Service](https://www.amtrak.com/routes/empire-service-train) | [102.0 · NOAA USW00014768](https://www.ncei.noaa.gov/access/services/data/v1?dataset=normals-monthly-1991-2020&endDate=9996-12-31&format=pdf&startDate=0001-01-01&stations=USW00014768#page=3) |
| Cleveland | [RTA Red Line](https://www.riderta.com/airportservice) | [Lake Shore Limited](https://www.amtrak.com/routes/lake-shore-limited-train.html) | [63.8 · NOAA USW00014820](https://www.ncei.noaa.gov/access/services/data/v1?dataset=normals-monthly-1991-2020&endDate=9996-12-31&format=pdf&startDate=0001-01-01&stations=USW00014820#page=3) |
| Buffalo | [NFTA 24](https://metro.nfta.com/getting-around/special-services/airport-service) | [Empire Service](https://www.amtrak.com/routes/empire-service-train) | [95.4 · NWS Buffalo](https://www.weather.gov/buf/newnormals) |

Address checks can start with the [FCC broadband map](https://broadbandmap.fcc.gov/home), [FEMA flood map service](https://msc.fema.gov/portal/home), [NOAA climate normals](https://www.ncei.noaa.gov/access/us-climate-normals/index.html), [state and local tax agencies](https://www.usa.gov/state-taxes) and [Medicare facility search](https://www.medicare.gov/care-compare/). Contact the insurer and provider to confirm any health plan network and appointment availability. The app never submits an address to those services. Opening an external link takes you to the provider.

Run `node tests/move.cjs` to verify arithmetic, exclusions, missing values, metro coverage and sort behavior.
