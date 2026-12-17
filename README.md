# ONEJOE visual baseline

This branch holds reference screenshots only. It shares no history with the website, is never deployed and is never merged.

## Authoritative set: `2026-12-17-v2/`

| Item | Value |
| --- | --- |
| Source | `newwebsite` at `4eaca5b`; served files byte-identical to `80a8859` (the commits between them touch only `docs/` and `scripts/`, which are not deployed). `working_tree_clean: true` in the manifest |
| Coverage | 12 pages and 7 homepage popups (top state, plus end state where the popup scrolls internally) at 360×780, 390×844, 600×960, 680×1000, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080; open mobile menu on the 8 shared-header pages at 360, 390, 600, 680, 768 — 254 PNG files |
| Browser | Chrome 158.0.8127.107, device scale factor 1, third-party requests blocked |
| Fonts | Inter and Anton installed locally; Courier New, Georgia and Arial rendered through metric-compatible substitutes (Liberation Mono, Gelasio, Liberation Sans) |
| Method v2 | After scrolling the page to trigger reveals, one-off animations are finished and looping animations paused — in the page and in same-origin frames — then transitions are disabled, so no capture depends on timing |
| Files | `manifest.json` (every capture with SHA-256), `SHA256SUMS` (`sha256sum -c SHA256SUMS`) |

### Why v2 replaces the first sets

The first sets (`2026-12-17/`, 71 captures, and `2026-12-17-responsive/`, 183 captures; still in this branch's history at commits `12b43e4` and `75c7e57`) froze animations only in the top-level page. The Certifications popup embeds the Certifications page, whose “Credentials.” intro starts a 600 ms fade 1.5 s after load — the moment of capture — so under load the tool could catch different frames of the fade. Re-capturing the same source with method v2 changed exactly 9 files, all `popup-certifications-top-*` (one per width; the intro is now captured finished). All other 245 captures are byte-identical or within tolerance (Tools orbit, ≤ 0.08% of pixels).

## Comparing a migration step

From a `newwebsite` checkout, with the same browser and fonts:

```
python scripts/capture_design_baseline.py /tmp/candidate --widths 1440,768,390,360,600,680,1024,1280,1920
python scripts/compare_design_baseline.py PATH/TO/design-baseline/2026-12-17-v2 /tmp/candidate --diff-dir /tmp/diff
```

A different browser or font environment produces rendering differences that are not design changes.
