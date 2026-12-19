# Homepage content consolidation

Approved 15 December 2026 for `newwebsite` only. No main merge or production release.

The homepage ends with Music → About → Contact → Footer. Removed the old standalone Areas of Practice grid, discipline ticker, Work by category directory, Selected work and credits section, FAQ, duplicate Training organization list and Collections & Resources directory.

## Retained destinations

| Original content | Current location |
| --- | --- |
| Biography, current/previous roles, education, geographic history, names and handles | About and its native Background expansion |
| Creative direction, visual communication, film/post-production and media composition practice; six original source records; DIFF editor credit | Video collection: Background, credits & sources |
| Animation/3D practice and two original source records | Animation & CGI collection: Background, credits & sources |
| Interactive/XR and AI practice, three original source records, Games/XR hub context | Interactive collection: Background, credits & sources |
| Venture practice and Apex/RoboMarket/RoboCreate relationship facts | Ventures: Venture background expansion |
| Research/publishing practice and publication examples | Publications collection: Background, credits & sources |
| Training practice, dated delivery history and professional profile source | Training collection: Background, credits & sources |
| Complete organizations and audience names | Existing Training collection and popup lists; normalized comparison confirmed all old organization/audience pairs retained |
| Music background, platform distinctions and original performance source record | Music collection: Background, credits & sources |
| Creative/brand clients and media/culture/production work | Compact clients strip immediately after Media, with full lists in separate relationship groups |
| Tools collection | About link and existing footer link |

All 13 original source records retain titles, descriptions and exact external URLs. Native details keep supporting content available without rebuilding a second homepage directory. Original standalone collection routes, catalogues, thumbnails and popup controllers remain intact.

## Compatibility

`homepage-navigation.js` routes the 13 `#signal-*` fragments and moved credit/practice fragments to their collection locations. `collection-notes.js` opens the containing details element when a source record is reached by fragment. Remaining named old fragments have compact anchors in relevant homepage modules. `#practice` and `#questions` resolve within About; `#archive` and `#method` resolve at the Signal Map. Existing #linkedin-experience opens Background.

Removed the obsolete FAQPage JSON-LD node because there is no longer a homepage FAQ. All other JSON-LD nodes, canonical identity, source catalogues and project JSON remain unchanged. This is presentation/schema alignment, not a change to identity facts.

## Verification

`python scripts/test_homepage_consolidation.py` (BeautifulSoup4 required): six checks cover factual text, original source links, unique IDs, homepage order, unchanged featured-module markup and unchanged identity/project metadata apart from the removed FAQPage node.

Source-backed Chromium checks cover Background and client expansions, fragment navigation to each of the six collections, and viewports 1363/768/390/360 with no horizontal overflow. These are local source checks, not proof of authenticated Vercel preview behavior. Deployment evidence and remaining review limits are recorded in the private living register.
