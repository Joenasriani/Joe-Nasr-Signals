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

## Collection artwork completion (2026-12-15)

The continuation originally derived images only from the four featured detail views, leaving all 63 other records as title tiles. It now reads the presentation-only `collectionArtwork` map in `assets/interactive-featured/manifest.json` while project facts, IDs, order and source links continue to come from `interactive-projects/projects.json`. This does not create a second project catalogue.

Diorama and Pathway now display their actual creator-published itch.io covers in both the continuation and the opened detail. Twenty-three creator-published covers were retrieved from the exact `og:image` URLs of existing project listings and verified as decodable images. Twenty-two are delivered as WebP at up to 1280 pixels without cropping or enlargement; Diorama reuses its existing 1536×1219 original cover rather than enlarging the smaller metadata image. Original URLs, dimensions, hashes and HTTP observations remain in the manifest. The Mario Merge animated source uses its first-frame poster for reduced motion and predictable navigation. Existing featured media and the Visual Framework website screenshot are reused without changing their source bytes. Total illustrated coverage: 28 of 67 visible records; the remaining 39 retain explicit title cards because the reviewed repository trees, README files and available demo metadata did not establish suitable project artwork. Generic template banners, avatars, gameplay pieces and course-specific illustrations are excluded. Per-record observations are in `docs/INTERACTIVE_COLLECTION_SOURCE_REVIEW.json`; this is not a claim that artwork does not exist elsewhere.

Generated collection details include the authentic illustration when available, their existing description, a direct source/demo action, and the complete original source record. The three demo URLs returning HTTP 404 on 15 December 2026 (IntelliCourse Creator, ShopToPost and Personafolio) retain their recorded URLs and receive a dated availability note; their repository becomes the primary action. The same dated notes and repository-first links are present in the three archive rows; project facts, source URLs and all other archive rows remain unchanged. This does not repair or change the external projects. Four approved homepage selections and their full narratives remain untouched.

The preceding December 11 thumbnail policy is historical. Current homepage thumbnails use the preserved wide adaptations documented in manifest version 1.2; collection completion does not generate or replace those images.

## Compact original artwork – 2026-12-16

User rejected wide banners inside oversized square frames. Homepage cards now max 250px square, four columns on desktop and two on mobile. AR Tetris/Brick XR use original 1254px square artwork. Ascension uses original creator-published cover in a centered square window; its title and main architecture remain visible. RoboWebSim keeps authentic screenshot. Wide derivatives remain unused historical assets. Preview branch only.

2026-12-16: Joe requested replacing featured RoboWebSim with Diorama. First homepage card, popup, cover and launch links now use Diorama’s existing source record and original cover. Intro now describes four games. RoboWebSim remains in the complete project archive. Separate preview branch only.

2026-12-16 artwork-ratio correction: User rejected unfilled thumbnail frames, specifically Pathway in the continuation shelf. Illustrated continuation cards and full-archive artwork now follow their source image proportions instead of forcing non-square designs into square frames. No padding or letterboxing; square assets remain square. Replaced baked letterboxed selected-game assets in popup/archive with original cover delivery copies. Compact homepage cards retained. Removed only the two marked top rules above Campaigns and Animation footer links. Preview only.
