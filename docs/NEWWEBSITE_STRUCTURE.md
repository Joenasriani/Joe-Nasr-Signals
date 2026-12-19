# Newwebsite structure

## Selected clients and collaborations

- `#client-bank` remains immediately after Selected Work, including its Animation / CGI selection, and before `#signal-map`.
- The module is a complete visible chapter. Its former six-name summary and disclosure are replaced with one editorial name grid, so each recorded name appears once within the module.
- Preserve the original two classifications and their order: **Creative & Brand Clients** (17 names) and **Media, Culture & Production Work** (14 names). The latter is not relabeled as direct brand clients.
- Use the approved cream, charcoal and yellow palette, Anton for the chapter title, and readable Inter text for names. No logos, new client claims, links, or client-specific hover actions are introduced.
- Names remain visible at every viewport size. The grid uses five, four, three or two columns without horizontal page scrolling.

## Protected anchors and neighboring sections

- Preserve `#client-bank` and `#nw-clients-title`; the group headings add `#nw-brand-clients-title` and `#nw-production-clients-title` for accessible labeling.
- Preserve the original hero, homepage featured selections, existing section order, and the silhouette strip immediately after Ventures. The client change does not rewrite those sections.
- The narrow Selected Work caption fix is limited to 601–860px: the text flex item may shrink and wrap, keeping its arrow inside the existing card. It does not hide overflow or alter artwork.

## Homepage and detail-view flow

The homepage is a curated introduction. Keep its approved four selections for campaigns, Animation / CGI, interactive projects, publications and music. Selecting one opens its detail or dedicated showcase. Immediately after selected content, visitors can browse the rest of that same collection and select another item in the same viewer, except Music, whose complete interactive gallery is the primary viewer. A link to the complete archive remains a secondary route.

| Collection | Source | Continuation inventory |
| --- | --- | --- |
| Brand films | `#nw-brand-archive-data`, with metadata from `video-campaigns/videos.json` | 78 curated campaign entries; the retained playlist projection has 59 entries |
| Animation / CGI | Existing source-backed showcase tile DOM, `animation-cgi/catalog.json` | 73 videos |
| Interactive projects | `interactive-projects/projects.json` | 67 visible records; RoboSim remains a related release under RoboWebSim |
| Publications | `publications/index.html` publication rows | 8 works; the bookstore is a separate destination |
| Music | Existing music catalogue DOM, `music/videos.json` | 82 videos |
| Ventures | Existing venture details | 4 ventures, with Apex Innovate first |
| Credentials | `certifications/archive-manifest.json` | 65 records |
| Training | `assets/training-monochrome/photos.json` | 38 photographs |

These numbers describe the source at this revision; the runtime shelves derive their counts and entries from the source collections. Do not create a second manually maintained catalogue or expand homepage selections to fill the archive.

## Shared interaction, distinct creative presentations

- `/collection-strip.js` and `/collection-strip.css` provide a shared continuation shelf, placed below the selected content. It includes original images or explicit typographic title tiles, titles, metadata, active-item marking, arrow and keyboard navigation, native touch scrolling, and search for long collections.
- Selecting a shelf item replaces the main detail. Videos stop before switching and require an explicit Play action; shelf tiles never become competing embedded players.
- Music popup: the interactive gallery and its integrated player, the six artist-profile streaming cards, and the searchable Music Video Index only. The index Preview action opens the same gallery player; no separate selected-performance stage or continuation shelf. The standalone archive retains its own source and profile sections.
- Retain each module's established presentation: the Music cylinder and image flight, publication book covers and opening motion, approved game art, training's spatial gallery, and credential documents/zoom.
- Preserve source artwork proportions using contain, including portrait books and documents. Missing imagery is not a reason to invent a cover, logo, screenshot or credential.
- Preserve source roles, attribution, status, limitations, editions and links. Additional records may use simpler source-derived details while the existing four featured narratives remain intact.
- Keep keyboard focus visible, return to the opener on close, maintain the underlying page position, release every scroll lock, and respect reduced-motion settings. Direct links and the original archives remain fallbacks if enhancement or source loading is unavailable.

## Protected visual and content decisions

- The original hero is the first section at `/#top`. Its image `/assets/newwebsite-hero(1).webp`, approved markup, headline and motion remain protected.
- The yellow-scribble silhouette is its own `#creative-practice` strip immediately after Ventures, titled “IDEAS / IN PROGRESS.” About retains its heading and biography without a portrait banner.
- Use the existing Anton / Inter hierarchy and cream, charcoal, white and yellow palette. New navigation should look like part of Signals, while the collection-specific presentations carry the creative character.
- Keep Selected Clients prominent and visible, not an accordion, footer note or duplicate six-name summary.
- Changes remain on `newwebsite` for review. Do not merge to `main` without the user's explicit instruction.

## Verification scope

The source-backed Chromium checks cover responsive layouts, collection counts and switching, keyboard navigation, search, active states, modal bounds, close/focus return, scroll restoration, and removal of the previous video iframe. Video embedding is stubbed for these interaction checks; successful playback of every externally hosted video or XR project is not claimed. Cached official Anton/Inter bytes and source thumbnails are used where the test browser cannot reach their CDN.

The site-integrity validator explicitly checks `/animation-cgi/` as a preview-only route: it must retain `noindex,nofollow` and must not claim a public canonical. All ordinary indexable pages still require their canonical URL. The public-graph validator checks the 13 source notes in their approved collection destinations instead of requiring the removed duplicate homepage archive. Identity, evidence and privacy checks remain in force.

## Collection completion corrections – 15 December 2026

Mobile continuation shelves show complete landscape/document cards or complete pairs of portrait books. Arrow controls advance by whole cards; search, Home/End, focus visibility and reduced motion remain supported. Published artwork is used wherever an authentic source is established. Projects without verified artwork remain explicit typographic cards rather than invented screenshots.

The historical `/#interactive-experiences` link again resolves to the current Interactive section. This is a nonvisual anchor repair; the original opening hero, curated homepage selections, section order and source relationships stay unchanged.
