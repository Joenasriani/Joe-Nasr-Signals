# Hero-style image banners – newwebsite only

15 December 2026, Asia/Beirut. Current direction: two full-width illustrated photographic banners using the original yellow-scribbled-jacket hero as the visual master. Preview only; no merge to main.

## Correction of the first pass

The user rejected the v2.5 implementation's raw monochrome training photos and partial-width portrait treatment. Matching the hero palette alone did not fulfil the request. That pass is superseded by the full-width artwork below. Its commit remains historical evidence.

## Initial artwork and composition – historical v2.6 direction

- Creative practice, between Credentials and Ventures: Joe seated at a laptop on the right; atmospheric negative space and caption on the left.
- About, after Music: Joe seated on a rocky ledge on the left; About title on the right. The original biography, professional history, links and legacy anchors continue below the artwork.
- Both scenes use a natural photographic face, black jacket with bold yellow hand-drawn outlines/hatching, charcoal storm clouds, layered mountain scenery and restrained golden light, matching the original hero's treatment.
- These are imaginative generated artworks, not documentary photographs. Original hero `/assets/newwebsite-hero(1).webp` was the visual/identity master; S24 training photograph was additional identity/pose reference. The original hero, training image binaries and gallery remain unchanged. The earlier training-photo no-scribble rule continues to apply to the training collection; the user explicitly requested this style for the new banners.
- Generated via image_gen. PNG masters remain in the generation output and are returned as generated images. Web assets are format conversions to WebP without resizing: 2172 × 724 px, roughly 180–187 KB each.
- `/assets/portrait-banners/onejoe-working-yellow-jacket.webp`
- `/assets/portrait-banners/onejoe-reflective-yellow-jacket.webp`

## About silhouette correction – current direction, 15 December 2026

Joe rejected the seated About portrait as a posed image without meaning and requested his silhouette doing something meaningful. Only that banner is replaced. The original hero and the separate working-at-laptop banner remain unchanged.

Current About asset: `/assets/portrait-banners/onejoe-creating-silhouette.webp`, 2172 × 724 px. A dark back/side silhouette with tied-back hair actively draws a yellow line into a coherent spatial structure. The action represents turning a sketch into an experience. It is a conceptual generated illustration, not documentation of an actual event. The figure, drawing hand and main structure occupy the left side so the mobile crop retains the complete action; dark negative space at right remains available for the About heading. The previous seated image remains in source history/assets but is no longer rendered.

Generated from the established hero and earlier About artwork as palette/style references. Format conversion only to WebP; no source hero or original photograph was altered. HTML change is limited to the About image source and descriptive alt text. About copy, links, headings, layout and motion are preserved.

## Layout and motion

The artwork fills the viewport width, without side panels or contained portrait cards. Desktop uses the 3:1 composition; mobile uses a 4:3 subject-focused frame, right-aligned for the working scene and left-aligned for the silhouette scene, with captions below the image. Headings use the hero's Anton family. The whole artwork moves together at most 8 px on desktop with a fine pointer. Text stays still. Mobile, coarse pointers, reduced motion, hidden documents and unsupported IntersectionObserver use static presentation. Original About text is unchanged.

## Verification

`python scripts/test_homepage_consolidation.py` checks content/link/metadata preservation from the prior consolidation.

`CHROMIUM_EXECUTABLE=/path/to/chromium python scripts/test_portrait_interludes.py` runs local browser checks at 1440, 1550, 768, 390 and 360 px: loaded artwork, full viewport width, overflow, disclosure/keyboard/deep links, dynamic reduced motion and parallax. Set SCREENSHOT_DIR to an existing directory for screenshots. Requires Python Playwright.

The protected Vercel deployment and local browser validation are separate stages. Source-backed tests do not establish authenticated live preview rendering.
