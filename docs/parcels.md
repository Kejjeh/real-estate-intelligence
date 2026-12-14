# Parcel explorer

[Open Pittsburgh](https://kejjeh.github.io/real-estate-intelligence/#areas/28/owner) or choose any of 387 metros in Parcels. Switch counties and starting tracts to explore the market. Use Load parcel map to see street names and lot lines, drag or use the arrow keys to move, and click to center a lot. Select Inspect in ArcGIS to open the map provider and click a lot there for available attributes. Find address opens the provider's separate search.

## What you can see

- [Regrid Nationwide Parcel Boundaries via ArcGIS](https://www.arcgis.com/home/item.html?id=a2050b09baff493aa4ad7848ba2fac00) supplies raster lot outlines for multiple property types. Credit to Regrid / LOVELAND Technologies and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) for the street layer. Coverage and update dates vary. The map cannot establish boundaries for legal purposes, occupancy, number of units, condition or availability.
- The [Detroit pilot](areas.md) adds city assessor aggregates for 96 neighborhoods in Detroit. Replicating those statistics requires each jurisdiction's property classifications, transfer data and geographic joins. No owner names, mailing lists or parcel identifiers are packaged with this site.
- No active listing service is connected. The selected tract supplies local context. Neither moving the map nor clicking a building changes the Census figures or retrieves a building's finances.

## Selecting starting points

The [builder](../pipeline/parcel_starts.py) joins the same 2020–24 [ACS five-year summary files](https://www.census.gov/programs-surveys/acs/data/summary-file.html) used for county research to [2024 Census tract Gazetteer](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.2024.html) internal points. There are 4,605 starting points in 1,186 counties and equivalents. The first county has the largest estimated number of housing units in two-unit structures in the metro.

Within each county, retain up to four tracts with housing and land. Rank them by (units in two-unit buildings + 0.5 × units in three- or four-unit buildings + 0.02 × all units) divided by the square root of (1 + land area in square meters / 2,000,000). These weights are a navigation choice. An internal point can fall on a highway, water or open land. Pan to nearby streets. The map can move beyond the starting points.

B25024 counts housing units by structure size, so two units in one duplex count twice. B25031 supplies median two-bedroom gross rent for all applicable structure types. The estimates have 90% margins of error. A local rent shortcut requires a positive rent after deducting a judgment allowance of $150 per month for utilities and a reported margin no larger than 30% of the estimate. Confirm the lease and which bills the owner covers.

## Testing an offer

The calculator starts with the selected metro's screening inputs. Replace the price, rent per unit, initial repairs, effective property tax rate, annual insurance and vacancy with verified figures. Switching geography can reset inputs. The two modes split ownership equally between two people. One mode occupies a unit and counts avoided rent, while the other leases both. See the [finance model](finance.md) for assumptions.

Each ceiling solves for a ten-year advantage of zero against renting and investing at 8%, holding rent and initial repairs fixed while recalculating costs linked to price. The search runs between $1,000 and $10 million, rounding down to whole dollars. Stress reduces rent and housing benefit by 10%, adds two vacancy points, increases insurance by 25% and raises annual maintenance to 2% with a $4,000 floor. Neither ceiling is a valuation, approval or bid recommendation.

## Privacy and checks

Before you load the map, navigation and underwriting work locally. Loading it requests visible tiles directly from ArcGIS and OpenStreetMap, disclosing your IP and viewed area. Turning it off stops new tile requests. The address lookup sends the typed address to ArcGIS only when you open the search. Shared URLs contain the metro, strategy and starting tract. They exclude the address, calculator edits and map movements.

Run `node tests/parcels.cjs` for national coverage, coordinate and ceiling checks. Browser tests use local tile fixtures for repeatability. Check an actual map separately to confirm provider availability. Missing tiles can indicate a service issue or a gap in coverage.
