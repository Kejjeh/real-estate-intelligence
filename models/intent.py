"""Fit the offline English question router on authored, labeled phrases.

No prompts are collected from users. Reproduce with python models/intent.py --check.
The deterministic arithmetic engine is independent of the router.
"""
from collections import Counter
from pathlib import Path
from math import log, sqrt
import json
import re
import sys

CORPUS = {
    "deal": [
        "underwrite a duplex", "compare markets", "which city wins", "versus vs", "run the numbers",
        "buy vs rent", "which property is better", "compare both deals", "does this work",
        "should I buy", "investment advantage", "compare", "does buying beat renting", "how much do we make",
        "return on investment", "wealth at sale", "is this worth it", "how profitable is the deal",
        "rent both units", "home purchase", "financial analysis", "break down the math",
        "annual costs and benefits", "money left after sale", "rate changes", "test mortgage rate",
        "pay for repairs", "assume lower rent", "if rents fall", "if rates drop", "upfront work"
    ],
    "cash": [
        "monthly cash flow", "cashflow", "monthly savings", "monthly cost", "monthly mortgage payment",
        "cash needed at closing", "cash to close", "up front cash", "how much cash to buy",
        "mortgage costs", "how much is the down payment", "positive cash flow", "will it cash flow",
        "first year income", "annual net operating income", "NOI DSCR cap rate", "how much each month",
        "what do we pay every month", "net monthly rent", "monthly expenses", "upfront costs"
    ],
    "offer": [
        "how much should we offer", "offer price", "maximum offer", "maximum price", "max bid",
        "what is the most we can pay", "break even", "breakeven", "parity", "when will it break even",
        "break even mortgage rate", "how much rent do we need", "minimum rent", "required rental yield",
        "what rate would make it work", "how cheap does it have to be", "highest price",
        "how much can we spend on renovations", "maximum repairs", "maximum interest rate"
    ],
    "risk": [
        "what is the risk", "stress test", "stress scenario", "downside risk", "what could go wrong",
        "worst case", "worst five percent", "how risky", "tail loss", "risk of losing money",
        "how much reserve", "simulation", "monte carlo", "odds of winning", "probability of beating renting",
        "how likely are we to win", "loss under stress", "tenth percentile", "expected shortfall",
        "how bad could it get", "can it survive", "chance of outperformance"
    ],
    "history": [
        "historical results", "past returns", "previous performance", "historical performance",
        "in the past", "win rate", "how often did buying win", "historically", "backtest",
        "backtesting", "cohorts", "best year to buy", "what happened in history", "historical median",
        "previous purchases", "historic returns", "how did it perform", "prior years", "past record"
    ],
    "rank": [
        "rank the markets", "top cities", "which markets are best", "best metros",
        "shortlist", "where should we buy", "show me the strongest cities", "top picks",
        "where can I invest", "which cities pass", "stricter screen", "leaderboard",
        "which deals are strongest", "market ranking", "safest cities for investing", "green cities",
        "which markets work", "rankings", "best investments", "find good markets", "best places"
    ],
    "timing": [
        "when will it turn green", "first green year", "how long to wait", "timing",
        "when to buy", "signal", "which signal", "interest rate scenarios", "when is a good time to buy",
        "bull bear base", "when will it be green", "what is the signal", "green light", "buying window"
    ],
    "drivers": [
        "why does it win", "why is it green", "why is the gap so large", "sensitivity analysis",
        "what matters most", "main drivers", "which variable matters", "what drives the result",
        "explain the difference", "why", "what changes the outcome", "sensitive to assumptions",
        "how sensitive", "what moves the numbers", "which factors explain the results"
    ],
    "sources": [
        "where is this data from", "how reliable is the data", "what are the assumptions",
        "data sources", "how is price calculated", "price and rent estimates", "tax insurance costs",
        "rent estimate", "what is the vacancy rate", "data quality", "are rents accurate",
        "which index", "how fresh are these figures", "show sources", "property tax rate",
        "how much is insurance", "what is the typical price", "market rents", "rent to price ratio"
    ]
}
STOP = set("a an the in on i are is would it my our we and me of be to do does this that at for if as can with by per what will how did".split())


def tokens(s):
    return set(re.findall("[a-z]+", s.lower())) - STOP


def fit():
    samples=[(k,tokens(p)) for k, phrases in CORPUS.items() for p in phrases]
    freq=Counter(t for _,ts in samples for t in ts)
    vocab=sorted(freq)
    index={v:i for i,v in enumerate(vocab)}
    idf=[round(1+log((len(samples)+1)/(freq[v]+1)),7) for v in vocab]
    vectors=[]
    for label,ts in samples:
        ids=sorted(index[t] for t in ts)
        norm=sqrt(sum(idf[i]**2 for i in ids))
        assert norm>0
        vectors.append([label,ids,round(norm,7)])
    return dict(k=5,terms=vocab,idf=idf,rows=vectors)


if __name__=="__main__":
    dest=Path(__file__).resolve().parents[1]/"site"/"data"/"intent.js"
    payload="window.IntentModel="+json.dumps(fit(),separators=(",",":"))+";\n"
    if "--check" in sys.argv:
        assert dest.read_text(encoding="utf-8")==payload
    else:
        dest.write_text(payload,encoding="utf-8")
    print(len(fit()["rows"]),"training examples across",len(CORPUS),"intents.")


