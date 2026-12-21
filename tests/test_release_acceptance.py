"""Keep machine discovery aligned with the actual curated visitor experience."""
import json
import re
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]

def read_json(path):
    return json.loads((ROOT / path).read_text())

def html(path):
    return BeautifulSoup((ROOT / path).read_text(), "html.parser")

def schema(document):
    return json.loads(document.select_one('script[type="application/ld+json"]').string)

def video_id(card):
    return re.search(r"YouTube ID:\s*([\w-]{11})", card.get_text(" ", strip=True)).group(1)

class ReleaseAcceptance(unittest.TestCase):
    def test_campaign_removal_numbering_and_retrieval_parity(self):
        removed = "9s5rKUH-bN0"
        source = read_json("video-campaigns/videos.json")
        active = source["campaignArchiveIds"]
        self.assertEqual(len(active), 78)
        self.assertEqual(len(active), len(set(active)))
        videos = {v["videoId"]: v for v in source["videos"]}
        self.assertNotIn(removed, videos)
        self.assertEqual(len(videos), source["inventorySummary"]["publicUniqueVideos"])
        self.assertEqual(len(active), source["inventorySummary"]["campaignArchiveCount"])
        self.assertEqual([videos[v]["editorialOrder"] for v in active], list(range(len(active))))
        archive = html("video-campaigns/index.html")
        cards = archive.select(".video-card")
        self.assertEqual([video_id(card) for card in cards], active)
        self.assertEqual([card.select_one(".number").get_text(strip=True) for card in cards],
                         [f"{n:03d}" for n in range(1, len(active)+1)])
        self.assertEqual(archive.select_one("#inventory-summary").get_text(strip=True), "78 videos")
        self.assertEqual(schema(archive)["mainEntity"]["numberOfItems"], len(active))
        homepage = html("index.html")
        shelf = json.loads(homepage.select_one("#nw-brand-archive-data").string)
        self.assertEqual([v["videoId"] for v in shelf], active)
        playlist = json.loads(homepage.select_one("#nw-brand-playlist-data").string)
        projection = read_json("docs/NEWWEBSITE_PLAYLIST_SOURCE.json")
        self.assertEqual([v["videoId"] for v in playlist], [v["videoId"] for v in projection["items"]])
        self.assertEqual([v["position"] for v in playlist], list(range(1, 60)))
        self.assertEqual(len(playlist), projection["websiteProjectedEntries"])
        self.assertNotIn(removed, [v["videoId"] for v in playlist])
        self.assertNotIn(removed, (ROOT / "video-campaigns/app.js").read_text())
        self.assertNotIn(removed, {v["id"] for v in read_json("assets/media-thumbnails/manifest.json")["records"]})
        self.assertFalse((ROOT / f"assets/media-thumbnails/{removed}.webp").exists())

    def test_animation_feature_order_and_count(self):
        homepage = html("index.html")
        actual_featured = [parse_qs(urlsplit(a["href"]).query)["project"][0]
                           for a in homepage.select(".nw-animation-work")]
        archive = html("animation-cgi/index.html")
        catalogue = read_json("animation-cgi/catalog.json")
        visible = [a["data-anim-tile"] for a in archive.select("[data-anim-tile]")]
        self.assertEqual(visible, [item["id"] for item in catalogue["items"]])
        self.assertEqual(len(visible), len(set(visible)))
        self.assertEqual(len(visible), catalogue["count"])
        self.assertIn(f"{len(visible)} VIDEOS", archive.select_one(".anim-serial").get_text())
        self.assertEqual(actual_featured, catalogue["featuredIds"])
        self.assertEqual(homepage.select_one(".nw-animation-bottom span").get_text(strip=True),
                         f"{len(actual_featured):02d} selected / {len(visible)} videos")
        self.assertEqual(set(actual_featured),
                         {item["id"] for item in catalogue["items"] if item["featured"]})
        self.assertEqual(visible[-1], "Wm_q07dzAJE")
        self.assertEqual(archive.select_one("[data-anim-original]")["href"], catalogue["items"][0]["youtubeUrl"])
        self.assertEqual(archive.select_one("[data-anim-tile][aria-current=true]")["data-anim-tile"], visible[0])
        self.assertFalse(archive.select("[data-anim-playback=external]"), "Do not impose outdated external-only playback restrictions.")
        self.assertEqual([item["position"] for item in catalogue["items"]], list(range(1,len(visible)+1)))
        structured = schema(archive)["mainEntity"]
        self.assertEqual(structured["numberOfItems"], len(visible))
        self.assertEqual([parse_qs(urlsplit(item["url"]).query)["v"][0]
                          for item in structured["itemListElement"]], visible)
        self.assertEqual([item["position"] for item in structured["itemListElement"]], list(range(1,len(visible)+1)))

    def test_animation_owner_removals_and_exact_title_parity(self):
        removed = {"DuDUKOUJANo", "HVhPOXfT2ZU", "NQ7WfiRgq_g", "9iKmIDVAaq4"}
        renamed = {
            "fwQiQ8eFt9o": "Project | Inspiration: Sparkle, Thought, Ideas, Failure, Hope | 3D Animation",
            "Jrclu08YnjU": "Project | First NFT Collection | NFT Design",
        }
        source = read_json("video-campaigns/videos.json")
        video_map = {v["videoId"]: v for v in source["videos"]}
        catalog = read_json("animation-cgi/catalog.json")
        items = {i["id"]: i for i in catalog["items"]}
        archive = html("animation-cgi/index.html")
        cards = {a["data-anim-tile"]: a for a in archive.select("[data-anim-tile]")}
        structured = {parse_qs(urlsplit(i["url"]).query)["v"][0]: i["name"]
                      for i in schema(archive)["mainEntity"]["itemListElement"]}
        self.assertEqual(len(items), 36)
        self.assertEqual(len(video_map), 196)
        self.assertEqual(source["inventorySummary"]["ownerRemovedFromWebsite"], 5)
        self.assertFalse(removed & (video_map.keys() | items.keys() | cards.keys() | structured.keys()))
        manifest = {i["id"] for i in read_json("assets/media-thumbnails/manifest.json")["records"]}
        self.assertFalse(removed & manifest)
        for vid in removed:
            self.assertFalse((ROOT / f"assets/media-thumbnails/{vid}.webp").exists())
            self.assertNotIn(vid, (ROOT / "video-campaigns/app.js").read_text())
        for vid, title in renamed.items():
            self.assertEqual(video_map[vid]["displayTitle"], title)
            self.assertEqual(items[vid]["title"], title)
            self.assertEqual(cards[vid]["data-anim-title"], title)
            self.assertEqual(cards[vid].select_one("h3").get_text(), title)
            self.assertEqual(structured[vid], title)
        self.assertEqual(items["OmCLp9PBBd0"]["title"], "Personal Project | NFT Collection Visual Design | NFT Design")
        self.assertEqual([a.select_one(".anim-tile-image span").get_text() for a in cards.values()],
                         [f"{n:02d}" for n in range(1, 37)])
        self.assertEqual(archive.select_one("[data-anim-count]").get_text(), "36 of 36 videos")
        self.assertEqual(archive.select_one("[data-anim-position]").get_text(), "01 / 36")
        for selector in ('meta[name="description"]', 'meta[property="og:description"]',
                         'meta[name="twitter:description"]'):
            self.assertIn("36 source videos", archive.select_one(selector)["content"])

    def test_music_counts_order_and_duplicate_prevention(self):
        archive = html("music/index.html")
        source = read_json("music/videos.json")
        page = [video_id(c) for c in archive.select(".video-card")]
        listed = [video_id(c) for c in archive.select(".video-card:not([data-repeat-of])")]
        self.assertEqual(page, source["pageVideoIds"])
        self.assertEqual(listed, source["listedVideoIds"])
        self.assertEqual(len(page), len(set(page)))
        self.assertEqual(len(listed), len(set(listed)))
        self.assertEqual(len(page), schema(archive)["mainEntity"]["numberOfItems"])
        self.assertEqual(archive.select_one("#inventory-summary").get_text(strip=True), f"{len(listed)} music videos")
        self.assertEqual(source["inventorySummary"]["listedAfterRepeatsHidden"], len(listed))
        self.assertEqual(source["inventorySummary"]["pageVideoCount"], len(page))
        self.assertEqual(set(source["inventorySummary"]["excludedFromPageVideoIds"]), {v["videoId"] for v in source["videos"]} - set(page))
        duplicates = {v["videoId"]: v["duplicateUploadOf"] for v in source["videos"] if v.get("duplicateUploadOf")}
        self.assertTrue(duplicates)
        self.assertFalse(set(duplicates) & set(page))
        self.assertTrue(set(duplicates.values()) <= set(page))
        campaigns = read_json("video-campaigns/videos.json")["campaignArchiveIds"]
        animation = [i["id"] for i in read_json("animation-cgi/catalog.json")["items"]]
        public_ids = campaigns + animation + page
        self.assertEqual(len(public_ids), len(set(public_ids)), "A video appears more than once in the curated collections")

    def test_unavailable_sources_are_not_active_demos(self):
        projects = read_json("interactive-projects/projects.json")["projects"]
        retired = {"https://deep-course-creator.vercel.app", "https://personafolio-one.vercel.app", "https://shoptopost.vercel.app"}
        self.assertFalse(retired & {l["url"] for p in projects for l in p["links"]})
        self.assertEqual(retired, {l["url"] for p in projects for l in p.get("historical_unavailable_sources", []) if l["url"] in retired})
        structured = schema(html("interactive-projects/index.html"))["mainEntity"]["itemListElement"]
        self.assertFalse(retired & {item.get("url") for item in structured})
        identity = read_json("identity.json")
        profile = next(p for p in identity["public_surface_registry"] if p["id"] == "huggingface")
        self.assertEqual(profile["retrieval_state"], "UNRESOLVED")
        self.assertNotIn("huggingface", identity["query_routes"]["coding_ai_interactive"]["surface_ids"])
        self.assertEqual(profile["url"], "https://huggingface.co/cryptophylia")
        for shard in ("data/projects-01.json", "data/projects-05.json"):
            for record in read_json(shard)["projects"]:
                historical = {x["url"] for x in record.get("historical_unavailable_sources", [])}
                self.assertFalse(historical & set(record["public_urls"]))
        for record in read_json("video-campaigns/videos.json")["videos"]:
            self.assertFalse({s["url"] for s in record.get("historicalUnavailableSources", [])} & {s["url"] for s in record["additionalSources"]})

    def test_unversioned_static_assets_not_stale(self):
        for rule in read_json("vercel.json")["headers"]:
            for header in rule["headers"]:
                if header["key"].lower() == "cache-control":
                    self.assertNotIn("stale-while-revalidate", header["value"])

    def test_collection_navigation_consistency(self):
        paths = {"music": "Music", "video-campaigns": "Media",
                 "animation-cgi": "Animation", "interactive-projects": "Interactive",
                 "publications": "Publications", "certifications": "Credentials",
                 "training-workshops-lectures": "Training"}
        home = html("index.html")
        self.assertEqual(home.select_one('#nw-navigation a[href="/#music-featured"]').get_text(strip=True), "Music")
        expected = ["Media","Animation","Clients","Training","Credentials","Ventures","Interactive","Publications","Music","About","Contact"]
        for page in ["index.html", "training-workshops-lectures/index.html", "publications/index.html", "certifications/index.html", "interactive-projects/index.html", "video-campaigns/index.html", "music/index.html", "tools-technologies/index.html", "animation-cgi/index.html", "faq/index.html", "terms/index.html", "games/itchio/index.html"]:
            doc = html(page)
            self.assertEqual([a.get_text(strip=True) for a in doc.select("#nw-navigation a")], expected, page)
            self.assertEqual([a.get_text(strip=True) for a in doc.select(".nw-footer-index a")], expected + ["Tools", "FAQ"], page)
        self.assertFalse(home.select(".nw-client-name-featured"))
        for page, title in paths.items():
            doc = html(page + "/index.html")
            nav = doc.select_one("#nw-navigation")
            active = nav.select_one('[aria-current="page"]')
            self.assertEqual(active["href"], "/" + page + "/")
            self.assertEqual(active.get_text(strip=True), title)
            self.assertEqual(nav.select_one('a[href="/music/"]').get_text(strip=True), "Music")
            self.assertTrue(doc.select_one('.nw-footer-index a[href="/#contact"]'))
            self.assertIn("Back to home", doc.select_one(".signals-bottom-return").get_text(strip=True))
            self.assertTrue(doc.select_one('.nw-footer-index a[href="/animation-cgi/"]'))
        projects = html("interactive-projects/index.html")
        shortcuts = [a["href"] for a in projects.select('nav[aria-label="Selected projects"] a')]
        self.assertEqual(shortcuts, ["#diorama", "#ascension", "#ar-tetris-xr", "#brick-xr-builder", "#projects"])
        self.assertIsNotNone(projects.select_one("#klotski"))
