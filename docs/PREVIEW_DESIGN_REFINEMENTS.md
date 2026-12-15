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
