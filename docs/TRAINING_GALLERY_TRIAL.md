# Training photographic collection

Scope: `newwebsite` preview only. This adds a dedicated gallery to the homepage's existing training links. It does not change the standalone training history, protected identity records, canonical metadata, JSON-LD, catalogue data or the production branch.

## Trial history and authorized expansion

Joe approved the darker grade and removed S22, the tall desk/projection photograph, from the active gallery on 11 December 2026. The initial approved gallery contained S53, S48, S10 and S55. Later that day he explicitly authorized grading and adding the remaining agreed photographs, reducing gaps and improving movement on the `newwebsite` preview.

The expanded collection contains 38 photographs in the existing selected order: the four approved grades, whose original 1024-class WebP bytes are unchanged, and 34 newly graded original source files. S22 remains excluded. S43 is the collection's video and is outside this photograph-grading pass; it remains unprocessed. No new selection or deduplication was performed. Original source files and historical trial packages are preserved.

`assets/training-trial/photos.json` retains its established path and records each delivered image's title, description, source order, actual dimensions and two sRGB WebP sizes. The four approved main assets remain in `assets/training-trial/`; the new photographs and small variants are in `assets/training-collection/`. The Original / Graded review switch and original preview assets were removed after trial approval. Original source files and lossless edited masters remain separate from the website.

All 38 source hashes were verified. Each of the 34 new originals was visually inspected before adjustment. The new grades use the exact approved shared tone curve and split tone, with individual restrained exposure, saturation and white balance. Untouched originals retain their metadata, color profiles and any MPO auxiliary frame. Full native-resolution edited TIFFs retain the source profile; website WebPs are converted to sRGB, capped at native dimensions and exported at 512/1024 long edges. Existing screenshot-padding boundaries and complete selected collage panels are retained, with four tiny edge corrections restoring real photographic content. There is no new face crop, perspective warp, sharpening, restoration, generated detail or upscaling.

The current grade is baked into the photo assets. The gallery applies no exposure, contrast, sharpening, bloom, lighting, tone mapping or CSS filter. Each photograph retains its full-frame proportions. The renderer does not fill transparent edges, stretch faces or crop room context.

## Organization list before photographs

The popup now presents the complete existing organization list from `training-workshops-lectures/index.html` before the gallery. All 34 displayed name/audience pairs and their order are preserved: Government / Institutions (15), Companies / Media / Education (17), and Additional Training Engagements (2). These are displayed records, not a claim of 34 independent clients; same-engagement, provider/delivery-route and sponsorship qualifications remain visible. The older 25-record homepage/identity projection is unchanged.

## Interaction and dimensions

Ordinary homepage training links open a native modal dialog. Their existing `/training-workshops-lectures/` URLs remain available without JavaScript and for modified clicks. The dialog has a separate full-history link. `/#training-gallery` opens the gallery directly for review; closing a direct entry clears this gallery fragment. Opening from a normal homepage link leaves its previous fragment unchanged. Close and Escape return focus and the underlying page's scroll position.

Only graded photographs are delivered by the gallery. Joe authorized the equal-height composition and subsequently its expansion; visual acceptance of the expanded preview remains pending his review. Every photograph has the same apparent height: 150 CSS pixels at stage widths of 760 pixels and above, 120 pixels below that breakpoint, with a shared reduction on exceptionally narrow screens so the full frames still fit. Width is derived directly from each source aspect ratio. Selecting, hovering or moving an image never enlarges it, changes its ratio or alters its grade.

The composition is a finite horizontal photographic field of front-facing Three.js planes, arranged in two staggered courses on wider screens and three on narrow screens. Unequal course starts and varying vertical offsets avoid aligned columns. Typical horizontal gaps are 23–34 pixels; selection makes a small amount of local space without changing image dimensions. Dragging translates the shared world with velocity-based deceleration and bounded travel. Horizontal trackpad movement and Shift-wheel also browse the field; normal vertical scrolling remains available. Selecting a photograph pans only as far as needed to keep it fully readable. There is no separate enlarged viewer. Native photo buttons, a compact scrub control, Previous / Next and the stage's Left / Right, Home and End keys reach all 38 records in the preserved order.

Motion occurs on interaction; there is no autoplay, continuous spin or idle render loop. Reduced-motion mode applies the chosen composition immediately. Offscreen and hidden-tab rendering pauses, and resources are released on closing. Native text, photo buttons, captions and focus management remain outside the canvas. The fallback uses the exact same geometry and animation function as Three.js. WebGL context loss switches to those native images without changing composition or selection.

Loading prioritizes visible photographs, then nearby ones, with three concurrent decodes, a 22-image decoded budget and an 18-texture GPU budget. The 512-pixel export is used when sufficient for displayed size and capped pixel density; otherwise the 1024-class source is used. The native field becomes usable before the optional GPU renderer finishes initializing. Distant decoded images and textures are released rather than keeping the entire collection resident.

Continuity: Joe rejected the earlier shallow row. He then clarified that his two supplied videos establish the level of design and interaction, rather than an exact template to copy. The first builds an authored photographic collage; the second gives selection a deliberate sequence and reveal. Joe requested ideas, specified equal heights and small/small-medium sizes, then explicitly instructed implementation and live preview of the proposed arrangement that makes room. The previous request to retrieve an exact earlier template is superseded. This thread remains restricted to the training photo library.

The organization list and four approved main WebP files remain unchanged. The former hold on the other photographs is superseded by Joe's explicit expansion request. Numerical validation checks all selection-state transitions for fixed heights, full containment and an unobstructed selected photograph; it is separate from browser and GPU validation.

## Dependency and colour management

Three.js **0.187.0** is pinned under `assets/vendor/three/`, with its MIT license and package integrity record in `VERSION.json`. Only the two upstream WebGL ES modules are included. This upstream version does not publish minified builds. These files are unmodified; WebGPU, example loaders and external CDNs are not used. The modules and photo assets load only when this gallery opens.

The scene explicitly uses:

- `texture.colorSpace = THREE.SRGBColorSpace` for the approved photo textures.
- `renderer.outputColorSpace = THREE.SRGBColorSpace`.
- `renderer.toneMapping = THREE.NoToneMapping`, with exposure 1.
- White `MeshBasicMaterial`, `toneMapped: false`, `opacity: 1` and `transparent: true`.
- An orthographic camera whose units match CSS pixels, so depth cannot enlarge a selected photo beyond its display limit.

Official references checked during implementation:

- [Three.js colour management](https://threejs.org/manual/pages/color-management.html)
- [WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html)
- [MeshBasicMaterial](https://threejs.org/docs/pages/MeshBasicMaterial.html)
- [Material toneMapped](https://threejs.org/docs/pages/Material.html#toneMapped)

## Verification and release boundary

JavaScript syntax, real-browser interactions and responsive framing are checked separately from repository deployment. The ONEJOE living register records the reviewed commit, preview deployment and live-browser results after publication. A local implementation or a successful preview deployment does not establish production changes, public indexing or live browser behavior. No production merge is part of this trial.

## 2026-12-11 – three-photo monochrome / yellow study

Record: `TRAINING-STUDY-MONO-YELLOW-20261211-01`. Focused verification recorded at 2026-12-11 15:33:00 Asia/Beirut (UTC+02:00).

Joe authorized a three-photo trial before deciding whether to replace the full collection. The explicit preview route is `/?training-study=mono-yellow#training-gallery`. It loads only `assets/training-monochrome-trial/photos.json`, in the exact order **S55 (coaching), S03 (group), S53 (venue)**. The normal route retains the existing 38 colour photographs and their established order. The study is **pending user review**; applying it to the remaining photographs is not authorized by this trial.

Study processing uses native-resolution, full-frame source copies, monochrome conversion and manually drawn yellow marks using **#FFD21F**, following the existing hero's treatment. The study does not generate or reconstruct photographic detail. Source originals remain separate and unchanged. Six separate sRGB WebP exports provide main and 512-pixel variants; no study asset replaces a default collection file. The existing gallery engine, equal-height presentation and controls are reused, with no enlarged viewer. Yellow control accents and the #151E25 surface are scoped to the study flag; the organization list is unchanged.

Focused checks confirmed all six files are WebP with embedded sRGB profiles and that the main dimensions match the manifest: S55 1024×683, S03 1024×589, S53 861×451. Configuration checks selected three records for the study route and 38 for the normal route. The default manifest and all 76 default WebP files match their repository baseline byte for byte. The actual study dimensions passed 180 selection/transition geometry checks across 240–1120-pixel widths, preserving proportions and full selected-frame containment. These are source, asset and geometry checks; deployment, live-browser behaviour and user acceptance remain separate verification stages.

## 2026-12-11 – rejected photo marks and full monochrome authorization

Record: `TRAINING-STUDY-MONOCHROME-20261211-02`. The removal instruction was recorded at 2026-12-11 15:37:03 Asia/Beirut (UTC+02:00).

Joe rejected the yellow scribbles on the photographs and instructed their removal. The immediate request concerned plain black-and-white versions of the same three photographs, S55, S03 and S53. Before a separate three-photo correction was published, he extended the scope to the complete collection below. Branded **#FFD21F controls** remain; the rejection concerned marks on the photographs.

Follow-up record: `TRAINING-COLLECTION-MONOCHROME-20261211-03`, recorded at 2026-12-11 15:38:40 Asia/Beirut (UTC+02:00). Joe then explicitly authorized **all 38 photographs** in black-and-white, with consistent contrast and black/white balance, and their replacement of the default gallery photographs. This supersedes the three-photo approval hold. The established 38 IDs and order remain unchanged; S22 stays excluded and S43 remains the unprocessed video.

The controller is configured to load `assets/training-monochrome/photos.json` as its default 38-photo collection. Earlier `training-study=monochrome` and `training-study=mono-yellow` queries are harmless and now select that same full collection; they no longer select a three-photo trial. The gallery engine, equal-height dimensions, organization list and no-enlargement behaviour are unchanged. Brand-yellow controls and the charcoal surface apply to the standard gallery, with no photo overlays.

Status at this configuration update: full-collection monochrome processing and replacement are **authorized**. Completion of monochrome processing/export, contrast matching, preview publication and live-browser verification are separate steps and are not established by this update. No production merge is included.

### Saved asset verification – 2026-12-11 15:42:29 Asia/Beirut

The full38-photo monochrome set is now rendered from the original source files. All38 source hashes remain unchanged. Native-size sRGB TIFF edited copies are saved separately; all76 website variants are WebP with embedded sRGB profiles, native-capped dimensions and neutral decoded grayscale channels. The38 IDs, order, photograph bounds, captions and main export dimensions exactly match the existing gallery. Superseded marked-photo trial assets are removed from the current branch files. The shared monotone curve strengthens tonal separation while per-image exposure and the S10/S52 dark-room settings preserve the dim-room character. No photo overlays, generation, restoration, sharpening, denoising, geometry changes or new crops are applied. Preview publication and live-browser verification remain separately recorded in the living register.

## 2026-12-11 – selected organizations on the homepage

Joe approved a compact shortlist directly after the hexagonal Signal Map. Nine names from the existing training organization list appear in three columns above 1000 pixels, two columns from 601 to 1000 pixels, and one column at 600 pixels and below. The selection is Government of Dubai Media Office, Dubai Police, Abu Dhabi Police, Ministry of Interior, Emaar Hospitality Group, Cartier Middle East, ITP Media Group, GEMS Education and American University in Dubai. The heading describes organizations trained; it does not claim nine separate direct client contracts.

At Joe's follow-up request, each name includes a smaller department or audience subtitle copied exactly from the existing full organization list. Audience and program labels retain their original meaning, including GEMS Education's Canon-Sponsored Education and American University in Dubai's Media Workshop Participants. No department names are inferred.

Every name opens the same existing native training dialog. Its boundary expands from the selected link into a full-screen panel, then reveals the content. Close and Escape reverse the transition and restore the initiating link's focus and the homepage scroll position. Reduced motion and unavailable animation support use the native dialog immediately. Modified clicks and JavaScript-free navigation retain the existing standalone training-history URL. Direct `#training-gallery` entry remains supported.

The expansion coordinates use the full viewport width so the initial boundary remains aligned with the selected row when the browser's page scrollbar is replaced by the fullscreen dialog.

The full dialog's 34 organization/audience records, their qualifications and order, and the 38-photo monochrome collection remain unchanged. This change introduces no new photo selection, grading, gallery geometry or GPU rendering behavior. Existing source validation confirms the complete dialog markup, photo manifest, assets and rendering modules are unchanged from `908d2bf52f7368cd53afd111fea05a2759e3a75f`. Deployment and browser interaction results are recorded separately in the living register. Scope remains the `newwebsite` preview branch only.

## 2026-12-11 – warm off-white homepage training strip

Joe approved changing the homepage training shortlist to the same warm off-white `--nw-paper` (#F1EFEA) surface used by the Brand module, keeping Explore Signals in its existing position. Organization names and arrows use the dark site colour; department labels and supporting text use a readable muted grey. The small Training / Workshops / Lectures label uses dark lettering on brand yellow, with yellow hover underlines and the existing light-section focus colour. The responsive grid, copy, section order, animation, dark training popup and all gallery content remain unchanged. This is a CSS-only visual change plus this record, on `newwebsite` only.
