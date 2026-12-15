# Music & Composition – Curated four-entry homepage to full original archive

**User rule (repeated 15 December 2026):** Exactly four entries in the homepage index. On click, a full-page popup reveals the remaining music catalogue. Do not create a separate new showcase page or show all 82 on the homepage.

## Design
Dark #151E25 following light Publications; Inter typography and controlled yellow #FFD21F. Four original source-footage frames in asymmetrical arrangement, restrained abstract sound-spectrum linework, muted still photography and editorial titles. No generative media. Headline “Where sound takes shape.” Distinguishes two documented original guitar compositions (The Madman and the King, Adjust) from two source-verified cover performances (Victory / Two Steps from Hell, Painted on My Heart / The Cult). A semantic 'Explore full music collection' fallback opens the same popup on intentional click.

## Interaction and source integrity
Homepage four native links carry `data-music-open` and open `<dialog id="music-gallery">`. The dialog hosts a same-origin `/music/?view=popup&video=<videoId>` iframe, which reuses the **existing 82-entry** `/music/` archive. The original full archive data, profile lists, streaming links and standalone page remain intact. Popup mode suppresses redundant standalone header, streaming/profile directories and featured banner while foregrounding a performance-specific selected hero and the existing searchable video index. Each archive entry retains its original YouTube link and receives a separate accessible Select control *only in popup view*. Selected video can play through a user-initiated embedded player, or open on its original page; iframe removed upon outer Close to stop media. Escape within player closes only playback; outer Close remains available. Scroll/focus restoration on close, reduced-motion bypass.

No web audio simulation, no copying copyrighted performances into application asset playback. The stills are authentic frames captured from user-published YouTube videos, no synthetic album artwork. Metadata and source provenance recorded in `assets/music-featured/manifest.json`. Website body/query presentation does not invent canonical accounts or treat the covers as Joe's original compositions.

## Boundaries
Development on `newwebsite` only, no changes to main, production, protected identity schema, Arabic branch or other categories. Keep existing /music/ route and original links. For popup mode, noindex meta set dynamically for ?view=popup; production SEO/structured identity metadata remains unchanged. The 82-video collection is NOT duplicated as a second generated catalogue.

## Verification required
1. Four index entries and no more; all frames load with correct texts.
2. Four separate openers select their own original archive item, full 82 visible in popup, normal /music/ standalone unchanged.
3. Native dialog Close/Escape, focus/scroll and autoplay prevention; select original piece, cover and non-featured archive piece.
4. Mobile 360/390, tablet 768, desktop 1363, no horizontal overflow and acceptable typography.
5. Exact remote SHA/READY preview vs source-backed browser vs protected authenticated preview distinctly documented.
