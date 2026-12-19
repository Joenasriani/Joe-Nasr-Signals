"""Compare two captures made by capture_design_baseline.py.

Reports, per screenshot: identical bytes, size change, and the share of pixels
whose colour moved by more than the tolerance. Exit status 1 when any capture
exceeds the allowed share, so it can gate a migration step.

Usage:
  python scripts/compare_design_baseline.py BASELINE_DIR CANDIDATE_DIR [--tolerance 24] [--max-share 0.001] [--diff-dir DIR]
Requires: numpy, Pillow
"""
import argparse
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('baseline')
    ap.add_argument('candidate')
    ap.add_argument('--tolerance', type=int, default=24, help='per-channel colour change counted as a difference')
    ap.add_argument('--max-share', type=float, default=0.001, help='allowed share of changed pixels per capture')
    ap.add_argument('--diff-dir', help='write a red-highlight image for each capture that fails')
    args = ap.parse_args()
    base, cand = Path(args.baseline), Path(args.candidate)
    manifest = json.loads((base / 'manifest.json').read_text())
    failures, rows = 0, []
    for rec in manifest['records']:
        a, b = base / rec['file'], cand / rec['file']
        if not b.exists():
            rows.append((rec['file'], 'MISSING', None)); failures += 1; continue
        if a.read_bytes() == b.read_bytes():
            rows.append((rec['file'], 'identical', 0.0)); continue
        ia, ib = np.asarray(Image.open(a).convert('RGB')), np.asarray(Image.open(b).convert('RGB'))
        if ia.shape != ib.shape:
            rows.append((rec['file'], f'size {ia.shape[1]}x{ia.shape[0]} -> {ib.shape[1]}x{ib.shape[0]}', None)); failures += 1; continue
        changed = (np.abs(ia.astype(np.int16) - ib.astype(np.int16)).max(axis=2) > args.tolerance)
        share = float(changed.mean())
        status = 'ok' if share <= args.max_share else 'CHANGED'
        if status == 'CHANGED':
            failures += 1
            if args.diff_dir:
                out = Path(args.diff_dir); out.mkdir(parents=True, exist_ok=True)
                hl = ib.copy(); hl[changed] = [255, 0, 0]
                Image.fromarray(hl).save(out / rec['file'])
        rows.append((rec['file'], status, share))
    for f, status, share in rows:
        print(f'{status:>28}  {share if share is not None else "":<12}  {f}')
    print(f'\n{len(rows)} captures, {failures} over threshold')
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    main()
