# ONEJOE design system — Phase 3 log

Branch: `newwebsite` only. PR #105 stays a draft with auto-merge disabled; no merge to `main`, no production deployment.
Each component group is verified against `design-baseline/2026-12-17-v2` before the next starts. Intentional visual changes are listed separately from regressions.

Decision status: see the register in `PHASE1_BASELINE_AND_PROPOSAL.md` §10. Awaiting Joe's decision: D12 (popup bar, visual review sent 18 Dec), D16 (collection grid, options A/B sent 18 Dec). Deferred: D6. Unchanged: D1.

## Step 0 — legacy cascade layer (architecture, no visual change)

All pre-system CSS (39 sources) now sits in the lowest layer, `@layer legacy`, declared first in `tokens.css`. Inside one layer the rules keep their exact precedence, so nothing changes (254 captures at 9 widths: 0 changed). Design-system layers sit above it, so a component takes over a property by declaring it; competing legacy rules are then deleted, never overridden by a new file.

This replaces the Phase 2 note that legacy CSS would stay unlayered: unlayered global rules (`a`, `button`, `*`) would have beaten every layered component on every property they set.

## Group 1 — shared header and footer

Audit findings addressed: CD-02 (five header and five footer implementations), CD-10 (Menu / MENU), part of CD-07 (control sizes in the shell), TD-09 (selectors redefined across sources), TD-12 (duplicate shell implementations).

### What changed in the architecture

| Item | Detail |
| --- | --- |
| Components | `design-system/components/site-header.css`, `site-header.js`, `site-footer.css`, `icon.css` (components layer). The homepage header is the reference; every property that legacy page rules used to vary is declared by the component |
| Behaviour | Compact menu and scroll progress moved unchanged from `newwebsite-motion.js` into `site-header.js`, so every page behaves the same |
| Markup | One header on all 12 pages, byte-identical, arrows shipped as static icons. One collection footer structure (credit, links, return link) keeping each page's own credit wording; one website index after `main` |
| Embedded popups | The components own the rule that pages shown inside homepage popups (Music, Credentials, FAQ) carry no site chrome |
| Legacy removed | 217 header-only and 36 footer-only selectors across 16 sources; mixed selector lists keep their non-shell parts |
| Validation | Design-system counts fell (inline style attributes 25 → 24); no new violations |

### Verification

| Check | Result |
| --- | --- |
| Header, computed styles, 8 shared-header pages × 5 widths | Identical to the homepage baseline at 800, 600 and 390; at 1440 and 1024 one sub-pixel difference, explained below |
| Page content with the shell hidden, baseline vs candidate, 9 widths (214 captures) | Identical except the intended content moves: itch.io +16 px (crumbs moved into the page), Animation “Explore all works” link in the intro (+24 to +43 px where it wraps). An apparent Training-popup change at 1920 was a capture-timing artefact (gallery images not yet decoded in the comparison run; the authoritative baseline matches the candidate exactly); the capture tool now waits for network idle and image decoding |
| Full pages with the shell, against the authoritative baseline, 9 widths (254 captures) | Home and its popups unchanged. Page heights change only by the footer/header difference (−126 to +249 px), reviewed on before/after sheets at 1440, 768 and 390 |
| Compact menu open, 6 widths | Home and Publications unchanged. Training (only “About” was visible), Interactive, Video, Music and Tools (menu drawn transparent over the hero) and Certifications now open the same menu as the homepage — confirmed defects fixed |
| Repository validators, 33 unit tests, navigation browser test | All pass |
| Other browser tests in `scripts/` not run by CI | Same results before and after on the baseline tree; eight fail on both for reasons unrelated to this work (stale fixtures, a missing git object, an environment variable, flaky navigation after closing the book reader). Recorded as technical debt for group 7 |
| Shell functional test (`scripts/design_system/test_shell_browser.py`) | 12 pages × 390 and 1440: one header, same links, menu opens / Escape closes and returns focus / following a link closes it, scroll progress, footer and index; Music, Credentials and FAQ popups carry no chrome; no script errors — all pass |

Sub-pixel difference investigated: the “Get in Touch” button is 160.45 px wide instead of 160.55 px. The runtime icon script (`navigation-icons.js`) replaced each label with one text node per character, which disabled kerning; the static icon restores normal kerning. Not a regression.

### Intentional visual changes

| Where | Change | Decision |
| --- | --- | --- |
| Certifications, Interactive, Video, Music, Tools headers | Brand and menu in Inter instead of Arial; gutter 50.4 px (was 48.96); phone header 74 px tall with 20 px gutter (was 68 px / 18 px); “Menu” instead of “MENU” | CD-02, CD-10 (unify headers) |
| Training, Music headers | “Get in Touch” arrow is the same icon as elsewhere; navigation no longer shifted 12 px | CD-02 |
| Animation, FAQ, Terms, itch.io | Shared header and website index replace the page-specific bars; itch.io content frozen (D15) | CD-02, D15 |
| All collection footers | One arrangement: credit left, links and “Back to Signals” at the end, on the page gutter, rule above; index always full width and in Inter with normal case (was Arial, and bold uppercase on Interactive and Tools; inset on Video, Music, Tools; the Tools footer was squeezed to 139 px) | CD-02 |
| Footer colours | Credit grey `#6c6b66` → `#56636c`, link ink `#101317` → `#151e25`, compact-menu divider `#52606a` → `#3c4853` | D5 (system colours in new components) |
| Animation | “Explore all works” moved from the former header into the intro, beside the source serial, styled like it (44 px target) | Content preserved |
| Animation | Footer return link reads “Back to Signals” like every other page (was “Back to Media”; same destination) | CD-02 |
| itch.io | “Games / Evidence branch” moved from the former header to the top of the page | Content preserved, D15 |

### Found in the before/after review and corrected before commit

| Where | Problem | Fix |
| --- | --- | --- |
| Animation footer | The light-surface footer made the credit and links almost invisible on the dark page | Footer component takes `data-surface="dark"`: credit `--oj-muted-dark`, links in the accent as before, rule `--oj-line-dark` |
| itch.io | Two return links to the same section (“Back to Games & Interactive Experiences” and “Back to Signals”) | Catalogue and profile links moved into the shared footer; one return link. Unused `.note`, `header`, `.brand` rules deleted |
| itch.io | The list's closing rule and the footer rule sat 28 px apart and read as a double line | Page bottom padding set to the section rhythm (`--oj-section-y`) |
| FAQ | Website index sat inside the reading column; 64 px dead space under the footer links | Index moved after `main`; the footer inside the column takes the column edges; column bottom padding removed |
| FAQ popup | “Back to Signals” would reload the homepage inside the popup | Hidden in the embedded view, where Close is the return; “More about the work” keeps its popup behaviour |
| All footers | Wrapped link rows aligned left on some pages and right on others | Link rows align to the end, so the return link always closes the row |
| Long credits (Training, Animation) | A separator dot could start the second line | The dot is bound to the preceding word |

### Open items noted for later groups

- FAQ full page: “More about the work” and “Back to Signals” both lead to `/#about`. Kept (content), flagged for the content-hierarchy review.
- Terms keeps its in-page “← Back to Signals” above the title as well as the footer return.
- The “Background, credits & sources” disclosure is uppercase on Video and Music, sentence case elsewhere (group 3).
- Generic `footer {}` element rules remain in legacy sources (group 7).
