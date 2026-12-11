# Interactive credential archive

## Scope and reference

Joe selected the second uploaded reference, `1000578170.mp4`, on 11 December 2026 and requested stronger user interaction. The reference uses a dense wall of front-facing images, movement in two directions, a connected transition into a large detail view, an index and a return to the overview. The surrounding blue/olive presentation frame and multicoloured title glitch are not part of this implementation.

This is a progressive enhancement of the existing `/certifications/` page on `newwebsite`. The initial archive delivery lacked the requested homepage popup. Joe clarified on 11 December 2026 that it must open like the Training page, and that the homepage title should pair with “Who I trained.”

The homepage now has a separate “What I’ve learned.” entry immediately below Training, with the “Certifications & Credentials” label and “Courses, qualifications and professional recognition.” description. Its full surface opens an animated fullscreen dialog. The header, hexagon and other existing certification links use the same dialog. Course completion evidence remains distinct from organizations Joe trained. The production branch, protected identity metadata and credential catalogue remain outside the change.

The dialog reuses the existing archive in an embedded view, with its redundant site navigation and footer hidden. The original `/certifications/` route remains the standalone canonical collection and the normal-link fallback. Loading is deferred until the first opening, then retained so the wall and filters survive closing and reopening. Same-origin messages coordinate readiness and Escape: a focused document closes first; a further Escape closes the collection. The surrounding homepage retains its position and regains focus when the collection closes.

## Documents and records

The archive uses the existing 65 records and their existing PDF evidence: 63 course completions, one academic qualification and one professional recognition, across nine disciplines. The undated SimLab entry remains undated. Exact titles, issuers, date precision, completion/award dates, credential IDs and source URLs are retained. Source order remains the established newest-first ordering within each discipline.

`scripts/render_credential_previews.py` renders each complete first PDF page to two sRGB WebP sizes, at 480 and 1600 pixels on the long edge. All 65 current PDFs have one page. Native PDF rotation and full page proportions are preserved. There is no generative editing, crop, reconstruction or recolouring. The original PDFs and machine-readable `credentials.json` and `collection-schema.json` are unchanged.

The 130 previews total 5,433,954 bytes; the smaller previews account for 812,010 bytes. The wall uses the smaller files. Full previews are requested when a document is selected. `archive-manifest.json` connects the derivatives to their source records. Each source PDF hash was checked before and after rendering. These documents are evidence; the new viewer does not imply issuer authentication.

## Interaction

The Explore view is a finite masonry wall with proportional certificate images. Pointer dragging, touch gestures, wheel movement and arrow keys move through it. Zoom controls and a reset action make navigation explicit. A movement threshold prevents dragging from opening a certificate. Touch supports two-pointer zoom. Browser zoom remains available through Ctrl/Command-wheel. Wheel input passes back to page scrolling at the wall boundary.

Selecting a certificate animates its image into a native full-screen dialog. Metadata, the original PDF link, a certificate index, previous/next navigation and a readable image appear together. The preview can be enlarged without changing its source proportions. Close and Escape return focus and page position; the wall keeps its browsing position. Reduced motion uses immediate movement and transitions.

The existing search and discipline filter remain authoritative: the wall follows the same static record visibility as the List view. The original 65 HTML records, category grouping and existing filtering code remain intact. The All records link opens the readable List view. If the enhancement is unavailable, the existing complete list and PDF links remain usable.

The wall uses native image elements and composited transforms. Its appearance does not depend on a GPU-only canvas, and the text and controls remain normal browser content.

## Verification

Source checks confirm all 65 static record blocks, nine category groups, JSON-LD, canonical metadata, inline filtering code and original catalogue files match the prior branch state. All 130 derivatives decode successfully and map to the exact source records. JavaScript syntax and whitespace checks pass. Preview deployment, browser interaction results and remaining verification limits are recorded separately in the ONEJOE living register.
