# Joe Nasr Signals — Maintenance Guide

**Updated:** 2026-12-21

**Canonical public identity:** https://joenasr.me/

**Professional positioning:** Creative Director | Digital Experiences | Interactive Prototyping

Joe Nasr (Joseph Ribal Nasr) maintains a canonical identity and work archive linking professional experience, training, creative projects, publications, music and interactive experiences.

## Current release status

The approved redesign was merged and deployed on 19 December 2026 via [PR #105](https://github.com/Joenasriani/Joe-Nasr-Signals/pull/105), accepted release baseline `958628ce6475aebfa4e7c6df52d2e999c32ae131`. Production is https://joenasr.me/ from `main`. The retained newwebsite branch and all pre-merge previews are historical release evidence; do not resume the old draft process. The current mode is maintenance. Before an authorized change, retrieve the actual current main and live Vercel production mapping, then work from that exact state. Preserve the approved design, media selections, identity relationships and publication sources. The internal SEO and AI retrieval layers reflect the published website, not the other way around.

### Music gallery release

[PR #121](https://github.com/Joenasriani/Joe-Nasr-Signals/pull/121) shipped on 20 December 2026 in Beirut (19 December UTC), commit `e1152d4536a9c949c67139f10ad30a13f9ff3230`. The homepage opens `/music/?view=popup` with one gallery player, six streaming profile cards and the searchable Music Video Index. Keep `/music/` as the canonical route.

- In `music/wall-motion.js`, a tap selects the poster under the pointer. Dragging rotates the wall. Closing the player preserves the wall position. Test both edges and the center after changing gesture handling.
- In `music/popup-mode.js`, gallery and index selections share one player. Avoid adding another performance panel or carousel.
- Use `music/videos.json` to distinguish 82 source records, 80 gallery videos and 57 indexed listings. Keep the homepage iframe title descriptive and independent of these counts.


### Homepage desktop refinement (21 December 2026)

[PR #126](https://github.com/Joenasriani/Joe-Nasr-Signals/pull/126) contains the owner-approved homepage preview (`ce4bab514e02cf6e13fbab8125c581022ddd745b`): desktop layout proportions, uncropped full-width hero, smaller proportional footer signature, fine-pointer cursor border illumination, six original-source desktop thumbnail variants, and the publication shelf's cursor-edge scrolling and hovered-book enlargement. Desktop bookshelf arrows, dragging and book opening are retained; redundant desktop rails are hidden. Mobile fallback images and touch behavior are preserved in source; physical-device verification is separate. Media provenance and remaining source-resolution limits are documented in [docs/DESKTOP_MEDIA_PREVIEW.md](docs/DESKTOP_MEDIA_PREVIEW.md). The ten canonical routes, identity graph, publication catalogue, and AI retrieval content are unchanged by these visual refinements.

The 21 December 2026 owner-approved follow-up from `upscale` (visual preview `6d72ef060daf693ffeaec78b0f26786b2229bd09`) refines only the homepage at widths of at least 1200 CSS pixels: a 1200px maximum content width, smaller centered game and music grids (80% and 75% of their prior widths), aligned game captions, and a footer signature reduced to 70% of its preceding size. The original uncropped full-width hero, content, links, touch behavior, and mobile image fallbacks are retained. Five desktop thumbnails use selectively applied 2× neural enhancement; Earn.Games Academy uses the authentic 1280×720 original video cover instead. See [thumbnail provenance](docs/THUMBNAIL_AI_UPSCALE_PREVIEW.md). The ten canonical routes, sitemap date (21 December 2026), public identity and machine-readable retrieval data require no content changes for this visual-only follow-up.

## Current source references

- Homepage: `index.html`
- Identity and professional relationships: `identity.json`
- Project catalogue: `projects.json` and the five detail files in `data/`
- AI-readable identity guide: `llms.txt`
- Credential evidence catalog: `certifications/credentials.json`; collection schema: `certifications/collection-schema.json`
- Public collections: `training-workshops-lectures/`, `publications/`, `certifications/`, `interactive-projects/`, `video-campaigns/`, `music/`, `tools-technologies/`, `animation-cgi/`, `faq/`
- Canonical discovery: `sitemap.xml` and `robots.txt`
- Repository directory and inventory: `README.md`

## Website directory

The live approved release contains ten indexable routes, all verified against production on 19 December. The eight-route inventory checked during the December 8 migration is historical.

| Page | Canonical URL | Content |
| --- | --- | --- |
| Signals | https://joenasr.me/ | Professional identity, curated creative work, linked collections and FAQ access |
| Training, Workshops & Lectures | https://joenasr.me/training-workshops-lectures/ | Training and teaching engagements |
| Research & Publications | https://joenasr.me/publications/ | 11 catalogue entries: six DOI records and five non-DOI editions |
| Certifications & Credentials | https://joenasr.me/certifications/ | 65 documented credential records across nine disciplines |
| Interactive Experiences & Digital Projects | https://joenasr.me/interactive-projects/ | 24 showcase entries and a 37-entry development archive; 68 machine-readable records including a related release |
| Campaigns & Video Productions | https://joenasr.me/video-campaigns/ | Campaign and production library; 78 brand campaign viewer entries; 196 source video records in the public catalogue (201 historically recorded) |
| Animation & CGI | https://joenasr.me/animation-cgi/ | 36 animation, CGI and motion source videos |
| FAQ | https://joenasr.me/faq/ | Questions and answers about the work |
| Music & Performance | https://joenasr.me/music/ | A lifelong hobby expressed through original compositions, guitar interpretations and recorded performances; 80 videos on the page (57 in the list), 82 source records |
| Tools & Technologies | https://joenasr.me/tools-technologies/ | 64 tools across seven categories |

The catalogue counts reflect the repository data. The training archive ends with 38 monochrome photos after its credits (PR #113). The four venture detail banners open their respective destinations in a new tab (PR #114). Game selection mounts an embedded player for supported records in the homepage and standalone interactive collection, with cleanup when switching or closing (PR #115); not every interactive project is a playable game. The homepage publication shelf now includes all eleven catalogue entries; the five DOI research cards use their approved cover artwork. The latest verified shelf release is [PR #118](https://github.com/Joenasriani/Joe-Nasr-Signals/pull/118), commit `6e02e5f7a8d3cf91a25547564d82a577c4246c1d` (19 December 2026). Historical itch.io listings are accessible at https://joenasr.me/games/itchio/ and use a historical snapshot indexing policy (`noindex,follow`). The live sitemap enumerates ten canonical indexable pages, including FAQ and Animation & CGI. Machine-readable discovery uses `identity.json`, `llms.txt`, `projects.json` and their linked catalogues.

## Sitemap inventory

`sitemap.xml` lists the ten canonical indexable routes, each with `lastmod` 2026-12-21, as recorded by the current sitemap: https://joenasr.me/, /training-workshops-lectures/, /publications/, /certifications/, /interactive-projects/, /video-campaigns/, /music/, /tools-technologies/, /faq/ and /animation-cgi/. Update individual sitemap dates only for actual material page changes, not for documentation-only changes or monitoring. Earlier production source checks remain dated historical evidence.

The sitemap covers canonical indexable HTML pages. Historical game entry points redirect to the integrated interactive collection. The public AI retrieval routes are `identity.json` and `llms.txt`; the maintenance guide route redirects to the homepage.

## Maintenance

Preserve the established identity, canonical routes, publication titles, project credits, collection structure and visual design. Changes require the owner's specific authorization. Maintain consistent descriptions across HTML, structured data and machine-readable records. Distinguish professional roles, organizations, projects, publications, datasets, distribution channels and historical source records.

Run the repository's validation commands before release:

- `python scripts/sync_archive.py --check`
- `python scripts/validate_signals.py`
- `python scripts/validate_public_graph.py`
- `python scripts/validate_training_audiences.py`
- `python -m unittest discover -s tests -v`

Confirm the saved source, CI results, deployment and live production response as separate release checks. Verify that HTML/JSON-LD, identity.json, llms.txt, machine catalogues, sitemap, README and this guide match the actual final publication. Preserve the existing Search Console property, historical baselines and existing monitoring. The December 19 sitemap submission and accepted indexing requests do not establish indexing or AI citation. Actual Google-selected canonical convergence, search and AI visibility, Core Web Vitals and GA4 receipt remain monitoring items. Maintain detailed operational history in the authorized ONEJOE records.

## Collection distinctions

- 25 canonical delivered-training organization records.
- 51 broader project evidence records.
- 24 interactive showcase entries, a 37-entry development archive, and 68 interactive machine-readable collection records.
- 11 publication entries: six DOI records and five non-DOI editions; the ICF-AI edition and protocol are related records.
- 65 documented credential records across nine disciplines.
- 78 campaign viewer entries and 36 animation entries; 196 video records in the public source catalogue (201 historically recorded).
- 82 music source records; 80 videos on the page, 57 in the list after repeat recordings. Music & Performance is a lifelong hobby expressed through original compositions, guitar interpretations and recorded performances, distinct from professional campaign/media audio.
- Across the three public video collections, 194 distinct active video IDs (78 campaign, 36 animation, 80 music wall).
- 64 tools across seven categories.
- Harvard Dataverse dataset and ResearchGate distribution records retain their separate source roles.

The homepage publication shelf and reading-room continuation display all eleven archive entries in matching order. Keep the two ICF-AI records distinctly keyed; use the same research cover assets as the Publications page. Publications display sequence: Books & research volumes: The Composer's Prompt; Manipulation: The Fool & The Wise; Dorking: The Art of Search Intelligence; Generative Music Systems; ICF-AI; Mamdani: From Zero to Hero. Research papers & protocols: MPI-AIR; Quest-MFTS; Quest-XSA; ICF-AI protocol; Tongue as Trackpad.

Generative Music Systems (J. Nasr, 41 pages) has a verified [Google Books preview](https://books.google.com/books/about?id=sAZCEgAAQBAJ) (volume sAZCEgAAQBAJ, public listing checked 2026-12-19). The Publications page places Google Books first and View Edition second; retain the original edition and existing non-DOI research-study identity. This is a preview source, not a retail listing or an additional work. For every publication with a Google Books or Google Play Books link, keep that link first as the primary action in the Publications archive and homepage reading room; existing reading or edition links remain secondary.

## Canonical domain and discovery maintenance – 2026-11-30

The canonical origin is https://joenasr.me/. Existing public links using https://www.joenasr.me/ or https://joe-nasr-signals.vercel.app/ remain supported by permanent 308 redirects. Google Change of Address was initiated, Google and Bing sitemaps submitted, and IndexNow submission verified. The homepage evidence Dataset has a descriptive name and description; the external Harvard Dataverse DOI remains a CreativeWork reference. Social sharing metadata uses the existing public profile image; no new visual assets are required. Canonical page metadata and sitemap dates are maintained together. Detailed release evidence is recorded in the ONEJOE living register.

## Website analytics – 2026-11-30

At the 30 November baseline, Google Analytics 4 was deployed on eight canonical pages. As of the 19 December release, the same consent-gated shared script is referenced once on all ten canonical pages at https://joenasr.me/. The shared `signals-analytics.js` script uses measurement ID `G-PRKKDNTL93` and loads Google Analytics only after visitor opt-in on the canonical host. A discreet Terms & Privacy footer link opens `/terms/`, where visitors can manage optional analytics. No automatic consent modal is displayed; analytics remains disabled until explicitly enabled. Advertising personalization signals are disabled. The legal utility page is `noindex,follow` and is outside the ten current canonical archive pages. Maintain one shared script reference per canonical page and preserve the existing identity graph and discovery metadata.

Implementation PR #101 merged as `11f40bca5011e81eb247f0cce8816b0ad0a87466`. Canonical, training and navigation CI checks passed; the matching production deployment was READY and all eight pages and the shared script returned HTTP 200. The footer-only consent revision was implemented in `5f3033781947b1f97843cd2d1fb3d4b7a864ee91`. Browser preference behavior and GA4 Realtime event receipt remain separate verification steps. Detailed evidence is maintained in the ONEJOE living register.

## Canonical origin correction – 2026-12-08

The approved universal canonical origin is https://joenasr.me/. The www and legacy Vercel hosts redirect permanently to it, preserving paths and query parameters. Person identifiers retain their existing fragments and relationships under the corrected origin. Historical release observations above retain their original observation dates; this correction does not establish new indexing or GA4 receipt.

## Repository cleanup – 2026-12-08

The four collection pages use the byte-identical shared `/onejoe-library-v1.2.css`; old collection CSS URLs retain permanent compatibility redirects. Keep the separate music and campaign base styles: their contents differ and both are active. Copied deployment-feedback scripts were removed; analytics and Terms & Privacy remain active.

Retired game-development HTML, its unused development artwork and the unused game SVG preview are preserved under `docs/archive/retired-games/`. The PDF processing audit is preserved at `docs/archive/credential-metadata-audit.json`, outside the public credential evidence directory. `.vercelignore` excludes repository maintenance, tests and archives from deployment; verify those paths are not served after each release. The old game HTML routes still redirect to the integrated Interactive Projects collection. Historical JSON catalogues, their original entity identifiers and `games-preview.png` remain because retrieval records still reference them. Public credential PDFs remain unchanged.

Removed the unreferenced `enhance_search_profile.py` compatibility wrapper and populated evidence folder's `.gitkeep`. Use `scripts/sync_linkedin_records.py` directly. No package manifest or application dependency tree exists; the site remains static HTML/CSS/JavaScript. Verification tokens, `.nojekyll`, historical records and domain redirects remain supported. Arabic source stays isolated and is not merged by this cleanup.

Run `python scripts/validate_site_integrity.py` alongside the existing synchronizers, graph and training checks, then `python -m unittest discover -s tests`. CI includes desktop/mobile navigation and collection filtering. The publication gate checks all active pages, scripts/styles, machine catalogues, verification files and 65 credential PDFs against deployed bytes, then checks every configured redirect including query preservation. Source checks, deployment readiness, HTTP results, browser behavior, search indexing and AI citation remain separate evidence stages. See `docs/maintenance/CLEANUP_2026-12-08.md` and the ONEJOE living register for decisions and release evidence.

### Google live inspection follow-up – 2026-12-08

Search Console live homepage test succeeded and read https://joenasr.me/ as the declared canonical, with crawl and indexing allowed. The saved Google Index report still uses the November 30 redirect crawl; a new homepage indexing request was accepted, not proof of indexing. Google detected one valid ProfilePage and one valid Dataset. The optional day-only ProfilePage `dateModified` value was removed because Google expects a DateTime; no historical clock time was invented. The original date remains in prior source history. Dataset optional `creator` and `license` warnings remain pending authoritative attribution/licensing evidence; do not invent them.

## Historical release preparation – 17 December 2026

The initial preparation was isolated to newwebsite; the approved merge of PR #105 on 19 December superseded that stage. Animation & CGI and FAQ are separate canonical routes in the release sitemap. Animation now has 36 entries and the brand campaign selection has 78 (curated 19 December; see below). The source video catalogue has 196 records; the original 201-record snapshot is retained in Git history. Publications contains 11 catalogue entries, including related ICF-AI edition and protocol records, not eleven distinct works. Historical production checks above remain dated evidence, not verification of this release.

## Historical curation and footer – 19 December 2026

Before the approved production merge, curation was performed on newwebsite. Earlier curation snapshot (before the final owner-directed removals and duplicate correction): Campaigns 78 (13 working files hidden; one additional owner-directed video removal; social cutdowns grouped at the end), Animation 40 (4 unfinished or parody films hidden; 14 moved to the end), Music 57 in the list and 81 on the page (one early recording hidden; 8 moved to the end), Interactive 24 (Zip It! hidden; 8 lighter games moved to the end), and Mamdani moved to the end of the books. Hidden items stay as records: `campaignArchiveIds` drops them from the campaign view while `videos.json` then held 200 records (now 196; all five owner-removed entries remain only in Git history); `animation-cgi/catalog.json` lists them under `retiredItems`; `music/videos.json` keeps all 82; `interactive-projects/projects.json` marks them `visible_in_collection: false`. Every page's footer index now has the same ten links, ending with FAQ and Contact (`mailto:joenasr@gmail.com`). For release, `sitemap.xml` gives all ten routes `lastmod` 2026-12-19, and the unlinked `preview-responsive.html` review utility was removed so it is not published.

## Historical design system migration – 18 December 2026

The pre-release design system work preserved the approved visual design and was included in the accepted December 19 release. These implementation notes remain relevant to maintaining the existing components; the historical progress snapshot is not authorization for additional redesign. Read `docs/design-system/README.md` before editing any style; the decision register is in `docs/design-system/PHASE1_BASELINE_AND_PROPOSAL.md` §10 and progress in `docs/design-system/PHASE3_LOG.md`.

- Tokens and layer order: `design-system/tokens.css`, loaded first on every page. Shared components: `design-system/components/`; module rules: `design-system/modules/`.
- All earlier CSS sits in the lowest layer, `@layer legacy`. Never add a new override or “fix” stylesheet: change the component or module that owns the element and delete the legacy rules it replaces.
- The header is identical on all 12 pages and the collection footer has one structure; see the README for the markup.
- Visual baseline: branch `design-baseline`, set `2026-12-17-v2` (254 captures, 9 widths). Capture and compare with `scripts/capture_design_baseline.py` and `scripts/compare_design_baseline.py`.
- Checks: `python scripts/validate_design_system.py` (ratchet: counts may only fall; CI workflow “Design system”), `python scripts/design_system/test_shell_browser.py`, plus the existing validators and tests above.
- Protected creative experiences (Joe, 18 Dec): never redesign, simplify, replace or remove Three.js scenes, homepage strips, popup pages and media, bookshelf/book opening, music wall, training photography, ventures presentations, games/AR/VR/gestures, hero artwork, signature animations or footer typography. Run `scripts/design_system/test_experiences.py` before and after any shared change.
- Progress: step 0 (legacy layer), group 1 (shared header and footer, approved) group 2 (surfaces: homepage module surfaces in `design-system/modules/home.css`, page hero band, D4/D5/D5a) and group 3 (typography: JetBrains Mono, Inter everywhere else, D7 floors, section index and collection notes components, footer readability) group 4 (popup bars, buttons, record actions, filter bars, 24/44 px targets) and group 5 (Interactive square matte + typographic plates + row alignment; YouTube IDs hidden on records) and group 6 (one page edge on `--oj-gutter`, double insets removed, notes close collections, phone client rows, interface motion tokens) verified on 18 December. At the December 18 checkpoint, group 7 and the Animation gutter were noted as future review items; this is historical, not a live outstanding release task. A new Interactive record without artwork needs a `<figure class="project-plate" aria-hidden="true"><span>Category</span><strong>Name</strong></figure>` as its first child. New popups use `<div class="oj-popup-bar"><span>Label / Sub</span><button …>Close <span aria-hidden="true">×</span></button></div>`. Footer surface variant: add `data-surface="dark"` on pages that end on a dark field. D12 approved with refinements; D16 option B (square matte); D6 deferred; D1 unchanged.
- PR #105 was a draft during this checkpoint; Joe approved the release after acceptance and it merged to main on 19 December. No additional merge of newwebsite is required.

**Current acceptance correction (19 December 2026):** the music wall retains 80 distinct displayed uploads, the searchable list 57, and the source catalogue all 82 records. A later Farewell duplicate upload is excluded from the wall; earlier publication and playlist evidence are retained.

**Animation selection update (19 December 2026):** four owner-selected videos were removed from Animation & CGI and the active video catalogue (now 36 and 196 entries respectively). Two specified project titles no longer contain “Personal”. The original records remain in Git history; the campaign selection remains 78 and music is unchanged.


### Collection navigation and consistency

The shared header and footer follow the homepage module order: Media, Animation, Clients, Training, Credentials, Ventures, Interactive, Publications, Music, About, Contact. All navigation labels are concise single words. Homepage links target their corresponding sections; dedicated collections link directly to other collection pages, identify the current page, and return to their corresponding homepage module via Back to home. Clients, Ventures, About and Contact link to homepage sections from every page. Tools and FAQ are footer utilities. The compact menu uses the same ordering and a yellow Contact action. Email Joe is the separate email action. Directional arrows distinguish internal navigation from external destinations. The featured interactive shortcuts match the homepage selections; Klotski remains in the project collection. The independent music collection and popup intentionally have different presentation scopes; no catalogue counts changed.

The design-system repair centralizes existing project-picker/game-player colours without visual changes, removes redundant inline presentation styles, and moves the training photo strip rules into its own stylesheet. No ratchet baseline is raised and no existing exception is widened.

UI typography rule: no emoji or emoticons in authored navigation or controls, including iPhone/Safari. Use ASCII `->` and `<-` for horizontal navigation and inline SVG paths for external, vertical and playback symbols; no Unicode directional or emoji glyph fallback. Preserve original artwork and third-party player UI.


### Nested popup navigation (21 December 2026)

The Credentials popup has separate **Exit gallery** (homepage) and **Back to collection** (certificate detail) actions. The embedded collection restores its existing attribution and Back to home footer; the footer exits the parent dialog instead of navigating inside the iframe. Desktop gallery height is reduced for breathing room; mobile stage sizing is preserved. Legacy credential opening fragments normalize to the shared panel-history route. Music follows the same distinction: **Exit music** closes the homepage collection; **Back to gallery** stops the selected performance and returns to the music wall. When a nested detail is open, the first popup bar dims while its exit remains available; the embedded certificate backdrop is darkened and the desktop document panel has a narrow inset, while mobile sizing remains unchanged. Single-layer popups retain their existing Close action. No public routes, counts, identity, SEO metadata or retrieval catalogues change.


### Disclosure indicators (21 December 2026)

The shared `design-system/components/icon.css` uses `+` for collapsed and `−` for expanded native disclosures across collection notes, Development archive, homepage background, FAQ and project details. Legacy decorative markers are hidden; directional links retain their existing navigation arrows. No content, routes, canonical metadata or retrieval data changed. Desktop and mobile browser regression checks cover both indicator states.
