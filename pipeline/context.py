"""Build the ACS context layer for the study's 387 metropolitan areas."""
import argparse
import base64
import hashlib
import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import re
import time
import urllib.request
import zlib

DATA = Path(__file__).resolve().parents[1] / "site" / "data"
ROOT = "https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/"
COLUMNS = {
    "B25031": {1: "rent", 3: "rent1", 4: "rent2"},
    "B25077": {1: "value"},
    "B25103": {1: "tax"},
    "B25024": {1: "units", 4: "duplex", 5: "threeFour"},
    "B25003": {3: "occupiedRent"},
    "B25004": {2: "available", 3: "rentedEmpty"},
    "B28002": {1: "households", 4: "broadbandHH"},
    "B08301": {1: "workers", 21: "remote"},
}
MOES = {"rent", "rent2", "value", "tax", "duplex"}


def read_one(table, ids):
    url = ROOT + f"acsdt5y2024-{table.lower()}.dat"
    for attempt in range(3):
        try:
            digest = hashlib.sha256()
            found = {}
            length = 0
            with urllib.request.urlopen(url, timeout=100) as stream:
                header = stream.readline()
                digest.update(header)
                fields = header.decode("utf-8-sig").strip().upper().split("|")
                cols = {}
                for number, key in COLUMNS[table].items():
                    cols[key] = fields.index(f"{table}_E{number:03d}")
                    if key in MOES:
                        cols[key + "MOE"] = fields.index(f"{table}_M{number:03d}")
                for line in stream:
                    digest.update(line)
                    length += len(line)
                    if not line.startswith(b"310"):
                        continue
                    row = line.rstrip(b"\n\r").split(b"|")
                    ident = re.fullmatch(rb"310(?:M[0-9]|00)00US([0-9]{5})", row[0])
                    if not ident or (cbsa := ident[1].decode()) not in ids:
                        continue
                    if cbsa in found:
                        raise ValueError("Duplicate metro " + cbsa)
                    found[cbsa] = {key: int(row[i]) if row[i].isdigit() else None
                                   for key, i in cols.items()}
            if len(found) < 380:
                raise ValueError(f"{table} missing metro rows. Found {len(found)}")
            print(table, len(found), "metros", length, "data bytes", flush=True)
            return found, digest.hexdigest()
        except Exception as e:
            print(table, type(e).__name__, str(e)[:150], flush=True)
            if attempt == 2:
                raise
            time.sleep(3 + attempt * 4)


def pct(n, d):
    if n is None or not d:
        return None
    if not 0 <= n <= d:
        raise ValueError("Out-of-range share")
    return round(n * 100 / d, 2)


def total(*vals):
    return None if None in vals else sum(vals)


def build():
    coverage = (DATA / "coverage.js").read_text(encoding="utf-8-sig").strip()
    metros, _ = json.JSONDecoder().raw_decode(coverage.split("window.Coverage.metros=", 1)[1])
    ids = {c[0] for c in metros}
    if len(ids) != 387:
        raise ValueError("Review the metro list before rebuilding.")
    tables = list(COLUMNS)
    with ThreadPoolExecutor(max_workers=3) as pool:
        results = dict(zip(tables, pool.map(lambda t: read_one(t, ids), tables)))
    rows = {}
    for cbsa in sorted(ids):
        raw = {k: v for tbl, _ in results.values() for k, v in tbl.get(cbsa, {}).items()}
        if not raw:
            print("Missing CBSA", cbsa)
            continue
        names = "rent rent1 rent2 value tax units duplex".split()
        x = {k: raw.get(k) for k in names}
        x.update({k + "MOE": raw.get(k + "MOE") for k in names if k in MOES})
        x["small"] = total(x["duplex"], raw.get("threeFour"))
        x["vacancy"] = pct(raw.get("available"), total(raw.get("available"),
                               raw.get("rentedEmpty"), raw.get("occupiedRent")))
        x["broadband"] = pct(raw.get("broadbandHH"), raw.get("households"))
        x["wfh"] = pct(raw.get("remote"), raw.get("workers"))
        rows[cbsa] = x
    return dict(year=2024, period="2020\u201324", source=ROOT,
                hashes={t: results[t][1] for t in tables}, rows=rows)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--log", action="store_true", help="Emit compressed public metro aggregates for review.")
    cli.add_argument("--check", action="store_true", help="Compare with the committed layer.")
    args = cli.parse_args()
    data = build()
    payload = ("window.MetroContext=" + json.dumps(data, separators=(",", ":")) + ";\n").encode()
    print("Published metros", len(data["rows"]), "bytes", len(payload))
    print("CONTEXTSHA", hashlib.sha256(payload).hexdigest())
    if args.log:
        encoded = base64.b64encode(zlib.compress(payload, level=9)).decode()
        for i in range(0, len(encoded), 2000):
            print("CONTEXTDATA", i, encoded[i:i+2000])
    if len(data["rows"]) != 387:
        raise ValueError("Review unmatched metro codes.")
    path = DATA / "context.js"
    if args.check:
        if path.read_text(encoding="utf-8-sig").encode() != payload:
            raise ValueError("ACS layer changed. Review rows and file fingerprints.")
    else:
        path.write_bytes(payload)
