# Featured Publications / Spatial Reading Room

Current source: Joenasriani/Joe-Nasr-Signals, branch `newwebsite`, 15 December 2026. Source of record remains the eight-item `/publications/` archive. This section selects four entries, not new publications or alternate schema entities.

## Reviewed user-uploaded motion references

- **02_selected_reference_b_1000578170.mp4**: Actual media reviewed frame by frame at ~0,2,4,6,8,10,11,13,15,17,18.5 seconds; a dense image/document field opens into an editorial detail view with contextual side index and reverse animation.
- **01_reference_a_1000578238.mp4**: Actual media reviewed at ~0,0.8,1.6,2.4,3.2,4,4.8,5.6,6.4,7.2 seconds; separate artwork appears to float around a centered composition with angled perspective and staged movement.
- The eight historically referenced videos listed in `docs/NEWWEBSITE_DESIGN.md` could not be freshly replayed from the current Drive references folder. Do not attribute unseen effects to them.

## Creative treatment

Warm-paper section, after dark Interactive Experiences, before the older editorial index. Responsive spatial composition of three authentic book covers plus one deliberately typeset technical-report folio. On desktop, staggered position/rotation suggests floating printed volumes. Subtle mouse-follow parallax and individual lift-on-hover. Mobile uses 2×2 grid without perspective-based overlap. Reduced-motion users have still imagery without positional animation. Every item is a real link and focusable.

Opening a volume expands from its viewport coordinates into a distinct light-paper full-page native dialog. A numbered side index switches among the four volumes. Popup has authentic cover or clearly identified custom typography, exact title, supported summary, category, recorded DOI or retail record, and direct source links. Closing restores page scroll and opener focus; Escape works. A link to the complete eight-item archive remains visible. Fallback navigation works without JavaScript.

No generic card-grid copied from Ventures or Interactive Experiences. All motion is bounded, pointer-driven and optional, not a constant GPU animation.

## Exact selection

1. **The Composer’s Prompt** – book, DOI 10.5281/zenodo.23689714, plus Google Play Books retail listing.
2. **Manipulation: The Fool & The Wise** – 404-page retail ebook, no invented DOI.
3. **Dorking: The Art of Search Intelligence** – 66-page retail ebook, plus its original online reading edition.
4. **Quest-XSA** – technical report, DOI 10.5281/zenodo.23538919, proposed XR sensory augmentation, not commercially shipped.

Image provenance, exact published cover URLs and the distinction between retail covers and a typographic editorial folio are recorded in `assets/publications-featured/manifest.json`. Three JPEGs are captured from original Google Play Books frontcover URLs at 480×690 without image-generation, synthetic redesign, or crop.

## Code boundary and validation

`index.html`, `publications-featured.css`, `publications-featured.js`, three JPG assets, `assets/publications-featured/manifest.json`, `docs/PUBLICATIONS_FEATURED.md`.

No changes to the protected identity fields, metadata, machine retrieval assets, existing Training/Certifications, Ventures/Interactive, or `publications/index.html`. Preserve preview-only status until separately authorized to merge.

Source and deployment verification, authenticated browser checks and known limitations must be logged individually after the change.

## Cover fit correction – 15 December 2026
User screenshot showed white or empty strips inside cover placeholders, especially from the earlier JPEGs captured with CSS `object-fit:contain`. Rebuilt the same three publisher-book cover images at the exact 480×690 placeholder ratio using `object-fit:cover` and no padding. The cover artwork is source-authentic and the final files fully fill their boxes; a cover's genuine white background (notably Dorking) is not erased. The 1px wrapper border was removed. Original publication entries, art direction, type, spatial positions, popup behavior, links and all other modules remain unchanged. Await authenticated preview confirmation and visual acceptance.


## Book-opening sequence (15 December 2026)
Reference directly inspected: original user upload `1000579128.mp4`, 1600×1200, 10.72 seconds. It shows a dark, cinematic close-up of physical book pages, edges and opening motion inside a fullscreen presentation, alternating with a dark contextual portfolio page. The ONEJOE adaptation is an original CSS/Web Animations transition, not a reuse of the video: a faithful cover from the selected publication floats into view, a blank paper leaf swings on its hinge, then the light reading room appears. No fake written pages, book-inside content or fabricated author artwork.

The sequence is triggered only on deliberate homepage card selection; deep links and `prefers-reduced-motion` skip it. Closing during the sequence cancels animation; switchers cancel it too. It is a 1.22-second optional visual on top of the existing native modal, preserving close button, focus, history and links. Playback is never required to read a publication. It is implemented solely in `publications-featured.js` and `publications-featured.css`; all earlier content/assets and the 8-item archive remain unchanged.
