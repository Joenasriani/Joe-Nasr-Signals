"""Exercise deployment and discovery checks against meaningful regressions."""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
ROOT = Path(__file__).resolve().parents[1]

class SiteIntegrityTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name) / 'repo'
        shutil.copytree(ROOT, self.root, ignore=shutil.ignore_patterns('.git', '__pycache__'))
    def tearDown(self): self.temp.cleanup()
    def check_failure(self, message):
        result = subprocess.run([sys.executable, 'scripts/validate_site_integrity.py'], cwd=self.root, capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn(message, result.stderr)
    def test_missing_shared_style(self):
        (self.root/'onejoe-library-v1.2.css').unlink()
        self.check_failure('Missing deployed target')
    def test_old_canonical(self):
        p=self.root/'publications/index.html'
        p.write_text(p.read_text().replace('rel="canonical" href="https://joenasr.me/', 'rel="canonical" href="https://www.joenasr.me/',1))
        self.check_failure('Canonical mismatch')
    def test_archive_exposure(self):
        p=self.root/'.vercelignore';p.write_text(p.read_text().replace('docs\n',''))
        self.check_failure('Maintenance files deployed')
    def test_broken_navigation_fragment(self):
        p=self.root/'index.html';p.write_text(p.read_text().replace('href="#selected-work"','href="#missing-work"',1))
        self.check_failure('Missing fragment')

    def test_profile_date_requires_recorded_time(self):
        p=self.root/'index.html'
        p.write_text(p.read_text().replace('"@type": "ProfilePage",', '"@type": "ProfilePage", "dateModified": "2026-11-30",', 1))
        self.check_failure('ProfilePage dateModified requires a recorded datetime')

    def test_preview_is_kept_out_of_search(self):
        p = self.root/'animation-cgi/index.html'
        p.write_text(p.read_text().replace('content="noindex,nofollow"', 'content="index,follow"', 1))
        self.check_failure('Preview route requires noindex,nofollow')

    def test_preview_does_not_claim_public_canonical(self):
        p = self.root/'animation-cgi/index.html'
        p.write_text(p.read_text().replace('</head>', '<link rel="canonical" href="https://joenasr.me/animation-cgi/">\n</head>', 1))
        self.check_failure('Preview route must not claim a public canonical')

    def test_existing_indexable_page_still_requires_canonical(self):
        p = self.root/'music/index.html'
        p.write_text(p.read_text().replace('<link rel="canonical" href="https://joenasr.me/music/">', '', 1))
        self.check_failure('Canonical mismatch')
