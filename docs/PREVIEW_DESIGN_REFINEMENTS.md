# Newwebsite visual refinements

Scope: preview branch only. Music gallery, project identity, catalogue order and production remain unchanged.

## Changes

- Restore Animation section gutters on desktop, tablet and mobile.
- Keep Training dialog Close fixed in the viewport during scrolling.
- Use the existing certificate preview in the Credentials map node.
- Give publication covers and captions separate horizontal space while preserving their spatial composition.
- Standardize three non-music archive links to 44px minimum height and a thin yellow underline. Replace the affected navigation arrows with SVG.
- Correct RoboWebSim image descriptions to identify the existing landing-page capture. Frame out the captured scrollbar; simulator replacement imagery remains deferred because the review browser did not render its 3D scene.
- Present the existing 67 Interactive Projects as responsive cards: three columns on desktop, two on tablet, one on phones. Reuse 28 existing images with contain framing; preserve truthful text cards for entries without artwork. Preserve descriptions, ordering, status labels, source links, filters, no-results feedback and reset.

## Verification

- Local Chromium at 1440, 768, 390 and 360px: no document overflow, expected card counts, search, intersecting category filter, empty state, reset, each discipline, Animation gutters, Credentials image and Training close at the end of the dialog.
- Six homepage consolidation tests and eight site-integrity tests pass. Site validator: 12 pages, 8 canonical routes, 264 targets.
- Existing collection artwork checks pass at all four widths: 28 images decoded, 67 unique records, 24 restored details, and three existing unavailable-demo fallbacks preserved.
- Music section DOM remains identical to the reviewed branch baseline; music CSS, JS and archive files are not modified by this change.
- Browser emulation does not establish physical-device or WebGL gameplay verification.


## Completion pass – 2026-12-15

Preview-only Publications reading room (three existing covers, eight unchanged records), Tools & Technologies (seven groups, 64 original entries, live search and orbital graphic), and six-destination Signals map with responsive cards and restrained line motion. Reduced-motion styles disable the decorative animation. Music markup and files remain unchanged from 326ef401.

Legacy validators now understand the consolidated homepage. Training preserves all 25 canonical audiences and separately checks nine existing context entries; identity.json is unchanged. Mutation tests reject missing audiences, label changes, and disagreement between the page and dialog. Both affected CI jobs install the existing BeautifulSoup dependency.

Validation: 28 unit tests; seven homepage consolidation tests; public graph, Signals, archive and training validators; site integrity (12 pages, eight canonical routes, 268 internal targets); JS syntax and whitespace. Browser checks at 1440, 768, 390 and 360 pixels cover grids, overflow, images, search/reset/empty state, six navigation links and reduced motion. Original publication text, tool inventory, JSON-LD and Music sections compared unchanged. Local emulation is not a physical-device or WebGL playback test.

## Strip consistency – 2026-12-16

Authorized correction on design/spatial-modules only. Shared Inter section heading scale and yellow category labels, matched heading/description columns and section spacing, uniform caption arrow geometry outside the approved Music gallery. Animation now has an even screening grid on slate, one column on narrow mobile. Publications uses a warm reading surface between dark Interactive and unchanged Music. Books start at the left inset, show more covers on desktop, and retain hinge/open/return interaction; navigation targets the leading edge with sufficient trailing space for the sixth book. About title and body share one pale surface and gutter. Venture banner art and equal yellow borders preserved; venture introduction aligned to the common grid. Campaign/Animation footer divider removals retained. No identity, catalogue, music or production changes.
