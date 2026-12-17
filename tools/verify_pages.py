"""Verify a Pages release against the exact built homepage. No credentials."""
import hashlib
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = "https://kejjeh.github.io/real-estate-intelligence/"


def fingerprint(data):
    if b"<title>Real Estate Intelligence</title>" not in data:
        raise ValueError("Unexpected homepage")
    return hashlib.sha256(data).hexdigest()


def read(name, token):
    url = ROOT + name + "?verify=" + str(token)
    with urllib.request.urlopen(url, timeout=12) as response:
        if response.geturl() != url or response.status != 200:
            raise ValueError("Unexpected endpoint")
        return response.read(8388609)


def check(expected, attempts=8, delay=15):
    mismatches = 0
    for i in range(attempts):
        if i:
            time.sleep(delay)
        try:
            token = time.time_ns()
            if json.loads(read("release.json", token)) != expected:
                mismatches = 0
                continue
            data = read("index.html", token)
            if hashlib.sha256(data).hexdigest() == expected["hash"]:
                fingerprint(data)
                return 0
            mismatches += 1
        except (OSError, ValueError, KeyError):
            mismatches = 0
    # A timeout, an old release or a missing marker cannot authorize a rollback.
    return 2 if mismatches >= 3 else 1


if __name__ == "__main__":
    action, path = sys.argv[1:3]
    marker = Path(path)
    if action == "build":
        marker.write_text(json.dumps(dict(run=sys.argv[3], hash=fingerprint(
            marker.with_name("index.html").read_bytes()))))
    elif action == "check":
        sys.exit(check(json.loads(marker.read_text())))
    elif action == "prior":
        # Only accept a baseline proven live immediately before this deployment.
        data = json.loads(read("release.json", time.time_ns()))
        if not isinstance(data["run"], str) or not data["run"].isascii() or not data["run"].isdigit() or fingerprint(read("index.html", time.time_ns())) != data["hash"]:
            sys.exit(1)
        marker.write_text(json.dumps(data))
        print(data["run"])
    elif action in ("archive", "candidate"):
        import tarfile
        with tarfile.open(sys.argv[3]) as archive:
            def get(name):
                files = [m for m in archive if m.name.removeprefix("./") == name]
                if len(files) != 1 or not files[0].isfile() or files[0].size > 8388608:
                    raise ValueError(name)
                return archive.extractfile(files[0]).read()
            if action == "candidate":
                marker.write_bytes(get("release.json"))
                if json.loads(marker.read_text())["run"] != sys.argv[4]:
                    sys.exit(1)
            prior = json.loads(marker.read_text())
            if json.loads(get("release.json")) != prior or fingerprint(get("index.html")) != prior["hash"]:
                sys.exit(1)
    else:
        sys.exit(1)
