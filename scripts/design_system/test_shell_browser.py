"""Functional browser test for the shared site shell (header, collection footer, website index).

Serves the working tree locally and checks, on every page at phone and desktop widths:
one shared header with the same links; the compact menu (open, Escape closes and returns focus,
following a link closes it); scroll progress; the collection footer and website index; no script
errors. Then checks the pages shown inside homepage popups carry no site chrome.

Usage: python scripts/design_system/test_shell_browser.py
Environment: CHROMIUM_EXECUTABLE (optional)
"""
import functools
import http.server
import os
import sys
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGES = {'home': '/', 'training': '/training-workshops-lectures/', 'publications': '/publications/',
         'certifications': '/certifications/', 'interactive': '/interactive-projects/', 'video': '/video-campaigns/',
         'music': '/music/', 'tools': '/tools-technologies/', 'animation': '/animation-cgi/', 'faq': '/faq/',
         'terms': '/terms/', 'itchio': '/games/itchio/'}
HOME_NAV = ["/#selected-work","/#animation-cgi-featured","/#client-bank","/#training","/#learning","/#ventures","/#interactive-featured","/#featured-publications","/#music-featured","/#about","/#contact"]
COLLECTION_NAV = ["/video-campaigns/","/animation-cgi/","/#client-bank","/training-workshops-lectures/","/certifications/","/#ventures","/interactive-projects/","/publications/","/music/","/#about","/#contact"]
failures = []


def check(cond, msg):
    if not cond:
        failures.append(msg)


def serve():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a):
            pass
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, f'http://127.0.0.1:{srv.server_port}'


def main():
    srv, base = serve()
    opts = {'args': ['--no-sandbox']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        opts['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    with sync_playwright() as pw:
        b = pw.chromium.launch(**opts)
        for w, h in ((390, 844), (1440, 900)):
            ctx = b.new_context(viewport={'width': w, 'height': h})
            ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            for name, path in PAGES.items():
                pg = ctx.new_page(); errors = []
                pg.on('pageerror', lambda e, errors=errors: errors.append(str(e)[:160]))
                pg.goto(base + path, wait_until='load'); pg.wait_for_timeout(500)
                where = f'{name}@{w}'
                check(not errors, f'{where}: script errors {errors}')
                check(pg.locator('header.nw-header').count() == 1, f'{where}: expected one shared header')
                hrefs = pg.eval_on_selector_all('header.nw-header .nw-nav a', 'els => els.map(e => e.getAttribute("href"))')
                check(hrefs == (HOME_NAV if name == 'home' else COLLECTION_NAV), f'{where}: header links {hrefs}')
                check(pg.locator('header.nw-header .nw-brand').get_attribute('href') == '/', f'{where}: brand link')
                check(pg.locator('.nw-footer-index').count() == 1, f'{where}: expected one website index')
                if name != 'home':
                    check(pg.locator('footer.signals-collection-footer .signals-bottom-return').count() == 1, f'{where}: return link')
                toggle = pg.locator('[data-menu-toggle]')
                if w <= 1180:
                    check(toggle.is_visible(), f'{where}: menu toggle hidden')
                    check(not pg.locator('#nw-navigation').is_visible(), f'{where}: navigation visible before opening')
                    toggle.click(); pg.wait_for_timeout(150)
                    check(toggle.get_attribute('aria-expanded') == 'true' and pg.locator('#nw-navigation').is_visible(), f'{where}: menu did not open')
                    pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
                    check(toggle.get_attribute('aria-expanded') == 'false' and not pg.locator('#nw-navigation').is_visible(), f'{where}: Escape did not close')
                    check(pg.evaluate('document.activeElement && document.activeElement.matches("[data-menu-toggle]")'), f'{where}: focus not returned to toggle')
                    toggle.click(); pg.wait_for_timeout(100)
                    pg.evaluate("document.querySelector('#nw-navigation a').addEventListener('click', e => e.preventDefault(), {once: true})")
                    pg.locator('#nw-navigation a').first.click(); pg.wait_for_timeout(150)
                    check(toggle.get_attribute('aria-expanded') == 'false', f'{where}: following a link did not close the menu')
                else:
                    check(not toggle.is_visible() and pg.locator('#nw-navigation').is_visible(), f'{where}: desktop navigation state')
                pg.evaluate('window.scrollTo(0, document.documentElement.scrollHeight)'); pg.wait_for_timeout(300)
                t = pg.locator('[data-scroll-progress]').evaluate('e => getComputedStyle(e).transform')
                check(t.startswith('matrix(1,') or t.startswith('matrix(0.99'), f'{where}: scroll progress did not reach the end ({t})')
                pg.close()
            ctx.close()
        # Pages shown inside homepage popups carry no chrome of their own.
        ctx = b.new_context(viewport={'width': 1280, 'height': 900})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
        pg = ctx.new_page(); errors = []
        pg.on('pageerror', lambda e: errors.append(str(e)[:160]))
        pg.goto(base + '/', wait_until='load'); pg.wait_for_timeout(500)
        for name, opener in (('music', 'a[data-music-open]'), ('certifications', '#learning a[href*="certifications"]'), ('faq', 'a[data-faq-open]')):
            el = pg.locator(opener).first; el.scroll_into_view_if_needed(); el.click()
            pg.wait_for_timeout(2500)
            frame = next((f for f in pg.frames if f != pg.main_frame and f.url and ('music' in f.url or 'certifications' in f.url or 'faq' in f.url) and name[:4] in f.url), None)
            check(frame is not None, f'popup {name}: embedded page did not load')
            if frame:
                shown = frame.evaluate("""() => [...document.querySelectorAll('header.nw-header, .nw-footer-index')].filter(e => e.getClientRects().length).length""")
                check(shown == 0, f'popup {name}: site chrome visible inside popup ({shown})')
                if name == 'faq':
                    check(frame.evaluate("() => !!document.querySelector('.faq-end a') && getComputedStyle(document.querySelector('.faq-end')).display !== 'none'"), 'popup faq: links footer missing')
            pg.keyboard.press('Escape'); pg.wait_for_timeout(600)
            if pg.evaluate("!!document.querySelector('dialog[open]')"):
                pg.evaluate("document.querySelector('dialog[open]').close()"); pg.wait_for_timeout(300)
        check(not errors, f'homepage popups: script errors {errors}')
        b.close()
    srv.shutdown()
    print('\n'.join('FAIL ' + f for f in failures) if failures else 'Shell browser test: all checks passed')
    sys.exit(1 if failures else 0)


if __name__ == '__main__':
    main()
