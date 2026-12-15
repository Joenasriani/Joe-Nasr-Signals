# ONEJOE – Future-main internal navigation integration

Date: 2026-12-15; exact time TIME_NOT_RECORDED; timezone Asia/Beirut.
User instruction: “We should connect the new links as if newwebsite is main.” Implement the `newwebsite` preview as a self-consistent future public homepage without merging it to `main` or switching DNS.

## Rationale
After the six-row legacy homepage category directory was removed, common navigation surfaces still pointed primarily to standalone archive pages. The new visual homepage sections were therefore bypassed. This is a navigation integration correction, not a request to delete standalone archives.

## New primary homepage targets (same-origin, root-relative)
- About → `/#about`.
- Media → `/#selected-work` (commercial films, with Animation & CGI within the same section).
- Interactivity → `/#interactive-featured`.
- Music → `/#music-featured` (four selected items lead to popup with all 82 source entries).
- Publications → `/#featured-publications`.
- Credentials → `/#learning`.
- Training & Lectures in the footer → `/#training`.
- Signal Map → `/#signal-map` (unchanged).
- Contact → `/#contact` (unchanged).
- Tools & Technologies footer → `/tools-technologies/` (existing standalone detail page; no dedicated homepage module).
- Animation & CGI standalone “Return to Media” / brand backlink → `/#animation-cgi-featured`.

## Scope
- The six links in the homepage header and six in the six-node visual Signal Map navigate to current curated homepage sections.
- Existing footer website index links on all eight relevant homepage and collection pages navigate primarily to the above curated modules; labels and styling remain unchanged.
- Seven collection-page “Back to Signals” links go directly back to their corresponding curated module instead of always resetting to top. Brand logos still return to the homepage top.
- Where collection headers used `aria-current="page"` on a link now pointing to the homepage, the stale current-page attribute is removed rather than mislabeling a different page as current.
- All links use root-relative routes and fragments, never preview-specific Vercel hosts, so the same paths work if `newwebsite` eventually becomes production.
- Original source/collection URLs remain reachable through **Explore full collection**, original video/book/project links, and direct route navigation. Individual content cards, archive search, popup data and underlying source content are unmodified.
- Do not rewrite or remove canonical URLs, hreflang, JSON-LD, identity data, sitemap, redirects, /llms.txt, analytics or SEO documents. Preview is not production.

## Files
`index.html`, `video-campaigns/index.html`, `animation-cgi/index.html`, `interactive-projects/index.html`, `music/index.html`, `publications/index.html`, `certifications/index.html`, `training-workshops-lectures/index.html`, `tools-technologies/index.html`, `docs/FUTURE_MAIN_NAVIGATION.md`.

## Test
Check 6 menu routes, 6 visual Signal Map routes, footer routes and exact collection back links; verify target anchors unique in homepage, no missing local routes, no URL to protected preview host, and unchanged canonical/structured identity. Check representative navigation from a subpage to each homepage module, desktop and mobile. Commit only to newwebsite and distinguish source/browser evidence from Vercel READY/protected UI.

## 15 December follow-up: lower-page consolidation

The redundant lower modules have now been removed. About remains `/#about`; `/#practice` is a retained About anchor. The full client lists moved below Media at `/#client-bank`. Original source-record fragments route to the corresponding collections. See `HOMEPAGE_CONTENT_CONSOLIDATION.md` for the content-preservation map.
