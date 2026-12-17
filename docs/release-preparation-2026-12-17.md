# newwebsite release preparation – 17 December 2026

Scope: prepare newwebsite for review and eventual merge. No merge or production promotion authorized or performed.

Baseline: newwebsite de4566744eed9e2fc14e2aa48c14cc3039357220; main ef133a8e07c57a4c873a3895567123b5e69c195d.

## Changes

- Animation & CGI now has canonical, Open Graph, Twitter and CollectionPage/ItemList metadata matching all 71 visible records. Added to the ten-route sitemap.
- FAQ and Animation use the existing consent-guarded analytics script and Terms & Privacy link.
- Removed stale optional sitemap lastmod dates rather than claiming a release date for historical edits.
- Retrieval guide, library directory, maintenance notes and main-only IndexNow workflow now cover the new routes and current catalogue groupings.
- Publication validation accepts the approved short Manipulation heading only with its full subtitle still present; the original structured title and six DOI records remain unchanged.
- Browser regression now checks the approved navigation, section-return fragments, archive separation and responsive bounds.

## Preservation evidence

Before edits, identity.json, projects.json, all five data/projects files, robots.txt, vercel.json and signals-analytics.js had identical Git blob hashes to main. The only identity.json change adds the Animation & CGI library route. All identity facts, sameAs links, typed relationships and evidence remain unchanged. Homepage Person JSON-LD equals main exactly. No edits to the music gallery, training photographs, homepage presentation, canonical redirects or source video catalogue.

## Verification

Static archive synchronization, publication validation, public graph, training alignment, site integrity and 30 unit tests pass. Site integrity checks 13 HTML pages, ten canonical routes and 273 internal targets. Browser navigation passed at 360, 390, 768 and 1440 CSS pixels using local Chromium; these are emulated viewports, not physical-device tests. Player playback and every third-party destination are not certified by these checks. The Astronaut external-only playback fallback is preserved.

The existing preview returns X-Robots-Tag: noindex at the hosting layer. Production search indexing and post-merge publication are separate checks after an approved merge. No public indexing request was made from newwebsite.

GitHub run 50101624274 exposed a legacy FAQ synchronizer selector. Updated it to validate the current FAQ page and homepage role summary, preserving valid rich-text FAQ answers and every other schema node. Added two FAQ drift regression tests and the missing HTML-parser CI dependency. Navigation run 50101624349 passed before this CI-only follow-up.
