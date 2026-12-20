"""Prevent iOS emoji-font substitutions in authored site controls."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FORBIDDEN = re.compile(r"[\u2190-\u21FF\u25B6\u25C0\u2600-\u27BF\uFE0F\U0001F000-\U0001FAFF]")
LIVE_DIRS = ("animation-cgi", "certifications", "faq", "interactive-projects", "music", "publications", "terms", "tools-technologies", "training-workshops-lectures", "video-campaigns", "games/itchio", "design-system")

class UISymbolPolicy(unittest.TestCase):
    def test_no_emoji_capable_glyphs_in_owned_ui(self):
        files = [p for p in ROOT.iterdir() if p.suffix in (".html", ".js", ".css")]
        for directory in LIVE_DIRS:
            files.extend(p for p in (ROOT / directory).rglob("*") if p.suffix in (".html", ".js", ".css"))
        for path in files:
            with self.subTest(path=str(path.relative_to(ROOT))):
                text = path.read_text(encoding="utf-8")
                self.assertIsNone(FORBIDDEN.search(text), "Use ASCII arrows or SVG paths, not emoji-capable glyphs.")
