import unittest
from unittest.mock import patch
import json
import verify_pages as v

html = b"<title>Real Estate Intelligence</title>"
expected = dict(run="123", hash=v.fingerprint(html))
marker = json.dumps(expected).encode()


class Smoke(unittest.TestCase):
    def test_live(self):
        with patch.object(v,"read",side_effect=[marker,html]):
            self.assertEqual(v.check(expected,1,0),0)

    def test_failure(self):
        for replies, code in [([marker,b"bad"]*3,2), ([marker,b"bad"]*2+[OSError()],1),
                              ([b"{}"]*3,1), ([OSError()]*3,1),
                              ([marker,b"bad"]*2+[marker,html],0)]:
            with patch.object(v,"read",side_effect=replies):
                self.assertEqual(v.check(expected,3,0),code)
