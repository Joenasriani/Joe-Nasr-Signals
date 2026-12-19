"""Source-backed music-wall regression; embed responses are stubbed, never playback-tested.

The HTTP server and Chromium deliberately live in this same Python process.
Run with CHROMIUM_EXECUTABLE=/tmp/chromium python scripts/test_music_wall.py.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
import json
import os
import subprocess
import tempfile

from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright


ROOT = Path(__file__).resolve().parents[1]
SHOTS = Path(os.environ["SCREENSHOT_DIR"]) if os.environ.get("SCREENSHOT_DIR") else Path(
    tempfile.mkdtemp(prefix="onejoe-music-wall-review-"))
THUMBNAIL_CACHE = Path(os.environ.get("THUMBNAIL_CACHE", str(SHOTS / "thumb-cache")))
BASELINE = os.environ.get("MUSIC_BASELINE_COMMIT", "HEAD")
WIDTHS = [1440, 900, 768, 390, 360]
FEATURED = ["PQgbUvz5Q0M", "1h2or1EDB7Q", "xmd8KSJTr0o", "HxQyLwk3R-w"]
POSTERS = "[data-music-wall-video]"
VIEWPORT = "[data-music-wall-viewport]"
RAIL = "[data-music-wall-rail]"
FOCUS = "[data-music-wall-focus]"
FRAME = "[data-music-wall-player] iframe"


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def baseline_file(path):
    return subprocess.check_output(
        ["git", "show", f"{BASELINE}:{path}"], cwd=ROOT)


def source_checks():
    source_bytes = (ROOT / "music/videos.json").read_bytes()
    assert source_bytes == baseline_file("music/videos.json"), "Source catalogue changed"
    source = json.loads(source_bytes)["videos"]
    assert len(source) == len({v["videoId"] for v in source}) == 82
    current = BeautifulSoup((ROOT / "music/index.html").read_text(), "html.parser")
    previous = BeautifulSoup(baseline_file("music/index.html"), "html.parser")
    current_cards = current.select("#video-list .video-card")
    previous_cards = previous.select("#video-list .video-card")
    assert len(current_cards) == len(previous_cards) == 80
    assert [str(c) for c in current_cards] == [str(c) for c in previous_cards], \
        "Original archive article content/links changed"
    print("PASS unchanged 82-record catalogue and 80 archive articles/URLs (one retired, one duplicate upload omitted; source records retained)", flush=True)
    return source


def no_overflow(page, label):
    metrics = page.evaluate("""() => ({viewport:innerWidth,
        document:document.documentElement.scrollWidth,body:document.body.scrollWidth})""")
    assert metrics["document"] <= metrics["viewport"], (label, metrics)


def geometry(page):
    return page.locator(RAIL).evaluate("""rail => ({
        rail:getComputedStyle(rail).transform,
        cards:[...rail.children].map(el => [getComputedStyle(el).transform,
            getComputedStyle(el).visibility,el.getAttribute('aria-hidden')])
    })""")


def visible_poster(page):
    """Select a real, unobscured poster whose center accepts pointer input."""
    result = page.locator(VIEWPORT).evaluate("""viewport => {
        const box=viewport.getBoundingClientRect(),cx=(box.left+box.right)/2;
        return [...viewport.querySelectorAll('[data-music-wall-video]')].map(el=>{
            const r=el.getBoundingClientRect(),x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
            const hit=document.elementFromPoint(x,y),style=getComputedStyle(el);
            return {id:el.dataset.musicWallVideo,x,y,distance:Math.abs(x-cx),
                ok:x>box.left+12&&x<box.right-12&&y>box.top+20&&y<box.bottom-20&&
                   x>0&&x<innerWidth&&y>0&&y<innerHeight&&
                   style.visibility!=='hidden'&&Number(style.opacity)>.1&&
                   hit&&el.contains(hit)&&!el.inert};
        }).filter(p=>p.ok).sort((a,b)=>a.distance-b.distance)[0]||null;
    }""")
    assert result, "No pointer-accessible poster in the camera viewport"
    return result


def settle(page):
    page.wait_for_timeout(720)


def show_wall(page, base, reduced=False):
    page.emulate_media(reduced_motion="reduce" if reduced else "no-preference")
    page.goto(base + "/music/?view=popup&video=" + FEATURED[0],
              wait_until="domcontentloaded")
    expect(page.locator(POSTERS)).to_have_count(80)
    page.locator(VIEWPORT).scroll_into_view_if_needed()
    settle(page)


def assert_player_closed(page, opener_id):
    expect(page.locator(FRAME)).to_have_count(0)
    expect(page.locator(FOCUS)).to_be_hidden(timeout=2500)
    expect(page.locator(".music-wall-flight")).to_have_count(0)
    opener = page.locator(f'[data-music-wall-video="{opener_id}"]')
    expect(opener).to_be_focused()
    assert not page.locator(VIEWPORT).evaluate("el => el.inert")
    assert not page.locator(".music-wall-controls").evaluate("el => el.inert")


def play_and_close(page, early=False, reduced=False):
    target = visible_poster(page)
    opener = page.locator(f'[data-music-wall-video="{target["id"]}"]')
    opener.click()
    expect(page.locator(FOCUS)).to_be_visible()
    expect(page.locator(FRAME)).to_have_count(1)
    src = page.locator(FRAME).get_attribute("src")
    assert "/embed/" + target["id"] + "?" in src, src
    assert "autoplay=1" in src, src
    assert page.locator(VIEWPORT).evaluate("el => el.inert")
    if reduced:
        expect(page.locator(".music-wall-flight")).to_have_count(0)
        assert page.locator(FOCUS).get_attribute("data-opening") is None
    elif early:
        expect(page.locator(".music-wall-flight")).to_have_count(1)
    else:
        settle(page)
        expect(page.locator(".music-wall-flight")).to_have_count(0)
        assert page.locator(FOCUS).get_attribute("data-opening") is None
    page.keyboard.press("Escape")
    # Unload must happen immediately, even while the reverse image flight runs.
    expect(page.locator(FRAME)).to_have_count(0)
    assert_player_closed(page, target["id"])


def responsive_checks(page, base, source):
    retired = {v["videoId"] for v in source if v.get("visibleOnPage") is False}  # Retain source records; display follows the catalogue.
    expected_ids = {v["videoId"] for v in source} - retired
    expected_urls = {v["url"] for v in source if v["videoId"] not in retired}
    for width in WIDTHS:
        page.set_viewport_size({"width": width, "height": 1000})
        show_wall(page, base)
        ids = page.locator(POSTERS).evaluate_all("els=>els.map(el=>el.dataset.musicWallVideo)")
        assert len(ids) == len(set(ids)) == 80 and set(ids) == expected_ids
        expect(page.locator("#video-list .video-card")).to_have_count(80)
        urls = page.locator('#video-list .video-links a[href*="youtube.com/watch"]').evaluate_all(
            "els=>els.map(el=>el.getAttribute('href'))")
        assert len(urls) == 80 and set(urls) == expected_urls
        expect(page.locator(FRAME)).to_have_count(0)
        camera = page.locator(VIEWPORT).evaluate("el=>getComputedStyle(el).perspective")
        assert camera != "none" and float(camera.removesuffix("px")) > 0, camera
        assert page.locator(RAIL).evaluate("el=>getComputedStyle(el).transformStyle") == "preserve-3d"
        transforms = page.locator(POSTERS).evaluate_all(
            "els=>els.map(el=>getComputedStyle(el).transform)")
        assert len({t for t in transforms if t.startswith("matrix3d(")}) >= 3, transforms[:5]
        fits = page.locator(POSTERS + " img").evaluate_all(
            "els=>els.map(el=>getComputedStyle(el).objectFit)")
        assert len(fits) == 80 and set(fits) == {"contain"}, set(fits)
        content_overflow = page.locator(POSTERS).evaluate_all("""els=>els.flatMap(el=>{
            const image=el.querySelector('img'),caption=el.querySelector('.music-wall-poster-caption');
            return [image,caption].filter(child=>child.offsetTop < -1 || child.offsetLeft < -1 ||
                child.offsetTop+child.offsetHeight > el.clientHeight+1 ||
                child.offsetLeft+child.offsetWidth > el.clientWidth+1).map(child=>({
                    id:el.dataset.musicWallVideo,child:child.tagName,
                    top:child.offsetTop,bottom:child.offsetTop+child.offsetHeight,
                    availableHeight:el.clientHeight}));
        })""")
        assert not content_overflow, (width, content_overflow)
        no_overflow(page, width)
        visible_poster(page)
        page.locator(".music-wall-shell").screenshot(path=str(SHOTS / f"wall-{width}.png"))
        play_and_close(page)
        no_overflow(page, f"closed player {width}")
        print(f"PASS {width}px: catalogue, shared 3D camera, full thumbnails, player/focus, no overflow", flush=True)


def motion_and_keyboard(page, base, embed_requests):
    page.set_viewport_size({"width": 1440, "height": 1000})
    show_wall(page, base)
    before = geometry(page)
    target = visible_poster(page)
    requests_before = len(embed_requests)
    page.mouse.move(target["x"], target["y"])
    page.mouse.down()
    page.mouse.move(target["x"] - 100, target["y"], steps=12)
    page.mouse.up()
    dragged = geometry(page)
    assert dragged != before, "Dragging did not change the wall geometry"
    page.wait_for_timeout(160)
    assert geometry(page) != dragged, "Released drag did not continue with inertia"
    expect(page.locator(FRAME)).to_have_count(0)
    assert len(embed_requests) == requests_before, "Dragging initiated playback"
    settle(page)
    before = geometry(page)
    page.locator("[data-music-wall-next]").click()
    settle(page)
    assert geometry(page) != before, "Next control did not navigate"
    before = geometry(page)
    page.locator("[data-music-wall-back]").click()
    settle(page)
    assert geometry(page) != before, "Previous control did not navigate"
    page.locator(VIEWPORT).focus()
    before = geometry(page)
    page.keyboard.press("ArrowRight")
    settle(page)
    assert geometry(page) != before or page.locator(POSTERS + ":focus").count(), \
        "ArrowRight did not navigate or focus a poster"
    expect(page.locator(FRAME)).to_have_count(0)
    assert len(embed_requests) == requests_before, "Navigation initiated playback"
    play_and_close(page, early=True)
    print("PASS drag/inertia without playback, previous/next, keyboard and interrupted image flight", flush=True)


def reduced_motion_checks(page, base):
    show_wall(page, base, reduced=True)
    before = geometry(page)
    page.locator("[data-music-wall-next]").click()
    page.wait_for_timeout(80)
    assert geometry(page) != before, "Reduced-motion next control failed"
    first = page.locator(POSTERS).first
    page.locator(VIEWPORT).focus()
    page.keyboard.press("Home")
    expect(first).to_be_focused()
    page.keyboard.press("End")
    page.wait_for_timeout(100)
    last = page.locator(POSTERS).last
    expect(last).to_be_focused()
    rect = last.bounding_box()
    bounds = page.locator(VIEWPORT).bounding_box()
    assert rect and bounds and bounds["x"] <= rect["x"] + rect["width"] / 2 <= bounds["x"] + bounds["width"], \
        "Keyboard End did not reveal the last formerly offstage poster"
    page.keyboard.press("Enter")
    expect(page.locator(FRAME)).to_have_count(1)
    assert "/embed/" + last.get_attribute("data-music-wall-video") + "?" in page.locator(FRAME).get_attribute("src")
    expect(page.locator(".music-wall-flight")).to_have_count(0)
    page.keyboard.press("Escape")
    assert_player_closed(page, last.get_attribute("data-music-wall-video"))
    page.keyboard.press("Home")
    expect(first).to_be_focused()
    assert not page.evaluate("document.getAnimations().some(a=>a.playState==='running')")
    print("PASS reduced-motion controls, Home/End offstage access, Enter/Escape and no running animation", flush=True)


def homepage_checks(page, base):
    page.emulate_media(reduced_motion="reduce")
    page.goto(base + "/", wait_until="domcontentloaded")
    expect(page.locator("[data-music-open]")).to_have_count(4)
    for video_id in FEATURED:
        opener = page.locator(f'[data-music-open="{video_id}"]')
        opener.click()
        expect(page.locator("#music-gallery")).to_be_visible()
        expect(page.locator("dialog[open]")).to_have_count(1)
        outer_frame = page.locator("#music-gallery [data-music-frame]")
        assert outer_frame.get_attribute("src") == "/music/?view=popup&video=" + video_id
        room = outer_frame.content_frame
        expect(room.locator(POSTERS)).to_have_count(80)
        expect(room.locator(FRAME)).to_have_count(0)
        expect(room.locator(f'[data-music-wall-video="{video_id}"]')).to_have_attribute("aria-current", "true")
        page.locator("[data-music-close]").click()
        expect(page.locator("#music-gallery")).to_be_hidden()
        # the frame is emptied by the dialog's close event, which runs after the dialog is hidden
        page.wait_for_function("() => !document.querySelector('#music-gallery [data-music-frame]').hasAttribute('src')", timeout=3000)
        expect(opener).to_be_focused()
        assert page.locator("body").evaluate("el=>getComputedStyle(el).overflow") != "hidden"
    print("PASS all four homepage openers share the source-backed popup and restore focus/scroll access", flush=True)


def main():
    source = source_checks()
    SHOTS.mkdir(parents=True, exist_ok=True)
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=str(ROOT)))
    worker = Thread(target=server.serve_forever, daemon=True)
    worker.start()
    errors, embed_requests, cached_thumbnails = [], [], set()
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path=os.environ.get("CHROMIUM_EXECUTABLE", "/tmp/chromium"),
                headless=True, args=["--no-sandbox"])
            context = browser.new_context(viewport={"width": 1440, "height": 1000})

            def stub_embed(route):
                embed_requests.append(route.request.url)
                route.fulfill(status=200, content_type="text/html", body="<!doctype html><title>Embed behavior stub</title>")

            context.route("**youtube-nocookie.com/embed/**", stub_embed)

            def original_thumbnail(route):
                # Optional exact originals downloaded separately because this Chromium
                # environment can fail i.ytimg.com requests. Never generate a placeholder.
                video_id = urlparse(route.request.url).path.split("/")[2]
                cached = THUMBNAIL_CACHE / (video_id + ".jpg")
                if cached.is_file():
                    cached_thumbnails.add(video_id)
                    route.fulfill(status=200, content_type="image/jpeg", body=cached.read_bytes())
                else:
                    route.continue_()

            context.route("https://i.ytimg.com/vi/*/mqdefault.jpg", original_thumbnail)
            context.on("page", lambda page: page.on("pageerror", lambda err: errors.append(str(err))))
            page = context.new_page()
            page.set_default_timeout(5000)
            base = f"http://127.0.0.1:{server.server_port}"
            responsive_checks(page, base, source)
            motion_and_keyboard(page, base, embed_requests)
            reduced_motion_checks(page, base)
            homepage_checks(page, base)
            assert not errors, errors
            if cached_thumbnails:
                print(f"NOTE {len(cached_thumbnails)} exact original YouTube thumbnails served from local cache; browser CDN delivery NOT verified", flush=True)
            print("PASS zero JavaScript page errors; YouTube responses stubbed, streaming NOT verified", flush=True)
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
        worker.join(timeout=2)


if __name__ == "__main__":
    main()
