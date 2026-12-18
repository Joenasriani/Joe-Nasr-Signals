# ONEJOE design system — Phase 1: baseline, inventory and proposal

Status: Phase 1 complete; decisions partly approved (17 Dec 2026, see section 10). **Nothing in the served site has changed.** No deployment, no merge.
Branch: `newwebsite` · Baseline commit: `80a885943f146b6236cae151206603a6f7a3c7bd` (17 Dec 2026)
Scope: the 12 served pages, the 7 homepage popups, every served stylesheet, inline style block and style attribute.

Reference rule for this phase: the homepage is the primary visual reference, **not** a defect-free implementation. Findings on the homepage are classified like everything else.

---

## 1. Visual baseline

| Item | Result |
| --- | --- |
| Pages | 12 × 3 widths (1440×900, 768×1024, 390×844) = 36 full-page captures |
| Popups | 7 × 3 widths, top state = 21 captures; scrolled end state where the popup scrolls internally = 14 captures |
| Total | 71 PNG captures, 79 MB, manifest with SHA-256 per file |
| Determinism | Captured twice independently. 68 of 71 byte-identical; 3 (Tools orbit) changed ≤ 0.021% of pixels, inside tolerance |
| Third-party requests | Blocked (YouTube, analytics, Google Fonts), so captures are reproducible |
| Fonts in capture browser | Inter and Anton installed locally; Courier New, Georgia and Arial render through metric-compatible substitutes (Liberation Mono, Gelasio, Liberation Sans) |

Popups without an end state: Music and Certifications at all widths (their content is an iframe of the dedicated page, so the popup itself does not scroll) and Training at 768.

Tools (read-only, under `scripts/`, excluded from deployment):

- `capture_design_baseline.py OUTPUT_DIR` — serves the working tree locally, captures every page and popup, writes `manifest.json`.
- `compare_design_baseline.py BASELINE CANDIDATE [--diff-dir]` — per-capture pixel comparison; exits non-zero when a capture changes beyond tolerance. This is the Phase 3–5 gate.
- `inventory_design_system.py OUT.json` — source-level inventory (colours, custom properties, typography, spacing, geometry, motion, breakpoints, `!important`, load order, unmatched selectors).
- `design_system/render_inventory.py BASE_URL OUT.json` — computed styles, controls, media frames and popups per page and width.
- `design_system/rule_match.py BASE_URL` — per page, the style rules that match no element; a rule counts as unmatched when it matches nothing on every page that loads its source.

The baseline is preserved on the separate `design-baseline` branch (approved as D13). Phase 2 extended it to nine widths and open-menu states and made the capture timing-independent; the authoritative set is `2026-12-17-v2/` (see that branch's README).

Caveats: Chromium emulation at three widths, not physical devices; WebGL and embedded players are captured in their static first state; the browser is Chrome 158.

---

## 2. Inventory

### 2.1 Style sources and load order

- 29 stylesheets, 22 inline `<style>` blocks, 82 `style=""` attributes (81 on the homepage: waveform and shelf data variables), 10,898 declarations in total.
- Homepage: 18 stylesheets plus one inline block of 1,109 declarations, the largest single style source on the site.

| Page | Stylesheets | Inline blocks |
| --- | --- | --- |
| Home | 18 | 1 |
| Interactive | 7 | 3 |
| Music | 7 | 2 |
| Publications | 7 | 2 |
| Certifications | 6 | 5 |
| Video | 6 | 2 |
| Animation | 4 | 0 |
| Tools | 4 | 2 |
| Training | 3 | 3 |
| FAQ | 2 | 0 |
| Terms | 0 | 1 |
| itch.io | 0 | 1 |

Global selectors are redefined in many sources and resolved only by load order: `:root` in 12 sources, `body` in 12, `.hero` in 10, `.brand` in 8, `.wrap` and `.site-header` in 7.

### 2.2 Colour

- 375 distinct colour values (hex, rgb/rgba, alpha variants); 76 appear only inside gradients, shadows or filters.
- By family: 178 greys/slates, 93 darks (+10 alpha), 36 papers/lights, 28 yellows/ambers, 16 other hues, 1 legacy lime.
- Painted at 1440 across all pages: 118 distinct colours (45 text, 28 surface, 45 border).
- Core values by use: `#ffd21f` 161, `#151e25` 106, `#e4eaf0` 66, `#101317` 38, `#f1efea` 32, `#6c6b66` 25, `#f7f7f5` 17, `#56636c` 15.
- Colour density is highest in artwork files: `publications-featured.css` 57, `music/popup-mode.css` 48, `book-library.css` 44, `animation-cgi/showcase.css` 38.

Custom properties: 41 names. The accent alone has six names (`--nw-yellow`, `--yellow`, `--ca-yellow`, `--oj-yellow`, `--signal`, `--acid`). `--acid` has 9 definitions with two values (lime `#d9ff4f` in 8 sources, yellow in `newwebsite.css`); `--signal` has 4 definitions with two values; `--pad` 23 definitions with four values; `--ink` 18 definitions with two values.

Body background: `#f1efea` on Home, Training, Publications, Certifications, FAQ; `#f7f7f5` on Interactive, Video, Music, Tools, Terms, itch.io; `#111820` on Animation.

### 2.3 Typography

Rendered families at 1440 (text elements):

| Page | Inter | Courier New | Arial | Georgia | Anton |
| --- | --- | --- | --- | --- | --- |
| Home | 244 | – | – | – | 2 |
| Training | 71 | 9 | 36 | 2 | – |
| Publications | 116 | 8 | 7 | 1 | – |
| Certifications | 154 | 1 | 12 | – | – |
| Interactive | 254 | 224 | 29 | 1 | – |
| Video | 36 | 545 | 311 | 1 | – |
| Music | 14 | 310 | 311 | 1 | – |
| Tools | 178 | 2 | 17 | – | – |
| Animation | 175 | – | – | – | – |
| FAQ | 54 | – | – | – | – |
| Terms | – | – | 18 | – | – |
| itch.io | – | 82 | 34 | 2 | – |

- Declared: 16 font stacks, 223 distinct font-size declarations, 10 weights (including 650, 750, 850, 950), 44 line-heights, 52 letter-spacing values.
- Rendered at 1440: 203 distinct text styles (h1 4, h2 14, h3 12, labels 23, links 45, body 26, controls 12).
- h2 sizes are declared in 20 stylesheets, 11 of which load on the homepage, each module with its own `clamp()` slope and cap. On the homepage at 1440 that produces 7 h2 sizes (98–144 px) across 11 headings; the Anton hero h1 is 120 px.
- Text under 12 px: 1,866 elements at 1440 (887 at 10 px, 973 at 11 px); at 390, 25 elements at 8–9 px; the project popup has 92 elements at 9 px.
- The mono role is Courier New, used for labels and metadata on collection pages. JetBrains Mono appears nowhere.
- Google Fonts loads through `@import` inside `newwebsite.css`; FAQ links Inter separately without Anton.

### 2.4 Spacing and layout

- 193 distinct padding/margin values and 68 gap values. Most used: 12, 20, 24, 8, 10, 14, 16, 18, 30, 28, 22, 32 px.
- Four gutter systems: `--nw-gutter clamp(20px,3.5vw,68px)` (homepage: 50 / 27 / 20 px at the three widths), `--collection-pad clamp(18px,3.4vw,58px)`, `--pad` (four variants), Animation `--gutter clamp(20px,4vw,72px)`. Max widths: 1440 and 1520.
- Homepage rhythm: section padding 86 px at 1440, 64 px at 768/390; heading-to-content gap 58 px in four sections, 100, 122 and 132 px elsewhere; the intro column starts at 1049 px (five sections), 1089 px (Music) and 1107 px (Training).
- Optical: heading glyphs start 1–9 px right of the label chip edge depending on the first letter ("I", "G" 57–59 px; "W" 51–53 px).
- No horizontal overflow on any page at any width.

### 2.5 Geometry

- Radius: 0 throughout; 50% for 7 circular controls; one-offs 3 px, 10 px, 15 px and two organic blob shapes (artwork).
- Borders: 1 px dominant (296); also 2, 3, 4, 5, 6, 10 and 16 px.
- Shadows: 34 distinct, almost all book and shelf artwork.
- z-index: 21 values from −2 to 10000 (9998 and 9999 used 8 times each).

### 2.6 Components

| Family | Implementations found |
| --- | --- |
| Site header | 5 (shared `nw-header` on 8 pages; Animation `anim-head`; FAQ `faq-top`; Terms; itch.io) |
| Footer | 5 (`site-footer`, `signals-collection-footer`, `anim-end`, `faq-end`, Terms) |
| Cards | 15+ (`video-card`, `anim-tile`, `credential-card`, `tool-item`, `nw-pub-card`, `nw-work`, `external-card`, `nw-venture-card`, `nw-pub-item`, `faq-item`, `nw-experience-card`, `nw-pub-book`, `nw-music-card`, `nw-animation-work`, `bookstore-card`, collection-strip items, interactive records) |
| Strips / carousels | ~10 (`collection-strip`, `cinema-strip`, `library-shelf`, `library-reader-shelf`, `music-wall`, `spatial-reel`, `anim-feature-reel`, `nw-pub-strip`, three “continuation” strips) |
| Search / filter bars | 7 pages, separate implementations |
| Popups | 7 homepage dialogs + Animation player + Music player. Five are native in-page dialogs; Music and Certifications embed their dedicated pages in an iframe (`?view=popup`) |
| Primary filled button | 3 variants (Inter 800 18 px / 51 px; Courier 11 px caps / 48 px; Inter 700 12 px / 44 px) |
| Popup primary action | 4 treatments (yellow block, underlined yellow text, dark fill + yellow text, outline) |
| Close button | 3 sizes (98×48, 91×44, 127×44 “Close & return”), right offset 20–58 px, top 6–20 px; sticky/fixed in 2 popups, scrolls away in 5 |

### 2.7 Motion

- 31 distinct durations. UI range 95–700 ms; ambient loops 1.5 s, 30 s, 34 s, 100 s.
- Easing: CSS keyword `ease` 50 times, signature curve `cubic-bezier(.22,1,.36,1)` 14 times, others 6. (Correction to the earlier audit, which called the signature curve dominant: it is the most used custom curve, but plain `ease` is used most overall.)
- 19 keyframes, including six near-identical backdrop in/out pairs (one per popup).
- 25 style sources carry reduced-motion handling; 20 scripts drive motion (requestAnimationFrame or transforms).

### 2.8 Responsive behaviour

- 32 distinct width breakpoints from 359 to 1500 px, mostly max-width. Most used: 600, 680, 760, 980, 1000, 720, 420.
- The hero preserves the portrait at every width (headline moves under the image on phones). The staggered media grid holds at 768.
- At 768 the Interactive featured row fills about 65% of the width.
- Phones: labels fall to 8–9 px; Video opens with a staged player in the first screen.

### 2.9 Legacy CSS dependencies

Selector matching on every page that loads each source, at 1440 and 390, after scrolling the whole page:

- 3,269 style rules in total; **684 (21%) match no element on any page that loads them**; a further 106 match only in runtime states (open, closing, hidden, `is-*`) and are kept.
- Largest unmatched sets: homepage inline block 196 of 306 rules (64%), Tools inline 86 of 205, `newwebsite.css` 83 of 275, `spatial-modules.css` 28 of 132, `training-gallery.css` 23 of 119, `book-library.css` 18 of 113.
- `!important`: 174 (`book-library.css` 21, `certifications/archive.css` 21, `newwebsite.css` 19, homepage inline 14, Tools inline 12, `music/popup-mode.css` 11).
- Correction layers: `preview-refinements.css`, `strip-consistency.css`, `ux-refinements.css`, `content-notes.css`, `collection-visual.css` exist mainly to override earlier files.

“Unmatched” is a candidate list, not a deletion list: each rule is verified again during its page's migration before removal.

Machine-readable outputs: `inventory/source-inventory.json`, `inventory/render-inventory.json`, `inventory/unmatched-rules.json`, `baseline/manifest.json`.

---

## 3. Classified findings

### Confirmed defects

| ID | Finding | Evidence |
| --- | --- | --- |
| CD-01 | Brand accent depends on load order: `--acid`/`--signal` are lime in 8 sources and become yellow only because `newwebsite.css` loads later; itch.io paints lime (27 borders) | 2.2 |
| CD-02 | Five header and five footer implementations; Animation logo reads “JOENASR”; FAQ, Terms and itch.io sit outside the shell | 2.6 |
| CD-03 | “Clear filters” on Interactive is an unstyled browser button (grey, 2 px outset) | Interactive @1440 |
| CD-04 | Interactive Projects grid: 8 image ratios; in one row image heights range 269–429 px and titles drift up to 160 px | Interactive @1440 |
| CD-05 | Contrast below WCAG AA: Tools index numbers 3.74:1 (78), FAQ/Publications/Interactive meta 4.27–4.43:1, Training popup 37 elements; 176 failing text elements at 1440 | render inventory |
| CD-06 | Text at 8–9 px on phones (25 elements) and 92 elements at 9 px in the project popup | 2.3 |
| CD-07 | Standalone links/controls under 24 px (WCAG 2.2 AA 2.5.8): 338 of 934 at 1440, 144 of 885 at 390 (inline text links excluded) | render inventory |
| CD-08 | Internal “YouTube ID: …” shown on 91 Video and 82 Music records | source |
| CD-09 | Close control: 3 sizes, 3 offsets, scrolls away in 5 of 7 popups | 2.6 |
| CD-10 | Mobile menu label “Menu” on some pages, “MENU” on others | page captures @390 |
| CD-11 | Certificate stack starts 5 px outside the gutter on phones | Home @390 |
| CD-12 | Unplanned face mixing inside a page: Georgia intros + Arial body + Courier labels on Training, Interactive, Video, Music, itch.io | 2.3 |

### Intentional design decisions (preserve)

| ID | Decision |
| --- | --- |
| ID-01 | Single yellow accent `#ffd21f` on dark ink |
| ID-02 | Square geometry (radius 0) with 1 px strokes |
| ID-03 | Alternating light/dark surfaces, module by module |
| ID-04 | Expressive oversized two-line section headings (lead / focus) |
| ID-05 | Anton as the hero display face (role to define, D1) |
| ID-06 | Portrait hero with drawn yellow sketch strokes |
| ID-07 | Outlined “JOE RIBAL NASR” footer name |
| ID-08 | Asymmetric staggered Selected Media grid |
| ID-09 | CSS-built book covers, shelf and reading room |
| ID-10 | Spatial experiences: music wall, Three.js training gallery, tools orbit, certificate field |
| ID-11 | Popup template: dark full screen, copy left, media right |
| ID-12 | Reduced-motion handling across motion sources |
| ID-13 | Small mono metadata as an archival voice (face to settle, D2) |
| ID-14 | Animation module's dark identity, inside the shared shell |

### Optional refinements

| ID | Refinement |
| --- | --- |
| OR-01 | Optical heading alignment: compensate glyph side bearing so headings align with label chips |
| OR-02 | One intro column start (currently 1049 / 1089 / 1107 px) |
| OR-03 | One heading-to-content gap (currently 58 / 100 / 122 / 132 px) |
| OR-04 | Slate Animation surface sits directly against navy Clients |
| OR-05 | Art-directed crops: B.Game 4:3 into 16:9 (25% of height lost); Diorama/Ascension covers squared (21% of width) |
| OR-06 | Tablet Interactive featured row fills ~65% of width |
| OR-07 | Venture and Training popup composition voids |
| OR-08 | Heading semantics: page h1 coded smaller than section h2s (visual dominance of the hero is intact) |
| OR-09 | One primary, one secondary and one text-arrow action style |
| OR-10 | One placement rule for carousel controls (now top right, bottom right, bottom centre) |
| OR-11 | Duration scale instead of 31 values |

### Technical debt

| ID | Debt |
| --- | --- |
| TD-01 | No single token source: 41 custom properties, six names for the accent |
| TD-02 | 375 colour values (178 greys) |
| TD-03 | 5 rendered families, 203 text styles, 223 size declarations |
| TD-04 | 4 gutter systems, 193 spacing values |
| TD-05 | 32 breakpoints |
| TD-06 | 174 `!important` |
| TD-07 | 684 unmatched rules (21%); homepage inline block 64% unmatched |
| TD-08 | Five correction-layer stylesheets |
| TD-09 | Global selectors redefined in 7–12 sources, resolved by order |
| TD-10 | Fonts via `@import` and a second font link on FAQ |
| TD-11 | Seven dialog implementations with duplicated keyframes |
| TD-12 | 15+ card, ~10 strip and 7 filter implementations |
| TD-13 | z-index up to 10000 without a scale |
| TD-14 | Music and Certifications popups load whole pages in iframes |

---

## 4. Content levels

The three levels stay. Each gets one purpose.

| Level | Purpose | Contains | Never contains |
| --- | --- | --- | --- |
| Homepage | Orientation and curation: who Joe is and the strongest evidence per discipline | At most four featured items per module, one line of context, one handoff | Search, filters, complete lists |
| Popup | Focused detail of one featured item | Media, description, role and credits, one primary action, previous/next within the featured set, one link to the dedicated page | Full catalogues, search, embedded pages |
| Dedicated page | Complete archive and reference | Every record, search and filters, provenance and sources, structured data | Repeated homepage modules |

Repetition found today:

| Where | Repeats | Proposal |
| --- | --- | --- |
| Project popup | 91-film strip with search = Video page catalogue | Keep the four featured films; hand off to Video |
| Music popup | Iframe of the whole Music page (82 videos) | Native popup for the four featured pieces; hand off to Music |
| Certifications popup | Iframe of the whole Certifications page (65 records) | Native popup with a curated set; hand off |
| Training popup | Complete organisation list (also on the Training page) | Photographs and a short selection; hand off |
| Experience popup | Continuation strip of the wider collection | Previous/next within the four featured; hand off |
| Section titles | “Worlds in motion.” and “Who I trained.” reused as page titles | Pages get their own titles |
| Homepage | 11 links to the Training page | One handoff per module |

The project strip, the music popup mode and the certifications popup were earlier approved features, so removing them needs approval (D6).

---

## 5. Proposed design system

All values below already exist on the site; the system names them, it does not restyle.

### 5.1 Colour tokens

| Token | Value | Use | Contrast |
| --- | --- | --- | --- |
| `--oj-accent` | `#ffd21f` | Accent fills, accent text on dark | 11.65:1 on `#151e25` |
| `--oj-accent-on-light` | `#806000` | Accent-coloured text on paper | 5.09:1 on `#f1efea` |
| `--oj-ink-900` | `#10171d` | Popups, overlays, footer | – |
| `--oj-ink-800` | `#151e25` | Dark modules, header, text on light | 13.9:1 with `#e4eaf0` |
| `--oj-slate` | `#263740` | Feature surface (Animation) | 8.51:1 with accent |
| `--oj-paper` | `#f1efea` | Default light surface | – |
| `--oj-paper-warm` | `#e8e3d8` | Reading surface (Publications) | 13.19:1 with ink-800 |
| `--oj-text-light` | `#e4eaf0` | Text on dark | 13.92:1 on ink-800 |
| `--oj-muted-on-light` | `#56636c` | Secondary text on paper | 5.38:1 |
| `--oj-muted-on-dark` | `#a9b6c0` | Secondary text on dark | 8.15:1 |
| `--oj-line-on-light` / `--oj-line-on-dark` | `rgba(16,19,23,.18)` / `#3c4853` | Rules and strokes | non-text |

Retired: `#f7f7f5`, `#101317`, `#111820`, `#10181f`, `#10191f`, `#6c6b66`, `#71808b` (4.15:1 on dark), lime `#d9ff4f`, teal `#146c7e`, and the near-duplicate greys.

Artwork palettes (book covers, music wall, training scene, tools orbit, certificate field, hero sketch, CSS covers) keep raw values inside the artwork layer only.

### 5.2 Typography roles

| Role | Face | Basis |
| --- | --- | --- |
| Display signature | Anton | Hero headline (+ D1) |
| Display | Inter 750 | Section headings: one fluid formula plus a bounded optical-fit modifier per heading (D17) |
| Title L / M / S | Inter 700 | Popup titles, page sub-sections, card titles |
| Body L / Body | Inter 400 | Intros, running text |
| Label | Inter 700 caps, tracked | Yellow chip labels |
| Meta | Mono (D2) caps | Indexes, dates, counts, record metadata |

Floors (D7): 11 px for uppercase meta and labels, 12 px for mixed case, at every width. Fonts self-hosted with preload; no `@import`.

### 5.3 Spacing, layout, geometry, elevation

- Scale (4 px base): 4, 8, 12, 16, 24, 32, 48, 64, 96.
- `--oj-gutter: clamp(20px, 3.5vw, 68px)` (the homepage reference) everywhere; `--oj-max: 1520px`.
- `--oj-section-y: clamp(64px, 6vw, 96px)` (already defined as `--strip-space`); one heading-to-content gap token.
- Grid: 12 columns; intro copy starts on one column line.
- Radius 0; circle allowed for icon buttons. Strokes 1 px default, 2 px focus, 3 px accent rule.
- Elevation: base, raised, sticky header, overlay — native `<dialog>` top layer replaces 9998/9999/10000.

### 5.4 Motion

- Durations: fast 160 ms (hover, press), base 320 ms (state), slow 560 ms (popups, shelf), ambient (artwork loops only).
- Easing: `--oj-ease-out: cubic-bezier(.22,1,.36,1)` (signature), `--oj-ease-in-out` for moves; plain `ease` retired.
- One popup enter/exit definition; reduced motion handled once in the base layer, modules add only what is specific to them.

### 5.5 Breakpoints

Target (D9): 600, 980, 1280 px plus fluid `clamp()` values; components that change with their own width use container queries instead of new page breakpoints.

---

## 6. Component architecture

One cascade, declared once, replaces load-order patching:

```
@layer tokens, base, layout, components, modules, pages, artwork;
```

```
design-system/
  tokens.css          colour, type, space, motion, elevation tokens (only place raw values live)
  base.css            reset, font faces, type roles, focus, reduced motion
  layout.css          shell, section, grid, gutter
  components/         site-header, site-footer, section-heading, label, button, link-arrow,
                      media-frame, card, strip, dialog, filter-bar, record-list, disclosure, player
  modules/            hero, selected-media, animation, clients, training, learning, ventures,
                      interactive, publications, music, about, contact
  pages/              one composition file per dedicated page
  artwork/            book covers, music wall, training scene, tools orbit, certificate field, sketch
```

- Components consume tokens only. Modules give each section its character (surface, composition, motion) using tokens and components. Artwork is the only layer allowed raw values.
- Shared behaviour: one dialog controller (open, close, focus, Escape, history, transitions) and one strip controller; module scripts provide data and module behaviour only.
- Consolidation targets: header 5 → 1, footer 5 → 1, cards 15+ → 1 card with ratio and density variants, strips ~10 → 1 engine with variants, filter bars 7 → 1, dialogs 7 → 1 shell, close 3 → 1, primary actions 3 + 4 → 3 styles.
- Media frame: fixed ratio per grid, explicit fit and focal point, so titles align regardless of artwork or title length.
- Each page loads the shared bundle plus its own module/page files. No inline `<style>`; `style=""` only for allowlisted data variables (`--h`, `--d`, `--pub-angle`, `--pub-i`).

---

## 7. Automated enforcement

`scripts/validate_design_system.py`, Python like the existing validators, run in the existing CI workflows.

Static rules:

1. Colour literals only in `tokens.css` and the artwork layer.
2. `font-family`, font sizes, durations, easings, z-index and breakpoints only through tokens or the approved set.
3. No `!important` outside allowlisted cases (reduced motion, `[hidden]`).
4. No inline `<style>`; `style=""` limited to allowlisted data variables.
5. Stylesheets only inside the approved structure; file names like `*refinement*`, `*fix*`, `*patch*`, `*override*` rejected — no new correction layers.
6. No selector defined for the same element in more than one layer outside the layer order.

Browser rules (extending `test_navigation_browser.py`): text-size floors, WCAG AA contrast, 24 px target minimum for standalone links, 44 px for controls, no horizontal overflow, one header and footer implementation per page, visual comparison against the baseline.

Scoped exceptions in `design-system/exceptions.json`, each with path, selector, rule, reason, category (artwork, interactive experience, third-party embed, technical requirement), date added and review date. Exceptions expire for review; they never cover whole files outside the artwork layer.

Rollout: report-only with today's counts, then a ratchet (CI fails if any count rises), then blocking per page as each page migrates.

---

## 8. Migration sequence

| Phase | Work | Gate |
| --- | --- | --- |
| 2 | Build tokens, base, layout and shared components mapped to current values; header and footer reproduced exactly; enforcement in report and ratchet mode | Baseline comparison: zero changed captures |
| 3a | Homepage modules into `modules/`; delete the homepage inline block; apply only approved homepage fixes | Changes limited to approved findings |
| 3b | Shared shell on all 12 pages (CD-02, CD-10) | Per-page comparison |
| 3c | Popup shell and content-level decisions (CD-09, D6) | Popup captures |
| 3d | Dedicated pages: Interactive (CD-03, CD-04), Video and Music (CD-08), Publications, Training, Tools, Certifications, Animation, FAQ, Terms, itch.io. Each page's inline blocks and legacy sheets are removed in the same step | Per-page comparison; enforcement blocking for that page |
| 4 | Remove files left unreferenced (correction layers, `onejoe-library-v1.2.css`, `collection-visual.css`, legacy collection styles) after a dependency check; keep redirects for any public CSS URL | Integrity validators |
| 5 | Full regression: 71 captures, accessibility checks, physical-device spot checks | Joe's visual sign-off |
| 6 | Design-system reference, ONEJOE register, enforcement fully blocking | – |

Every step stays on `newwebsite`; nothing merges until Phase 5 sign-off.

---

## 9. Decisions requiring approval

| # | Decision | Recommendation |
| --- | --- | --- |
| D1 | Anton's role | Hero headline and outlined footer name (bookends); not on page titles |
| D2 | Mono face for metadata | JetBrains Mono, self-hosted, replacing Courier New (visible change on collection pages) |
| D3 | Georgia intros on five collection pages | Retire to Inter Body L |
| D4 | Light surfaces | `#f1efea` default + `#e8e3d8` reading surface; retire `#f7f7f5` |
| D5 | Dark surfaces | Three: ink-900, ink-800, slate; slate never directly next to ink-800 |
| D6 | Popups stop carrying full catalogues | Approve (reverses the project film strip, the music popup mode and the certifications iframe) |
| D7 | Text floors | 11 px uppercase meta/labels, 12 px mixed case, all widths |
| D8 | Target sizes | 44 px controls, 24 px standalone links, inline links exempt |
| D9 | Breakpoints | 600 / 980 / 1280 + fluid values + container queries |
| D10 | Actions | One filled primary, one outline secondary, one text-arrow link |
| D11 | Close control | One component: top right, sticky, 44 px, “Close ×” |
| D12 | Popup header bar | Always present: context label left, Close right |
| D13 | Baseline storage (79 MB PNG) | Separate orphan branch `design-baseline` so `newwebsite` history stays light (needs approval: a new branch) |
| D14 | Reference location | Repository docs authoritative; browsable Design System reference generated from them in Phase 6 |
| D15 | itch.io historical page | Shared shell only; content frozen |
| D16 | Interactive Projects media | Fixed 4:3 frame, contain, neutral matte |
| D17 | Section heading sizing | One formula with a per-heading optical-fit modifier bounded to ±12% |
| D18 | Visible YouTube IDs | Remove from interface; keep in data and links (approved in principle; confirm scope) |

---

## 10. Decision log

Recorded 17 December 2026.

Updated after the second review on 17 December 2026.

| # | Status | Kind | Note |
| --- | --- | --- | --- |
| D1 | **Decided: keep the current footer** | — | Footer stays the outlined Inter 950 (option A) with its current composition. Anton remains the hero signature typeface only |
| D1 (update) | **Decided 18 Dec: footer name moves to Archivo** | Design change | Joe chose Archivo at its heaviest weight in a narrower cut (static file, merged outlines) because the variable Inter showed crossing lines under the outline stroke. Same composition: cap height, line pitch and spacing match the Inter 950 version. Anton remains the hero signature typeface only |
| D2 | Approved, done (group 3) | Design change | JetBrains Mono replaces Courier New, self-hosted; itch.io snapshot frozen |
| D3 | Approved, done (group 3) | Design change | Georgia intros (and Arial body text, CD-12) retired to Inter |
| D4 | Approved, done (group 2) | Design change | `#f1efea` default and `#e8e3d8` reading surface; `#f7f7f5` retired |
| D5 | Approved, done (group 2) | Design change | Three darks; slate never directly next to ink-800. Darks inside protected experiences keep their exact values |
| D5a | Superseded (Joe, 18 Dec) | Design change | Clients keeps its original ink-800 and Animation its slate, so the two modules stay distinct |
| D6 | Deferred | Content and function | Popups keep the project film strip, the music popup mode and the certifications popup. Architectural work must not reduce existing creative experiences or functionality |
| D7 | Approved, done (group 3) | Design change | 11 px uppercase meta/labels, 12 px mixed case; protected experiences excluded |
| D8 | Approved, done (group 4) | Design change | 44 px controls, 24 px standalone links, inline links exempt; 48 px filter fields |
| D9 | Approved as a target | Refactor with responsive risk | 600 / 980 / 1280 is a target, not a rigid constraint; the breakpoint rule reports only |
| D10 | Approved, done (group 4) | Design change | `oj-btn--primary`, `oj-btn--secondary`, record text-arrow action; popup-content actions kept (protected) |
| D11 | Approved, done (group 4) | Design and function | One 56 px sticky popup bar ending with a 44 px Close |
| D12 | Approved with refinements (18 Dec), done (group 4) | Design change | Bar on the Project and Training popups only, around the experiences, not inside them. Labels “Brand films / Selected work” and “Training / Selected photographs”. Reduce the gap between the bar and the start of the content, especially on phones |
| D13 | Approved, done | Process | `design-baseline` branch; authoritative set `2026-12-17-v2/` (254 captures, 9 widths, menu states, timing-independent method) at commit `1805c61` |
| D14 | Approved | Process | Repository docs authoritative (`docs/design-system/README.md`) |
| D15 | Approved, done (Phase 3 group 1) | Design change | itch.io: shared shell only, content frozen; its catalogue and profile links moved into the shared footer |
| D16 | Superseded (Joe, 18 Dec) | Design change | Dedicated square 1:1 WebP thumbnails composed per project, edge to edge; originals in the popup; records without artwork are compact text-only cards |
| D17 | Approved (split) | Refactor now, design later | Current heading sizes recorded as module values; normalisation only by later decision |
| D18 | Approved, done (group 5) | Content | Hidden on both Video and Music records; IDs kept in data, search and links |

Creative experiences are protected (Joe, 18 Dec). Never redesign, simplify, replace or remove: Three.js scenes (camera, lighting, materials, animation, interaction); homepage module strips (composition, sequencing, behaviour); popup pages with their content, media, galleries and functions; the bookshelf and book-opening animations; the music wall and playback; the training photography; the ventures presentations; games, simulations, AR/VR and gesture controls; hero artwork, signature animations and footer typography. Approved changes to bars, controls, spacing and typography apply to the interface around these experiences only. Experience CSS and JavaScript stay isolated from the shared system. Every experience touched by a shared change gets a functional and a visual regression test. Any architectural change that risks altering an approved experience is reported before implementation.

Corrections requested after group 1 (18 Dec), and the group that carries each:

| Correction | Group |
| --- | --- |
| White corners below the full-width header on Training and Music | 2 |
| One “Background, credits & sources” component: capitalisation, type, margins, control position | 3 |
| Footer readability and index spacing | 3 |
| Persistent popup bar: smaller gap before the content, especially on phones; Training label “Training / Selected photographs” | 4 |
| Interactive Projects matte padding slightly reduced, proportions preserved | 5 |
| Number, title, metadata, description and action rows aligned across records | 5 |
| Mobile card spacing without needless scrolling | 6 |

Phase 3 progress (updated after each verified component group; details in `PHASE3_LOG.md`):

| Group | State | Decisions applied |
| --- | --- | --- |
| Step 0, legacy cascade layer | Done 18 Dec, 0 changed captures | — |
| 1. Shared header and footer | Done and approved 18 Dec | D15; D5 colours inside the new components; D1 untouched |
| 2. Surfaces and section transitions | Done 18 Dec | D4, D5, D5a; Training and Music hero corners |
| 3. Typography and hierarchy | Done 18 Dec | D2, D3, D7, D17 (recorded); notes component; footer readability |
| 4. Buttons, controls, carousels, popups | Done 18 Dec | D8, D10, D11, D12; D6 deferred |
| 5. Collection grids and artwork | Done 18 Dec | D16 (square matte, typographic plate), D18 |
| 6. Optical alignment, spacing, responsive, motion | Done 18 Dec | D9 (gutter unified; breakpoints stay report-only) |
| 7. Superseded CSS removal and final validation | Next | — |

Rules carried into Phase 2:

- Phase 2 is architectural refactoring only: rendered appearance, functionality, content, SEO configuration and responsive behaviour stay identical. The gate is zero changed captures against the baseline, plus the existing validators.
- Approved design changes (D1 after the comparison, D2, D3, D5) are applied in Phase 3, one decision per step, each with before/after captures for sign-off.
- Enforcement is automated with documented, narrowly scoped exceptions.
- Work continues on `newwebsite` only; no production merge or deployment.
- The objective is a coherent system that keeps each module's creative individuality, not a standardised template.
