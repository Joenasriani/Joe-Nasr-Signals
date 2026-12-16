# Spatial modules preview

Date: 2026-12-16. Branch: `design/spatial-modules`.
Base: `newwebsite` at `974f346903a9d38528a07ca982f9f06ff53f298c`.
Review branch only. No merge into newwebsite or main is authorized.

## Changes

- Explore Signals was removed at Joe’s request after preview review. Hero CTA goes directly to Selected Work; obsolete Signal Map footer links are removed throughout. Legacy archive/method fragment anchors remain invisible navigation targets.
- Interactive artwork frames are square on the homepage, continuation shelf and 67-record archive. Original artwork is contained rather than cropped. Selecting archive artwork opens its original content and launch links with an image transition; closing returns focus and scroll position.
- Three publication covers have modest CSS book depth and open flat reading details. Research paper records remain editorial records.
- Campaigns has a screening area, related-film strip and one player loaded on demand. Selecting another film removes the previous player. All 200 visible campaign records now have local thumbnails. The 70 additional thumbnails came directly from their original YouTube IDs, decoded without cropping; provenance and hashes are in `assets/media-thumbnails/campaign-extension.json`.
- Animation's existing featured selection uses a shallow curved reel with drag, swipe and arrow controls. Its existing playback selection remains in place.
- Tools discipline controls filter the existing inventory and link to relevant existing collections. These are discipline-level collection links, not assertions that particular tools produced particular projects.
- Existing Training and Credentials interactions are retained with restrained caption/paper-edge refinements. Ventures carries its banner into the existing detail view.
- Music gallery styling, behavior and music homepage markup are unchanged. Only its shared footer’s obsolete Signal Map link was removed. Canonical metadata, identity records, catalogue copy and video URLs remain unchanged.

## Validation

28 unit tests, 7 homepage consolidation tests, site integrity, Signals, archive synchronization and Training alignment checks passed. Modified JavaScript syntax checks passed.

`scripts/test_spatial_modules.py` passes at 1440, 768, 390 and 360 pixels: section position, project search, square frames, detail selection, scroll/focus restoration, publication links, single iframe lifecycle, Animation selection, Tools filtering, certificate selection and horizontal overflow. Normal-motion rapid close/reopen, Interactive continuation ratio and Ventures open/close also pass. All 70 added image hashes and decodes verified.

Local browser tests block remote media. They establish interface behavior, not YouTube playback, XR hardware behavior, search indexing or AI retrieval. Hosted deployment and browser observations are recorded separately in the living register.

## Review correction

2026-12-16: User rejected the Explore Signals strip and consecutive pale module backgrounds. Removed the complete strip and its enhancement code. Clients and homepage Publications now use charcoal with light text, muted supporting text and existing yellow accents. Campaigns/Animation remain one light media area, followed by dark Clients, light Training, dark Credentials and light Ventures. The approved Music gallery remains unchanged. 28 unit tests, seven consolidation checks and site integrity pass; mobile and desktop spatial checks rerun.
