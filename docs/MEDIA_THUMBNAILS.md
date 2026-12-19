# Local media thumbnails

The newwebsite preview serves original YouTube thumbnails from `/assets/media-thumbnails/` so the Brand, Animation/CGI and Music browsing interfaces do not depend on the thumbnail CDN at render time. The full title and video records, archive order, video URLs and playback behavior remain in their original catalogues.

On 15 December 2026, 213 unique video IDs were fetched directly from their `https://i.ytimg.com/vi/<id>/hqdefault.jpg` addresses, decoded successfully and converted to WebP without cropping, resizing or generation. All 60 brand films, 73 Animation/CGI entries and 82 music records are covered; two IDs appear in multiple collections. The 213 files total 3,370,774 bytes. The existing featured frames still take precedence where already approved.

`assets/media-thumbnails/manifest.json` records each original URL, HTTP status, dimensions, source hash and byte size, output hash and byte size, collection membership and actual observation timestamp. This is image provenance, not a second content catalogue. When adding a video to one of these collections, obtain its authentic thumbnail, add its provenance and rerun `scripts/test_media_thumbnails.py`. Do not invent a cover for an unavailable image.

Verification checks every local asset hash, then decodes all media shelf, animation archive and music cylinder images in Chromium with external HTTPS requests blocked. It also changes selected media and verifies its poster. This verifies image delivery and UI selection only; it does not verify YouTube streaming or external CDN behavior.
