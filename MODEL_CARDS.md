# Historical market models

**Decision boundary.** The financial engine computes the gap against renting and investing. The research models measure how well past home-price changes predicted later index changes. They make no recommendation about a listing, closing, refinancing, portfolio or tenant. No model scores people. None uses the owner’s financial information. See [run instructions](docs/models.md), [data sources](DATA_SOURCES.md) and [benchmark audit](docs/audit.md).

These cards describe the December 2026 release. The interactive tables report the actual results of the packaged run. Revisions or a replacement data file can change them.

## Additional studies

- [External validation](docs/validation.md) uses a six-month gap between the last predictor quarter and the start of a one-year price-change window. It compares original and excluded markets using identical fitted models. Across 6,989 eligible observations in additional metros, the blend had 4.31 percentage points of mean absolute error and 0.35 average annual rank correlation. Repeating lagged growth had 4.94 points and 0.41 respectively. The selection tradeoff matters for city comparisons. This is separate from the earlier holdout below.
- [Question routing](docs/analyst.md) compares English queries to 182 labeled examples across nine topics using term weights and nearest neighbors. Deterministic rules parse cities, strategy and numerical assumptions. Review interpreted inputs. A routing similarity is not a confidence score or a prediction about returns.

## 1. Price growth

**Question.** If we know the trailing metro price path through the prior Q3, how close can we get to the next Q3 annual growth rate? An error of three percentage points could mean predicting 5% growth when prices rose 2%.

**Data.** We use the [FHFA all-transactions index](https://www.fhfa.gov/data/hpi/datasets) for 53 selected markets. This is a broad single-family repeat-transactions measure that includes refinance appraisals. It is a proxy for the general market. Duplexes can move differently. The [crosswalk](models/series.py) specifies each metro or division. Some names represent the principal division of a larger metro. Today's geography and the screened set of large cities constrain generalization.

**Design.** The target for year y equals 100 × (HPI in Q3 of y divided by HPI in Q3 of y−1 minus 1). Each test uses all 53 metros for one target year. Training outcomes end in y−2. A one-year gap limits publication timing risk. Training for the first test covers 1990–2004 and the 2006 target uses features through Q3 2005. Each annual refit adds another year. There are 21 annual test blocks through Q3 2026 and 1,113 errors per method. Input scaling is fit on each training block. These are historical simulations using revised series. FHFA publishes with a lag, so the most recent inputs would have become known after the start of each return period. We lack archived first-release vintages.

Seven features summarize the prior Q3 and earlier prices. We use one-year growth, three- and five-year compound annual growth, the most recent quarterly move without annualizing, the population standard deviation of 12 quarterly readings of year-over-year growth, the percentage difference from the five-year peak and the annual growth rate one year earlier. Code and fixed hyperparameters appear in [train.py](models/train.py). Seed 357 controls stochastic fits unless a bootstrap replicate supplies its index.

| Family | Fitted specification or rule |
|---|---|
| Benchmarks | Zero change, repeat annual growth, repeat three-year trend, local sample mean, trailing five-year training mean and exponential smoothing with weight 0.4 |
| Time series | Pooled AR(2) and ridge VAR(1) on the seven transformed states with penalty 5, reporting its growth component |
| Regression | OLS, ridge with penalty 10, lasso and elastic net with penalty 0.05 |
| Tree methods | Depth-three decision tree, random forest, histogram gradient boosting, XGBoost and LightGBM |
| K nearest neighbors | Uniform weighting over 10, 30 or 60 rows, Euclidean distance after standardization |
| Equal blend | Arithmetic mean of ridge, random forest and XGBoost estimates |

CatBoost is an optional adapter excluded from the pinned environment and published scores. All 21 main methods used the same historical test years. The leaderboard is exploratory. Choosing a model after looking at these results introduces selection bias. No unexamined final sample remains.

**Results.** The blend had the lowest mean absolute error (MAE) at 3.46 points versus 4.09 for persistence. It beat persistence in only 11 of 21 years. XGBoost scored 3.65, random forest 3.68 and OLS 3.94. Root mean squared error penalizes large misses. Pooled R² compares squared error with variation around the pooled test mean. Median absolute percentage error excludes annual movements below one point in absolute value. Rank correlation averages annual Spearman correlations where ranks vary.

**Sensitivity to test years.** The blend reduced MAE by 0.63 points. A paired circular block bootstrap gave a middle 95% range from −0.07 to +1.50 points. Zero lies inside this range. The app resamples three-year blocks of annual MAE differences 2,000 times with seed 357, preserving shared cross-market shocks and some serial dependence. The block length is a judgment. The result uses rounded annual summaries, assumes a stable process and omits uncertainty from model selection and refitting. A small number of business cycles limits the strength of any claim.

**Transfer test.** We excluded every market whose principal city lies in California, Florida, New York, Ohio or Texas. We fit only the preceding ten training years ending in y−2. The 22 excluded markets provide 462 errors. Persistence achieved 4.81 points versus random forest at 4.93 and the blend at 5.14. Both the training history and geography changed. Shared national cycles and nearby markets remain. A good pooled score provides limited evidence about a new market.

**Intervals.** Separate histogram gradient boosters estimate the 10th and 90th percentiles. We order the bounds if they cross. The intended 80% interval covered 66.85% of historical observations at an average width of 7.93 points. This material undercoverage rules out treating the bands as reliable safety margins.

## 2. Decline classification

The event is an annual FHFA change below zero. In the same held-out panel, 254 of 1,113 outcomes declined. Logistic regression, a shallow decision tree, a random forest and histogram boosting compete against the observed decline frequency in each training fold. Probability scores are clipped to [0.000001, 0.999999] for evaluation. We show five equal-width calibration bins with counts, ROC AUC, average precision, Brier score, log loss, precision, recall and errors at a 50% diagnostic cutoff. Empty bins are omitted. Precision defaults to zero when a model flags no cases.

The random forest had the lowest Brier score at 0.123 versus 0.197 for the frequency baseline. Its ROC AUC was 0.861 and recall was 56.3%. A strong ranking can coexist with missed declines. The logistic odds multipliers use one training standard deviation and hold other features constant. The displayed coefficients come from the last historical training block.

**Why there is no investment probability.** The original ten-year outcomes cover only 16 overlapping purchase years. Adjacent holds share nine operating years. Some prices and rents are reconstructed with later observations. A classifier on those labels could learn hindsight and shared national shocks. The published classifiers address annual index declines only. Any scenario likelihoods elsewhere are judgment.

## 3. Explanation and panel estimates

The XGBoost model supplies exact TreeSHAP contributions. Every tested row must reconcile to its prediction within 0.0001 point before rounding. The city view shows the final test fold. Overall importance averages absolute contributions across all years. The largest mean absolute off-diagonal SHAP interaction was between annual growth and the last quarter. A separate measure reports the change in MAE after 12 independent within-year permutations per feature. Correlated measures can substitute for one another.

Partial dependence averages final-fold training predictions with one feature set to a bin midpoint. Accumulated local effects use changes between adjacent decile boundaries on the training rows in that bin and center the cumulative midpoint effects. Sparse bins, related features and combinations rarely observed in practice limit interpretation. An illustrative depth-two tree fitted on raw inputs exposes thresholds and sample sizes. It differs from the scored depth-three model.

The descriptive fixed-effects regression removes market and year means and restores the grand mean before fitting OLS. It uses all target years from 1990 through 2026. Within R² was 0.464. Standard errors use a sandwich estimator based on annual score totals with Bartlett weights through lag three, allowing arbitrary contemporaneous cross-market dependence. There is no small-sample correction. A short time dimension, correlated features, dynamic-panel bias and omitted fundamentals limit inference. These estimates describe associations and cannot establish causes.

## 4. Market groups and neighbors

K-means groups current Q3 index paths on six standardized features, omitting the earlier annual growth rate. K counts groups. A separate K in nearest-neighbor analysis counts comparable rows. No financial outcome or future return determines a group.

We compare K from two to seven using silhouette, Davies–Bouldin, Calinski–Harabasz, inertia and adjusted Rand stability. Each candidate uses 30 initializations. For each of 40 market bootstrap samples, a six-start refit assigns all original markets to centers on the same standardized scale. We average adjusted Rand agreement against the initial partition. Our judgment rule maximizes silhouette plus 0.30 times stability while requiring four members per group. The code falls back to K = 2 if all candidates fail and the release test rejects undersized groups.

Two groups of 25 and 28 markets averaged 4.46% and 0.37% annual growth. The two-group silhouette was 0.377 and mean stability 0.716. K = 3 scored higher on both metrics but isolated two markets. Sensitivity checks include Ward clustering, diagonal Gaussian mixtures and DBSCAN with radius 1.35 and four minimum samples. DBSCAN found one group and seven outliers. Its silhouette is undefined. Labels depend on the method.

The scatterplot projects six dimensions onto two principal components retaining 82.6% of variation. The five nearest current markets use all six dimensions. The membership table applies the latest scaler and centroids to earlier years. Its transitions are retrospective and supply no out-of-time trading signal. Separately, the historical peers table finds ten closest trained examples in all seven features from the final test fold and displays their subsequent annual growth.

## 5. Other housing outcomes

These optional studies use only observed portions of the audited historical series through 2025. Each model uses three annual lags ending two years before the target. Training outcomes also stop two years before each target. We retain aggregate MAE in percentage points.

| Target | Markets | Test years | Persistence | Ridge | Forest |
|---|---:|---|---:|---:|---:|
| Q4 pooled 2–4 unit building price growth | 53 | 2020–25 | 19.08 | 14.83 | 15.00 |
| December multifamily rent growth | 52 | 2022–25 | 6.01 | 10.16 | 6.48 |
| Annual rental vacancy level | 53 | 2016–25 | 1.56 | 1.43 | 1.50 |

The building series uses the Redfin Q4 summary from 2012. Thin sales and changing property mix can swamp appreciation. Rent uses Zillow multifamily ZORI from 2015 with Birmingham excluded for shorter coverage. Vacancy uses Census HVS from 2005. Rent persistence beat both fitted alternatives. Short records and revised observations mean none of these fits sets property-level assumptions. The public refresh retains these fixed summaries. Recalculation requires authorized copies of the underlying series.

## Operational limits

The model report is separate from the financial ledger, scenario dates, stress tests and city rankings. Estimates must stay descriptive until genuinely point-in-time data and an independent evaluation period are available. The code does not learn listing valuations, taxes, insurance, legal risk or borrower eligibility. No protected traits, applicant data, private account balances or personal addresses enter any research model. Market-level aggregation still masks substantial local variation. See the [refresh checks](docs/models.md) before replacing any results.

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates are subject to source terms.
