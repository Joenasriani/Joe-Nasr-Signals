# Hero-style image banners – newwebsite only

15 December 2026, Asia/Beirut. Current direction: one full-width silhouette banner after Ventures, with “IDEAS / IN PROGRESS.” in the original hero's Anton typeface. About keeps its heading and biography without an image. The original yellow-scribbled-jacket hero remains unchanged. Preview only; no merge to main.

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

## About silhouette correction – v2.9 checkpoint, 15 December 2026

Joe rejected the seated About portrait as a posed image without meaning and requested his silhouette doing something meaningful. Only that banner is replaced. The original hero and the separate working-at-laptop banner remain unchanged.

Current About asset: `/assets/portrait-banners/onejoe-creating-silhouette.webp`, 2172 × 724 px. A dark back/side silhouette with tied-back hair actively draws a yellow line into a coherent spatial structure. The action represents turning a sketch into an experience. It is a conceptual generated illustration, not documentation of an actual event. The figure, drawing hand and main structure occupy the left side so the mobile crop retains the complete action; dark negative space at right remains available for the About heading. The previous seated image remains in source history/assets but is no longer rendered.

Generated from the established hero and earlier About artwork as palette/style references. Format conversion only to WebP; no source hero or original photograph was altered. HTML change is limited to the About image source and descriptive alt text. About copy, links, headings, layout and motion are preserved.

## Earlier layout and motion – v2.6 through v2.9

The artwork fills the viewport width, without side panels or contained portrait cards. Desktop uses the 3:1 composition; mobile uses a 4:3 subject-focused frame, right-aligned for the working scene and left-aligned for the silhouette scene, with captions below the image. Headings use the hero's Anton family. The whole artwork moves together at most 8 px on desktop with a fine pointer. Text stays still. Mobile, coarse pointers, reduced motion, hidden documents and unsupported IntersectionObserver use static presentation. Original About text is unchanged.

## Verification

`python scripts/test_homepage_consolidation.py` checks content/link/metadata preservation from the prior consolidation.

`CHROMIUM_EXECUTABLE=/path/to/chromium python scripts/test_portrait_interludes.py` runs local browser checks at 1440, 900, 768, 651, 650, 390 and 360 px: one loaded banner after Ventures, actual Anton font, title framing, full viewport width, overflow, text-only About, disclosure/keyboard/deep links, dynamic reduced motion and parallax. Set SCREENSHOT_DIR for screenshots. FONT_CACHE can point to a manifest of unchanged official font bytes when the isolated browser cannot reach the font CDN; this checks typography without claiming live CDN delivery. PORTRAIT_BASELINE_HTML enables exact preservation checks outside the two authorized sections. Requires Python Playwright and BeautifulSoup4.

The protected Vercel deployment and local browser validation are separate stages. Source-backed tests do not establish authenticated live preview rendering.

## Silhouette placement and hero-font title – current v2.10 direction, 15 December 2026

Joe approved using the silhouette with bold titling in the original hero font, then explicitly confirmed: replace the laptop banner before Ventures and remove the image from About. There is now exactly one creative-practice banner, immediately before `#ventures`, using the same silhouette asset from v2.9. Both older banner assets remain historical files but are unrendered. About retains its heading, biography, details, links and legacy anchors; it no longer participates in portrait parallax.

The editable overlay reads “IDEAS / IN PROGRESS.” in the original hero's Anton face at its native 400 weight, with white first line and yellow second line at .84em. The wording centers the unfinished creative process. Joe rejected the earlier unpublished “FROM IDEA / TO EXPERIENCE.” as too self-promotional; that wording was never committed or deployed. The words sit in the right negative space on desktop and upper-left sky on mobile. Mobile uses the left crop, preserving the silhouette and main structure. The small creative-practice label is desktop-only so the mobile title clears the figure. The title stays still while the existing image parallax runs on supported desktop; reduced motion remains static. No lettering is baked into the image.

The original hero, Ventures content, Music and all other approved modules remain unchanged. Tests should use the same actual Anton font when checking typographic fit, preserving the existing production font import. Final visual acceptance remains Joe's preview review.

Final scoped checks passed at all seven widths with actual Anton 400: one banner before Ventures, title/image bounds, unchanged About facts/links and exact markup outside the two authorized sections, parallax, reduced motion, disclosure/deep link/keyboard, and zero JavaScript errors. No new horizontal overflow. An existing `.nw-work-arrow` overflow remains OPEN in the unchanged work module: 651px viewport/666px document and 650px viewport/665px document, reproduced identically against v2.9. This banner task does not alter that module. Official font bytes were cached for isolated-browser typography checks; live font-CDN delivery is not established by those checks.


## Placement correction – 15 December 2026

Joe explicitly requested moving “IDEAS / IN PROGRESS.” after Ventures. The intact `#creative-practice` section now immediately follows `#ventures`, before the Interactive Experiences anchors/section. Earlier before-Ventures entries above are historical. Banner artwork, copy, framing, motion and original hero remain unchanged.

## Removal requested – 2026-12-16

Joe requested removing the entire Ideas in Progress image strip. Removed #creative-practice from design/spatial-modules; Ventures now leads directly into Interactive Experiences. Prior placement and styling entries above are historical. Artwork retained as an unused asset. No merge to newwebsite or main.
