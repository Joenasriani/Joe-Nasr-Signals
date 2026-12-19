# Spatial modules preview

Date: 2026-12-16. Branch: `design/spatial-modules`.
Base: `newwebsite` at `974f346903a9d38528a07ca982f9f06ff53f298c`.
Review branch only. No merge into newwebsite or main is authorized.

## Changes

- Explore Signals was removed at Joe’s request after preview review. Hero CTA goes directly to Selected Work; obsolete Signal Map footer links are removed throughout. Legacy archive/method fragment anchors remain invisible navigation targets.
- Interactive artwork frames are square on the homepage, continuation shelf and 67-record archive. Original artwork is contained rather than cropped. Selecting archive artwork opens its original content and launch links with an image transition; closing returns focus and scroll position.
- Publications now uses a persistent swipe/drag shelf. Picking a cover lifts it into a hinged opening; closing returns it to its original place. Desktop shows a paper spread; mobile keeps a full-width readable page. Research references remain separately labelled.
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

## Book shelf and Reasoning & Logic additions

2026-12-16: Replaced the ambiguous introductory book animation with a persistent five-volume shelf, native touch scrolling, mouse drag, keyboard and arrow controls. Selection carries the actual cover into a hinged opening, then retains the description and original destination links. Closing reverses the sequence and restores scroll and focus. Reduced motion keeps the complete content without animation. This presents publication information, not invented interior pages or full book text.

Verified the public Reasoning & Logic collection and its three additional destinations by direct HTTP. Added Mamdani: From Zero to Hero, Generative Music Systems (research study) and ICF-AI (Research Reference Edition v1.0.1). Existing Composer’s Prompt, Manipulation and Dorking are not duplicated. ICF-AI’s reference edition is distinct from the existing DOI protocol record, which is preserved unchanged. Homepage: five actual-cover volumes plus two separately presented research references. Archive: eleven records, retaining all six DOI records. Original image sources and hashes: assets/publications-featured/reasoning-library-sources.json.

Book lifecycle tests cover 1440/768/390/360, pointer drag, dispatched mobile touch swipe, pick/open/close, rapid cancellation, same-position and focus return, reduced motion, archive covers and no horizontal overflow. Local emulation is not a physical-phone test. Music remains unchanged. Preview branch only; no merge authorized.

2026-12-16 cover correction: Joe confirmed these are all his books with cover designs. ICF-AI now joins the main shelf and uses its exact typographic cover from the bookstore, rendered from original HTML/CSS, not a replacement design. Six books share the pick/open interaction; Quest-XSA remains the separate research reference. Original scholarly/edition labels and DOI records are preserved.

2026-12-18: Joe asked for Quest-XSA to be treated exactly like the other books. It now sits on the shelf as the seventh volume (counter 1 / 7, footer "Seven publications") and shares the pick/open interaction. Its cover is the same site-made typographic design rendered to an image (assets/publications-featured/quest-xsa.webp); it is still not the original report cover. The separate Research row and its styles were removed.

## Book animation stability – 2026-12-16

User requested a realistic, glitch-free opening on desktop and mobile. Fixed interrupted closing so it reverses from the current hinge angle instead of jumping to fully open. The cover now remains physically hinged at 180 degrees: its inside is the left page on desktop; the readable description remains on the right. Mobile retains a full-width description. Removed the disappearing-cover handoff and empty outer-frame outline; softened perspective to keep the rotating cover clear of the reader header. Cover travel uses actual contained-image bounds, preserving artwork proportions. Scrollbar compensation avoids layout shifts; close retains reading scroll until return. Window/orientation changes settle interrupted motion safely. Stale animation cleanup is isolated per flying cover; finished animations are released. Content links stay inert until the book opens.

Expanded lifecycle checks exercise all six books at desktop/mobile, interrupt mid-lift and mid-hinge, resize across the mobile breakpoint, switch reduced motion during opening, preserve focus/scroll and check no lingering flights or animations. Tests verify UI behavior; physical device/Safari performance is not established. Separate branch only; no Music changes.

## Consolidation into newwebsite – 2026-12-16

Joe authorized the final fixes and consolidation into `newwebsite`; production `main` remains outside this release. This supersedes earlier no-merge notes for `newwebsite` only. The final pass includes individual module typography, stacked footer name, six-book browsing inside the reader, removal of the duplicate footer LinkedIn link, the nine original main-site Q&As at `/faq/` with an editorial popup, and interruptible eased section navigation. Music’s approved gallery is retained.

Compatibility anchors `practiceTitle`, `archiveTitle`, `faqTitle`, `client-bank-title`, and `methodTitle` now resolve to the corresponding retained sections. Native links and original content remain intact. FAQ page/schema parity, popup navigation, local responsive navigation and site-integrity checks passed. Earlier book lifecycle checks cover desktop/mobile emulation. Hosted preview verification remains pending Vercel authentication; do not describe it as live-tested. Retain the source branch until that check is complete. No broad asset deletion is justified: working assets and historical evidence remain preserved.

## Popup navigation and training simplification – 2026-12-16

Joe approved the remaining UX refinements, explicitly excluding photograph enlargement. The training dialog now leads with the existing small-photo scene; organizations follow in a collapsed disclosure. Swipe/drag, arrows, caption and count remain; the redundant range slider is removed. Organization links retain normal full-page navigation. Homepage actions now identify collection, popup and archive destinations more clearly.

Homepage dialogs and the book/project archive dialogs share browser-history handling: opening adds one step, changing the selected item replaces it, Back closes and Forward restores. Book/project selection survives a refreshed shared URL. Existing close cleanup retains focus/scroll return. Project archive details provide previous/next navigation. Music layout is unchanged; its iframe is replaced when opening/closing to prevent embedded navigation from adding unwanted history steps and to unload playback.

Local Chromium navigation checks passed at 1440, 768, 390 and 360 pixels; book lifecycle checks also passed at all four widths, including animated cancellation, selection and return behavior. Site integrity and seven homepage consolidation checks passed. These are local/emulated results, not physical-device or hosted-preview verification. Production main remains unchanged; hosted preview access still requires authentication.

## Live-audit corrections – 2026-12-16

The authenticated desktop audit of e1d0570 identified UX01–08 in the ONEJOE living register. This pass fixes the approved findings on `newwebsite` only:

- Archive previous/next stays within the visible search/discipline results. Closing preserves the original result and focus.
- Full-screen archive project details use the selected-project visual language. Diorama, Ascension, Spatial Tetris XR and Brick XR Builder carry the existing homepage launch destinations into both archive HTML and the JSON catalogue.
- Campaign detail has one archive action below its collection. Project source disclosures omit links already shown as actions, start collapsed, and omit generic cover/source-listing labels; evidence remains in source records.
- Six covered volumes precede five distinct DOI research records. Navigation targets real group headings. Scholarly labels, original IDs, DOI links and full structured titles remain; ItemList order follows the visible order.
- Publication verification notes move into Background, credits & sources. Manipulation's title is shortened visually without losing its subtitle or structured full title. Archive covers use their actual dimensions and modest paper edges.
- Contact offers the established Joe account, joenasr@gmail.com, alongside LinkedIn. No account/profile changes or messages sent.
- Project action and archive-index arrows use SVG rather than relying on a font glyph. Music and small training photo presentation remain unchanged.

Verification: `test_collection_ux.py` and `test_popup_navigation.py` pass at 1440/768/390/360. Animated `test_book_library.py` passes at 1440/390, covering cancellation, switching, resize and return. Seven consolidation tests, JS syntax, whitespace and site integrity pass (13 pages, 9 canonical routes, 274 internal targets). Local screenshots reviewed for desktop covers and mobile project detail. These tests do not establish physical-device performance or game playback. Hosted deployment verification is recorded separately in the living register after publication.

## Campaign archive responsive correction – 2026-12-16

User screenshot exposed a missed visual regression: 100–150px cinema thumbnails overflowed the 30–64px number column and overlapped titles/tags. Fixed only the campaign archive grid: explicit media column on desktop/tablet; media row, full-width content and actions stacked on phones. Scoped selectors leave Music unchanged. Regression checks inspect all 200 rendered cards for thumbnail/content/action overlap and row/document overflow at 320, 360, 390, 412, 600, 601, 768, 1000, 1001 and 1440px; filtering and preview selection also pass. Local 390px and 1440px screenshots visually reviewed. These are Chromium responsive checks, not a physical-phone test. This corrects the previous verification gap; prior popup tests did not validate archive row layout.

## Archive scope correction – 2026-12-16

Campaign Video index previously displayed the entire shared video inventory. It now uses an explicit 91-record brand/campaign selection, with animation/CGI/motion records presented separately. Animation archive contains 71 records: the previous 73 minus two recordings whose documented contribution is music composition (U0YPG5fVHSs and _FD4iFGqSHY). No source videos or source category evidence deleted; all 201 remain in shared videos.json. Animation links now explicitly identify the separate brand-film destination. Static fallback lists, runtime filters, counts, homepage animation count and campaign ItemList count match their displayed scope. Added scope regression verifying membership, no overlap, featured entries and static/catalogue parity. Responsive campaign checks pass ten widths after filtering the scope; integrity passes with 272 internal targets.


## Cross-module journey audit – 2026-12-16

Scope: newwebsite only; Music gallery and small training photographs preserved. Homepage brand-film continuation now uses the same 91-record campaign selection as the archive, retaining both original source playlist JSON blocks unchanged. Campaign related films respect search/category results, filtering out the active film unloads and hides its player, and Close/Escape closes the panel and returns to its originating result. A failed catalogue request retains the 91-record static list. Animation continuation selection scrolls back to the stage and pagehide unloads the player. Directional link/control glyphs are replaced by font-independent SVG on non-protected surfaces.

Verification: ten routes at 360/390/600/768/1024/1440 in local Chromium, no document overflow or JS exceptions; filtered campaign/animation selection and player teardown, campaign data-failure fallback, 91-record homepage shelf. Book lifecycle and popup navigation pass 1440/768/390/360, including rapid interruption, resize, Back/Forward, refresh/deep links, focus and scroll return. Spatial module checks pass those four widths plus normal-motion cancellation. Seven homepage consolidation tests, catalogue scope and site integrity pass. Screenshots reviewed at mobile and desktop sizes after allowing lazy images to load. External players are stubbed in local tests: these results do not establish streaming, WebGL gameplay, Safari, or physical-device performance. Historical test_collection_flow.py still targets the removed eight-item publication popup and duplicate training shelf; its old expectations are superseded by book, popup, spatial-module and journey tests, not reported as passing.

Hosted follow-up: Astronaut I4TlqhBYJiU returned YouTube's explicit owner-disabled embedding message. Marked only that verified item external-playback in its catalogue/tile; primary available action reads Watch on YouTube, with no unusable embedded Play control. No YouTube account settings changed. Other films' streaming availability is not implied.
