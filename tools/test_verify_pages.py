import hashlib
import io
import json
import tarfile
import tempfile
import unittest
from contextlib import redirect_stdout
from http.client import IncompleteRead
from pathlib import Path
from unittest.mock import MagicMock, patch

import verify_pages as v


class Pages(unittest.TestCase):
    def setUp(self):
        self.files = {
            "index.html": b"<title>Real Estate Intelligence</title>",
            "app.js": b"application", "finance.js": b"finance", "style.css": b"body {}",
            "data/properties.js": b"records",
        }
        self.marker = {"run": "123",
                       "hash": hashlib.sha256(self.files["index.html"]).hexdigest(),
                       "assets": {k: hashlib.sha256(b).hexdigest() for k, b in self.files.items()
                                  if k != "index.html"}}
        self.files["release.json"] = json.dumps(self.marker).encode()

    def replies(self, changes=None):
        files = {**self.files, **(changes or {})}
        return [files[name] for name in ("release.json", "index.html", *v.ASSETS, "release.json")]

    def test_live(self):
        with patch.object(v, "read", side_effect=self.replies()) as read:
            self.assertEqual(v.check(self.marker, 1, 0), 0)
            self.assertEqual([c.args[0] for c in read.call_args_list],
                             ["release.json", "index.html", "app.js", "finance.js",
                              "style.css", "data/properties.js", "release.json"])

    def test_repeated_consistent_mismatch_required_for_every_file(self):
        for name in ("index.html", *v.ASSETS):
            with self.subTest(name=name):
                bad = self.replies({name: b"changed"})
                for replies, code in [(bad * 3, 2), (bad * 2 + self.replies(), 0),
                                      (bad * 2 + [OSError()], 1),
                                      (bad * 2 + self.replies({name: b"different"}), 1)]:
                    with patch.object(v, "read", side_effect=replies):
                        self.assertEqual(v.check(self.marker, 3, 0), code)

    def test_incomplete_evidence_or_changing_release_never_authorizes_restore(self):
        bad = self.replies({"app.js": b"changed"})
        stale = json.dumps({**self.marker, "run": "122"}).encode()
        for final in [[b"{}"], [b"invalid"], [stale], [OSError()], bad[:-1] + [stale],
                      bad[:-2] + [b""], bad[:-2] + [IncompleteRead(b"part")],
                      bad[:-2] + [b"x" * (v.LIMITS["data/properties.js"] + 1)]]:
            with patch.object(v, "read", side_effect=bad * 2 + final):
                self.assertEqual(v.check(self.marker, 3, 0), 1)

    def test_prior_must_be_complete_and_verified(self):
        legacy = {"run": "122", "hash": self.marker["hash"]}
        with tempfile.TemporaryDirectory() as folder:
            path = Path(folder) / "prior.json"
            with patch.object(v, "read", return_value=json.dumps(legacy).encode()):
                with self.assertRaises(ValueError):
                    v.main("prior", path)
            self.assertEqual(v.check(legacy, 1, 0), 1)
            with patch.object(v, "read", side_effect=self.replies({"app.js": b"other"})):
                self.assertEqual(v.main("prior", path), 1)
            self.assertFalse(path.exists())
            with patch.object(v, "read", side_effect=self.replies()), redirect_stdout(io.StringIO()) as out:
                self.assertEqual(v.main("prior", path), 0)
            self.assertEqual(out.getvalue(), "123\n")
            self.assertEqual(json.loads(path.read_bytes()), self.marker)

    def test_reject_malformed_markers(self):
        for change in [{"assets": {}}, {"run": "123\n"}, {"run": 123}, {"hash": "bad"},
                       {"assets": {**self.marker["assets"], "../x": "0" * 64}},
                       {"assets": {**self.marker["assets"], "app.js": None}}]:
            with self.assertRaises(ValueError):
                v.parse(json.dumps({**self.marker, **change}).encode())
        for raw in [b'{"run":"1",' + self.files["release.json"][1:], b" " * 4097]:
            with self.assertRaises(ValueError):
                v.parse(raw)

    def test_http_requires_complete_bounded_response(self):
        for body, length, encoding, succeeds in [(b"app", "3", "identity", True),
                                               (b"app", "4", "identity", False),
                                               (b"app", None, "identity", False),
                                               (b"app", "3", "gzip", False),
                                               (b"", "0", "identity", False),
                                               (b"a" * 1048577, "1048577", "identity", False)]:
            response = MagicMock()
            response.__enter__.return_value = response
            response.status = 200
            response.geturl.return_value = v.ROOT + "app.js?verify=1"
            response.read.return_value = body
            response.getheader.side_effect = {"Content-Length": length, "Content-Encoding": encoding}.get
            with patch.object(v.urllib.request, "urlopen", return_value=response):
                if succeeds:
                    self.assertEqual(v.read("app.js", 1), body)
                else:
                    with self.assertRaises(ValueError):
                        v.read("app.js", 1)
                response.read.assert_called_once_with(1048577)

    def archive(self, path, files, extra=()):
        with tarfile.open(path, "w") as tar:
            for name, body in [*files.items(), *extra]:
                entry = tarfile.TarInfo("./" + name)
                entry.size = len(body)
                tar.addfile(entry, io.BytesIO(body))

    def test_build_candidate_and_recovery_archive(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            marker, tar, expected = root / "release.json", root / "site.tar", root / "expected.json"
            for name, body in self.files.items():
                if name != "release.json":
                    (root / name).parent.mkdir(exist_ok=True)
                    (root / name).write_bytes(body)
            self.assertEqual(v.main("build", marker, "123"), 0)
            self.assertEqual(json.loads(marker.read_bytes()), self.marker)
            self.archive(tar, self.files)
            with self.assertRaises(ValueError):
                v.main("candidate", expected, tar, "999")
            self.assertFalse(expected.exists())
            self.assertEqual(v.main("candidate", expected, tar, "123"), 0)
            self.assertEqual(v.main("archive", expected, tar), 0)
            (root / "app.js").unlink()
            with self.assertRaises(FileNotFoundError):
                v.main("build", marker, "123")

    def test_reject_tampered_missing_duplicate_oversized_and_obsolete_archives(self):
        with tempfile.TemporaryDirectory() as folder:
            tar = Path(folder) / "site.tar"
            for name in self.files:
                self.archive(tar, {**self.files, name: b"incorrect"})
                with self.assertRaises(ValueError):
                    v.verify_archive(tar, expected=self.marker)
                with self.assertRaises(ValueError):
                    v.verify_archive(tar, run="123")
            for files, extra in [({k: v for k, v in self.files.items() if k != "style.css"}, []),
                                 (self.files, [("./app.js", b"duplicate")]),
                                 ({**self.files, "finance.js": b"x" * 1048577}, []),
                                 ({**self.files, "release.json": b'{"run":"122"}'}, [])]:
                self.archive(tar, files, extra)
                with self.assertRaises(ValueError):
                    v.verify_archive(tar, expected=self.marker)
            self.archive(tar, self.files)
            with self.assertRaises(ValueError):
                v.verify_archive(tar, expected={**self.marker, "run": "122"})
