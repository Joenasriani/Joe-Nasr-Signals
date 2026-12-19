"""Require sitemap-driven deployment verification before IndexNow runs."""
import importlib.util
import io
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("publication_gate", ROOT / "scripts/wait_for_publication.py")
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class Response(io.BytesIO):
    status = 200


class PublicationGateTests(unittest.TestCase):
    def test_current_sitemap_routes(self):
        targets = gate.sitemap_targets(ROOT)
        self.assertEqual(targets["faq/index.html"], "/faq/")
        self.assertEqual(targets["animation-cgi/index.html"], "/animation-cgi/")
        self.assertEqual(targets["index.html"], "/")
        self.assertTrue(all((ROOT / name).is_file() for name in targets))

    def test_new_canonical_page_blocks_submission_until_live(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            page = root / "new-page/index.html"
            page.parent.mkdir()
            page.write_bytes(b"new")
            (root / "sitemap.xml").write_text(
                '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'
                '<url><loc>https://joenasr.me/new-page/</loc></url></urlset>'
            )
            (root / "vercel.json").write_text('{"redirects": []}')

            class Opener:
                deployed = b"old"

                def open(self, request, timeout):
                    if urlsplit(request.full_url).path != "/new-page/":
                        raise AssertionError("Expected the actual canonical URL")
                    return Response(self.deployed)

            opener = Opener()
            with patch.object(gate, "PUBLIC_FILES", []):
                self.assertEqual(gate.check_once(root=root, opener=opener),
                                 ["new-page/index.html: deployed bytes do not match this checkout"])
                opener.deployed = b"new"
                self.assertEqual(gate.check_once(root=root, opener=opener), [])
