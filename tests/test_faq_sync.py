"""Protect FAQ source/schema parity after moving it out of the homepage."""
import importlib.util
from pathlib import Path
import unittest
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('sync_linkedin', ROOT/'scripts/sync_linkedin_records.py')
sync=importlib.util.module_from_spec(spec);spec.loader.exec_module(sync)

class FaqSyncTests(unittest.TestCase):
    def test_current_markup_remains_unchanged(self):
        text=(ROOT/'faq/index.html').read_text()
        self.assertEqual(sync.sync_faq_schema(text),text)

    def test_schema_drift_is_repaired_from_visible_answer(self):
        text=(ROOT/'faq/index.html').read_text()
        damaged=text.replace('"name": "Who is Joe Nasr?"','"name": "Wrong question"',1)
        self.assertNotEqual(damaged,text)
        repaired=sync.sync_faq_schema(damaged)
        self.assertNotIn('"name": "Wrong question"',repaired)
        self.assertNotIn('"name": "01 Who is Joe Nasr? +"',repaired)
        self.assertEqual(sync.sync_faq_schema(repaired),repaired)
