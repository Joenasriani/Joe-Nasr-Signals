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
        self.assertIn(f"{len(visible)} / SOURCE ARCHIVE", archive.select_one(".anim-serial").get_text())
        self.assertEqual(actual_featured, catalogue["featuredIds"])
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
