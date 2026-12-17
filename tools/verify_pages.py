"""Verify the built Pages homepage and critical assets. No credentials."""
import hashlib
import json
import re
import sys
import tarfile
import time
import urllib.request
from http.client import HTTPException
from pathlib import Path, PurePosixPath

ROOT = "https://kejjeh.github.io/real-estate-intelligence/"
TITLE = b"<title>Real Estate Intelligence</title>"
ASSETS = ("app.js", "finance.js", "style.css", "data/properties.js")
LIMITS = {"release.json": 4096, **dict.fromkeys(("index.html", *ASSETS), 1024 * 1024)}
READ_ERRORS = (OSError, HTTPException, ValueError, RecursionError)


def bounded(name, data):
    if not 0 < len(data) <= LIMITS[name]:
        raise ValueError(f"Unexpected size for {name}")
    return data


def local(path, name):
    with path.open("rb") as stream:
        return bounded(name, stream.read(LIMITS[name] + 1))


def validate(data):
    # Older homepage-only markers cannot establish a safe recovery target.
    if (not isinstance(data, dict) or data.keys() != {"run", "hash", "assets"}
            or not isinstance(data["run"], str) or not re.fullmatch("[1-9][0-9]{0,19}", data["run"])
            or not isinstance(data["assets"], dict) or data["assets"].keys() != set(ASSETS)
            or not all(isinstance(h, str) and re.fullmatch("[0-9a-f]{64}", h)
                       for h in (data["hash"], *data["assets"].values()))):
        raise ValueError("Invalid or incomplete release marker")
    return data


def parse(raw):
    def unique(pairs):
        result = dict(pairs)
        if len(result) != len(pairs):
            raise ValueError("Duplicate marker key")
        return result
    return validate(json.loads(bounded("release.json", raw), object_pairs_hook=unique))


def manifest(run, get):
    html = get("index.html")
    if TITLE not in html:
        raise ValueError("Unexpected homepage")
    return validate(dict(run=run, hash=hashlib.sha256(html).hexdigest(),
                         assets={name: hashlib.sha256(get(name)).hexdigest() for name in ASSETS}))


def read(name, token):
    url = ROOT + name + "?verify=" + str(token)
    with urllib.request.urlopen(url, timeout=12) as response:
        if response.geturl() != url or response.status != 200:
            raise ValueError("Unexpected endpoint")
        body = bounded(name, response.read(LIMITS[name] + 1))
        # A truncated or encoded response must not count as a confirmed mismatch.
        if (response.getheader("Content-Length") != str(len(body))
                or response.getheader("Content-Encoding", "identity") != "identity"
                or response.getheader("Transfer-Encoding") is not None):
            raise ValueError("Unconfirmed response length or encoding")
        return body


def probe(expected=None):
    token = time.time_ns()
    marker = parse(read("release.json", token))
    if expected is not None and marker != expected:
        raise ValueError("Different release")
    # Never derive URLs from the published marker. Collect every response even
    # after a mismatch, so missing telemetry anywhere prevents recovery.
    mismatches = {}
    for name in ("index.html", *ASSETS):
        data = bounded(name, read(name, token))
        digest = hashlib.sha256(data).hexdigest()
        target = marker["hash"] if name == "index.html" else marker["assets"][name]
        if digest != target:
            mismatches[name] = digest
        elif name == "index.html" and TITLE not in data:
            raise ValueError("Unexpected homepage")
    if parse(read("release.json", time.time_ns())) != marker:
        raise ValueError("Release changed during verification")
    return marker, mismatches


def check(expected, attempts=8, delay=15):
    try:
        validate(expected)
    except ValueError:
        return 1
    previous, count = None, 0
    for i in range(attempts):
        if i:
            time.sleep(delay)
        try:
            _, mismatches = probe(expected)
            if not mismatches:
                return 0
            count = count + 1 if mismatches == previous else 1
            previous = mismatches
        except READ_ERRORS:
            previous, count = None, 0
    # Only three consecutive identical, complete mismatches permit recovery.
    return 2 if count >= 3 else 1


def verify_archive(path, expected=None, run=None):
    with tarfile.open(path) as archive:
        members = {}
        for member in archive:
            name = PurePosixPath(member.name)
            if (name.is_absolute() or ".." in name.parts or "\\" in member.name
                    or not (member.isfile() or member.isdir())):
                raise ValueError("Unsafe archive path")
            key = str(name)
            if key in LIMITS:
                if key in members or not member.isfile() or not 0 < member.size <= LIMITS[key]:
                    raise ValueError(f"Invalid archive member {key}")
                members[key] = member
        if members.keys() != LIMITS.keys():
            raise ValueError("Incomplete release archive")

        def get(name):
            with archive.extractfile(members[name]) as stream:
                return bounded(name, stream.read(LIMITS[name] + 1))

        marker = parse(get("release.json"))
        if ((expected is not None and marker != expected)
                or (run is not None and marker["run"] != run)
                or manifest(marker["run"], get) != marker):
            raise ValueError("Archive does not match release")
        return marker


def main(action, path, *args):
    marker = Path(path)
    if action == "build":
        data = manifest(args[0], lambda name: local(marker.parent / name, name))
    elif action == "check":
        return check(parse(local(marker, "release.json")))
    elif action == "prior":
        data, mismatches = probe()
        if mismatches:
            return 1
    elif action == "candidate":
        data = verify_archive(args[0], run=args[1])
    elif action == "archive":
        verify_archive(args[0], expected=parse(local(marker, "release.json")))
        return 0
    else:
        return 1
    marker.write_text(json.dumps(data), encoding="utf-8")
    if action == "prior":
        print(data["run"])
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main(*sys.argv[1:]))
    except (*READ_ERRORS, tarfile.TarError) as exc:
        print(f"Pages verification failed: {exc}", file=sys.stderr)
        sys.exit(1)
