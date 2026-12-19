# Signals: experimental website

Scope: `newwebsite` only. Main, production domains, identity records, JSON-LD, catalogue records and the Arabic branch are separate from this experiment.

## Direction implemented

The complete yellow sketch portrait remains at its natural aspect ratio and spans the viewport. Small yellow strokes draw once and respond gently to a fine pointer. Mobile gives the artwork and headline separate space.

A four-project, asymmetric media gallery is titled “Ideas that move brands.” It features Adidas TERREX MENA, Bloomingdale’s with Rhea Jacobs, Chopard Ice Cube and Elie Saab × Emaar. Opening a project presents its source-grounded description and attribution beside larger media. Embedded video loads only after selecting Play video; closing the viewer removes it. Chopard uses the inline player after its Allow embedding setting was enabled, saved and reopened in YouTube Studio at the user's explicit request. Native links and the gallery footer lead to the campaign and video collection. This selection follows the user's request to keep this module focused on media; Interactivity and Music remain separate areas of the site.

Each individual project view includes a horizontal video strip below the main presentation. Its entries come only from @Joenasr's ‘Showcase: Creative Brand Advertising Projects’ playlist, in playlist order. Live YouTube verification on 10 December 2026 found 61 playlist entries with one unavailable video hidden; all 60 available entries were included at that date. The current website continuation follows the curated 78-entry campaign archive; the playlist projection has 59 entries after one owner-directed removal on 19 December. Original membership and observation provenance are preserved in Git history; `NEWWEBSITE_PLAYLIST_SOURCE.json` records the website projection and dated observation counts. Thumbnail cards have no visible play overlays; the whole thumbnail remains a video control with an accessible label and keyboard focus ring. Frames are large on desktop and span the available viewport width on mobile, so films can be watched in place. The reel uses near-black framing with slim neutral edges and compact spacing above and below each image. Titles and their existing frame numbers sit underneath; focus indicators and scrolling controls use neutral colors. Cards load a YouTube player when selected, share one active player with the featured video and clear playback when the viewer closes. The strip supports touch scrolling and Previous/Next controls, with reduced-motion handling. Videos explicitly reported as non-embeddable use a direct YouTube link.

Project presentations use their content height and normal-flow copy, with compact internal spacing and a deliberate responsive gap before the complete reel module. This removes the viewport-height gap seen in the supplied Elie Saab screenshots while keeping the main film and its project details together above the strip. The main player uses its cover's aspect ratio and retains the control row as a Stop video button, keeping the layout stable when switching between the main player and strip videos.

The reel heading, “More brand films.”, sits directly above the frames. The existing playlist link, video count and Previous/Next controls form a compact footer below the video row and captions. The complete reel section, including its heading, has its own responsive separation from the main project above.

The six-area Signal Map pairs its existing heading with six native SVG navigation links. Its original geometry, artwork and destinations remain available on desktop, tablet and mobile, with hover/focus highlights and larger labels on small screens. The category list uses one yellow hover/focus highlight. Existing background, practice, archive, clients, FAQ and resource sections remain available under their established anchors.

Navigation is shared across the eight pages, with a compact mobile menu and contact destination. Featured collection images use verified local originals at natural proportions. Canonical metadata remains https://joenasr.me/ and preview indexing protection remains a deployment responsibility.

The homepage's existing training links progressively open a separate training dialog with the complete existing organization list above four approved graded photographs. Following Joe's review of the two design references, the library uses an asymmetric equal-height composition whose photographs make room around the selected image. All frames remain 150 CSS pixels high on desktop and 120 on mobile (shared reduction only for exceptionally narrow widths); widths follow the native ratios. Selection changes position and depth, never scale or grade. Three.js and native-image fallback share the same geometry and motion. Joe explicitly authorized this replacement and a newwebsite live preview on 11 December 2026. The earlier request for an exact template is superseded by his clarification that the clips establish design quality. Scope, accessibility, dependency provenance and colour handling are documented in `TRAINING_GALLERY_TRIAL.md`.

## Reference observations and adaptations

| Provided reference | Observed sequence | Adaptation |
| --- | --- | --- |
| 1000577882.mp4 | Full-width media, sparse text, light/dark chapters | Large media and deliberate section contrast |
| 1000577884.mp4, 4–9s | Project grid expands into dark view with fixed copy beside media | Focused project dialog, scrollable media, clear close |
| 1000577885.mp4, 16–25s | Mobile becomes a vertical large-image sequence | Stacked full-width gallery and reorganized hero |
| 1000577886.mp4, 2.2–8s | Hover band follows category with contextual image | Consistent category highlight and related preview |
| 1000577887.mp4, 1.5–4.5s | Point portrait with restrained changing streaks | Small yellow sketch response around preserved artwork |
| 1000577890.mp4, 9.5–10.5s | Spatial overview becomes one focused work | Preview-to-project exploration |
| 1000577893.mp4, 4.5–10.5s | Connected portraits surround a selected focus | Six native navigation links arranged around Signals |
| 1000577892.mp4 | Small identity microinteraction | Reference reviewed; no invented presence/location status added |

Clips were examined through timestamped frame sequences and detailed stills. No assertion is made about the reference sites' implementation libraries.

## Assets and verification

Hero: `/assets/newwebsite-hero(1).webp`, already established in this branch. Source provenance for additional actual project images is in `NEWWEBSITE_ASSETS.json`. The book cover has a WebP delivery copy at its original dimensions.

`preview-responsive.html`, an unlinked, noindex review utility for iframe viewports, was removed on 19 December 2026 before release so it is not published on the canonical site.

Source integrity and JavaScript syntax checks passed before preview publication. Live visual and interaction results will be recorded in the ONEJOE living register after checking the deployed commit. No production merge is authorized by this experiment.
