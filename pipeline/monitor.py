"""Source monitoring and public candidate checks for the read-only Actions job."""
from __future__ import annotations
from pathlib import Path
from urllib.request import Request, urlopen
import argparse
import csv
import datetime as dt
import hashlib
import io
import json
import os

PUBLIC = Path(__file__).resolve().parents[1] / "site" / "data"
PMMS = "https://www.freddiemac.com/pmms/docs/PMMS_history.csv"
ZORI = "https://files.zillowstatic.com/research/public_csvs/zori/Metro_zori_uc_mfr_sm_month.csv"
SALES = "https://www.redfin.com/news/data-center/downloads/"
HPI = "hpi_at_metro.csv"


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check_series(name, raw, today):
    rows = csv.DictReader(io.StringIO(raw.decode("utf-8-sig")))
    if name == "PMMS":
        values = [(dt.datetime.strptime(row["date"], "%m/%d/%Y").date(), float(row["pmms30"])) for row in rows]
        require(len(values)>2000 and all(0 < x < 25 for _,x in values), "PMMS values or schema changed")
        require(len(set(d for d,_ in values)) == len(values), "Duplicate PMMS weeks")
        latest = max(d for d,_ in values)
        limit = 18
    else:
        require("RegionID" in rows.fieldnames, "Missing Zillow region IDs")
        key = max(k for k in rows.fieldnames if k.startswith("20"))
        latest = dt.date.fromisoformat(key)
        require(sum(1 for row in rows if row["RegionType"]=="msa" and row[key] and float(row[key])>0) >= 100,
                "Review multifamily coverage")
        limit = 85
    require(0 <= (today - latest).days <= limit, f"Stale or future {name} series")
    return f"{name} checked through {latest}. SHA256 {hashlib.sha256(raw).hexdigest()}"


def monitor(mode):
    # Keep source observations in memory only. No vendor outputs or artifacts.
    today = dt.date.today()
    for name,url in [("PMMS",PMMS)] + ([("ZORI",ZORI),("Redfin",SALES)] if mode=="monthly" else []):
        with urlopen(Request(url,headers={"User-Agent":"MarketResearch/1.0 (source check)"}),timeout=60) as response:
            require(response.geturl().startswith("https://"), "Rejected transport downgrade")
            if name == "Redfin":
                require(b"redfin" in response.read(262144).lower(), "Check Redfin landing page")
                print("Redfin page reachable. Review release date, terms and new extract manually.")
            else:
                data = response.read(20_000_001)
                require(len(data) <= 20_000_000, "Unexpected size")
                print(check_series(name,data,today))


def metadata(path):
    return json.loads(path.read_text(encoding="utf-8").splitlines()[0].split("=",1)[1].rstrip(";"))


def candidate(root, today):
    manifest, = root.glob("revisions/*/manifest.json")
    info = json.loads(manifest.read_text(encoding="utf-8"))
    require(all(r["visibility"]=="public source" for r in info["inputs"]), "Unexpected private source")
    old, new = metadata(root/"prior.js"), metadata(PUBLIC/"coverage.js")
    changed = [k for k,v in new["hashes"].items() if old["hashes"].get(k)!=v]
    for key in ("hpiPeriod","vacPeriod"):
        period = new[key]
        y,q = int(period[:4]), int(period[-1])
        require(0 <= (today.year-y)*4+(today.month-1)//3+1-q <= 2, f"Review stale {key}")
    require(today.year-new["popYear"]<=2, "Review annual population vintage")
    info["changes_since_release"] = changed
    info["prior_hashes"] = old["hashes"]
    print("Changed sources since release", changed)
    require((root/"raw"/new["hashes"][HPI]/HPI).is_file(), "Missing HPI file")
    lab = metadata(PUBLIC/"lab.js")
    with open(os.environ["GITHUB_OUTPUT"],"a",encoding="utf-8") as stream:
        print(f"hpi={root/'raw'/new['hashes'][HPI]/HPI}",file=stream)
        print(f"train={str(lab['sha'] != new['hashes'][HPI]).lower()}",file=stream)
    (root/"report.json").write_text(json.dumps(info,indent=2),encoding="utf-8")


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("action",choices=["weekly","monthly","candidate","check"])
    parser.add_argument("--root",type=Path)
    args=parser.parse_args()
    if args.action=="candidate":
        candidate(args.root,dt.date.today())
    elif args.action=="check":
        require(metadata(PUBLIC/"lab.js")["sha"] == metadata(PUBLIC/"coverage.js")["hashes"][HPI],
                "Model release and screen use different FHFA bytes")
    else:
        monitor(args.action)
