"""Capture the ONEJOE visual baseline: every page and homepage popup at three widths.

Read-only: serves the working tree locally, blocks third-party requests (players,
analytics, web fonts) and writes PNG screenshots plus a manifest. It never edits
site files. Re-run with the same browser and fonts to compare against a stored
baseline (see compare_design_baseline.py).

Usage:
  python scripts/capture_design_baseline.py OUTPUT_DIR [--widths 1440,768,390]
Widths available: 360, 390, 600, 680, 768, 1024, 1280, 1440, 1920
Environment:
  CHROMIUM_EXECUTABLE  optional browser binary (same convention as the browser tests)
"""
import functools
import hashlib
import http.server
import json
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]

PAGES = {
    'home': '/',
    'training': '/training-workshops-lectures/',
    'publications': '/publications/',
    'certifications': '/certifications/',
    'interactive': '/interactive-projects/',
    'video': '/video-campaigns/',
    'music': '/music/',
    'tools': '/tools-technologies/',
    'animation': '/animation-cgi/',
    'faq': '/faq/',
    'terms': '/terms/',
    'itchio': '/games/itchio/',
}

# Core review widths first, then the responsive in-between widths.
ALL_VIEWPORTS = {'1440': (1440, 900), '768': (768, 1024), '390': (390, 844),
                 '360': (360, 780), '600': (600, 960), '680': (680, 1000),
                 '1024': (1024, 768), '1280': (1280, 800), '1920': (1920, 1080)}
DEFAULT_WIDTHS = ['1440', '768', '390']

# Homepage popups and the first control that opens each one.
POPUPS = {
    'project': '.nw-gallery-grid a',
    'experience': 'a[data-experience-open]',
    'publication': 'a[data-publication-open]',
    'venture': 'a[data-venture-open]',
    'music': 'a[data-music-open]',
    'training': '[data-training-open]',
    'certifications': '#learning a[href*="certifications"]',
}

# Applied only inside the capture browser, after reveal animations have run,
# so that two captures of an unchanged tree produce the same pixels.
FREEZE_CSS = (
    '*,*::before,*::after{transition:none!important;animation-play-state:paused!important;'
    'caret-color:transparent!important}'
)

FONT_PROBES = ['Inter', 'Anton', 'Courier New', 'Georgia', 'Arial']


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *args):
            pass
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server, f'http://127.0.0.1:{server.server_port}'


SETTLE_JS = '''() => {
  // Finish one-off animations (entrances, intros) and freeze looping ones, in the page and in
  // same-origin frames, so the captured frame never depends on timing.
  const docs = [document];
  for (const f of document.querySelectorAll('iframe')) { try { if (f.contentDocument) docs.push(f.contentDocument); } catch (e) {} }
  for (const d of docs) {
    for (const a of d.getAnimations ? d.getAnimations() : []) {
      const t = a.effect && a.effect.getComputedTiming ? a.effect.getComputedTiming() : null;
      if (t && Number.isFinite(t.endTime)) { try { a.finish(); } catch (e) {} } else { a.pause(); }
    }
    if (d !== document && d.head && !d.getElementById('capture-freeze')) {
      const s = d.createElement('style'); s.id = 'capture-freeze'; s.textContent = FREEZE; d.head.append(s);
    }
  }
}'''


def stabilise(page):
    # Wait for pending requests and image decoding (lazy galleries and WebGL textures), with a cap.
    try:
        page.wait_for_load_state('networkidle', timeout=8000)
    except Exception:
        pass
    page.evaluate('''() => Promise.race([
      Promise.all([...document.images].filter(i => i.getClientRects().length && (i.loading !== 'lazy' || !i.complete))
        .map(i => i.decode ? i.decode().catch(() => {}) : null)),
      new Promise(r => setTimeout(r, 4000))])''')
    page.evaluate(SETTLE_JS.replace('FREEZE', json.dumps(FREEZE_CSS)))
    page.wait_for_timeout(150)


SHELL_HIDE = ('header.site-header, body > header, .anim-head, .faq-top, footer.signals-collection-footer, '
              '.nw-footer-index, .anim-end, .faq-end, body > footer, main > footer:last-child { display: none !important; }')


def settle(page, height):
    total = page.evaluate('document.documentElement.scrollHeight')
    y = 0
    while y < total:
        page.evaluate(f'window.scrollTo(0,{y})')
        page.wait_for_timeout(120)
        y += height
        total = page.evaluate('document.documentElement.scrollHeight')
    page.evaluate('window.scrollTo(0,0)')
    page.wait_for_timeout(1500)
    page.evaluate('document.fonts && document.fonts.ready')
    stabilise(page)
    page.add_style_tag(content=FREEZE_CSS)
    page.wait_for_timeout(200)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    import argparse
    ap = argparse.ArgumentParser(usage=__doc__)
    ap.add_argument('output')
    ap.add_argument('--widths', default=','.join(DEFAULT_WIDTHS))
    ap.add_argument('--states-only', action='store_true', help='capture only interaction states (open mobile menu)')
    ap.add_argument('--hide-shell', action='store_true', help='hide site header, footers and website index, to compare page content alone')
    ap.add_argument('--pages', help='comma-separated page names to capture (default: all); popups are skipped when set')
    ns = ap.parse_args()
    pages = PAGES if not ns.pages else {k: PAGES[k] for k in ns.pages.split(',')}
    widths = ns.widths.split(',')
    if any(w not in ALL_VIEWPORTS for w in widths):
        sys.exit(__doc__)
    VIEWPORTS = {w: ALL_VIEWPORTS[w] for w in widths}
    args = [ns.output]
    out = Path(args[0]).resolve()
    out.mkdir(parents=True, exist_ok=True)
    server, base = serve()
    records = []
    try:
        commit = subprocess.run(['git', '-C', str(ROOT), 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
        # Only served files matter; scripts/ and docs/ are excluded from deployment (.vercelignore).
        dirty = subprocess.run(['git', '-C', str(ROOT), 'status', '--porcelain', '--', '.', ':!scripts', ':!docs'],
                               capture_output=True, text=True).stdout.strip()
        with sync_playwright() as pw:
            options = {'args': ['--no-sandbox']}
            if os.environ.get('CHROMIUM_EXECUTABLE'):
                options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
            browser = pw.chromium.launch(**options)
            fonts = {}
            for vp_name, (w, h) in VIEWPORTS.items():
                ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
                ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) or r.request.url.startswith('data:') else r.abort())
                page = ctx.new_page()
                for name, path in pages.items():
                    page.goto(base + path, wait_until='load')
                    if ns.hide_shell:
                        page.add_style_tag(content=SHELL_HIDE)
                    settle(page, h)
                    if not fonts:
                        fonts = page.evaluate('names => Object.fromEntries(names.map(n => [n, document.fonts.check(`16px "${n}"`)]))', FONT_PROBES)
                    if not ns.states_only:
                        file = out / f'page-{name}-{vp_name}.png'
                        page.screenshot(path=str(file), full_page=True)
                        records.append({'kind': 'page', 'name': name, 'path': path, 'width': w, 'file': file.name,
                                        'height': page.evaluate('document.documentElement.scrollHeight'), 'sha256': sha(file)})
                    toggle = page.locator('[data-menu-toggle]')
                    if toggle.count() and toggle.first.is_visible():
                        # Interaction state: the compact menu opened (shown below ~860px).
                        toggle.first.click()
                        page.wait_for_timeout(400)
                        stabilise(page)
                        file = out / f'state-menu-open-{name}-{vp_name}.png'
                        page.screenshot(path=str(file))
                        records.append({'kind': 'state', 'name': name, 'state': 'menu-open', 'width': w, 'file': file.name, 'sha256': sha(file)})
                        toggle.first.click()
                        page.wait_for_timeout(300)
                for name, selector in ({} if ns.states_only or ns.pages else POPUPS).items():
                    page.goto(base + '/', wait_until='load')
                    page.wait_for_timeout(400)
                    opener = page.locator(selector).first
                    opener.scroll_into_view_if_needed(timeout=5000)
                    page.wait_for_timeout(300)
                    opener.click(timeout=5000)
                    page.wait_for_selector('dialog[open]', timeout=5000)
                    page.wait_for_timeout(1500)
                    stabilise(page)
                    page.add_style_tag(content=FREEZE_CSS)
                    for state in ('top', 'end'):
                        if state == 'end':
                            moved = page.evaluate("""() => { const d = document.querySelector('dialog[open]');
                                const s = [d, ...d.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY));
                                if (!s) return false; s.scrollTop = s.scrollHeight; return true; }""")
                            if not moved:
                                continue
                            page.wait_for_timeout(600)
                            stabilise(page)
                        file = out / f'popup-{name}-{state}-{vp_name}.png'
                        page.screenshot(path=str(file))
                        records.append({'kind': 'popup', 'name': name, 'state': state, 'width': w, 'file': file.name, 'sha256': sha(file)})
                ctx.close()
            version = browser.version
            browser.close()
    finally:
        server.shutdown()
        server.server_close()
    manifest = {'captured_utc': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()), 'commit': commit,
                'working_tree_clean': not dirty, 'browser': version, 'fonts_available': fonts,
                'third_party_requests': 'blocked', 'method': 'v2: finite animations finished, looping animations paused, page and same-origin frames', 'viewports': VIEWPORTS, 'records': records}
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    print(f'{len(records)} captures -> {out}')


if __name__ == '__main__':
    main()
