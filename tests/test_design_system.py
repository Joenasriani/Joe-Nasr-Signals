"""Design-system enforcement: the validator passes and every exception is documented."""
import json
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
import validate_design_system as v  # noqa: E402

REQUIRED = {'id', 'rule', 'path', 'category', 'reason', 'added', 'review_by'}
CATEGORIES = {'artwork', 'interactive-experience', 'third-party', 'technical'}


class DesignSystemTests(unittest.TestCase):
    def test_no_hard_failures_and_no_count_above_baseline(self):
        counts, hard, _ = v.scan()
        self.assertEqual(hard, [])
        stored = json.loads((v.CONF / 'enforcement-baseline.json').read_text())['counts']
        for rule, files in counts.items():
            if rule == 'breakpoint':
                continue
            for f, n in files.items():
                self.assertLessEqual(n, stored.get(rule, {}).get(f, 0), f'{rule} rose in {f}')

    def test_exceptions_are_documented_and_narrow(self):
        data = json.loads((v.CONF / 'exceptions.json').read_text())
        for e in data['exceptions']:
            self.assertTrue(REQUIRED <= set(e), e.get('id'))
            self.assertIn(e['category'], CATEGORIES, e['id'])
            if e['path'] == '*':
                self.assertEqual(e['category'], 'technical', f"{e['id']}: site-wide scope is only for technical rules")
            self.assertTrue(e.get('selector'), f"{e['id']}: needs a selector or at-rule pattern")

    def test_tokens_loaded_first_on_every_page(self):
        for page in ['index.html', 'training-workshops-lectures/index.html', 'publications/index.html',
                     'certifications/index.html', 'interactive-projects/index.html', 'video-campaigns/index.html',
                     'music/index.html', 'tools-technologies/index.html', 'animation-cgi/index.html',
                     'faq/index.html', 'terms/index.html', 'games/itchio/index.html']:
            head = (ROOT / page).read_text().split('</head>')[0]
            first = min(i for i in (head.find('<link rel="stylesheet"'), head.find('<style')) if i >= 0)
            self.assertTrue(head[first:].startswith('<link rel="stylesheet" href="/design-system/tokens.css">'), page)


if __name__ == '__main__':
    unittest.main()
