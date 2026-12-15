"""QA for one creative banner and retained text-only About. FONT_CACHE is optional
and serves unchanged official font bytes only. PORTRAIT_BASELINE_HTML optionally
compares the preceding homepage outside the two authorized sections."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json, os, tempfile
from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = Path(os.environ["SCREENSHOT_DIR"]) if os.environ.get("SCREENSHOT_DIR") else Path(tempfile.mkdtemp(prefix="onejoe-portrait-review-"))
WIDTHS = [1440, 900, 768, 651, 650, 390, 360]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def preservation():
    baseline = os.environ.get("PORTRAIT_BASELINE_HTML")
    if not baseline: return
    before = BeautifulSoup(Path(baseline).read_text(), "html.parser")
    after = BeautifulSoup((ROOT / "index.html").read_text(), "html.parser")
    old_about, new_about = before.select_one("#about"), after.select_one("#about")
    assert " ".join(old_about.get_text(" ", strip=True).split()) == " ".join(new_about.get_text(" ", strip=True).split()), "About facts changed"
    assert [a.get("href") for a in old_about.select("a")] == [a.get("href") for a in new_about.select("a")], "About links changed"
    for document in [before, after]:
        for section_id in ["creative-practice", "about"]:
            placeholder = document.new_tag("div")
            placeholder["data-scoped-section"] = section_id
            document.select_one("#" + section_id).replace_with(placeholder)
    assert str(before) == str(after), "Other markup changed"
    print("PASS exact parsed markup outside banner/About and unchanged About facts/links", flush=True)

def load_anton(page):
    faces = page.evaluate("""async () => {
        const faces=await document.fonts.load('36px Anton','IDEAS IN PROGRESS.');
        await document.fonts.ready;
        return faces.map(f=>({family:f.family,status:f.status}));
    }""")
    assert faces and all(f["family"] == "Anton" and f["status"] == "loaded" for f in faces), faces
    assert page.evaluate("document.fonts.check('36px Anton')")

def main():
    preservation()
    SHOTS.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
    Thread(target=server.serve_forever, daemon=True).start()
    errors, cached_fonts = [], set()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path=os.environ.get("CHROMIUM_EXECUTABLE", "/tmp/chromium"), headless=True, args=["--no-sandbox"])
            context = browser.new_context(viewport={"width": 1440, "height": 1000})
            if os.environ.get("FONT_CACHE"):
                manifest_path = Path(os.environ["FONT_CACHE"])
                if manifest_path.is_dir(): manifest_path /= "manifest.json"
                cache = json.loads(manifest_path.read_text())
                context.route("https://fonts.googleapis.com/**", lambda route: route.fulfill(status=200, content_type="text/css", body=Path(cache["css_path"]).read_bytes()))
                def font(route):
                    record = cache["fonts"].get(route.request.url)
                    assert record, route.request.url
                    cached_fonts.add(route.request.url)
                    route.fulfill(status=200, content_type="font/woff2", body=Path(record["path"]).read_bytes())
                context.route("https://fonts.gstatic.com/**", font)
            page = context.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            base = f"http://127.0.0.1:{server.server_port}"
            baseline_widths = {}
            if os.environ.get("PORTRAIT_BASELINE_HTML"):
                baseline = context.new_page()
                baseline_path = Path(os.environ["PORTRAIT_BASELINE_HTML"])
                baseline.route(base + "/", lambda route: route.fulfill(content_type="text/html", body=baseline_path.read_bytes()))
                baseline_css = baseline_path.with_name("before-portrait-interludes.css")
                if baseline_css.exists():
                    baseline.route("**/portrait-interludes.css", lambda route: route.fulfill(content_type="text/css", body=baseline_css.read_bytes()))
                baseline.goto(base, wait_until="domcontentloaded")
                load_anton(baseline)
                for width in WIDTHS:
                    baseline.set_viewport_size({"width": width, "height": 1000})
                    baseline.wait_for_timeout(100)
                    baseline_widths[width] = baseline.evaluate("document.documentElement.scrollWidth")
                baseline.close()
            def check_overflow(width):
                actual = page.evaluate("document.documentElement.scrollWidth")
                prior = baseline_widths.get(width, width)
                assert actual <= max(width, prior), (width, actual, prior)
                return actual - width
            page.goto(base, wait_until="domcontentloaded")
            load_anton(page)
            expect(page.locator("[data-portrait-scene]")).to_have_count(1)
            expect(page.locator("#creative-practice [data-portrait-image]")).to_have_count(1)
            expect(page.locator("#about img")).to_have_count(0)
            assert page.locator("#creative-practice").evaluate("el=>el.previousElementSibling.id") == "ventures"
            assert page.locator("#about").get_attribute("data-portrait-scene") is None
            assert page.locator("#creative-practice img").get_attribute("src") == "/assets/portrait-banners/onejoe-creating-silhouette.webp"
            title = page.locator("#creative-practice .nw-practice-caption p")
            assert " ".join(title.inner_text().split()) == "IDEAS IN PROGRESS."
            for width in WIDTHS:
                page.set_viewport_size({"width": width, "height": 1000})
                page.locator("#creative-practice").evaluate("el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-90,behavior:'instant'})")
                page.locator("#creative-practice img").evaluate("el=>el.decode()")
                page.wait_for_timeout(300)
                overflow = check_overflow(width)
                frame = page.locator("#creative-practice .nw-portrait-window").bounding_box()
                bounds = title.bounding_box()
                assert frame and bounds and abs(frame["width"] - width) < 2
                assert bounds["x"] >= frame["x"] - 1 and bounds["y"] >= frame["y"] - 1, (width, bounds, frame)
                assert bounds["x"] + bounds["width"] <= frame["x"] + frame["width"] + 1, (width, bounds, frame)
                assert bounds["y"] + bounds["height"] <= frame["y"] + frame["height"] + 1, (width, bounds, frame)
                font = title.evaluate("""el=>({family:getComputedStyle(el).fontFamily,
                    weight:getComputedStyle(el).fontWeight,width:el.clientWidth,scroll:el.scrollWidth,
                    lines:[...el.children].map(x=>({width:x.clientWidth,scroll:x.scrollWidth}))})""")
                assert font["family"].startswith("Anton") and font["weight"] == "400", font
                assert font["scroll"] <= font["width"] and all(line["scroll"] <= line["width"] for line in font["lines"]), (width, font)
                offset = page.locator("#creative-practice").evaluate("el=>getComputedStyle(el).getPropertyValue('--portrait-offset')")
                if width <= 900: assert float(offset.replace("px", "") or 0) == 0
                if width <= 650: assert not page.locator("#creative-practice .nw-kicker").is_visible()
                page.screenshot(path=str(SHOTS / f"portrait-creative-practice-{width}.png"))
                page.locator("#about").evaluate("el=>scrollTo({top:el.getBoundingClientRect().top+scrollY-90,behavior:'instant'})")
                page.wait_for_timeout(100)
                page.screenshot(path=str(SHOTS / f"portrait-about-{width}.png"))
                page.locator("#background>summary").click()
                assert page.locator("#linkedin-experience").is_visible()
                assert page.locator("#background").evaluate("el=>el.scrollWidth<=el.clientWidth+1")
                check_overflow(width)
                page.locator("#background>summary").click()
                print(f"PASS {width}px: one banner after Ventures, actual Anton, text/image bounds, About details, no new overflow", flush=True)
                if overflow:
                    print(f"NOTE {width}px: existing document overflow {overflow}px matches baseline; banner itself stays in bounds", flush=True)
            page.set_viewport_size({"width": 1440, "height": 1000})
            page.goto(base + "/#creative-practice", wait_until="domcontentloaded")
            load_anton(page)
            page.wait_for_timeout(250)
            before = page.locator("#creative-practice").evaluate("el=>getComputedStyle(el).getPropertyValue('--portrait-offset')")
            page.evaluate("scrollBy({top:220,behavior:'instant'})")
            page.wait_for_timeout(250)
            after = page.locator("#creative-practice").evaluate("el=>getComputedStyle(el).getPropertyValue('--portrait-offset')")
            assert before != after, (before, after)
            page.emulate_media(reduced_motion="reduce")
            page.wait_for_timeout(100)
            assert page.locator("#creative-practice img").evaluate("el=>getComputedStyle(el).transform") == "none"
            assert float(page.locator("#creative-practice").evaluate("el=>getComputedStyle(el).getPropertyValue('--portrait-offset')").replace("px", "") or 0) == 0
            page.goto(base + "/#linkedin-experience", wait_until="domcontentloaded")
            expect(page.locator("#background")).to_have_attribute("open", "")
            page.locator("#background>summary").focus()
            page.keyboard.press("Enter")
            assert page.locator("#background").get_attribute("open") is None
            assert not errors, errors
            print("PASS desktop parallax, dynamic reduced motion, legacy deep link, keyboard and zero page errors", flush=True)
            if cached_fonts: print(f"NOTE actual Anton verified using unchanged official font bytes ({len(cached_fonts)} files); browser CDN delivery not verified", flush=True)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()

if __name__ == "__main__": main()
