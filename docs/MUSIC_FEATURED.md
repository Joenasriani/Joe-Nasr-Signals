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

## Music poster-wall interaction refinement – 15 December 2026

Joe provided and directed comparison with the original `1000579129.mp4` reference video (13.48 seconds, 1600×1200, 25fps). Inspected actual video frames: a dark cylindrical arrangement of many miniature poster artworks; the field pans horizontally, each poster bends toward the viewer, and one expands into a dominant centered view. The original video is a visual benchmark only. **Do not embed it, copy its posters, or claim it is Joe's work.**

The 4 homepage entries remain EXACTLY four, opening the same native `#music-gallery` full-screen popup. Only `/music/?view=popup` gains the scrolling curved wall. JS derives all poster entries at runtime from the 82 original `#video-list .video-card` DOM records, without a separate catalogue. Posters use images from the related original YouTube URLs; the four selected pieces use previously recorded authentic stills. CSS perspective creates an approximate cylindrical wall and a dark selected-view transition. Clicking a poster performs an explicit user-initiated YouTube iframe embed in the wall's focus viewer. Closing the viewer or pressing Escape unloads the iframe and returns to that tile; the existing selected-performance panel, 82-item searchable archive and original source links remain available below. Reduced-motion is supported; no autoplay on popup entry, continuous audio or synthesized music. The exact effect and accessibility must be verified in source-backed browser, and final styling on protected Vercel preview requires signed-in user review.

## Embedded playback evidence and fallback – 15 December 2026

The reference-style poster wall successfully renders all 82 source records and user selection creates an embedded player inside the focus view. However, the tested Adjust iframe visually displayed YouTube's *“Playback on other websites has been disabled by the video owner”* notice. Separate direct embed-page tests returned YouTube error 153 for all four featured IDs under the isolated testing origin, so their actual third-party embedding eligibility is not established by those tests. Embedded player DOM presence is not evidence of successful streaming. Added original-source YouTube links in the focus header and beneath the video for a clear fallback. If the owner wishes to enable playback on external sites, this requires review of each video’s Embed permission in YouTube Studio; do not claim this has been modified. No changes to original video privacy, permissions, media bytes or other site sections.

## Reference fidelity correction – 15 December 2026

The original v1.1 wall was an inadequate approximation: a flat scrolling grid with per-tile yaw, portrait cropping of landscape source images, and an unrelated overlay scale. Joe explicitly challenged the mismatch against the authorized video. Reinspection at 0–11 seconds confirmed coherent cylindrical curvature, horizontal and vertical drag, and a source image expanding into a centered focus view. The earlier implementation description above is retained as history, not current acceptance.

v1.2 introduces `music/wall-motion.js`: one camera/perspective, cylindrical position and tangent rotation for each card, circular traversal of unique source records, pointer momentum, desktop vertical pan, touch gesture intent, arrow/keyboard controls, and paused rendering while idle, offscreen, or viewing a performance. Each original 16:9 thumbnail is contained in its poster with the existing title below; no generative image or synthetic music artwork. The selected source image visibly travels from its card into the 16:9 player and returns to that card when closed. Playback starts only on selection; close removes the iframe immediately. Reduced motion bypasses the travel animation and inertia.

Scope remains popup-only. The four homepage entries, homepage hero, other approved modules, all 82 original archive records/links, standalone archive presentation and identity metadata are preserved. Source-backed browser checks are separate from Vercel READY status, authenticated preview review, and successful third-party streaming. Existing YouTube embedding limitations still apply. Visual acceptance remains Joe's review of the new preview.
