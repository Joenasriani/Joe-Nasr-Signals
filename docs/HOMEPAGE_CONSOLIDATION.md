# ONEJOE – Homepage narrative consolidation (Phase 1)
Date: 2026-12-15, time TIME_NOT_RECORDED Asia/Beirut.
Branch: `newwebsite`. No production/main release authorized.

## Reason
The new artistic modules already cover Media, Training, Credentials, Ventures, Interactive Experiences, Publications and Music. The lower homepage still displayed an oversized six-row category directory repeating About / Media / Interactivity / Music / Publications / Credentials. Joe directed avoiding duplicate content while maintaining distinctive art direction and asked to continue after Music's four-item popup.

## Action
- Removed **only** the redundant 6-row `nw-editorial` second index block from the homepage. This is a visible presentation simplification, not deletion of the 6 distinct archival categories or any source-record collection.
- Preserved all six original fragment identifiers:
  - `#about` now points to the existing biography/background section, relabeled "About." without changing factual copy or identity fields.
  - `#media` now points to the existing "Ideas that move brands" curated module.
  - `#interactivity` points to "Ideas you can interact with."
  - `#music` points to "Where sound takes shape."
  - `#publications` points to "Ideas on paper."
  - `#credentials` points to the existing "What I’ve learned" module.
- The five non-About incoming anchors are zero-height `aria-hidden` anchor spans with `scroll-margin-top`, immediately before their corresponding modules; these are intentional fragment aliases, not duplicate sections.
- Inside the existing About section, added only three succinct navigational links to the already existing detailed factual sections: `#practice`, `#archive`, `#client-bank`. This keeps individual research/evidence records accessible without creating another directory of categories.
- Existing `#archive`, `#practice`, `#client-bank`, `#linkedin-experience`, `#contact`, all individual source URLs, collection pages, source scripts, author facts, structured identity data and existing modal interactions remain unchanged.
- Retain the existing factual practice, source archive and clients/training sections for now. A separate later creative review can determine whether to consolidate or recompose those record surfaces. Do not silently remove or rewrite them based on this Phase 1.

## Source files changed
`index.html` and `newwebsite.css`, plus this note. No popup, source data, playlist, image, published SEO, canonical URL, JSON-LD, Arabic or protected Signals modifications.

## Acceptance
- Visible duplicate six-row directory absent.
- About and other five incoming fragment IDs each occur exactly once and target the correct existing content.
- Professional practice, public source records, clients/institutions and full collection pages still accessible.
- One clear light About section follows dark Music; original site palette/typography preserved.
- No mobile horizontal overflow, click-through to three retained evidence targets, no regression of new Music and Publications, no broken exact fragment links.
- Branch commit/deployment READY/source-backed browser checks must remain distinct from authenticated protected preview and user visual acceptance.

## No unintended rollout
Preview branch only. Do not merge, modify Signals’ protected identity structure or regenerate consolidated Project Sources for this routine update.
