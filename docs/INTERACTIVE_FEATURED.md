# Featured Interactive Experiences – newwebsite

Selection explicitly chosen by Joe on 2026-12-11: RoboWebSim, Ascension, Spatial Tetris XR (the user's “spatial testing”), Brick XR Builder (the user's “bricks”). This supersedes an earlier proposed DIORAMA selection for this specific homepage strip, without removing DIORAMA from the full archive.

## Placement and palette
Immediately after the light Ventures strip, before the retained editorial index. Dark charcoal #151E25, light #E4EAF0 and yellow #FFD21F. Title “Ideas you can interact with.” Four responsive visual cards (4/2/1 columns) and a link to the complete existing interactive archive. No changes to the 67-project archive.

## Navigation and popups
Cards open the matching native full-page modal, expanding from the card, returning focus and scroll position when closed. Direct click fallback is the actual experience URL. Four matching detail views provide context, abilities, supported project contribution labels and two links – Launch experience, plus existing itch.io project/release page. XR game launch occurs in a separate tab, not an embedded iframe. Two existing modules (Ventures and Certifications) remain separate.

## Verified sources and media
RoboWebSim from its public browser simulator and the established /interactive-projects/ catalogue. Ascension, Spatial Tetris XR, Brick XR from their creator-published itch.io pages and public browser implementations. Exact image provenance, original image URLs, and full link inventory: assets/interactive-featured/manifest.json. RoboWebSim image is a browser screenshot; other images are published project covers framed for portfolio presentation, not gameplay capture. No synthetic scenes or generated graphics. The XR runtime requires supported hardware/browser permissions. Brick XR's immersive mode is beta. Ascension is a published browser game, but independent end-to-end gameplay was not verified in this task.

## Files
index.html, interactive-featured.css, interactive-featured.js, assets/interactive-featured/*.jpg, assets/interactive-featured/manifest.json, docs/INTERACTIVE_FEATURED.md.

## Governance
Work solely on newwebsite preview. No production merge, identity schema alteration, Arabic branch change, training photo selection or credential archive changes. After commit/deploy/browser tests, log measured results and unresolved limitations in the living register and versioned Drive handoff.

## Thumbnail correction (2026-12-11)
Joe rejected visible side margins/letterboxing in the compact homepage card images. Cards must be full-bleed inside their thumbnail frames, with no side padding. Added three dedicated 720 × 480 cropped JPEG thumbnail derivatives from original published itch.io cover artwork; kept the existing RoboWebSim website screenshot. Index images use object-fit:cover, and wrappers have no internal padding/border. Each card and its thumbnail remain the same footprint; detail-popup images are unchanged. These are faithful crops, not synthetic or recreated scenes. Full-bleed cropping can cut the peripheral edges of original cover artwork on narrow screens. No other modules, routes, records or deployments were changed by this scoped code edit.
