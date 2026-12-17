# ONEJOE visual baseline

This branch holds reference screenshots only. It shares no history with the website, is never deployed and is never merged.

## 2026-12-17 baseline (`2026-12-17/`)

| Item | Value |
| --- | --- |
| Source branch | `newwebsite` |
| Source commit (captured site) | `80a885943f146b6236cae151206603a6f7a3c7bd` — “Align campaign strip artwork and title starts regardless of text length” |
| Capture tooling commit | `584d5f5` on `newwebsite` (`scripts/capture_design_baseline.py`, `scripts/compare_design_baseline.py`) |
| Served files at capture | Identical to the source commit (`working_tree_clean: true` in the manifest) |
| Captured | 2026-12-17 UTC, Chrome 158.0.8127.107, device scale factor 1 |
| Coverage | 12 pages × 1440×900, 768×1024, 390×844 (full page); 7 homepage popups × 3 widths, top state, plus end state where the popup scrolls internally — 71 PNG files |
| Requests | Third-party hosts blocked (YouTube, analytics, Google Fonts) |
| Fonts | Inter and Anton installed locally; Courier New, Georgia and Arial rendered through metric-compatible substitutes (Liberation Mono, Gelasio, Liberation Sans) |
| Freeze | After scrolling the page to trigger reveals, transitions are disabled and animations paused inside the capture browser only |

Files:

- `manifest.json` — every capture with page or popup, width, state, page height and SHA-256.
- `SHA256SUMS` — checksums for all PNG files and the manifest (`sha256sum -c SHA256SUMS`).
- `determinism-run1-vs-run2.txt` — a second independent capture compared with this one: 68 of 71 byte-identical, 3 (Tools orbit) within tolerance (≤ 0.021% of pixels).

## 2026-12-17 responsive baseline (`2026-12-17-responsive/`)

Complements the core set for Phase 2 (approved 17 Dec 2026), so responsive behaviour between the review widths is verified too.

| Item | Value |
| --- | --- |
| Source commit | `4eaca5b` on `newwebsite` — docs and scripts only since `80a8859`; served files byte-identical to the core set's source |
| Coverage | 12 pages and 7 popups at 360×780, 600×960, 680×1000, 1024×768, 1280×800, 1920×1080 (143 captures), plus the open mobile menu on the 8 shared-header pages at 360, 390, 600, 680 and 768 (40 captures) — 183 PNG files |
| Environment | Same browser, fonts and request blocking as the core set |
| Files | `manifest.json`, `SHA256SUMS` |

## Comparing a migration step

From a `newwebsite` checkout:

```
python scripts/capture_design_baseline.py /tmp/candidate --widths 1440,768,390,360,600,680,1024,1280,1920
python scripts/compare_design_baseline.py PATH/TO/design-baseline/2026-12-17 /tmp/candidate --diff-dir /tmp/diff
python scripts/compare_design_baseline.py PATH/TO/design-baseline/2026-12-17-responsive /tmp/candidate --diff-dir /tmp/diff
```

Use the same browser version and fonts as listed above; a different environment produces font-rendering differences that are not design changes.
