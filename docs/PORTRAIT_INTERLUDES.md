# Hero-style image banners – newwebsite only

15 December 2026, Asia/Beirut. Current direction: two full-width illustrated photographic banners using the original yellow-scribbled-jacket hero as the visual master. Preview only; no merge to main.

## Correction of the first pass

The user rejected the v2.5 implementation's raw monochrome training photos and partial-width portrait treatment. Matching the hero palette alone did not fulfil the request. That pass is superseded by the full-width artwork below. Its commit remains historical evidence.

## Artwork and composition

- Creative practice, between Credentials and Ventures: Joe seated at a laptop on the right; atmospheric negative space and caption on the left.
- About, after Music: Joe seated on a rocky ledge on the left; About title on the right. The original biography, professional history, links and legacy anchors continue below the artwork.
- Both scenes use a natural photographic face, black jacket with bold yellow hand-drawn outlines/hatching, charcoal storm clouds, layered mountain scenery and restrained golden light, matching the original hero's treatment.
- These are imaginative generated artworks, not documentary photographs. Original hero `/assets/newwebsite-hero(1).webp` was the visual/identity master; S24 training photograph was additional identity/pose reference. The original hero, training image binaries and gallery remain unchanged. The earlier training-photo no-scribble rule continues to apply to the training collection; the user explicitly requested this style for the new banners.
- Generated via image_gen. PNG masters remain in the generation output and are returned as generated images. Web assets are format conversions to WebP without resizing: 2172 × 724 px, roughly 180–187 KB each.
- `/assets/portrait-banners/onejoe-working-yellow-jacket.webp`
- `/assets/portrait-banners/onejoe-reflective-yellow-jacket.webp`

## Layout and motion

The artwork fills the viewport width, without side panels or contained portrait cards. Desktop uses the 3:1 composition; mobile uses a 4:3 subject-focused frame, right-aligned for the working scene and left-aligned for the reflective scene, with captions below the image. Headings use the hero's Anton family. The whole artwork moves together at most 8 px on desktop with a fine pointer. Text stays still. Mobile, coarse pointers, reduced motion, hidden documents and unsupported IntersectionObserver use static presentation. Original About text is unchanged.

## Verification

`python scripts/test_homepage_consolidation.py` checks content/link/metadata preservation from the prior consolidation.

`CHROMIUM_EXECUTABLE=/path/to/chromium python scripts/test_portrait_interludes.py` runs local browser checks at 1440, 1550, 768, 390 and 360 px: loaded artwork, full viewport width, overflow, disclosure/keyboard/deep links, dynamic reduced motion and parallax. Set SCREENSHOT_DIR to an existing directory for screenshots. Requires Python Playwright.

The protected Vercel deployment and local browser validation are separate stages. Source-backed tests do not establish authenticated live preview rendering.
