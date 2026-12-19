"""Mutation checks: adapting to the preview must not weaken audience validation."""
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

class TrainingValidation(unittest.TestCase):
    def run_fixture(self, mutate=None):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            for name in ('index.html', 'identity.json', 'training-workshops-lectures/index.html', 'scripts/validate_training_audiences.py'):
                target = root / name
                target.parent.mkdir(parents=True, exist_ok=True)
                shutil.copyfile(ROOT / name, target)
            if mutate:
                mutate(root)
            return subprocess.run([sys.executable, str(root / 'scripts/validate_training_audiences.py')], capture_output=True, text=True)

    def test_current_preview(self):
        result = self.run_fixture()
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_missing_canonical_audience_is_rejected(self):
        def mutate(root):
            for name in ('index.html', 'training-workshops-lectures/index.html'):
                path = root / name
                path.write_text(path.read_text().replace('<li>Dubai Police<span class="company-audience">Media Department</span></li>', ''))
        self.assertNotEqual(self.run_fixture(mutate).returncode, 0)

    def test_matching_pages_cannot_override_identity(self):
        def mutate(root):
            for name in ('index.html', 'training-workshops-lectures/index.html'):
                path = root / name
                path.write_text(path.read_text().replace('Canon-Sponsored Education', 'All employees'))
        self.assertNotEqual(self.run_fixture(mutate).returncode, 0)

    def test_page_dialog_disagreement_is_rejected(self):
        def mutate(root):
            path = root / 'training-workshops-lectures/index.html'
            path.write_text(path.read_text().replace('Photography &amp; Video Editing Participants', 'Entire company'))
        self.assertNotEqual(self.run_fixture(mutate).returncode, 0)

if __name__ == '__main__':
    unittest.main()
