"""Rebuild a public MSA screen with immutable local revisions. See docs/warehouse.md."""
from __future__ import annotations
import argparse
import datetime as dt
import hashlib
import json
from pathlib import Path
import re
import tempfile
import urllib.request

import duckdb
import pandas as pd

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / "site" / "data" / "coverage.js"
TIGER = "https://tigerweb.geo.census.gov/tigerwebmain/Files/acs25/tigerweb_acs25_metro_cbsa_us.html"
TIGER_DIV = "https://tigerweb.geo.census.gov/tigerwebmain/Files/bas26/tigerweb_bas26_metdiv_2025_acs25_us.html"
POP = "cbsa-met-est2025-pop.xlsx"
HPI = "hpi_at_metro.csv"
HVS = {"tab4a_msa_05_2014_rvr.xlsx": (2014, 10),
       "tab4b_msa_15_25_rvr.xlsx": (2025, 11),
       "tab4_msa_26_rvr.xlsx": (2026, 1)}
URLS = {
    POP: "https://www2.census.gov/programs-surveys/popest/tables/2020-2025/metro/totals/" + POP,
    HPI: "https://www.fhfa.gov/hpi/download/quarterly_datasets/" + HPI,
    **{name: "https://www.census.gov/housing/hvs/data/rates/" + name for name in HVS},
}
# TIGER ACS25 METDIV parent IDs. Use one fixed core division to reproduce
# the investment geography rather than pretending it covers the whole metro.
DIV = {"35620": "35614", "31080": "31084", "16980": "16984", "19100": "19124",
       "12060": "12054", "47900": "47764", "33100": "33124", "37980": "37964",
       "14460": "14454", "41860": "41884", "19820": "19804", "42660": "42644",
       "45300": "45294"}
PRIVATE = {"PMMS_history.csv": "https://www.freddiemac.com/pmms/docs/PMMS_history.csv",
           "Metro_zori_uc_mfr_sm_month.csv": "https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_mfr_sm_month.csv"}


def check(ok, why):
    if not ok:
        raise ValueError(why)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def acquire(root, inputs, fetch, private):
    files = dict(URLS)
    if private:
        check(inputs and not fetch, "Private sources require local --input and cannot be fetched.")
        files.update(PRIVATE)
        sales = list(inputs.glob("redfin_property_types_monthly_all_metros_multi_family_2_4_units_key_metrics_2012_Jan_to_2026_Nov.csv"))
        check(len(sales) == 1, "Expected one exact Redfin Jan 2012–Nov 2026 2–4-unit extract")
        files[sales[0].name] = "https://www.redfin.com/news/data-center/downloads/"
    manifest, paths = [], {}
    for name, url in files.items():
        if fetch:
            req = urllib.request.Request(url, headers={"User-Agent": "MetroResearch/1.0 (public statistics refresh)"})
            with urllib.request.urlopen(req, timeout=65) as resp:
                check(resp.geturl().startswith("https://"), "Refuse a transport downgrade")
                raw = resp.read(20_000_001)
                check(len(raw) <= 20_000_000, "Unexpected size")
        else:
            raw = (inputs / name).read_bytes()
        check((raw[:2] == b"PK" if name.endswith(".xlsx") else b"<html" not in raw[:2000].lower())
              and len(raw) > 8000, f"Missing, truncated or invalid input {name}")
        digest = sha(raw)
        target = root / "raw" / digest / name
        target.parent.mkdir(parents=True, exist_ok=True)
        if not target.exists():
            target.write_bytes(raw)
        check(sha(target.read_bytes()) == digest, "Hash mismatch")
        manifest.append({"file": name, "url": url, "sha256": digest, "bytes": len(raw),
                         "visibility": "public source" if name in URLS else "local only"})
        paths[name] = target
    return paths, manifest


def short(full):
    cities, state = full.split(", ", 1)
    first = re.split("[-/]", cities)[0]
    if cities.startswith("Winston-Salem"):
        first = "Winston-Salem"
    return first + ", " + state[:2]


def population(path):
    x = pd.read_excel(path, header=None)
    check(list(x.iloc[3, 2:8].astype(int)) == list(range(2020, 2026)), "Census vintage changed")
    is_metro = x[0].str.endswith(" Metro Area", na=False) & ~x[0].str.contains(", PR ", na=False)
    x = x.loc[is_metro, [0, 2, 3, 4, 5, 6, 7]].copy()
    x.columns = ["full", *range(2020, 2026)]
    x["full"] = x.full.str.lstrip(".").str.removesuffix(" Metro Area")
    xy = pd.read_csv(HERE / "centroids.csv", dtype={"id": str}).rename(columns={"metro": "full"})
    check(set(xy.full) == set(x.full) and len(xy) == 387, "Unreviewed metro geography change")
    x = x.merge(xy, on="full", validate="1:1").sort_values(2025, ascending=False).reset_index(drop=True)
    x["rank"] = x.index + 1
    x["n"] = x.full.map(short)
    x["hid"] = x.id.map(lambda k: DIV.get(k, k))
    check(x.n.is_unique and x.id.is_unique and x.hid.is_unique, "Ambiguous metro identity")
    check(x.lat.between(18, 72).all() and x.lon.between(-180, -60).all(), "Invalid coordinates")
    long = x.melt(id_vars="id", value_vars=range(2020, 2026), var_name="year", value_name="population")
    long = long.astype({"year": int, "population": int})
    check(long.population.between(10000, 30000000).all(), "Invalid resident count")
    return x, long


def house_prices(path, metros):
    raw = pd.read_csv(path, header=None, encoding="latin1", dtype={1: str})
    check(len(raw.columns) == 6, "Check FHFA schema")
    raw.columns = ["fh", "hid", "year", "quarter", "hpi", "se"]
    x = raw.loc[raw.year >= 2000].copy()
    check(not x.duplicated(["hid", "year", "quarter"]).any() and x.quarter.between(1,4).all(),
          "Duplicate or invalid FHFA period")
    check((x.groupby("hid").fh.nunique() == 1).all(), "Unstable division IDs")
    x["hpi"] = pd.to_numeric(x.hpi.replace("-", None), errors="raise")
    check(x.hpi.dropna().between(1, 10000).all(), "Invalid HPI")
    x["q"] = 4 * x.year + x.quarter - 1
    q = int(x.q.max())
    check(q >= 2026*4+2 and q <= dt.date.today().year*4+3, "Unexpected HPI vintage")
    check((x.groupby("hid").size() == q - 4*2000 + 1).all(), "Non-contiguous FHFA calendar")
    pivot = x.pivot(index="hid", columns="q", values="hpi")
    labels = dict(x[["hid", "fh"]].drop_duplicates().values)
    metros["fh"] = metros.hid.map(labels)
    metros["quality"] = "MSA"
    metros.loc[metros.id.isin(DIV), "quality"] = "Division proxy"
    metros.loc[metros.fh.isna(), "quality"] = "Missing"
    check(set(metros.loc[metros.fh.isna(), "id"]) <= {"20580"}, "Missing FHFA crosswalk")
    same = metros.quality == "MSA"
    check((metros.loc[same, "fh"] == metros.loc[same, "full"]).all(), "FHFA metro mismatch")
    check(metros.loc[metros.quality == "Division proxy", "fh"].str.endswith("(MSAD)").all(),
          "FHFA division mismatch")
    for lag, key in [(4, "hpiYoY"), (20, "hpi5")]:
        growth = 100 * ((pivot[q]/pivot[q-lag])**(4/lag) - 1)
        metros[key] = metros.hid.map(growth).round(2)
        check(metros[key].notna().sum() >= 385 and metros[key].dropna().abs().max() < 70,
              "Review FHFA coverage or outlier")
    metros.loc[metros.fh.isna(), "hid"] = None
    return x.drop(columns="se"), f"{q//4} Q{q%4+1}"


def vacancy(paths, metros):
    # Retain each source label. Historical markets change delineations and
    # are not silently treated as geographically constant.
    keys = dict(zip(metros.n, metros.id))
    rows = []
    for file, (last, blocks) in HVS.items():
        data = pd.read_excel(paths[file], header=None)
        check(data.shape[1] == 10, "Review HVS schema")
        for j in range(blocks):
            year = last - j
            ix = j * 85
            check(str(year) in str(data.iloc[ix + (6 if year <= 2014 else 3), 2]),
                  f"HVS year shift {year}")
            for row in data.iloc[ix + 8:ix + 83].values:
                label = re.split(r"\.{2,}|…|\\", str(row[1]))[0].strip()
                clean = re.sub(r"[\d.]+$", "", label).strip().replace("Fall River RI", "Fall River, RI")
                key = short(clean).replace("Honolulu, HI", "Urban Honolulu, HI") if clean.startswith("Honolulu,") else short(clean)
                cbsa = keys.get(key)
                check(year != 2026 or cbsa, "Unmatched current HVS region")
                for i in range(4):
                    est, moe = row[2+i*2:4+i*2]
                    rows.append([cbsa, label, year, i+1, est, moe, file])
    v = pd.DataFrame(rows, columns=["id","source_area","year","quarter","vacancy","moe","source"])
    for key in ["vacancy","moe"]:
        v[key] = pd.to_numeric(v[key], errors="coerce")
        check(v[key].dropna().between(0, 100).all(), "Invalid HVS percent")
    check(not v.dropna(subset=["id"]).duplicated(["id","year","quarter"]).any(), "Duplicate HVS observations")
    now = v.loc[(v.year == 2026) & v.vacancy.notna()]
    end = int(now.quarter.max())
    check(end >= 3 and len(now) == end*75, "Latest HVS needs review")
    metros["vac"] = metros.id.map(now.groupby("id").vacancy.mean()).round(2)
    metros["vacN"] = metros.id.map(now.groupby("id").vacancy.count()).fillna(0).astype(int)
    check(metros.vac.notna().sum() == 75, "Incomplete current HVS")
    return v, f"2026 Q1–Q{end}"


def local_tables(paths, metros):
    """Never export private observations through coverage.js."""
    rates = pd.read_csv(paths["PMMS_history.csv"], usecols=["date", "pmms30"])
    rates["date"] = pd.to_datetime(rates.date, format="%m/%d/%Y")
    rates = rates.loc[rates.date.dt.year >= 2000].sort_values("date")
    check(rates.date.is_unique and rates.pmms30.between(0.01, 25).all(), "Invalid PMMS")
    rents = pd.read_csv(paths["Metro_zori_uc_mfr_sm_month.csv"])
    rents = rents.loc[rents.RegionType == "msa"]
    rents = rents.melt(id_vars=["RegionID", "RegionName"], value_vars=[k for k in rents if k.startswith("20")],
                       var_name="month_end", value_name="zori")
    rents.columns = ["zillow_id", "n", "month_end", "zori"]
    rents["month_end"] = pd.to_datetime(rents.month_end)
    check(rents.zori.dropna().gt(0).all() and not rents.duplicated(["zillow_id","month_end"]).any(),
          "Invalid ZORI")
    sales = pd.read_csv(next(p for f,p in paths.items() if f.startswith("redfin_")), low_memory=False)
    check(sales["PROPERTY TYPE"].eq("Multi-Family (2-4 Units)").all(), "Redfin category changed")
    sales = sales.rename(columns={"REGION ID":"redfin_id", "REGION NAME":"n","PERIOD END":"month_end",
                                  "MEDIAN SALE PRICE NSA ($)":"median_sale","HOMES SOLD":"volume",
                                  "LAST UPDATED": "release"})[["redfin_id","n","month_end","median_sale","volume","release"]]
    sales["month_end"] = pd.to_datetime(sales.month_end)
    sales["n"] = sales.n.str.removesuffix(" metro area")
    check(not sales.duplicated(["redfin_id","month_end"]).any(), "Duplicate sales")
    # This is an explicit display-name candidate set, not an accepted geographic crosswalk.
    keys = metros[["n", "id"]].rename(columns={"id":"candidate_cbsa"})
    return {
        "pmms": rates,
        "zori": rents.merge(keys, on="n", how="left", validate="m:1"),
        "sales": sales.merge(keys, on="n", how="left", validate="m:1")
    }


def store_snapshot(dest, tables, manifest):
    dest.mkdir(parents=True, exist_ok=True)
    with duckdb.connect(str(dest/"metro.duckdb")) as db:
        for name, df in tables.items():
            db.register("incoming", df)
            db.execute(f'CREATE OR REPLACE TABLE "{name}" AS SELECT * FROM incoming')
            check(db.execute(f'SELECT count(*) FROM "{name}"').fetchone()[0] == len(df), name)
            target = dest / ("analytic" if name == "screen" else "standardized") / (name+".parquet")
            target.parent.mkdir(exist_ok=True)
            db.table(name).write_parquet(str(target), compression="zstd")
            check(db.read_parquet(str(target)).count("*").fetchone()[0] == len(df), "Parquet write incomplete")
            db.unregister("incoming")
        db.execute("""CREATE OR REPLACE VIEW price_changes AS
            SELECT hid,year,quarter,hpi, 100*(hpi / lag(hpi,4) OVER (PARTITION BY hid ORDER BY q) - 1) AS yoy
            FROM fhfa""")
        db.execute("""CREATE OR REPLACE VIEW market_history AS
            SELECT m.id, m.full, m.quality,p.hid,p.year,p.quarter,p.hpi,p.yoy,
                   v.source_area AS hvs_vintage_label, v.vacancy, v.moe, pop.population
            FROM screen m JOIN price_changes p ON p.hid=m.hid
            LEFT JOIN hvs v ON m.id=v.id AND p.year=v.year AND p.quarter=v.quarter
            LEFT JOIN population pop ON m.id=pop.id AND pop.year=p.year""")
        db.table("market_history").write_parquet(str(dest/"analytic"/"history.parquet"), compression="zstd")
        if "sales" in tables:
            db.execute("""CREATE OR REPLACE VIEW candidate_months AS
                SELECT s.candidate_cbsa,s.n,s.month_end,s.redfin_id,z.zillow_id,s.release,
                       s.volume,s.median_sale,z.zori
                FROM sales s JOIN zori z ON s.candidate_cbsa=z.candidate_cbsa
                AND s.month_end=z.month_end""")
            db.table("candidate_months").write_parquet(str(dest/"analytic"/"unreviewed_matches.parquet"),
                                                        compression="zstd")
    (dest/"manifest.json").write_text(json.dumps(manifest, indent=2), encoding="utf-8")


def export(metros, hperiod, vperiod, received, manifest):
    # Explicit allowlist. Do not expose arbitrary columns loaded by an analyst.
    cols = ["id","n","rank","pop","full","lat","lon","pop5","fh","hid","hpiYoY","hpi5","vac","vacN","quality"]
    check(metros["rank"].tolist() == list(range(1,388)), "Ranks are not contiguous")
    check(metros["pop"].is_monotonic_decreasing and len(metros.query("pop >= 250000")) >= 100,
          "Unexpected population ordering or coverage")
    sources = [
        {"name":"Census metro population","url":URLS[POP],"period":"July 2020–25","frequency":"Annual"},
        {"name":"FHFA all-transactions HPI","url":URLS[HPI],"period":"2000 Q1 to "+hperiod,"frequency":"Quarterly"},
        {"name":"Census HVS","url":"https://www.census.gov/housing/hvs/data/rates.html","period":"2005 to "+vperiod,"frequency":"Quarterly"},
        {"name":"Census metro centers","url":TIGER,"period":"Jan 2025","frequency":"Annual"},
        {"name":"Census divisions","url":TIGER_DIV,"period":"Jan 2025","frequency":"Annual"},
    ]
    payload = dict(asOf=received, hpiPeriod=hperiod, vacPeriod=vperiod, popYear=2025,
                   sources=sources, hashes={m["file"]:m["sha256"] for m in manifest if m["file"] in URLS})
    # Include columns as names to keep the browser file small and inspectable.
    meta = json.dumps(payload, ensure_ascii=False, allow_nan=False, separators=(",",":"))
    rows = metros[cols].to_json(orient="values", force_ascii=True, double_precision=5)
    check(len(json.loads(rows)) == 387, "Export mismatch")
    return ("window.Coverage=" + meta + ";\nwindow.Coverage.metros=" + rows +
            ".map(row=>Object.fromEntries(" + json.dumps(cols) + ".map((key,i)=>[key,row[i]])));\n")


def validate_previous(old, hperiod, vperiod):
    if not old.exists():
        return
    base = old.read_text(encoding="utf-8").splitlines()[0]
    metadata = json.loads(base.removeprefix("window.Coverage=").removesuffix(";"))
    check(hperiod >= metadata["hpiPeriod"] and vperiod >= metadata["vacPeriod"],
          "Source vintage regressed, retaining previous published file.")


def build(root, inputs, fetch=False, private=False, received=None):
    root = root.resolve()
    check(not root.is_relative_to(HERE.parent), "Choose a warehouse outside the repository.")
    received = dt.date.fromisoformat(received).isoformat() if received else dt.date.today().isoformat()
    paths, manifest = acquire(root, inputs, fetch, private)
    metros, pop = population(paths[POP])
    hpi, hperiod = house_prices(paths[HPI], metros)
    v, vperiod = vacancy(paths, metros)
    metros["pop"] = metros[2025].astype(int)
    metros["pop5"] = ((metros[2025]/metros[2020].astype(float)-1)*100).round(2)
    metros = metros.drop(columns=list(range(2020,2026)))
    tables = {"population":pop, "fhfa":hpi, "hvs":v, "screen":metros}
    if private:
        tables.update(local_tables(paths, metros))
    report = {"inputs":manifest, "as_of":received, "rows":{k:len(v) for k,v in tables.items()},
              "centroid_sha256":sha((HERE/"centroids.csv").read_bytes()),
              "transform_sha256":sha(Path(__file__).read_bytes())}
    report["missing"] = {k:{col:int(v) for col,v in t.isna().sum().items() if v} for k,t in tables.items()}
    revision = received + "-" + sha(json.dumps(report, sort_keys=True).encode())[:16]
    dest = root / "revisions" / revision
    if not dest.exists():
        dest.parent.mkdir(exist_ok=True)
        with tempfile.TemporaryDirectory(dir=dest.parent) as tmp:
            stage = Path(tmp)/"checked"
            store_snapshot(stage,tables,report)
            stage.rename(dest)
    print(revision, report["rows"], report["missing"])
    website = export(metros, hperiod, vperiod, received, manifest)
    validate_previous(PUBLIC, hperiod, vperiod)
    PUBLIC.parent.mkdir(exist_ok=True,parents=True)
    scratch = PUBLIC.with_suffix(".tmp")
    scratch.write_text(website, encoding="utf-8", newline="\n")
    scratch.replace(PUBLIC)
    print(f"Verified {len(metros)} metros, {metros.hpiYoY.count()} price series, {metros.vac.count()} vacancy means")


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--root", type=Path, required=True)
    source = cli.add_mutually_exclusive_group(required=True)
    source.add_argument("--input", type=Path, help="Existing local official downloads")
    source.add_argument("--fetch", action="store_true", help="Acquire public sources only")
    cli.add_argument("--private", action="store_true", help="Also stage local Redfin, ZORI and PMMS")
    cli.add_argument("--received", help="ISO date of local source retrieval, default today")
    a = cli.parse_args()
    check(not (a.fetch and a.received), "--received is for local imports only")
    build(a.root,a.input, a.fetch, a.private, a.received)

