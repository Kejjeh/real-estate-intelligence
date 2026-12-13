"""Checks for the public MSA file, independent of vendor access."""
from pathlib import Path
import json
import tempfile
import unittest
import sys

REPO = Path(__file__).resolve().parents[1]
COVERAGE = REPO / "site" / "data" / "coverage.js"
sys.path.insert(0, str(REPO / "pipeline"))


class MetroScreen(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        first, second = COVERAGE.read_text(encoding="utf-8").splitlines()
        cls.meta = json.loads(first.removeprefix("window.Coverage=").removesuffix(";"))
        rows, keys = second.removeprefix("window.Coverage.metros=").split(".map(row=>Object.fromEntries(")
        cls.keys = json.loads(keys.split(".map((key")[0])
        cls.rows = [dict(zip(cls.keys, row, strict=True)) for row in json.loads(rows)]

    def test_ranks_and_centers(self):
        self.assertEqual([r["rank"] for r in self.rows], list(range(1, 388)))
        self.assertEqual([r["pop"] for r in self.rows], sorted([r["pop"] for r in self.rows], reverse=True))
        self.assertEqual(sum(r["pop"] >= 250000 for r in self.rows), 196)
        for k in ("n", "id", "full"):
            self.assertEqual(len(set(r[k] for r in self.rows)), 387)
        for r in self.rows:
            self.assertRegex(r["id"], r"^\d{5}$")
            self.assertTrue(18 <= r["lat"] <= 72)
            self.assertTrue(-180 <= r["lon"] <= -60)

    def test_division_and_survey_coverage(self):
        self.assertEqual(sum(r["quality"] == "Division proxy" for r in self.rows), 13)
        self.assertGreaterEqual(sum(r["hpiYoY"] is not None for r in self.rows), 385)
        self.assertEqual(sum(r["vac"] is not None for r in self.rows), 75)
        for r in self.rows:
            if r["quality"] == "MSA":
                self.assertEqual(r["id"], r["hid"])
                self.assertEqual(r["full"], r["fh"])
            elif r["quality"] == "Division proxy":
                self.assertNotEqual(r["id"], r["hid"])
                self.assertTrue(r["fh"].endswith("(MSAD)"))
            else:
                self.assertEqual(r["id"], "20580")
                for field in ["hid", "fh", "hpiYoY", "hpi5"]:
                    self.assertIsNone(r[field])
            if not r["vacN"]:
                self.assertIsNone(r["vac"])
            else:
                self.assertIn(r["vacN"], [3,4])
                self.assertTrue(0 <= r["vac"] <= 100)

    def test_public_contract(self):
        self.assertEqual(self.keys, "id n rank pop full lat lon pop5 fh hid hpiYoY hpi5 vac vacN quality".split())
        self.assertEqual(len(self.meta["hashes"]), 5)
        for digest in self.meta["hashes"].values():
            self.assertRegex(digest, r"^[a-f0-9]{64}$")
        for source in self.meta["sources"]:
            self.assertRegex(source["url"], r"^https://[\w.]+\.gov/")

    def test_refuse_vendor_fetch_and_regression(self):
        from build import validate_previous, acquire
        with tempfile.TemporaryDirectory() as work:
            with self.assertRaisesRegex(ValueError, "Private sources"):
                acquire(Path(work), None, True, True)
        validate_previous(COVERAGE, self.meta["hpiPeriod"], self.meta["vacPeriod"])
        for hp, vs in [("2001 Q1", self.meta["vacPeriod"]), (self.meta["hpiPeriod"], "2001 Q1-Q2")]:
            with self.assertRaisesRegex(ValueError, "regressed"):
                validate_previous(COVERAGE, hp, vs)


if __name__ == "__main__":
    unittest.main()
