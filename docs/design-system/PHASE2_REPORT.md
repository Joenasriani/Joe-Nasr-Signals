# ONEJOE design system — Phase 2 report: architectural refactoring

Branch: `newwebsite` only. No production merge, no deployment.
Scope approved 17 December 2026: architectural refactoring only — rendered appearance, functionality, content, SEO configuration, routes and responsive behaviour unchanged.

## 1. What changed in the architecture

| Change | Detail |
| --- | --- |
| One token source | `design-system/tokens.css`: 11 system colours, 12 transitional colours (`--oj-legacy-<hex>`), 5 font stacks, gutter, section rhythm, max width, signature easing. Every value equals what the site already renders |
| Layer order declared once | `@layer tokens, base, layout, components, modules, pages, artwork;` at the top of `tokens.css`, loaded first on all 12 pages |
| Literals replaced by tokens | 1,027 identical-value replacements in 29 stylesheets and 10 pages' `<style>` blocks: 449 font stacks (258 Inter, 99 mono, 72 Arial, 16 Georgia, 4 Anton), 14 signature easings and 564 colours (161 accent, 106 ink, 66 light text, 32 paper, 199 others) |
| Legacy names now point at tokens | `--nw-yellow`, `--yellow`, `--ca-yellow`, `--oj-yellow`, `--nw-dark`, `--ink`, `--paper`, `--muted` … resolve to tokens |
| Load-order dependency removed | `--acid` / `--signal` were lime in 10 definitions across 7 sources and turned yellow only because `newwebsite.css` loaded later. They now point at `--oj-accent` directly. itch.io keeps lime until D15 is applied in Phase 3 (it never loaded the override) |
| Shell dependency map | `inventory/shell-dependencies.json`: the shared header on the 8 shell pages is styled today by 16 distinct sources (2–5 per page). This is the list Phase 3 resolves when the header moves into its layer |
| Automated enforcement | `scripts/validate_design_system.py`, 7 ratchet rules and 3 hard rules, 7 documented exceptions, a new CI workflow (`.github/workflows/design-system.yml`, runs on pushes to `newwebsite` and `main` and on pull requests) and unit tests |
| Baseline extended | Responsive in-between widths and open-menu states on `design-baseline`; capture tool made timing-independent (section 3) |

### Deliberately not done in Phase 2

| Item | Why it waits |
| --- | --- |
| Moving header, footer and other components into layered files | Legacy stylesheets are unlayered, and unlayered rules always beat layered ones. A layered component would lose to today's rules and change the page; an unlayered copy would be another patch layer. Each component moves in one Phase 3 step: competing legacy rules removed, layered rules take over, verified against the baseline |
| Deleting unmatched CSS (684 rules) | Removed page by page in Phase 3/4 after dependency verification, as approved |
| Self-hosting fonts | Same families, but font files from a different source can render with slightly different metrics in real browsers, which the capture environment cannot detect. Scheduled with D2 (JetBrains Mono) in Phase 3 under visual review |
| Correction-layer files | `preview-refinements.css`, `strip-consistency.css`, `ux-refinements.css` are grandfathered in the validator and folded into their owners in Phase 3/4 |

## 2. Enforcement

| Rule | Count now | Mode |
| --- | --- | --- |
| colour-literal | 410 | Ratchet (103 artwork and experience values exempt) |
| legacy-token | 152 | Ratchet |
| important | 112 | Ratchet (62 reduced-motion and `[hidden]` overrides exempt) |
| font-literal | 28 | Ratchet |
| inline-style | 25 | Ratchet (22 `<style>` blocks, 3 SVG `style=""` attributes) |
| ease-literal | 1 | Ratchet |
| breakpoint | 693 | Report only (D9 is a target) |
| correction-layer, unlayered-system, undefined-token | 0 | Always fail |

Exceptions (`exceptions.json`): CSS-built books and reading-room stage, shelf illustration, 3D music wall, Three.js training stage, tools orbit (colour); reduced-motion and `[hidden]` overrides (`!important`). Each has one file, a selector pattern, a reason, a category and a review date.

## 3. Verification

| Check | Result |
| --- | --- |
| Visual comparison, 9 widths (360, 390, 600, 680, 768, 1024, 1280, 1440, 1920): 12 pages, 7 popups top and end states, open mobile menu on 8 pages | **254 captures, 0 changed.** 239 byte-identical; 15 within tolerance (≤ 0.0025% of pixels: the looping Tools orbit and image-encoding noise). Compared with `design-baseline/2026-12-17-v2` |
| SEO configuration | Title, meta, canonical, alternate links, JSON-LD unchanged on all 14 HTML files; head identical apart from the tokens stylesheet link and token values inside `<style>`; body markup unchanged |
| Routes and discovery files | `vercel.json`, `sitemap.xml`, `robots.txt`, `llms.txt`, `identity.json`, `projects.json` unchanged |
| Repository validators | Archive sync, Signals, public graph, site integrity (13 public pages, 10 canonical routes, 248 internal targets — the extra target is the tokens stylesheet), training audiences: pass |
| Unit tests | 33 pass (including 3 new design-system tests) |
| Browser navigation regression | Pass |

### Discrepancy investigated

The first full comparison flagged the Certifications popup at 680 and 1280 px. The popup embeds the Certifications page, whose “Credentials.” intro fades over 600 ms starting 1.5 s after load — the same moment the capture tool took its screenshot. Under load the tool caught a different frame of the fade; the rendered page had not changed. The fix was made in the capture tool, not the site: one-off animations are now finished and looping ones paused, in the page and in same-origin frames, before every capture. The baseline was re-captured with this method from the original source (`4eaca5b`, served files identical to `80a8859`); exactly 9 baseline files changed (`popup-certifications-top-*`, one per width), as listed in the `design-baseline` README. The Phase 2 candidate was then compared with this set.

## 4. What Phase 3 starts from

Approved and ready: D2, D3, D4, D5 + D5a (i), D7, D8, D10, D11, D15, D17, D18. D1 decided (footer unchanged). D9 a target. D12 needs visual review; D16 needs a grid proposal that keeps original artwork proportions and the approved square homepage thumbnails; D6 deferred.

Each Phase 3 step: one decision or one module, before/after captures against `design-baseline`, ratchet counts lowered, sign-off before the next.
