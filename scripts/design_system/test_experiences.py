"""Functional and visual regression of the protected creative experiences.

Opens every homepage popup experience and the interactive parts of the collection pages, checks
that they work (open, respond to their controls, close, no script errors, scenes draw), and saves
a screenshot of each experience in its open state. Run it on the tree before and after a change,
then compare the two screenshot folders with scripts/compare_design_baseline.py. Canvas and
video elements are masked in screenshots (they animate); canvases are checked for drawn content.

  python3 scripts/design_system/test_experiences.py OUTPUT_DIR [--base http://127.0.0.1:8771] [--widths 1440,390]
  (without --base the script serves its own repository)
"""
import argparse, functools, http.server, json, os, sys, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser()
ap.add_argument('output'); ap.add_argument('--base'); ap.add_argument('--widths', default='1440,390')
ap.add_argument('--only', help='comma-separated scenario names')
a = ap.parse_args()
OUT = Path(a.output); OUT.mkdir(parents=True, exist_ok=True)

if not a.base:
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *x): pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    a.base = f'http://127.0.0.1:{srv.server_port}'

SETTLE = """() => { for (const an of document.getAnimations()) { try { const t = an.effect.getComputedTiming();
  if (t.iterations !== Infinity) an.finish(); } catch (e) {} } }"""

failures, results = [], []

def check(cond, msg):
    if not cond: raise AssertionError(msg)

def is_open(page, sel):
    return page.evaluate("s => { const d = document.querySelector(s); return !!d && (d.open || d.hasAttribute('open')); }", sel)

def wait_open(page, sel, state=True, timeout=6000):
    page.wait_for_function("([s, v]) => { const d = document.querySelector(s); return !!d && (d.open || d.hasAttribute('open')) === v; }", arg=[sel, state], timeout=timeout)

def canvas_drawn(page, root):
    """True when every visible canvas under root shows more than one colour on screen."""
    boxes = page.evaluate("""r => [...document.querySelectorAll(r + ' canvas')].map(c => { const b = c.getBoundingClientRect();
        return b.width > 20 && b.height > 20 ? [b.left, b.top, b.width, b.height] : null; }).filter(Boolean)""", root)
    if not boxes: return None
    from PIL import Image
    import io
    for x, y, w, h in boxes:
        x0, y0 = max(0, x), max(0, y)
        img = Image.open(io.BytesIO(page.screenshot(clip={'x': x0, 'y': y0, 'width': max(1, min(w, page.viewport_size['width'] - x0)), 'height': max(1, min(h, page.viewport_size['height'] - y0))}))).convert('L')
        lo, hi = img.getextrema()
        if hi - lo < 12: return False
    return True

def shot(page, name, width):
    page.evaluate(SETTLE); page.wait_for_timeout(250)
    masks = [page.locator('canvas'), page.locator('video')]
    page.screenshot(path=str(OUT / f'experience-{name}-{width}.png'), mask=masks, mask_color='#ff00ff', animations='disabled')

def frame_of(page, dialog_sel):
    el = page.locator(dialog_sel + ' iframe').first.element_handle(timeout=8000)
    fr = el.content_frame()
    fr.wait_for_load_state('load')
    return fr

def home(page):
    page.goto(a.base + '/', wait_until='load'); page.wait_for_timeout(600)

def close(page, sel, button=None):
    if button and page.locator(button).count():
        page.locator(button).first.click()
    else:
        page.keyboard.press('Escape')
    wait_open(page, sel, False)

# ---------- scenarios ----------
def s_project(page, w):
    home(page)
    page.locator('.nw-work[data-project]').first.click()
    wait_open(page, '.nw-project-dialog')
    page.wait_for_timeout(900)
    shot(page, 'project-popup', w)
    arrows = page.locator('.nw-project-dialog .oj-collection-arrow')
    if arrows.count() >= 2 and arrows.nth(1).is_enabled():
        track = page.locator('.nw-project-dialog .oj-collection-track, .nw-project-dialog [class*=collection-track]').first
        before = track.evaluate('e => e.scrollLeft') if track.count() else None
        arrows.nth(1).click(); page.wait_for_timeout(700)
        if before is not None:
            check(track.evaluate('e => e.scrollLeft') != before, 'project strip next arrow did not move the strip')
    close(page, '.nw-project-dialog')

def s_training(page, w):
    home(page)
    page.locator('[data-training-open]').first.click()
    wait_open(page, '#training-gallery')
    page.wait_for_timeout(2500)
    drawn = canvas_drawn(page, '#training-gallery')
    check(drawn is not False, 'training scene canvas is blank')
    shot(page, 'training-popup', w)
    nxt = page.locator('[data-training-next]')
    if nxt.count() and nxt.first.is_visible():
        state = page.locator('#training-gallery').inner_text()
        nxt.first.click(); page.wait_for_timeout(1200)
        check(page.locator('#training-gallery').inner_text() != state or canvas_drawn(page, '#training-gallery') is not False, 'training next did nothing')
    close(page, '#training-gallery', '[data-training-close]')
    return {'canvas': drawn}

def s_certifications(page, w):
    home(page)
    page.locator('.nw-learning-open').first.click()
    wait_open(page, '#certifications-gallery')
    fr = frame_of(page, '#certifications-gallery')
    fr.wait_for_function("document.documentElement.classList.contains('ca-embedded')", timeout=8000)
    page.wait_for_timeout(2600)
    check(fr.evaluate("document.querySelectorAll('img, [class*=cert]').length") > 5, 'certifications popup shows no certificates')
    shot(page, 'certifications-popup', w)
    close(page, '#certifications-gallery')

def s_venture(page, w):
    home(page)
    page.locator('[data-venture-open]').first.click()
    wait_open(page, '#venture-gallery')
    page.wait_for_timeout(900)
    shot(page, 'venture-popup', w)
    close(page, '#venture-gallery', '[data-venture-close]')

def s_experience(page, w):
    home(page)
    page.locator('[data-experience-open]').first.click()
    wait_open(page, '#experience-gallery')
    page.wait_for_timeout(900)
    shot(page, 'interactive-popup', w)
    close(page, '#experience-gallery')

def s_book(page, w):
    home(page)
    page.locator('[data-publication-open][aria-controls=library-reader]').first.click()
    wait_open(page, '#library-reader')
    page.wait_for_timeout(2200)
    shot(page, 'book-reader', w)
    close(page, '#library-reader')

def s_publication(page, w):
    home(page)
    page.locator('[data-publication-open][aria-controls=publication-gallery]').first.click()
    wait_open(page, '#publication-gallery')
    page.wait_for_timeout(900)
    shot(page, 'publication-popup', w)
    close(page, '#publication-gallery')

def s_music(page, w):
    home(page)
    page.locator('[data-music-archive-open]').first.click()
    wait_open(page, '#music-gallery')
    fr = frame_of(page, '#music-gallery')
    fr.wait_for_function("document.documentElement.classList.contains('music-popup')", timeout=8000)
    fr.wait_for_selector('[data-music-wall-video]', state='attached', timeout=20000)
    page.wait_for_timeout(1500)
    shot(page, 'music-popup', w)
    posters = fr.locator('[data-music-wall-video]')
    check(posters.count() > 10, 'music wall has no posters')
    close(page, '#music-gallery')

def s_faq(page, w):
    home(page)
    page.locator('[data-faq-open]').first.click()
    wait_open(page, '.faq-modal')
    fr = frame_of(page, '.faq-modal')
    fr.wait_for_selector('.faq-embedded, body', timeout=8000)
    page.wait_for_timeout(900)
    shot(page, 'faq-popup', w)
    close(page, '.faq-modal')

def s_spatial(page, w):
    page.goto(a.base + '/interactive-projects/', wait_until='load'); page.wait_for_timeout(800)
    page.locator('.spatial-open').first.click()
    wait_open(page, '.spatial-dialog')
    page.wait_for_timeout(2500)
    drawn = canvas_drawn(page, '.spatial-dialog')
    check(drawn is not False, 'spatial project scene canvas is blank')
    shot(page, 'spatial-dialog', w)
    close(page, '.spatial-dialog')
    return {'canvas': drawn}

def s_bookshelf(page, w):
    page.goto(a.base + '/publications/', wait_until='load'); page.wait_for_timeout(800)
    pick = page.locator('.library-archive-pick, [data-library-open], .library-book').first
    pick.scroll_into_view_if_needed(); pick.click()
    wait_open(page, '#library-reader')
    page.wait_for_timeout(2200)
    shot(page, 'bookshelf-reader', w)
    close(page, '#library-reader')

def s_cinema(page, w):
    page.goto(a.base + '/video-campaigns/', wait_until='load'); page.wait_for_timeout(800)
    stage = page.locator('.cinema-stage').first
    check(stage.is_visible(), 'video cinema stage missing')
    stage.scroll_into_view_if_needed(); page.wait_for_timeout(600)
    shot(page, 'video-cinema', w)

SCENARIOS = {'project': s_project, 'training': s_training, 'certifications': s_certifications, 'venture': s_venture,
             'experience': s_experience, 'book': s_book, 'publication': s_publication, 'music': s_music, 'faq': s_faq,
             'spatial': s_spatial, 'bookshelf': s_bookshelf, 'cinema': s_cinema}
only = a.only.split(',') if a.only else list(SCENARIOS)

with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}),
                           args=['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    for w in [int(x) for x in a.widths.split(',')]:
        for name in only:
            pg = b.new_page(viewport={'width': w, 'height': 900 if w > 600 else 844})
            pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(a.base) else r.abort())
            errs = []
            pg.on('pageerror', lambda e: errs.append(str(e)[:160]))
            try:
                extra = SCENARIOS[name](pg, w) or {}
                if errs: raise AssertionError('script errors: ' + ' | '.join(errs[:3]))
                results.append({'scenario': name, 'width': w, 'ok': True, **extra})
                print(f'PASS {name} {w}' + (f" canvas={extra.get('canvas')}" if 'canvas' in extra else ''), flush=True)
            except Exception as e:
                msg = str(e).splitlines()[0][:220]
                failures.append(f'{name} {w}: {msg}')
                results.append({'scenario': name, 'width': w, 'ok': False, 'error': msg})
                print(f'FAIL {name} {w}: {msg}', flush=True)
            pg.close()

(OUT / 'experiences.json').write_text(json.dumps(results, indent=1) + '\n')
print(f'{len(results) - len(failures)}/{len(results)} experience checks passed')
sys.exit(1 if failures else 0)
