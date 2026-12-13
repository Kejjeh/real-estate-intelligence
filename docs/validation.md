# How well do the price models travel?

The Validation view evaluates the same fitted models on two groups. The original 53 markets supply all training observations. Up to 333 additional markets enter the geographic holdout only. The target is annual growth in the FHFA all-transactions home price index from Q3 to Q3. It covers broad residential price changes and serves as an imperfect proxy for small multifamily buildings.

## December 2026 findings

| Market group | Metro-years | Persistence MAE | Blend MAE | Annual blend wins vs persistence | Blend 80% band coverage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Original 53 | 1,113 | 5.45 pp | 4.51 pp | 13 / 21 | 76.6% |
| Additional markets | 6,989 | 4.94 pp | 4.31 pp | 11 / 21 | 78.8% |

The blended model reduced average error by about 0.62 percentage points on additional metros. The gain varied with the cycle. Annual ranking correlation averaged about 0.35 for the blend versus 0.41 for persistence in those markets. Better average error alone does not establish better market selection. The reported counts share national shocks, revised data and common model choices. No fitted method determines purchase signals or investment probabilities.

## What changes compared with Model Lab

The [original experiments](../MODEL_CARDS.md) use different samples, feature cutoffs and estimation windows. Validation moves the feature cutoff back to Q1 of the prior calendar year, six months before the return window opens. Each test year uses the same expanding model fit for both groups. Changing several design choices together prevents attributing the difference to a single cause.

For target year y, predictors use 21 quarters ending Q1 of y−1. They measure one-, three- and five-year annualized trends, one quarterly change, the spread of 12 successive annual growth rates, distance from the five-year peak and annual growth one year earlier. Features require complete series. The 2006 holdout lacks one full input window. One additional Census metro has no index. The 2026 snapshot covers 386 distinct FHFA series with index substitutions as documented in the [crosswalk](warehouse.md).

Fit ridge regression with penalty 10, a 70-tree random forest with minimum leaf size 14, and 55 XGBoost stages of depth three with learning rate 0.07. Average those three equally for the blend. Training targets start in 1991 and end in y−2. Fit the scaler on those rows only. Compare with copying the observed annual rate or three-year compound growth. The script mutates subsequent index levels and separately perturbs excluded outcomes to verify isolation at the first test cutoff.

## Reading the scores

- MAE averages absolute errors and RMSE takes the square root of mean squared error. Bias is predicted minus actual growth. Each observation has equal weight. Rank correlation gives each calendar year equal weight.
- A symmetric 80% empirical interval uses absolute errors from earlier predictions on the original 53 markets from 1999 through y−2. The radius uses the ordered element at ceiling of 0.8 times sample size plus 0.8. The interval score equals full width plus ten times any distance outside the bounds. Serial dependence, changing conditions and geographic differences preclude a coverage guarantee.
- Selection uses the highest predicted 10% each year, rounded up, with stable source ordering for ties. Overlap measures the fraction of those markets also in the actual top group. A decline means negative annual index growth. Selected growth uses equal weight across selected metro-years. No transaction or funding costs enter these index metrics.

## Reproduction

Use the pinned [model dependencies](../models/requirements.txt) and the identical [FHFA source](https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv) vintage as the published coverage data. A changed source digest blocks the old comparison. Run from the repository root.

```sh
python models/validation.py --hpi /path/to/hpi_at_metro.csv --check
node tests/validation.cjs
```

Omit the check flag to regenerate aggregate diagnostics after reviewing a new source vintage. The Python console averages annual rows for quick inspection. The site combines counts and computes observation-weighted statistics from the rounded annual summaries. Use the site calculation for the table above. The browser can change both populations, date ranges and comparator without requesting data or refitting models.

