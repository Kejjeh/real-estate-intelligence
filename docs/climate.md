# National climate atlas

The [explorer](https://kejjeh.github.io/real-estate-intelligence/climate.html) compares the contiguous 48 states and DC. The existing underwriting scores do not incorporate this screen.

## Geography

County and ZCTA coordinates are internal points in the Census Gazetteer. We exclude offshore territories, Alaska, Hawaii and overseas military postal ranges. The postal denominator comes from the USPS five-digit Area District file. ZIP Locale Detail adds physical delivery facility labels, not necessarily preferred mailing city names. A five-digit code can also be a county FIPS, so the two namespaces are separate. Postal assignments with no matching ZCTA get no climate estimate. Census-only areas remain searchable. A code match does not prove that postal geography is unchanged.

Land intersections use the 2020 Census ZCTA-to-county relationship file. We show each intersecting county independently when its identifier survives in the current inventory. Connecticut planning regions have different identifiers from the historic counties. We withhold those joins and unmatched FEMA ratings. The eight FEMA National Risk Index fields are relative county ratings. They are not physical hazard probabilities or policy premium projections.

## Climate

PRISM Group, Oregon State University, https://prism.oregonstate.edu, access date in climate.json. Sample the containing 4 km cell for annual and monthly 1991–2020 temperature and precipitation normals. Convert Celsius to Fahrenheit and mm to inches. Missing land cells stay missing. The optional ERA5 check uses daily UTC values for a separate reanalysis product via Open-Meteo. Weather stations, modeled grid cells and countywide means are distinct.

The CMIP6 estimate is a change in annual near-surface air temperature. We use monthly Amon tas weighted by days in the model calendar. Within a model, forcing pathway and run, subtract the 1985–2014 historical mean from each future mean. Multiply the Kelvin difference by 1.8. Compare SSP2-4.5 and SSP5-8.5 in 2041–2060 and 2071–2090. Neither is assigned a probability. Models use one member and nearest native cells, which can span many counties or include ocean. No statistical downscaling. Treat these as broad regional changes. Model choice follows the ordered availability list in pipeline/grid.py, not an assertion of superior skill. Shared structure, internal variability, grid size and model biases limit interpretation.

## Audit

national.json carries source URLs and SHA-256 digests. climate.json includes source references, grid date and a hash of the geographic keys and points. Each c or z key contains 13 temperature/precipitation pairs (annual then January through December), then four changes per named model (intermediate mid/late, very high mid/late). Preserve leading zeros. See tests/national.py. The cache can be rebuilt by changing the version in the Pages workflow. Both JSON files are built during deployment.

The atlas cannot establish investment returns, future insurance availability, flood elevation, local drainage or parcel safety. Use property-specific evidence separately.
