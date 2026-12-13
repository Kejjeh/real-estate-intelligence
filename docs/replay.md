# Investment Time Machine

[Open a replay](https://kejjeh.github.io/real-estate-intelligence/#replay/28/owner) · [Audit](audit.md) · [Source definitions](../DATA_SOURCES.md)

Choose a starting December from 2000 through 2024. Five presets offer different market cycles. Each run lasts ten years or stops at December 2025, whichever arrives first. Later starts give shorter tests. Choose the study metro and strategy in the site header. Each metro and strategy has its own session in memory.

## Decisions

- Buy the modeled duplex now, wait one year, or keep renting for the rest of the run. The last available December before the finish removes the wait option.
- After buying, hold another year or sell now. At the end a remaining property is sold automatically. One purchase and one sale are allowed.
- In two-player mode each person chooses for their own hypothetical two-owner household in the same market. The first decision stays hidden in the interface until the other player locks a choice. Pass the screen between turns. This mode offers no secrecy against inspection of the app. Choices and shared links carry no personal data.
- At the finish compare both paths, timing alternatives and the best result with perfect hindsight. Download the choices, including annual gaps and refinance counts, as a CSV. No multiplayer server or account is required.

## What the score means

A positive score measures the additional dollars one owner would have at sale over renting and investing the same cash. The annual gaps come from the [historical calculator](../site/backtest.js). Its September–November 2026 current-market illustration is excluded here. Historical entries are December purchases under the archived borrowing and operating assumptions.

Both strategies rent before purchase. Identical savings accumulated before that date cancel in the difference. The renter invests the buyer’s share of closing cash at entry. The side spending less on comparable housing invests the monthly difference. Each operating year uses the next calendar year's stock total return with dividends. The annual path shows what liquidation would produce at each December after six percent selling expenses and the remaining loan.

If the player sells early, both balances then earn the same benchmark return. The end score equals the sale gap times the benchmark index at the finish divided by the benchmark index at the sale. A negative gap compounds as an opportunity cost. For example, a renter ahead by $10,000 at sale stays ahead by $11,000 after a subsequent 10% return. This score measures relative performance. It assumes the ability to supply required cash at each date and does not optimize a fixed starting budget. A player who never buys scores zero.

The same early-sale convention applies to the alternative dates. The best score includes renting throughout. A full ten-year game allows 55 entry and exit pairs. The last comparison changes one choice, such as delaying a purchase by one year or holding until the end.

## Information limits

Future choices and outcomes are hidden in the interface only. The packaged data contains completed outcomes. This historical reconstruction uses later observations to estimate pre-2012 purchase prices and local rents before 2015 or 2017. The household cost proxies carry current tax and insurance estimates backward. The local price series tracks broad FHFA movements. Quoted offers pool 2–4 unit sales and assume two units. A future sale depends on the earlier entry’s indexed resale value. A different purchase that same December could have a different price.

The refinance rule checks eligible monthly quotes after seasoning and applies fees. A sale cancels a refinance on the last scheduled payment of the hold. A later choice to keep holding can therefore include a December refinance omitted by the last hypothetical liquidation. The count is cumulative as of each simulated sale.

Each purchase opportunity displays modeled first-month principal, interest and any FHA premium per person rounded to $5. Closing cash is rounded to $100. Gross yield includes imputed rent on a shared unit. Annual home-index growth is rounded to 0.01 percentage points before compounding for display. The stock index starts at $10,000 in December 2000 and rounds to cents after independently computing each cumulative value. Historical cash-flow gaps retain the precision of the audited file. Fund growth and local price appreciation have different definitions. Historical observations are overlapping, revised simulations with hindsight. No probabilities or guaranteed loan terms follow from these scores.

## Rebuild and verify

```sh
node tests/replay.cjs
node legacy/replay.cjs /private/Home-buying.html --check
```

The first command needs only the repository. The second accepts the authorized original file whose parsed dataset digest must match the archived benchmark. Remove the final check flag to regenerate the public derived file after reviewing inputs. The builder checks 21,730 purchase and sale paths for 53 cities and two strategies, allowing every completed hold of one to ten years. It stores rounded terms and annual refinance count changes, alongside a normalized investment index. Keep the private source out of the repository. For optional interface tests install jsdom and set the TEST_UI environment variable to 1.

[Data Provided by Zillow Group.](https://www.zillow.com/research/data/) Housing market inputs also use the [Redfin Data Center](https://www.redfin.com/news/data-center/). Research use only. Source terms apply.
