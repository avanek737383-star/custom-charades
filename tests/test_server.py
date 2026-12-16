"""Server tests: health endpoint, static page, read-only methods."""
import json
import os
import subprocess
import sys
import time
import unittest
import urllib.error
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = "18495"
BASE = f"http://127.0.0.1:{PORT}"


class ServerTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        env = dict(os.environ, CUSTOM_CHARADES_PORT=PORT)
        cls.proc = subprocess.Popen(
            [sys.executable, os.path.join(ROOT, "server.py")],
            env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        )
        for _ in range(50):
            try:
                urllib.request.urlopen(BASE + "/api/health", timeout=1)
                break
            except Exception:
                time.sleep(0.1)

    @classmethod
    def tearDownClass(cls):
        cls.proc.terminate()
        cls.proc.wait(timeout=5)

    def test_health(self):
        with urllib.request.urlopen(BASE + "/api/health") as r:
            data = json.load(r)
        self.assertTrue(data["ok"])
        self.assertEqual(data["name"], "Custom Charades")
        with open(os.path.join(ROOT, "VERSION")) as fh:
            self.assertEqual(data["version"], fh.read().strip())

    def test_page_and_assets(self):
        for path, needle in [
            ("/", "Custom Charades"),
            ("/decks.js", "christmas"),
            ("/game.js", "tiltState"),
            ("/manifest.webmanifest", "Charades"),
            ("/sw.js", "custom-charades-v"),
        ]:
            with urllib.request.urlopen(BASE + path) as r:
                self.assertEqual(r.status, 200, path)
                self.assertIn(needle, r.read().decode("utf-8", "replace"), path)

    def test_read_only(self):
        req = urllib.request.Request(BASE + "/", data=b"x", method="POST")
        with self.assertRaises(urllib.error.HTTPError) as ctx:
            urllib.request.urlopen(req)
        self.assertEqual(ctx.exception.code, 405)


if __name__ == "__main__":
    unittest.main()
