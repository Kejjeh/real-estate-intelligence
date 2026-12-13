# Rebuilding the research reports

See [model cards](../MODEL_CARDS.md) for the sample definition, scoring rules, method assumptions and deployment limits. Run from the repository root. The website reads a static report and requires no Python runtime. The standard library alone verifies the checked-in report.

```sh
python tests/lab.py
node tests/lab.cjs
node --check site/lab.js
node --check site/data/lab.js
```

## Public refresh

Use Python 3.13 and a clean virtual environment with the pinned packages. The original build used Python 3.13.12. The [public FHFA file](https://www.fhfa.gov/hpi/download/quarterly_datasets/hpi_at_metro.csv) is also an input to the [warehouse](warehouse.md). Reuse identical source bytes for both tasks.

```sh
python -m pip install -r models/requirements.txt
python tests/lab_temporal.py
python models/train.py --hpi /path/to/hpi_at_metro.csv --keep-aux --release-guard
python tests/lab.py
```

The supplied December 2026 snapshot has SHA-256 `2423ac15038f05a59621da26f2d66e42849a00e9df179771beb1478598f5a210`. The report records it in `window.LabData.sha`. FHFA revises historical observations, so downloading from the same URL later can change the report even if the final quarter stays fixed. Cross-platform library implementations can also produce small differences. The code sets numerical thread counts to one.

The uniform panel starts in 1984 Q3 to allow five years of lagged data. The last target year is the most recent available Q3. The code rejects invalid quarters, duplicate observations, missing levels, nonpositive values and data ending before Q3 2026. The release guard compares an existing output with the candidate and aborts for an earlier final year, more than 20% relative change in the blend's MAE or more than a 10-point shift in empirical interval coverage. These are review thresholds chosen for this project. Passing them alone does not validate a new release.

The default output is `site/data/lab.js`. For experiments, pass `--out /temporary/location/candidate.js`. Copy the older report to that location first when comparing versions. Without an existing file, the guard has no reference and the optional results cannot be retained. The exporter writes a temporary file and replaces its target only after calculating the report. Inspect changes to membership, coverage, graph labels, aggregate scores, crosswalk and model cards before publishing. Keep the previous deployed file if any test fails.

## Optional historical extracts

The auxiliary studies summarize three historical series from an authorized, audited benchmark data object. Automated refreshes preserve those summaries without accessing the extracts. To rerun them privately, use the command below on the extracted JSON object. Keep it and the output under review outside the public repository.

```sh
python models/train.py --hpi /path/to/hpi_at_metro.csv --legacy /private/benchmark.json --out /private/candidate.js
```

The object contains a `cities` list with one entry per name `n` in [the crosswalk](../models/series.py). Arrays `p`, `r` and `v` begin at year 2000 and contain Q4 building-price estimates in dollars, December multifamily rents in dollars and annual vacancy rates in percentage points. `sy` marks a market’s first full year of rent coverage. The code takes only 2012–25 building prices, 2015–25 rents for qualifying markets and 2005–25 vacancy. The [historical audit](audit.md) covers the original source transformations. Do not supply private finances or raw listings. Only aggregate errors, counts and dates from these studies belong in the web report. Omitting both `--legacy` and `--keep-aux` intentionally omits the optional studies.

## Report contract

- `models`, `geo` and `classification` hold aggregate chronological results. Each annual series begins at `start` and ends at `end`.
- `attribution` arrays contain seven TreeSHAP contributions in `features` order, the base value, prediction and observed final annual growth. These are historical diagnostics of a public index.
- `panel`, `odds`, `profiles`, `permutation`, `shap`, `tree` and `pair` supply the explanation views.
- `groups` maps market names to one-based group numbers. `names` and `stats` are keyed by number. `history` applies today's standardized centers retrospectively. `points` provides two-dimensional principal components for display. `near` contains current cross-market neighbors. `analogues` contains earlier training rows.
- `aux` contains optional MAE summaries. `sha` is the SHA-256 digest of the actual FHFA input file.

The static app invokes `window.Lab.render(root, ctx)` with the current city and a tab of `lab` or `clusters`. The JS report contains no learned model binaries. Refitting and changing assumptions are separate operations.
