"""Navigation and archive boundaries for the approved homepage and release routes.
External players are not playback-tested by this suite.
"""
import os
import unittest
import functools
import http.server
import threading
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

BASE = os.environ.get('SIGNALS_TEST_URL', 'http://127.0.0.1:8765').rstrip('/')
ROUTES = ['training-workshops-lectures', 'certifications', 'tools-technologies', 'music', 'publications', 'interactive-projects', 'video-campaigns', 'animation-cgi', 'faq']

class NavigationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        global BASE
        cls.server = None
        if 'SIGNALS_TEST_URL' not in os.environ:
            class QuietHandler(http.server.SimpleHTTPRequestHandler):
                def log_message(self, *args): pass
            cls.server = http.server.ThreadingHTTPServer(('127.0.0.1',0), functools.partial(QuietHandler, directory=str(Path(__file__).resolve().parents[1])))
            threading.Thread(target=cls.server.serve_forever, daemon=True).start()
            BASE = f'http://127.0.0.1:{cls.server.server_port}'
        cls.pw = sync_playwright().start()
        options = {'args': ['--no-sandbox']}
        if os.environ.get('CHROMIUM_EXECUTABLE'):
            options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
        cls.browser = cls.pw.chromium.launch(**options)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        if cls.server:
            cls.server.shutdown()
            cls.server.server_close()

    def test_routes_and_return_anchors(self):
        for width in [360, 390, 768, 1440]:
            with self.subTest(width=width):
                page = self.browser.new_page(viewport={'width':width,'height':900}, reduced_motion='reduce')
                errors=[]
                page.on('pageerror', lambda error: errors.append(str(error)))
                page.goto(BASE + '/')
                homepage_ids = set(page.locator('[id]').evaluate_all('(els)=>els.map(e=>e.id)'))
                for route in ROUTES:
                    response = page.goto(f'{BASE}/{route}/')
                    self.assertEqual(response.status, 200, route)
                    page.evaluate('document.fonts.ready')
                    self.assertFalse(page.evaluate('document.documentElement.scrollWidth > innerWidth + 1'), route)
                    self.assertEqual(page.locator('link[rel="canonical"]').get_attribute('href'), f'https://joenasr.me/{route}/')
                    links = page.locator('a[href^="/#"]').evaluate_all('(els)=>els.map(e=>e.getAttribute("href"))')
                    self.assertTrue(links, route)
                    for link in links:
                        self.assertIn(urlsplit(link).fragment, homepage_ids, (route,link))
                    return_link = page.get_by_role('link', name='Back to Signals', exact=False)
                    if return_link.count():
                        href=return_link.first.get_attribute('href')
                        self.assertTrue(href.startswith('/#'), (route, href))
                self.assertFalse(errors, errors)
                page.close()

    def test_archive_boundaries_and_navigation(self):
        page=self.browser.new_page(viewport={'width':390,'height':844},reduced_motion='reduce')
        page.goto(BASE+'/video-campaigns/')
        page.wait_for_function('document.querySelector("button.cinema-thumb") !== null')
        # 12 videos at a time, Show more reveals the rest (Joe, 18 Dec 2026).
        self.assertEqual(page.locator('.video-card').count(),12)
        page.locator('.video-card').first.evaluate("el=>el.dataset.testKeep='yes'")
        while page.locator('.list-more button').is_visible():page.locator('.list-more button').click()
        self.assertEqual(page.locator('.video-card').first.get_attribute('data-test-keep'),'yes')
        self.assertEqual(page.locator('.video-card').count(),page.evaluate("fetch('/video-campaigns/videos.json').then(r=>r.json()).then(d=>d.campaignArchiveIds.length)"))
        self.assertEqual(page.locator('.video-card .number').evaluate_all(
            "(els)=>els.map(e=>e.firstChild.textContent.trim())"),
            [f'{i:03d}' for i in range(1,79)])
        page.locator('#search').fill('Have You Met Nele')
        self.assertEqual(page.locator('.video-card').count(), 0)
        page.locator('#search').fill('Adidas')
        self.assertGreater(page.locator('.cinema-thumb').count(),0)
        page.goto(BASE+'/animation-cgi/')
        self.assertEqual(page.locator('[data-anim-tile]').count(),40)
        page.locator('[data-anim-search]').fill('Astronaut')
        self.assertEqual(page.locator('[data-anim-tile]:visible').count(),1)
        page.locator('[data-anim-tile]:visible').first.click()
        # Joe restored embedded playback; test its UI without depending on YouTube streaming.
        self.assertTrue(page.locator('[data-anim-play]').is_visible())
        self.assertIn('youtube.com',page.locator('[data-anim-original]').get_attribute('href'))
        page.route('https://www.youtube-nocookie.com/embed/**', lambda route: route.fulfill(body='Player test fixture'))
        page.locator('[data-anim-play]').click()
        iframe = page.locator('[data-anim-player] iframe')
        self.assertTrue(iframe.is_visible())
        self.assertIn('/embed/I4TlqhBYJiU?', iframe.get_attribute('src'))
        page.locator('[data-anim-player-close]').click()
        self.assertFalse(page.locator('[data-anim-player]').is_visible())
        self.assertEqual(iframe.count(), 0)
        page.goto(BASE+'/#music-featured')
        page.wait_for_function('document.querySelector("#music-featured").getBoundingClientRect().top < innerHeight')
        self.assertGreaterEqual(page.locator('#music-featured').bounding_box()['y'],-2)
        page.close()

    def test_campaign_loading_and_fallback(self):
        context = self.browser.new_context(viewport={'width':390, 'height':844}, is_mobile=True, has_touch=True)
        page = context.new_page()
        held = []
        page.route("**/video-campaigns/videos.json", lambda route: held.append(route))
        page.goto(BASE+'/video-campaigns/', wait_until='domcontentloaded')
        page.wait_for_function("document.documentElement.classList.contains('campaign-pending') && document.querySelectorAll('.video-card').length > 12")
        self.assertEqual(page.locator('.video-card:visible').count(),12)
        self.assertTrue(held)
        held[0].continue_()
        page.wait_for_function("document.querySelector('button.cinema-thumb') !== null")
        self.assertEqual(page.locator('.video-card:visible').count(),12)
        context.close()
        context = self.browser.new_context(viewport={'width':390,'height':844}, java_script_enabled=False)
        page = context.new_page()
        page.goto(BASE+'/video-campaigns/')
        self.assertEqual(page.locator('.video-card:visible').count(),78)
        context.close()

if __name__ == '__main__': unittest.main()
