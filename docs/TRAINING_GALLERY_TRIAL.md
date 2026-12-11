# Training photograph trial

Scope: `newwebsite` preview only. This adds a dedicated gallery to the homepage's existing training links. It does not change the standalone training history, protected identity records, canonical metadata, JSON-LD, catalogue data or the production branch.

## Four photographs after feedback

Joe approved the darker grade and removed S22, the tall desk/projection photograph, from the active gallery on 11 December 2026. Only S53, S48, S10 and S55 are now included, in that order. Original source files and historical trial packages are preserved; S22 must remain excluded from later gallery expansion. `assets/training-trial/photos.json` records each delivered image's title, description, path and actual dimensions. Each entry now contains only the approved graded sRGB WebP. The Original / Graded review switch and original preview assets were removed after approval. These are website derivatives; original source files and edited masters remain separate from the website.

The current grade is baked into the photo assets. The gallery applies no exposure, contrast, sharpening, bloom, lighting, tone mapping or CSS filter. Each photograph retains its full-frame proportions. The renderer does not fill transparent edges, stretch faces or crop room context.

## Organization list before photographs

The popup now presents the complete existing organization list from `training-workshops-lectures/index.html` before the gallery. All 34 displayed name/audience pairs and their order are preserved: Government / Institutions (15), Companies / Media / Education (17), and Additional Training Engagements (2). These are displayed records, not a claim of 34 independent clients; same-engagement, provider/delivery-route and sponsorship qualifications remain visible. The older 25-record homepage/identity projection is unchanged.

## Interaction and dimensions

Ordinary homepage training links open a native modal dialog. Their existing `/training-workshops-lectures/` URLs remain available without JavaScript and for modified clicks. The dialog has a separate full-history link. `/#training-gallery` opens the gallery directly for review; closing a direct entry clears this gallery fragment. Opening from a normal homepage link leaves its previous fragment unchanged. Close and Escape return focus and the underlying page's scroll position.

Only the approved graded photographs are delivered by the gallery. Joe authorized implementation of the new equal-height composition and requested its live preview on 11 December 2026; visual acceptance remains pending his review. Every photograph has the same apparent height: 150 CSS pixels at stage widths of 760 pixels and above, 120 pixels below that breakpoint, with a shared reduction on exceptionally narrow screens so the full frames still fit. Width is derived directly from each source aspect ratio. Selecting, hovering or moving an image never enlarges it, changes its ratio or alters its grade.

The composition is an asymmetric field of four front-facing Three.js planes. Selecting a photograph changes the whole arrangement: its neighbours move first, then it settles into the space. Each image keeps its authored location in the field rather than moving into a repeated central slot. A modest arrival sequence runs when the gallery enters view. Dragging moves the layers at different rates and advances selection on release; a small pointer response conveys depth while keeping the photographs' heights equal. There is no separate enlarged viewer. Native photo buttons, numbered controls, Previous / Next and the stage's Left / Right, Home and End keys all select the same four records.

Motion occurs on arrival or interaction; there is no autoplay, continuous spin or idle render loop. Reduced-motion mode applies the chosen composition immediately. Offscreen and hidden-tab rendering pauses, and resources are released on closing. Native text, photo buttons, captions and focus management remain outside the canvas. The fallback renders all four native images using the exact same geometry and animation function as Three.js. WebGL context loss switches to those existing images without changing the composition or selection.

Continuity: Joe rejected the earlier shallow row. He then clarified that his two supplied videos establish the level of design and interaction, rather than an exact template to copy. The first builds an authored photographic collage; the second gives selection a deliberate sequence and reveal. Joe requested ideas, specified equal heights and small/small-medium sizes, then explicitly instructed implementation and live preview of the proposed arrangement that makes room. The previous request to retrieve an exact earlier template is superseded. This thread remains restricted to the training photo library.

The organization list, manifest and four graded WebP files remain unchanged by this design replacement. The remaining collection is still on hold. Numerical validation checks all selection-state transitions for fixed heights, full containment and an unobstructed selected photograph; it is separate from browser and GPU validation.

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
