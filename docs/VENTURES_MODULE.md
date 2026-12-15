# Ventures module

The homepage Ventures module precedes the separate Creative Practice silhouette strip and opens a full-page detail view for Apex Innovate, RoboMarket.ae, IdeaVent.ai or Visual Framework. Apex Innovate appears first, followed by the three existing ventures. It uses the existing palette, typography, gutters and expanding-dialog interaction. The original external website links remain usable without the enhancement and with modified clicks.

## Files

- `index.html`: four homepage entries and source-readable venture details.
- `ventures.css`: strip, screenshot and dialog presentation; responsive and reduced-motion rules.
- `ventures.js`: opening, reverse close, keyboard handling and page/focus restoration.
- `assets/ventures/`: a new Apex Innovate brand banner plus faithful WebP derivatives of the three existing public homepage screenshots.
- `assets/ventures/screenshots.json`: existing screenshot provenance.
- `assets/ventures/apex-innovate-banner.json`: official brand reference, generated-artwork provenance and export checksums.
- `collection-strip.js/css`: all four ventures remain available below every selected detail, with Apex first and selection within the same viewer.

The existing native screenshot size is 1348 × 926. Smaller exports are 720 × 495. The full screenshot remains proportional; its website content is not recoloured, reconstructed or cropped. The six original screenshot files total 412,358 bytes and remain unchanged. Apex adds complete 1536 × 1024 and 720 × 480 WebP artwork. All four homepage image frames now share the same 3:1 ratio and use contain; no logo, lettering or screenshot is cropped. The module uses two columns above 760px and one column on mobile. All four homepage image frames have an equal 1px solid border in the shared yellow token (`--nw-yellow`, #ffd21f).

## Content sources

The original three venture descriptions were checked against the following first-party sources on 11 December 2026. Apex was added from directly fetched first-party company, Services and Portfolio pages on 15 December 2026 (HTTP 200). The descriptions explain product purpose and published scope; they do not imply a new operational audit of the external applications.

| Venture | Primary pages | Relationship evidence |
| --- | --- | --- |
| Apex Innovate | https://apexinnovate.ae/, https://apexinnovate.ae/services and https://apexinnovate.ae/portfolio | Existing approved ONEJOE role: Creative Director & Founder at Apex Innovate FZE LLC. The current company pages supply service and venture scope; they do not independently name Joe or verify his title. |
| RoboMarket.ae | https://www.robomarket.ae/ and https://www.robomarket.ae/about | The About page identifies Joe as founder, leading vision, brand and commercial strategy; Apex Innovate FZE LLC operates the platform. |
| IdeaVent.ai | https://ideavent.ai/, https://ideavent.ai/about and https://apexinnovate.ae/portfolio | Existing `data/projects-04.json` record `SYN-0266` identifies Co-Founder and Creative Director. |
| Visual Framework | https://visual-framework-system.vercel.app/ and https://visual-framework-system.vercel.app/app | Existing `data/projects-04.json` record `SYN-0278` identifies System / Product Designer and Builder. The current site states support by Apex Innovate FZE LLC. |

IdeaVent's linked public domain is `.ai`. Visual Framework's current landing page links to its own `/app` route. The current Visual Framework description retains its early-stage MVP status and includes only the capabilities the product distinguishes as current. Its future TRACE, masking/recomputation and cognitive-simulation directions are not described as shipped features. RoboCreate is described within RoboMarket as a separate live beta, not as another venture card or a fulfilled robotics manufacturing service.

The new interface does not modify the underlying project registry, credential records, training collection, identity schema or canonical origin.

## Apex brand banner

The banner is based on the official `https://apexinnovate.ae/apex-og.png` logo reference and current near-black, off-white and copper palette. The headline “Ideas with forward intent.” is the company’s current homepage headline. Decorative directional linework is new artwork, not a diagram of company operations. The other venture imagery, copy and URLs, the original Signals hero and the separate silhouette strip are preserved.

## Published banner family – 15 December 2026

User requested the venture banners shown on apexinnovate.ae and approved visual hierarchy/transition/disclosure refinements. The three published 1536×512 banners are reused without edits; Apex has matching generated 2172×724 dots artwork based on the user-supplied LinkedIn header, with the established Ideas with forward intent slogan with generous text-to-diagonal spacing. These replace homepage screenshots and detail-view lead images; originals remain in the repository. Provenance is in `assets/ventures/banner-family.json`. Equal 1px yellow borders and contain framing remain. Heading and introduction form one left-aligned stack. Background and roles remain accessible through a compact, borderless disclosure with all evidence text retained. The separate IDEAS / IN PROGRESS banner remains after Ventures with quieter type; the next heading is Interactive work. Original hero, identity, links and featured selections are preserved.

The final Apex composition keeps a small logomark over a large wordmark on the left. On the right, the established slogan sits above the progressive dots as one semantic unit, matching the supplied LinkedIn header.

Alignment refinement: right-side wording is right aligned, the slogan is reduced, and frame/diagonal contrast is subdued to balance the stacked left brand. Dots remain beneath the slogan.

Latest composition supersedes the split versions above: no diagonal divider; compact inline logomark and wordmark on the right, slogan and dots grouped on the left, both groups vertically centered.
