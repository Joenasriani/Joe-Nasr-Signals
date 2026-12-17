"""Capture the ONEJOE visual baseline: every page and homepage popup at three widths.

Read-only: serves the working tree locally, blocks third-party requests (players,
analytics, web fonts) and writes PNG screenshots plus a manifest. It never edits
site files. Re-run with the same browser and fonts to compare against a stored
baseline (see compare_design_baseline.py).

Usage:
  python scripts/capture_design_baseline.py OUTPUT_DIR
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

VIEWPORTS = {'1440': (1440, 900), '768': (768, 1024), '390': (390, 844)}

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
    page.add_style_tag(content=FREEZE_CSS)
    page.wait_for_timeout(200)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    out = Path(sys.argv[1]).resolve()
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
                for name, path in PAGES.items():
                    page.goto(base + path, wait_until='load')
                    settle(page, h)
                    if not fonts:
                        fonts = page.evaluate('names => Object.fromEntries(names.map(n => [n, document.fonts.check(`16px "${n}"`)]))', FONT_PROBES)
                    file = out / f'page-{name}-{vp_name}.png'
                    page.screenshot(path=str(file), full_page=True)
                    records.append({'kind': 'page', 'name': name, 'path': path, 'width': w, 'file': file.name,
                                    'height': page.evaluate('document.documentElement.scrollHeight'), 'sha256': sha(file)})
                for name, selector in POPUPS.items():
                    page.goto(base + '/', wait_until='load')
                    page.wait_for_timeout(400)
                    opener = page.locator(selector).first
                    opener.scroll_into_view_if_needed(timeout=5000)
                    page.wait_for_timeout(300)
                    opener.click(timeout=5000)
                    page.wait_for_selector('dialog[open]', timeout=5000)
                    page.wait_for_timeout(1500)
                    page.add_style_tag(content=FREEZE_CSS)
                    for state in ('top', 'end'):
                        if state == 'end':
                            moved = page.evaluate("""() => { const d = document.querySelector('dialog[open]');
                                const s = [d, ...d.querySelectorAll('*')].find(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY));
                                if (!s) return false; s.scrollTop = s.scrollHeight; return true; }""")
                            if not moved:
                                continue
                            page.wait_for_timeout(600)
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
                'third_party_requests': 'blocked', 'viewports': VIEWPORTS, 'records': records}
    (out / 'manifest.json').write_text(json.dumps(manifest, indent=1))
    print(f'{len(records)} captures -> {out}')


if __name__ == '__main__':
    main()
