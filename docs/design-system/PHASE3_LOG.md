# ONEJOE design system — Phase 3 log

Branch: `newwebsite` only. PR #105 stays a draft with auto-merge disabled; no merge to `main`, no production deployment.
Each component group is verified against `design-baseline/2026-12-17-v2` before the next starts. Intentional visual changes are listed separately from regressions.

Decision status: see the register in `PHASE1_BASELINE_AND_PROPOSAL.md` §10. Group 1 approved 18 Dec. D12 approved with refinements, D16 option B (square matte) confirmed, 18 Dec. Deferred: D6. Unchanged: D1.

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

## Group 2 — surfaces and section transitions

Decisions: D4, D5, D5a. Correction requested 18 Dec: white corners below the header on Training and Music.

Creative experiences are protected: every value inside an experience stays exact (see the rule in the register).

### What changed

| Item | Detail |
| --- | --- |
| Homepage module surfaces | `design-system/modules/home.css` owns every homepage module's surface and text colour, in reading order. 22 competing legacy declarations deleted from 14 sources (including the grandfathered `preview-refinements.css` and `strip-consistency.css`) |
| Clients (D5a) | Moves to the slate feature field with Animation. A gutter-width rule in `--oj-line-dark-strong` marks the start of the module; the yellow label and the existing spacing do the rest. Slate no longer meets ink-800 anywhere (D5) |
| Page hero | `design-system/components/page-hero.css`; class `oj-page-hero` on the six dark collection heroes. The band now reaches both window edges on every page (Training, Video and Music were inset by the gutter, leaving paper corners under the header). The extension is painted with a border-image outset: no layout change, no horizontal scroll, the text keeps its column. Three `!important` legacy hero rules deleted |
| Light surfaces (D4) | `#f7f7f5` retired: Interactive, Video, Music, Tools, Terms and itch.io now sit on `--oj-paper` `#f1efea` like the other pages. Interactive's browser theme colour follows the header (`#151e25`), as on Animation |
| Dark surfaces (D5) | Three darks. Homepage footer `#101317` → ink-900 `#10171d`; Animation page `#111820` → ink-900 (both below visible difference) |
| Experience darks kept exact | Music popup and wall, Animation strip film frames, project film strip, cinema thumbnails and spatial dialog, signal network cards: each now declares its own exact value inside its own file, with a documented exception, instead of a shared legacy token |
| Signature footer | Text and outline keep `#f7f7f5` through a footer-scoped value (D1, protected) |
| Tokens | Added `--oj-line-dark-strong` (`#46545e`, the existing rule colour in dark popups); removed legacy tokens for `#f7f7f5`, `#111820`, `#10181f`, `#46545e` |
| Validation | Legacy-token uses 122 → 80, colour literals 391 → 381, `!important` 109 → 107. The validator now ignores comments in selectors |

### Verification

| Check | Result |
| --- | --- |
| Captures, group 1 commit vs group 2, 12 pages, 7 popups, menu states, 1440 / 768 / 390 (95 captures) | Changed only where intended: homepage Clients band; Training and Music hero corners (pages and open phone menu). `#f7f7f5` → `#f1efea` is below the pixel threshold and was checked by computed style on all 12 pages. Tools shows 127 antialiasing pixels on the spinning orbit text (pause timing), no change |
| Creative experiences, new `scripts/design_system/test_experiences.py`, 12 scenarios × 1440 and 390 | 24/24 pass before and after; open-state screenshots identical. Covers project popup and film strip, training Three.js scene (canvas drawn), certifications, ventures, interactive, book reader, publication, music popup and wall, FAQ, spatial dialog, bookshelf reader, video cinema |
| Shell test, navigation test, repository validators, 33 unit tests | Pass |
| Experience browser tests (book library, shelf layout, collection UX, music wall, video archive) | Pass. The music-wall test had a timing race (checked the emptied frame before the dialog's close event ran) that failed 2 of 3 runs on the previous commit too; it now waits for the event |
| `test_interactive_thumbnails`, `test_site_journeys` | Fail identically before and after (stale ratio expectation; missing environment variable). Group 7 |

### Tools added

- `scripts/design_system/who_sets.py URL SELECTOR props` lists every rule that competes for a property on an element, with its layer and media query.
- `scripts/design_system/remove_decls.py FILE SELECTOR props` deletes those declarations from a source and prints each removal.
- `scripts/design_system/test_experiences.py OUT --base URL` is the functional and visual regression for the protected experiences.

## Group 3 — typography, hierarchy and readability

Decisions: D2, D3, D7, D17. Corrections requested 18 Dec: one “Background, credits & sources” component; footer readability and index spacing. CD-12 (unplanned face mixing) closed.

### What changed

| Item | Detail |
| --- | --- |
| Metadata face (D2) | JetBrains Mono, self-hosted (`assets/fonts/jetbrains-mono/`, SIL OFL, latin + latin-ext variable files, 55 KB), preloaded on the eight pages that use it; `--oj-font-mono` now points to it. Courier New retired everywhere except the frozen itch.io snapshot |
| Intros (D3) and body text | Georgia intros and Arial body text on the collection pages now use Inter (`--oj-font-sans`); the two legacy font tokens are deleted. Sizes unchanged. itch.io keeps its frozen typography in page-scoped values (D15) |
| Text floors (D7) | Tokens `--oj-text-meta` (11 px, uppercase or numeric meta and labels) and `--oj-text-small` (12 px, mixed case). `scripts/design_system/text_floors.py` found 5,918 text elements under their floor at 1440/1024/768/390/360; 85 source rules in 23 owning files were raised in place. 0 remain. Protected experiences and artwork (certificate tiles, bookshelf and book covers, music wall, tools orbit, training stage, film strip, cinema) are excluded and unchanged |
| Section index | `design-system/components/section-index.css`: one treatment (Inter 600 13 px, sentence case, as the header navigation) on Training, Certifications, Interactive and Publications; it was 13 px, 11 px uppercase tracked, and 11/10 px |
| Background, credits & sources | `design-system/components/collection-notes.css` on six pages. One box on the page column (aligned with the footer; it was centred at 1200 px on four pages and full column on two), sentence-case summary in Inter 600 15 px (Video and Music were uppercase tracked), the indicator a static icon with the same stroke at the right edge (two pages had a text glyph, four a runtime SVG), two note columns open, one on phones. Video and Music notes no longer inherit record styling (stray rules and 58 px gaps when open). The footer rule closes the box, so there is no double line |
| Footer readability | Credit 12 px mono; links 12 px on a 24 px line; website index Inter 500 14 px (was 400 12 px) with even 34 px spacing on desktop, and two left-aligned columns of 36 px rows on phones instead of three centred, uneven rows |
| Headings (D17) | Recorded, not normalised: collection H1 104/700 on six pages; Animation 125/800, FAQ 112/800, Certifications 53/650, Terms 48/700 keep their module scale. Collection section H2s range 34–52 px at 700–900; normalisation stays a later decision |
| Validation | Font literals 27 → 12 (the rest are inside the bookshelf experience and the film strip, plus the `@font-face` rules) |

### Verification

| Check | Result |
| --- | --- |
| Captures, group 2 commit vs group 3, 95 captures at 1440 / 768 / 390 | Changes on every page where type changed, as intended. Homepage: strip labels and counters 8–10 px → 11 px, website index; nothing else. One capture showed the training photography popup without its photographs: a capture-timing artefact (WebGL textures still loading); a direct check shows both trees render it identically |
| Text floors after the change | 0 elements under floor at 1440 and 390 |
| Creative experiences, 12 scenarios × 2 widths | 24/24 pass. Open-state screenshots identical except: certifications popup (its search and zoom controls use the floors, so the certificate field starts 4 px lower; the field is unchanged), FAQ popup (labels), video cinema on phones (player buttons in JetBrains Mono, intro reflow above) |
| Shell test, navigation test, validators, 33 unit tests, book library, shelf layout, collection UX, music wall, video archive tests | Pass |

### Noted for later groups

- Homepage interactive cards on phones: discipline labels at the 11 px floor now wrap to two lines; titles still align in each row. Card spacing and alignment are reviewed in groups 5 and 6.
- Video and Music: the last record's rule and the notes rule sit 25 px apart (also before this change). Group 6.
- Page columns: content on Training, Interactive, Video and Music starts 1.4 px left of the header gutter (48.96 vs 50.4 px); on phones 18 vs 20 px. Group 6.

## Group 4 — buttons, controls, carousels and popups

Decisions: D8, D10, D11, D12 (approved 18 Dec with refinements). D6 stays deferred. Corrections requested 18 Dec: smaller gap under the popup bar, especially on phones; Training label “Training / Selected photographs”.

### What changed

| Item | Detail |
| --- | --- |
| Popup bar (D11, D12) | `design-system/components/popup-bar.css` on all nine homepage popups (Project, Training, Credentials, Ventures, Interactive, Book reader, Publication, Music, FAQ) and the publications book reader. One 56 px sticky bar: label Inter 600 11 px capitals on the left, actions on the right ending with one 44 px “Close ×”. Before: bars of 56, 60, 64 and 68 px, labels 9–12 px at four weights and trackings, five Close styles, two yellow 2 px rules among grey ones; Project and Training had a floating Close and no bar |
| New bars | Project: “Brand films / Selected work”. Training: “Training / Selected photographs”. Each popup keeps its own bar surface (ink-900, ink-800, or paper for Credentials), set in `modules/home.css` |
| Gap under the bar | One distance, `--oj-popup-gap`: 24 px on phones, 40 px on wide screens, inside the popups and inside the embedded pages (Credentials, Music, FAQ). Before: 26–92 px |
| Buttons (D10) | `design-system/components/button.css`: `oj-btn--primary` (ink with accent text on light; accent with ink text on dark pages, `oj-on-dark`) and `oj-btn--secondary` (outline). 44 px, Inter 700 11 px capitals. Applied to Clear Filters (four pages), Clear search, Expand all, the Terms analytics choices, the Animation stage actions and the publication record actions (first action primary) |
| Text-arrow action (D10) | `design-system/components/record-actions.css` for “Open on YouTube”, “Public Demo”, “View on GitHub” and the streaming links: Inter 700 11 px capitals, accent rule, 32 px target. Before: 44 px on Interactive, 15 px on Video and Music, two fonts |
| Filter bars | `design-system/components/filter-bar.css`: one 48 px height for search boxes, selects and reset on Certifications, Interactive, Video, Music and Tools (was 44 or 52, with the reset button shorter than the fields on Tools); field labels in the metadata voice everywhere; Music's single-field bar no longer stretches the reset to half the width |
| Standalone links (D8) | Every standalone link now has a 24 px target: section index, notes links, publication profile links, Vimeo references, Music “Full collection”, the About links on the homepage, Terms “Back to Signals”. Links inside running text stay inline (exempt) |
| Carousels | All carousel arrows (book strip, project and venture strips, training photographs) already meet 44 px; they belong to protected experiences and are unchanged |
| Legacy removed | 41 bar, Close, button and action rules removed or reduced across 15 sources; five popup grids now size the bar row automatically instead of fixing it at 60/64 px |

### Not changed (protected)

Primary actions inside popup content (project “Play video”, interactive “Launch game”, publication and book “Read” actions) keep their current treatments: they are part of the popup presentations. Homepage strip links (“View all … ↗”) keep the strip composition.

### Verification

| Check | Result |
| --- | --- |
| Popup bars, 9 popups × 1440 / 390 (measured) | Every bar 56 px; Close 44 px at the right edge; first content 40 px below the bar on wide screens and 24 px on phones (embedded Credentials, Music and FAQ pages included) |
| Bar stays in view and focus | Scrolling each popup keeps the bar at the top; focus starts on Close; Escape and Close still close every popup |
| Creative experiences, 12 scenarios × 2 widths | 24/24 pass before and after. Open-state screenshots change only in the bar and by the content shift beneath it; the spatial dialog and the video cinema are identical |
| Page captures, group 3 commit vs group 4, 1440 / 768 / 390 | Changes where controls changed. Page heights: Interactive −312 to −736 px and Video and Music −1,067 to −1,266 px on phones (record actions on a 32 px line instead of loose padding); Publications +16 to +19 px (buttons at 44 px); Certifications +11 to +22 px (48 px filter fields); others within ±9 px |
| Controls audit (`ctl.py` logic in the log scripts) | 0 standalone links under 24 px and 0 controls under 44 px at 1440 and 390, protected experiences excluded |
| Shell test, navigation test, validators, 33 unit tests, book library, shelf layout, collection UX, music wall, video archive tests | Pass. The publication catalogue validator reads the action links by attribute order; the new classes are written after `href` so it keeps passing |

## Group 5 — collection grids and artwork

Decisions: D16 option B (square matte), D18. Joe, 18 Dec: records without artwork get a typographic plate. Correction requested 18 Dec: slightly less matte padding on Interactive Projects; numbers, titles, metadata, descriptions and action rows aligned.

### What changed

| Item | Detail |
| --- | --- |
| Square matte (D16) | `design-system/modules/interactive.css`. The 28 artworks sit whole (object-fit: contain, original proportions) in a dark square; matte padding 10–14 px (the approved proposal used 18 px). The competing natural-proportion override in `spatial-modules.css` and the card border rules in `gallery.css` are deleted. Homepage square thumbnails untouched |
| Typographic plate | The 39 records without artwork open with a dark square carrying the category (mono, muted) and the project name (Inter 750), with the yellow top rule. Decorative (`aria-hidden`); the record text and the “Explore project” opener are unchanged. On phones (one column, nothing to align) the plate steps aside and the card keeps the yellow top rule, so the plate does not repeat the title or add 14,000 px of scrolling |
| Row alignment | Each record spans six subgrid rows (art/plate, number, title and metadata, description, actions, Explore), so every row of the grid shares the same lines whatever the title length |
| YouTube IDs (D18) | Hidden on the Video and Music records (`video-id`); the ID stays in the data, the search index and the links. The music popup reads the category line, which is unchanged |

### Verification

| Check | Result |
| --- | --- |
| Interactive grid at 1440 / 768 / 390 | Records in a row have equal heights and shared lines (measured: row heights 883/735/807… at 1440; pairs at 768). Page height +5,843 px at 1440 (rows that had no artwork now have the square), +2,427 px at 390 |
| Video and Music | −1,457 to −1,674 px (one line less per record) |
| Spatial dialog, video cinema, music popup | Experience test passes; open-state screenshots identical |
| Validators, unit tests, video archive and collection UX tests | Pass. The music-wall test compares article markup with the last commit, so it is run again after this commit |

## Group 6 — optical alignment, spacing, responsive behaviour, motion

### What changed

| Item | Detail |
| --- | --- |
| One page edge | Collection pages used `clamp(18px, 3.4vw, 58px)` (49 px at 1440, 18 px on phones) while the header used the gutter (50 / 27 / 20 px). All collection columns, the homepage and inline page variables now use `--oj-gutter`; the header and footer use it at tablet width too (they had a fixed 20 px at 768, 7 px off the content) |
| Double insets removed | Training (whole page at 100 px), Certifications (section index at 100 px), and the Video and Music hero text (38 px on phones) each added a second gutter inside an already padded column. Each now starts on the header logo's edge. The page hero takes `--page-hero-inset: 0px` when it sits inside a padded column |
| Collection notes spacing | The notes' own rule closes a collection: the last divider of the list above it is removed on Video, Music, Training and Publications (it used to draw two rules 40 px apart; Publications also had 104 px of space). Notes always sit 40 px below the last item |
| Phone spacing | Homepage client list rows 72 → 56 px on phones (−226 px of scrolling). Collection cards checked at 390 px: no other padding was excessive; the module strips' compositions are untouched |
| Interface motion | `--oj-dur-fast` (160 ms: colour, border) and `--oj-dur-base` (260 ms with `--oj-ease-out`: underline sweeps, disclosure icon) on buttons, record actions, popup bar controls, header and the notes icon. Both drop to 0 ms for people who ask for reduced motion, on every page. Strips, stages, 3D and galleries keep their own timings |

Not changed, reported: the Animation page uses its own gutter (`clamp(20px, 4vw, 72px)`, 58 px at 1440) for its title, archive and the stage frame. Aligning it would widen the stage by 14 px, so it is left as is until Joe decides. itch.io keeps its frozen reading column (D15).

### Verification

| Check | Result |
| --- | --- |
| Before/after, 12 pages × 1440 / 768 / 390 | Changes are the edge alignment, the removed duplicate rules, the client rows and the motion. Page heights: Home −226 px on phones; Publications −65 px; Video +300 px and Music +48 px on phones (the column is 4 px narrower so some titles wrap); others within ±40 px |
| Experiences, 24 scenarios | 24/24 pass. 20 open states identical. Music wall and video cinema differ only by the page column (2 px each side); their composition and behaviour are unchanged |
| Reduced motion | Interface transitions are 0 s with `prefers-reduced-motion: reduce` |
| Music wall, video archive layout, collection UX tests; validators; unit tests | Pass |

## Correction pass, 18 Dec (Joe's review: no redesign)

Joe asked to restore the original creative layout and rhythm of every module, keeping the architecture and the genuine defect fixes.

| Item | Detail |
| --- | --- |
| Motion and Clients | Clients is back on its original ink-800; Animation keeps slate. The gutter rule added for D5a is removed (D5a superseded) |
| Homepage strip labels | 20 sizes that group 3 raised from 10 px to 11–12 px are back to 10 px. Labels that were 8–9 px on phones keep 11–12 px (defect CD-06) |
| Group 6 reverted | Page-edge alignment (collection columns, Training, Certifications index, Video/Music hero, header and footer at tablet width), phone client rows (back to 72 px) and the new interface transitions are all back to their earlier values. Kept: “Background, credits & sources” closes each collection with one rule |
| Module action links | One rule in `modules/home.css` for the six homepage links (“View all …”, “Open training gallery”, “Open music collection”): Inter 600 14 px, 12 px gap to the arrow, 44 px target, 1 px rule, right-aligned at the module foot; each keeps its module colours. Gallery, Animation and Music arrows now use the same `aria-hidden` span as the others |

Verified: desktop module heights match the original baseline (±3 px; Music +11 px from its 44 px link target). Phones +164 px in total, mostly the 8 px Interactive labels now readable. Thumbnails and titles align within every row as in the baseline. All six links navigate or open and close their popups at 1440 and 390 px with no script errors. Experiences 24/24, identical to the group 5 state. Validators and unit tests pass.

## Interactive Projects thumbnails, 18 Dec (Joe)

| Item | Detail |
| --- | --- |
| Square thumbnails | 28 dedicated 1:1 WebP thumbnails in `assets/interactive-thumbs/` (512 px, plus 1024 px where the source allows; 2.1 MB in all), composed per project from the original artwork: square sources resized; centred subjects cropped (RoboWebSim, Visual Framework on its headline, Diorama, Pathway, Hand Drone); artwork with full-width titles fitted to the width with its own background extended (no matte, no distortion); Zip It cropped to its card interior on its white ground. Ascension and Quantum Entanglement have small sources, so only 512 px. Generator: `scripts/design_system/make_interactive_thumbs.py` |
| Grid | Thumbnails edge to edge in the square on desktop and phones (`srcset` 512/1024). The 39 typographic plates are removed: records without artwork are compact text-only cards with the original yellow top rule; in mixed rows their box starts level with the foot of the neighbouring thumbnails, so numbers and titles align (measured spread 0 px at 1440/1024/768/390) |
| Popup | The project popup shows the original artwork (`data-full`, one line in `spatial-modules.js`); originals unchanged |

Page height at 1440: 20,250 → 16,311 px. Scrolling on an emulated Pixel 7 (throttled): 0 blank thumbnails in either direction.

## Interactive Projects curation and RoboWebSim identity, 18 Dec (Joe)

- 29 projects shown (renumbered 01–29). 38 records hidden from the grid and from the homepage popup collection (`visible_in_collection: false` in `projects.json`): five weak or risky public entries (Mario Merge, Sorting Balls 3D duplicate, Cybertruck Madness '98, Tic Tac Toe Reimagined, Coloring Book for Kids) and 33 code-only prototypes without artwork or demo. 37 of them are listed in a collapsed “Development archive” below the grid (name, category, link); Mario Merge is left out (fan work on third-party IP). The page's JSON-LD is unchanged.
- RoboWebSim: original logo (`assets/brand/robowebsim/`: mark, logo on light and dark, SVG + PNG) and a new square thumbnail built from it (source `scripts/design_system/robowebsim-thumbnail.html`); the popup keeps the original screenshot.
