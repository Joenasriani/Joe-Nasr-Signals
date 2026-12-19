# ONEJOE design system

Source of truth for how the Signals website is styled (decision D14). People and AI agents working on the site follow this file; `scripts/validate_design_system.py` enforces it in CI.

The aim is a coherent system with creative individuality, not a template: modules keep their own surfaces, compositions and motion, built from shared tokens and components.

## Structure

```
design-system/tokens.css                      served: every raw design value; declares the layer order for all pages
docs/design-system/exceptions.json            not served: documented, narrowly scoped exceptions to the validation rules
docs/design-system/enforcement-baseline.json  not served: ratchet counts of remaining legacy debt (may only fall)
```

Layer order, declared once in `tokens.css` and loaded first on every page:

```
@layer legacy, tokens, base, layout, components, modules, pages, artwork;
```

Files in use:

```
design-system/tokens.css                    tokens and layer order (first on every page)
design-system/components/site-header.css   shared header (all 12 pages)
design-system/components/site-header.js    compact menu and scroll progress
design-system/components/site-footer.css   collection footer and website index
design-system/components/icon.css          directional icons shipped in the markup
design-system/components/page-hero.css     dark title band of the collection pages (class oj-page-hero)
design-system/components/section-index.css section navigation under a collection hero
design-system/components/collection-notes.css  “Background, credits & sources” disclosure
design-system/components/popup-bar.css     popup bar and Close (class oj-popup-bar)
design-system/components/button.css        primary and secondary buttons (oj-btn--primary / --secondary; oj-on-dark)
design-system/components/record-actions.css  text-arrow record actions
design-system/components/filter-bar.css    collection filter fields and labels
design-system/modules/home.css             homepage module surfaces and transitions
design-system/modules/interactive.css      Interactive Projects grid: square matte, typographic plate, row alignment
design-system/modules/animation.css        Animation & CGI page rules
```

Planned as groups migrate: `base.css`, `layout.css`, more `components/`, `modules/`, `pages/`, `artwork/`, each wrapped in its layer.

### The legacy layer

Every stylesheet written before the system is wrapped, unchanged and in its original order, in `@layer legacy` — the lowest layer. Inside one layer the rules keep exactly the precedence they had, so wrapping changed nothing (verified at nine widths). Because every system layer sits above `legacy`, a component takes over a property as soon as it declares it. As each component migrates, the legacy rules it replaces are deleted with `scripts/design_system/remove_rules.py`. Nothing is ever fixed by adding a new override file.

### Shared shell markup

The header is byte-identical on all 12 pages; copy it from any page. The collection footer is:

```
<footer class="signals-collection-footer"><div class="signals-footer-inner">
  <p class="signals-footer-credit">PAGE CREDIT</p>
  <div class="signals-footer-links">[page links]<a class="signals-bottom-return" href="/#SECTION">[← icon] Back to Signals</a></div>
</div></footer>
<nav class="nw-footer-index" aria-label="Website index">…</nav>
```

placed after `</main>`. Arrows are static `<svg class="nw-icon">` icons, not text characters. On a page that ends on a dark field, add `data-surface="dark"` to the footer. Separators inside the credit are written `&nbsp;· ` so a dot never starts a line. A footer may sit inside a reading column (FAQ); it then takes the column edges, and the index still goes after `</main>`. The homepage keeps its own footer composition (decision D1) and shares the index.

## Tokens

| Group | Tokens |
| --- | --- |
| Colour (system) | `--oj-accent`, `--oj-accent-hover`, `--oj-accent-deep`, `--oj-ink-800`, `--oj-ink-900`, `--oj-slate`, `--oj-paper`, `--oj-paper-warm`, `--oj-text-light`, `--oj-muted-light`, `--oj-muted-dark`, `--oj-line-dark`, `--oj-line-dark-strong`, `--oj-line-light` |
| Surfaces | Light: paper (default), paper-warm (reading). Dark: ink-800 (dark modules, header, hero bands), slate (Animation and Clients feature field), ink-900 (popups, homepage footer). Slate never meets ink-800 |
| Colour (transitional) | `--oj-legacy-<hex>` — values still rendered today; approved decisions remap or retire them (D4, D5, D15). Never use in new code. |
| Type | `--oj-font-sans` (Inter, everything), `--oj-font-display` (Anton, hero signature), `--oj-font-mono` (JetBrains Mono, self-hosted: metadata, indexes, counts, credits); floors `--oj-text-meta` 11 px (uppercase or numeric) and `--oj-text-small` 12 px (mixed case) |
| Layout | `--oj-gutter` (the one page edge: header, columns, footer), `--oj-section-y`, `--oj-max`, `--oj-popup-gap` (popup bar to first content: 24–40 px) |
| Motion | `--oj-ease-out`, `--oj-dur-fast` (160 ms), `--oj-dur-base` (260 ms); both 0 ms under reduced motion. Interface only: creative experiences keep their own timings |

Legacy custom properties (`--nw-yellow`, `--acid`, `--signal`, `--ink`, `--paper`, `--ca-*`, `--oj-yellow` …) now point at these tokens; they are removed as their modules migrate.

## Rules (validated)

| Rule | Meaning | Mode now |
| --- | --- | --- |
| colour-literal | Colours come from tokens; raw values only in `tokens.css` or an artwork exception | Ratchet |
| legacy-token | No new use of `--oj-legacy-*` | Ratchet |
| font-literal | Fonts through `--oj-font-*` | Ratchet |
| important | No `!important` (exceptions: reduced motion, `[hidden]`) | Ratchet |
| inline-style | No `<style>` blocks in pages; `style=""` only for data variables (`--h`, `--d`, `--pub-angle` …) | Ratchet |
| ease-literal | Easing through tokens | Ratchet |
| breakpoint | Target set 600 / 980 / 1280 px — a target, not a rigid constraint (D9) | Report only |
| correction-layer | No stylesheet that exists to patch another (names like refinement, fix, patch, override, consistency). Three existing files are grandfathered until Phase 4 removes them | Always fails for new files |
| unlayered-system | Every stylesheet inside `design-system/` wraps its rules in a layer | Always fails |

Ratchet means CI fails when any count rises for any file. After a migration step lowers counts, run `python scripts/validate_design_system.py --update-baseline`; it refuses to raise a count.

## Exceptions

Each exception in `docs/design-system/exceptions.json` covers one rule, one file (or `*` for technical rules) and a selector or at-rule pattern, with a reason, a category (`artwork`, `interactive-experience`, `third-party`, `technical`) and a review date. Exceptions are for values that are legitimately permanent (illustration colours, spatial experiences, reduced-motion overrides). Temporary debt belongs in the ratchet baseline, never in an exception.

## Creative experiences

Three.js scenes, homepage module strips, popup pages and their media, the bookshelf and book opening, the music wall, the training photography, ventures presentations, games, simulations, AR/VR, gesture controls, the hero artwork, signature animations and footer typography are protected. Design-system work changes the interface around them, never the experiences. Values inside an experience stay in the experience's own file (with an `interactive-experience` or `artwork` exception), not in shared tokens, so a system change cannot reach them. Every change to shared code is followed by `scripts/design_system/test_experiences.py` on the trees before and after; the open-state screenshots must match unless the change was approved for that experience's surrounding interface.

## Working on the site

1. Use tokens and existing components; add a token before adding a value.
2. Put new styles in the file that owns the element — never in a new “fix” file.
3. Before and after any change, capture and compare against the baseline on the `design-baseline` branch (add `--hide-shell` to both captures to compare page content alone):
   `python scripts/capture_design_baseline.py /tmp/candidate --widths 1440,768,390,360,600,680,1024,1280,1920`
   `python scripts/compare_design_baseline.py PATH/TO/design-baseline/2026-12-17-v2 /tmp/candidate`
4. Text sizes: nothing visible below the floors; `python scripts/design_system/text_floors.py --base URL` audits every page (and `--apply` raises a size inside its owning rule).
5. A difference is investigated, not masked: find the rule that changed the result and correct it at its source. `scripts/design_system/who_sets.py URL SELECTOR props` lists the competing rules; `scripts/design_system/remove_decls.py` deletes the legacy declarations a component takes over.
6. Run the functional tests: `python scripts/design_system/test_shell_browser.py`, `python scripts/test_navigation_browser.py` and `python scripts/design_system/test_experiences.py OUT --base URL` (before and after).
7. Visual changes ship only as approved decisions (see the decision register in `docs/design-system/`).
