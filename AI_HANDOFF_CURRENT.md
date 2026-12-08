# Joe Nasr Signals — Maintenance Guide

**Updated:** 2026-11-30

**Canonical public identity:** https://joenasr.me/

**Professional positioning:** Creative Director | Digital Experiences | Interactive Prototyping

Joe Nasr (Joseph Ribal Nasr) maintains a canonical identity and work archive linking professional experience, training, creative projects, publications, music and interactive experiences.

## Current source references

- Homepage: `index.html`
- Identity and professional relationships: `identity.json`
- Project catalogue: `projects.json` and the five detail files in `data/`
- AI-readable identity guide: `llms.txt`
- Credential evidence catalog: `certifications/credentials.json`; collection schema: `certifications/collection-schema.json`
- Public collections: `training-workshops-lectures/`, `publications/`, `certifications/`, `interactive-projects/`, `video-campaigns/`, `music/`, `tools-technologies/`
- Canonical discovery: `sitemap.xml` and `robots.txt`
- Repository directory and inventory: `README.md`

## Website directory

The canonical Signals website contains eight indexable pages. The route inventory was checked against the production domain on 30 November 2026; all eight returned HTTP 200.

| Page | Canonical URL | Content |
| --- | --- | --- |
| Signals | https://joenasr.me/ | Professional identity, practice domains, selected references and FAQ |
| Training, Workshops & Lectures | https://joenasr.me/training-workshops-lectures/ | Training and teaching engagements |
| Research & Publications | https://joenasr.me/publications/ | Eight publication entries: six Zenodo works and two retail books |
| Certifications & Credentials | https://joenasr.me/certifications/ | 65 documented credential records across nine disciplines |
| Interactive Experiences & Digital Projects | https://joenasr.me/interactive-projects/ | 67 showcase entries, 68 machine-readable records including a related release |
| Campaigns & Video Productions | https://joenasr.me/video-campaigns/ | Campaign and production library; 200 viewer entries and 201 source records |
| Music & Performance | https://joenasr.me/music/ | 82 video records and music platform routes |
| Tools & Technologies | https://joenasr.me/tools-technologies/ | 64 tools across seven categories |

The catalogue counts reflect the repository data. Historical itch.io listings are accessible at https://joenasr.me/games/itchio/ and use a historical snapshot indexing policy (`noindex,follow`). The sitemap enumerates the eight canonical indexable pages. Machine-readable discovery uses `identity.json`, `llms.txt`, `projects.json` and their linked catalogues.

## Sitemap inventory

| Canonical URL | Source lastmod |
| --- | --- |
| https://joenasr.me/ | 2026-11-30 |
| https://joenasr.me/training-workshops-lectures/ | 2026-11-30 |
| https://joenasr.me/publications/ | 2026-11-30 |
| https://joenasr.me/certifications/ | 2026-11-30 |
| https://joenasr.me/interactive-projects/ | 2026-11-30 |
| https://joenasr.me/video-campaigns/ | 2026-11-30 |
| https://joenasr.me/music/ | 2026-11-30 |
| https://joenasr.me/tools-technologies/ | 2026-11-30 |

The sitemap covers canonical indexable HTML pages. Historical game entry points redirect to the integrated interactive collection. The public AI retrieval routes are `identity.json` and `llms.txt`; the maintenance guide route redirects to the homepage.

## Maintenance

Preserve the established identity, canonical routes, publication titles, project credits, collection structure and visual design. Changes require the owner's specific authorization. Maintain consistent descriptions across HTML, structured data and machine-readable records. Distinguish professional roles, organizations, projects, publications, datasets, distribution channels and historical source records.

Run the repository's validation commands before release:

- `python scripts/sync_archive.py --check`
- `python scripts/validate_signals.py`
- `python scripts/validate_public_graph.py`
- `python scripts/validate_training_audiences.py`
- `python -m unittest discover -s tests -v`

Confirm the saved source, CI results, deployment and live production response as separate release checks. Maintain detailed operational history in the authorized ONEJOE records.

## Collection distinctions

- 25 canonical delivered-training organization records.
- 51 broader project evidence records.
- 67 interactive showcase entries and 68 interactive machine-readable collection records.
- Eight publication entries: six Zenodo DOI works and two separately listed books.
- 65 documented credential records across nine disciplines.
- 200 campaign viewer entries and 201 video source records.
- 82 music video records.
- 64 tools across seven categories.
- Harvard Dataverse dataset and ResearchGate distribution records retain their separate source roles.

Publications display sequence: The Composer's Prompt; Manipulation: The Fool & The Wise; Dorking: The Art of Search Intelligence; MPI-AIR; Quest-MFTS; Quest-XSA; ICF-AI; Tongue as Trackpad.

## Canonical domain and discovery maintenance – 2026-11-30

The canonical origin is https://joenasr.me/. Existing public links using https://www.joenasr.me/ or https://joe-nasr-signals.vercel.app/ remain supported by permanent 308 redirects. Google Change of Address was initiated, Google and Bing sitemaps submitted, and IndexNow submission verified. The homepage evidence Dataset has a descriptive name and description; the external Harvard Dataverse DOI remains a CreativeWork reference. Social sharing metadata uses the existing public profile image; no new visual assets are required. Canonical page metadata and sitemap dates are maintained together. Detailed release evidence is recorded in the ONEJOE living register.

## Website analytics – 2026-11-30

Google Analytics 4 is deployed on all eight canonical pages at https://joenasr.me/. The shared `signals-analytics.js` script uses measurement ID `G-PRKKDNTL93` and loads Google Analytics only after visitor opt-in on the canonical host. A discreet Terms & Privacy footer link opens `/terms/`, where visitors can manage optional analytics. No automatic consent modal is displayed; analytics remains disabled until explicitly enabled. Advertising personalization signals are disabled. The legal utility page is `noindex,follow` and is outside the eight canonical archive pages. Maintain one shared script reference per canonical page and preserve the existing identity graph and discovery metadata.

Implementation PR #101 merged as `11f40bca5011e81eb247f0cce8816b0ad0a87466`. Canonical, training and navigation CI checks passed; the matching production deployment was READY and all eight pages and the shared script returned HTTP 200. The footer-only consent revision was implemented in `5f3033781947b1f97843cd2d1fb3d4b7a864ee91`. Browser preference behavior and GA4 Realtime event receipt remain separate verification steps. Detailed evidence is maintained in the ONEJOE living register.

## Bilingual release checkpoint – 2026-12-01

**Development branch:** `arabicversion`. Production `main` remains English; do not merge without owner approval. Latest verified implementation commit: `6e9fb881bc19824382f5e44d379a9cc5509393c0` (footer selector).

- Steps 01–04: Arabic source localization and RTL/Tajawal implementation; eight English/Arabic page pairs (homepage plus seven collection routes), self-referencing canonicals, reciprocal en/ar/x-default alternates, 16-URL sitemap, shared Person identifier `https://joenasr.me/#joe-nasr`, and Arabic edition routes in `llms.txt`. Source checks confirmed JSON-LD parses on all 16 pages. Shared identity and project evidence remain authoritative.
- Step 05: reciprocal navigation destinations verified before moving language links to the footer. Owner approved a discreet 10px EN / AR footer selector across all 16 pages, replacing header language links. Footer commit saved; rendered appearance and interaction remain to be tested. Preserve English visual design, Arabic RTL and approved terminology (جو رئبال نصر; مدير إبداعي; الإدارة الإبداعية; تصميم النماذج الأولية التفاعلية).
- Vercel returned HTTP 402, `api-deployments-free-per-day` (100 deployments, retry interval 86400 seconds). Latest previously observed READY preview was commit `f7cb4baf38400996d18c9ddee76ee87d58730e8c`, not the final revision. Owner will initiate deployment after quota reset, expected 2026-12-02; do not trigger additional builds deliberately. No billing changes authorized.
- Next: verify branch HEAD and matching preview deployment; perform desktop/mobile and touch acceptance of all 16 pages, language switches, navigation, filters/search, videos, clipboard, PDF downloads, links, typography and live SEO/AI files. Check analytics/privacy behavior on both editions and run existing validators and CI. Reconcile Arabic names in shared machine records against owner-approved forms without altering identity relationships. Do not claim indexing or AI citation until independently observed. Step 05 remains OPEN; Step 06 requires owner approval before merging, production verification and sitemap submission. Consolidate any further fixes into one commit.

## Canonical origin correction – 2026-12-08

The approved universal canonical origin is https://joenasr.me/. English and Arabic source references use this origin. Localization remains on this isolated branch; this domain correction does not release Arabic pages to production.
