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
@layer tokens, base, layout, components, modules, pages, artwork;
```

Planned files as modules migrate (Phase 3): `base.css`, `layout.css`, `components/*.css`, `modules/*.css`, `pages/*.css`, `artwork/*.css`, each wrapped in its layer.

### Why legacy stylesheets stay unlayered for now

Unlayered CSS always beats layered CSS. Today's stylesheets are unlayered, so anything placed in a layer would lose to them and the page would change. A module therefore moves into its layer in one step: the competing legacy rules are removed and the layered rules take over, verified against the baseline. Nothing is copied into a new override file in the meantime. `docs/design-system/inventory/shell-dependencies.json` lists, per page, every source that styles the shared header and footer today.

## Tokens

| Group | Tokens |
| --- | --- |
| Colour (system) | `--oj-accent`, `--oj-accent-deep`, `--oj-ink-800`, `--oj-ink-900`, `--oj-slate`, `--oj-paper`, `--oj-paper-warm`, `--oj-text-light`, `--oj-muted-light`, `--oj-muted-dark`, `--oj-line-dark` |
| Colour (transitional) | `--oj-legacy-<hex>` — values still rendered today; approved decisions remap or retire them (D4, D5, D15). Never use in new code. |
| Type | `--oj-font-sans`, `--oj-font-display` (Anton, hero signature), `--oj-font-mono`, `--oj-font-serif-legacy`, `--oj-font-arial-legacy` |
| Layout | `--oj-gutter`, `--oj-section-y`, `--oj-max` |
| Motion | `--oj-ease-out` |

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

## Working on the site

1. Use tokens and existing components; add a token before adding a value.
2. Put new styles in the file that owns the element — never in a new “fix” file.
3. Before and after any change, capture and compare against the baseline on the `design-baseline` branch:
   `python scripts/capture_design_baseline.py /tmp/candidate --widths 1440,768,390,360,600,680,1024,1280,1920`
   `python scripts/compare_design_baseline.py PATH/TO/design-baseline/2026-12-17-v2 /tmp/candidate`
4. A difference is investigated, not masked: find the rule that changed the result and correct it at its source.
5. Visual changes ship only as approved decisions (see the decision register in `docs/design-system/`).
