"""Independently reconcile the private December 2026 snapshot to dated source exports.
Run with the original HTML and a directory containing the files listed in docs/audit.md.
Uses only pandas and openpyxl. No HTML or script is executed. No private files are written.
"""
import argparse
import json
import math
import re
from collections import Counter
from pathlib import Path
from statistics import mean, median

import pandas as pd


def verify(source, directory, auxiliary=None):
    source_json = re.search(r'const D=(\{"cities":.*\});\s*const M=D\.cities', source.read_text(encoding="utf-8"))
    data = json.loads(source_json[1])
    aux = json.loads(auxiliary.read_text(encoding="utf-8-sig")) if auxiliary else None
    counts = Counter()
    errors = []

    def match(field, expected, got, tolerance=1e-7):
        counts[field] += 1
        if not math.isclose(expected, got, abs_tol=tolerance):
            errors.append((field, expected, got))

    monthly = pd.read_csv(directory / "PMMS_history.csv", usecols=["date", "pmms30"])
    monthly["date"] = pd.to_datetime(monthly["date"])
    monthly = monthly.set_index("date").sort_index().loc["2000":"2026-12-10"]["pmms30"]
    series = monthly.resample("ME").last()
    if len(series) != 324:
        raise ValueError("PMMS source coverage changed")
    for j, rate in enumerate(series):
        match("monthly PMMS", rate, data["months"][j])
        if j % 12 == 11:
            match("year-end PMMS", rate, data["rates"][j // 12])

    hpi = pd.read_csv(directory / "hpi_at_metro.csv", header=None, encoding="latin1").set_index([1, 2, 3])[4]
    zori = pd.read_csv(directory / "Metro_zori_uc_mfr_sm_month.csv").set_index("RegionID")
    sales = pd.read_csv(next(directory.glob("redfin_property_types_monthly*2026_Nov.csv")),
                        usecols=["REGION ID", "PERIOD END", "PROPERTY TYPE", "MEDIAN SALE PRICE NSA ($)", "HOMES SOLD"])
    sales = sales[sales["PROPERTY TYPE"] == "Multi-Family (2-4 Units)"]
    pop = pd.read_excel(directory / "cbsa-met-est2025-pop.xlsx", header=None)
    usa = pop[pop[0].str.endswith(" Metro Area", na=False) & ~pop[0].str.contains(", PR", na=False)]
    ranked = usa.sort_values(7, ascending=False).reset_index(drop=True)
    vacancy = {}
    for file in directory.glob("tab4*rvr.xlsx"):
        tab = pd.read_excel(file, header=None)
        for idx in tab.index[tab[1].str.contains("Metropolitan Statistical Area", na=False)]:
            year = re.search(r"(20[012]\d)", " ".join(map(str, tab.iloc[idx:idx+4, 2])))
            if not year:
                continue
            year = int(year[1])
            for row in tab.iloc[idx+5:idx+80].values:
                key = re.split(r"[-,/]", str(row[1]).strip())[0].strip()
                observations = pd.to_numeric(pd.Series(row[2::2]), errors="coerce").dropna().tolist()
                if observations:
                    vacancy[(key, year)] = observations

    for c in data["cities"]:
        city = c["n"].split(",")[0]
        match("population", ranked.iloc[c["rank"] - 1][7], c["pop"])
        v = lambda years: [x for y in years for x in vacancy[city, y]]
        match("trailing vacancy", mean(v([2024, 2025, 2026])), c["vn"], .00501)
        for i in range(27):
            year = 2000 + i
            match("annual vacancy", mean(v([year] if year >= 2005 else [2005, 2006, 2007])), c["v"][i], .00501)
            match("HPI", float(hpi[c["hid"], year, 4 if year < 2026 else 3]), c["h"][i])
            if year >= c["sy"]:
                month = str(year) + ("-12-31" if year < 2026 else "-10-31")
                match("ZORI proxy", zori.at[c["zid"], month], c["r"][i], .00501)
            elif aux:
                idx = aux["cpi"][c["cpi"]]
                proxy = zori.at[c["zid"], str(c["sy"]) + "-12-31"] * idx[str(year)] / idx[str(c["sy"])]
                match("rent reconstruction", proxy, c["r"][i], .00501)
        metro = sales[sales["REGION ID"] == c["rid"]].dropna(subset=["MEDIAN SALE PRICE NSA ($)"])
        if metro["PERIOD END"].duplicated().any():
            raise ValueError("Duplicate sales month for " + city)
        for offset in range(15):
            year = 2012 + offset
            start = f"{year}-10" if year != 2026 else "2026-09"
            end = f"{year}-12-31" if year != 2026 else "2026-11-30"
            sample = metro[metro["PERIOD END"].between(start, end)].sort_values("PERIOD END")
            match("sales median", round(sample["MEDIAN SALE PRICE NSA ($)"].median()), c["p"][offset+12])
            match("last price", int(sample["MEDIAN SALE PRICE NSA ($)"].iloc[-1]), c["raw"][offset])
            match("sales count", int(sample["HOMES SOLD"].sum()), c["count"][offset])
        anchor = median(c["p"][i] / c["h"][i] for i in range(12, 26))
        for i in range(12):
            match("entry reconstruction", round(c["h"][i]*anchor), c["p"][i])
        if aux:
            match("tax lookup", aux["tax"][c["n"]], c["t"])
            levels = [200000, 300000, 400000, 600000, 1000000]
            quote = aux["ins"][c["n"][-2:]]
            coverage = min(max(300000, .85*c["p"][26]), 1000000)
            j = next(j for j in range(1, len(levels)) if coverage <= levels[j])
            weight = (coverage-levels[j-1])/(levels[j]-levels[j-1])
            match("premium interpolation", quote[j-1]*(1-weight)+quote[j]*weight, c["ins"], .50001)
    print(counts)
    if errors:
        raise ValueError(f"{len(errors)} checks failed, first five {errors[:5]}")
    print(f"Passed {sum(counts.values()):,} source checks")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("original", type=Path)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--auxiliary", type=Path)
    args = parser.parse_args()
    verify(args.original, args.directory, args.auxiliary)
