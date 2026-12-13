# Local investment analyst

This is a bounded English-language question tool. It runs on the public application files already downloaded by the browser. A classifier routes questions. Explicit calculations supply the answers. No external language model, API key, chat service, prompt log or account is involved. Input stays on the page until cleared or replaced. The analyst does not consult saved properties, private uploads or previous questions. Avoid sensitive details on shared devices.

## Example questions

- “Detroit vs Pittsburgh as a pure rental” compares two investments and attributes their ending difference.
- “Pittsburgh, price $190k, rent $1,250, mortgage 6%, repairs $25k, 8 years” tests new inputs for the selected financing strategy.
- “How did Rochester do in 2006?” reads a historical ten-year purchase from the reconstructed benchmark.
- “Top 5 cities under $250k” applies an inclusive price ceiling to the 53 financial markets and shows only those passing the green test. “Stricter shortlist” uses the separate published risk screen.
- “How much can I offer in Cleveland at 6%?” runs the price, note, rent and holding period thresholds. The result is conditional financial parity with the fund benchmark.
- “Stress test Memphis with $25k repairs” changes the initial work assumption and reruns the deterministic scenario. “What is the downside in Pittsburgh?” uses the standard simulation summary because no terms changed.

## How the router works

The [trainer](../models/intent.py) fits binary term-frequency and smoothed inverse-document-frequency weights on 182 authored English example questions across nine topics. For a word present in d questions out of N, its weight is 1 + log((N + 1)/(d + 1)). A browser query uses the same vocabulary. The [analyst](../site/analyst.js) computes cosine similarity to each example and sums squared similarity by label among five nearest neighbors. It abstains on weak lexical matches below 0.29 unless a supported city, numeric assumption, strategy or explicit domain rule supplies a default. The threshold is a design choice. Scores are neither calibrated class confidence nor estimates of investment performance.

The parser removes recognized city names and terms before scoring the remaining wording. Rules resolve explicit historical dates, rankings, risk measures and financial thresholds. A recognized market with little matched text can fall back to general underwriting. Market selection and accepted terms appear in the answer. Read them before relying on the result. A small test set of 27 additional authored paraphrases yielded 25 raw topic matches before parsing. This is a software regression fixture. The authors know the supported vocabulary and these checks cannot establish real-world language accuracy.

Input is limited to 400 characters. The parser can miss clauses, unexpected locations or ambiguous wording. It rejects many unsupported dates, changes, locations and unassigned numbers. It cannot guarantee complete interpretation. One question allows up to two markets on a single strategy with identical overrides, or a cross-market screen. A purchase ceiling filters the original price estimate. Rental investors use the specified note, tax and premium as final values when explicitly supplied. The model recalculates common costs at 0.3% of a changed asking price. One-off repairs occur at purchase with no resale uplift. A return assumption is an absolute percentage. Comparison with the stock fund always uses two owners. A new query clears prior edits. Links navigate to standard studies and do not encode private questions.

## Interpreting a difference

For two cities, the tool calculates all 32 possible combinations of five local inputs. These are building price together with common expenses, unit rent, vacancy, effective tax rate and annual insurance. It uses [Finance.run](../site/finance.js) for each combination under the same term, growth, investment and financing assumptions. For each input the bar averages its marginal effect across all 120 permutations, using equivalent subset weights. This is an exact Shapley decomposition of the *modeled difference*, conditional on the two endpoints. Common costs move together with price. Hypothetical intermediate combinations can be unrealistic, and the bars do not establish causes. They sum to the difference before display rounding.

Single-market sensitivities instead change one term at a time. These shocks need not add up. Standard downside answers use [10,000-path summaries](risk.md). Custom changes replace these with deterministic [operating stress](results.md). Timing uses published judgment scenarios. The [historical study](audit.md) uses revised data and overlapping simulations. The [finance engine](finance.md) holds investment contributions equal and reports pretax outcomes. [Sources and coverage](../DATA_SOURCES.md) describe the pooling of two- to four-unit sales, rent adjustments, vacancy and cost assumptions.

## Reproduce

Run from the repository root with standard Python and Node.js.

```sh
python models/intent.py --check
node tests/analyst.cjs
```

Run the trainer without the flag to regenerate the compact model. Set the TEST_UI environment variable to 1 with jsdom installed for optional interface checks. Numeric regression tests check all 106 strategy-market base and stress results, each market’s additive comparison with Detroit, scenario parsing and unsupported questions. Use the actual calculator to confirm complex terms or credit restrictions.

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Derived research estimates remain subject to source terms.

