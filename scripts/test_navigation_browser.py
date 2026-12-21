"""Navigation and archive boundaries for the approved homepage and release routes.
External players are not playback-tested by this suite.
"""
import os
import re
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
                    return_link = page.get_by_role('link', name='Back to home', exact=False)
                    self.assertTrue(return_link.count(), route)
                    href=return_link.first.get_attribute('href')
                    self.assertTrue(href.startswith('/#'), (route, href))
                    if width <= 768:
                        page.locator('[data-menu-toggle]').click()
                        self.assertTrue(page.locator('#nw-navigation').is_visible(), route)
                        self.assertFalse(page.evaluate('document.documentElement.scrollWidth > innerWidth + 1'), route)
                        page.locator('[data-menu-toggle]').click()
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
        self.assertEqual(page.locator('[data-anim-tile]').count(),36)
        self.assertEqual(page.locator('[data-anim-tile] .anim-tile-image span').all_text_contents(),
                         [f'{i:02d}' for i in range(1, 37)])
        for term in ('Ferrari Beirut', 'Social Media Promo', 'Stats Infographics', 'Red Friday'):
            page.locator('[data-anim-search]').fill(term)
            self.assertEqual(page.locator('[data-anim-tile]:visible').count(), 0, term)
        page.locator('[data-anim-search]').fill('First NFT Collection')
        self.assertEqual(page.locator('[data-anim-tile]:visible h3').all_text_contents(),
                         ['Project | First NFT Collection | NFT Design'])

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

    def test_certificate_gallery_loading_and_fallback(self):
        manifest = '**/certifications/archive-manifest.json'
        for width, motion in [(390, 'reduce'), (1440, 'no-preference')]:
            with self.subTest(width=width, motion=motion):
                context = self.browser.new_context(viewport={'width': width, 'height': 844},
                                                   has_touch=width < 768, reduced_motion=motion)
                page = context.new_page()
                page.route('https://**/*', lambda route: route.abort())
                held = []
                page.route(manifest, lambda route: held.append(route))
                page.goto(BASE + '/', wait_until='domcontentloaded')
                page.locator('#learning a').first.click()
                popup = page.locator('#certifications-gallery')
                iframe = popup.locator('iframe')
                frame = popup.frame_locator('iframe')
                frame.locator('html[data-credential-archive-state="pending"] #records').wait_for(state='attached')
                page.wait_for_timeout(250)
                self.assertTrue(held, 'Manifest must actually be delayed')
                self.assertEqual(iframe.get_attribute('aria-hidden'), 'true')
                self.assertEqual(iframe.evaluate('(el) => getComputedStyle(el).visibility'), 'hidden')
                self.assertTrue(popup.locator('[data-certifications-loading]').is_visible())
                self.assertFalse(frame.locator('#records').is_visible())
                self.assertFalse(frame.locator('body[data-credential-archive="ready"]').count())
                held[0].continue_()
                frame.locator('#ca-archive[data-view="explore"]').wait_for(state='visible')
                self.assertEqual(frame.locator('.ca-tile').count(), 65)
                self.assertFalse(frame.locator('#records').is_visible())
                self.assertFalse(popup.locator('[data-certifications-loading]').is_visible())
                self.assertIsNone(iframe.get_attribute('aria-hidden'))
                # The gallery's List switch remains an intentional user action,
                # and the retained iframe must reopen without a fresh load/flash.
                frame.locator('button[data-mode="list"]').click()
                self.assertTrue(frame.locator('#records').is_visible())
                popup.locator('[data-certifications-close]').click()
                popup.wait_for(state='hidden')
                page.locator('#learning a').first.click()
                frame.locator('#records').wait_for(state='visible')
                self.assertFalse(popup.locator('[data-certifications-loading]').is_visible())
                self.assertEqual(len(held), 1)
                frame.locator('button[data-mode="explore"]').click()
                frame.locator('.ca-viewport').wait_for(state='visible')
                context.close()

        # Standalone direct access also waits rather than switching from list
        # to gallery. Explicit #records links and disabled JS keep the list.
        context = self.browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        page = context.new_page()
        held = []
        page.route(manifest, lambda route: held.append(route))
        page.goto(BASE + '/certifications/', wait_until='domcontentloaded')
        page.locator('html.ca-booting #records').wait_for(state='attached')
        self.assertFalse(page.locator('#records').is_visible())
        self.assertTrue(held)
        held[0].continue_()
        page.locator('#ca-archive[data-view="explore"]').wait_for(state='visible')
        self.assertFalse(page.locator('#records').is_visible())
        page.goto(BASE + '/certifications/#records')
        page.locator('#ca-archive[data-view="list"]').wait_for(state='visible')
        self.assertTrue(page.locator('#records').is_visible())
        context.close()

        # On a real request failure the static list is deliberately revealed.
        context = self.browser.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce')
        page = context.new_page()
        page.route('https://**/*', lambda route: route.abort())
        page.route(manifest, lambda route: route.fulfill(status=503, body='Unavailable'))
        page.goto(BASE + '/', wait_until='domcontentloaded')
        page.locator('#learning a').first.click()
        popup = page.locator('#certifications-gallery')
        frame = popup.frame_locator('iframe')
        frame.locator('html[data-credential-archive-state="fallback"] #records').wait_for(state='visible')
        self.assertEqual(frame.locator('.credential-card:visible').count(), 65)
        self.assertFalse(popup.locator('[data-certifications-loading]').is_visible())
        self.assertFalse(frame.locator('#ca-archive').is_visible())
        context.close()

        context = self.browser.new_context(viewport={'width': 390, 'height': 844}, java_script_enabled=False)
        page = context.new_page()
        page.goto(BASE + '/certifications/')
        self.assertEqual(page.locator('.credential-card:visible').count(), 65)
        context.close()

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

    def test_public_copy_in_interactive_states(self):
        # Visible copy gate: exclude backing JSON, scripts, technical comments and iframe provider content.
        # Actual editorial findings, rather than banning legitimate "AI", "source" or "instruction" words.
        slips = re.compile(r'if embedding is unavailable|continue exploring|choose a performance|select a frame to watch|selected from the existing music archive|author-provided screenshot|verified via official api|publication verification history|as confirmed by Joe Nasr|desktop previews do not verify|verification scope:|headset runtime testing is a separate step|prototype / source documented|public itch\.io listing|music-composition records are kept outside|typographic editorial representation made for this site|trace the sequence\. check the evidence|source archive for quiz studio prototype', re.I)
        def clean(text, state):
            self.assertIsNone(slips.search(text), (state, slips.search(text)))
        for width in (390, 1440):
            with self.subTest(width=width):
                context = self.browser.new_context(viewport={'width':width,'height':844}, has_touch=width<768, reduced_motion='reduce')
                page = context.new_page()
                page.set_default_timeout(7000)
                page.route('https://**/*', lambda route: route.abort())
                errors=[]
                page.on('pageerror', lambda error:errors.append(str(error)))
                for path in ['',*ROUTES,'terms','games/itchio']:
                    page.goto(f'{BASE}/{path}/' if path else BASE+'/')
                    page.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
                    clean(page.locator('body').inner_text(),path or '/')
                # The remaining shared popup types also need a visible-copy pass.
                page.goto(BASE+'/')
                for opener,dialog_selector in [
                    ('[data-venture-open]','#venture-gallery'),
                    ('[data-training-open]','#training-gallery'),
                    ('#learning a','#certifications-gallery'),
                ]:
                    page.locator(opener).first.click()
                    panel=page.locator(dialog_selector)
                    panel.wait_for()
                    if dialog_selector=='#certifications-gallery':
                        frame=panel.frame_locator('iframe')
                        frame.locator('#search').wait_for(state='attached')
                        clean(frame.locator('body').inner_text(),'credential popup')
                    elif dialog_selector=='#training-gallery':
                        organizations = panel.locator('#nw-training-organizations')
                        photos = panel.locator('.nw-training-photos')
                        self.assertTrue(organizations.is_visible())
                        self.assertEqual(organizations.locator('.company-list li:visible').count(), 34)
                        self.assertEqual(panel.locator('.training-organizations-disclosure').count(), 0)
                        self.assertTrue(panel.evaluate('(el) => el.scrollTop <= 1'))
                        org_box, photo_box = organizations.bounding_box(), photos.bounding_box()
                        self.assertLessEqual(org_box['y'] + org_box['height'], photo_box['y'])
                        panel.locator('[data-training-next]:enabled').wait_for()
                        self.assertEqual(panel.locator('[data-training-count]').inner_text(), '01 / 38')
                        clean(panel.inner_text(),'training popup')
                        panel.locator('[data-training-next]').click()
                        clean(panel.inner_text(),'next photograph')
                    else:
                        clean(panel.text_content(),'venture popup')
                    page.keyboard.press('Escape')
                    panel.wait_for(state='hidden')
                page.locator('[data-faq-open]').first.click()
                faq=page.locator('dialog[open]')
                faq.wait_for()
                frame=faq.frame_locator('iframe')
                frame.locator('#faq-expand').click()
                clean(frame.locator('body').inner_text(),'FAQ popup expanded')
                page.keyboard.press('Escape')
                faq.wait_for(state='hidden')
                # Populated project catalogue: inspect every generated detail, including collapsed evidence.
                page.goto(BASE+'/')
                page.locator('[data-experience-open]').first.click()
                page.locator('#experience-continuation [data-collection-item]').first.wait_for()
                dialogue=page.locator('#experience-gallery')
                clean(dialogue.text_content(),'all populated project details')
                self.assertIn('Project details & links', dialogue.text_content())
                self.assertIn('Mixed reality (MR) using passthrough', dialogue.text_content())
                page.keyboard.press('Escape')
                page.locator('#experience-gallery').wait_for(state='hidden')
                # Campaign shelf and shared collection labels.
                page.locator('[data-project]').first.click()
                page.locator('#brand-film-collection').wait_for()
                clean(page.locator('.nw-project-dialog').inner_text(),'campaign popup')
                page.keyboard.press('Escape')
                # All seven homepage books use the same source-backed reader.
                page.locator('[data-publication-open]').first.click()
                reader=page.locator('#library-reader')
                reader.wait_for()
                clean(reader.inner_text(),'book reader')
                page.keyboard.press('Escape')
                reader.wait_for(state='hidden')
                page.wait_for_function("!location.hash.includes('panel=book')")
                # Music is a standalone document reused within a homepage popup.
                page.goto(BASE+'/music/?view=popup&video=PQgbUvz5Q0M',wait_until='domcontentloaded')
                page.locator('[data-music-wall-video]').first.wait_for(state='attached')
                clean(page.locator('body').inner_text(),'music visual index')
                self.assertEqual(page.locator('[data-music-wall-video]').count(),80)
                self.assertEqual(page.locator('[data-music-wall-count]').text_content(),'80 VIDEOS')
                page.locator('[data-music-wall-video]').first.evaluate('el=>el.click()')
                focus=page.locator('[data-music-wall-focus]')
                focus.wait_for()
                clean(focus.inner_text(),'music player')
                self.assertEqual(focus.locator('a[data-music-wall-source]').count(),1)
                self.assertIn('youtube.com/watch',focus.locator('a[data-music-wall-source]').get_attribute('href'))
                self.assertIn('/embed/',focus.locator('iframe').get_attribute('src'))
                # PR #121 removed the repeated performance shelf. Keep the shared player only.
                self.assertEqual(focus.locator('iframe').count(), 1)
                self.assertEqual(focus.locator('.oj-collection-title').count(), 0)
                self.assertEqual(page.locator('.music-streaming-link').count(), 6)
                self.assertTrue(page.locator('#catalog-heading').is_visible())
                focus.locator('[data-music-wall-close]').click()
                focus.wait_for(state='hidden')
                self.assertFalse(errors,errors)
                context.close()

    def test_nested_popup_return_actions(self):
        for width in (390, 1440):
            with self.subTest(width=width):
                context = self.browser.new_context(viewport={'width':width,'height':844},
                                                   has_touch=width<768, reduced_motion='reduce')
                page = context.new_page()
                page.route('https://**/*', lambda route: route.abort())
                page.goto(BASE+'/#certifications-gallery', wait_until='domcontentloaded')
                popup = page.locator('#certifications-gallery')
                frame = popup.frame_locator('iframe')
                frame.locator('.ca-tile').first.wait_for(state='attached')
                self.assertEqual(popup.locator('[data-certifications-close]').text_content().strip(), 'Exit gallery ×')
                frame.locator('.ca-tile').nth(8).evaluate('el=>el.click()')
                detail = frame.locator('.ca-dialog[open]')
                detail.wait_for()
                page.locator('#certifications-gallery[data-detail-open]').wait_for(state='attached')
                self.assertEqual(detail.locator('.ca-close').inner_text(), 'Back to collection')
                detail.locator('.ca-close').click()
                detail.wait_for(state='hidden')
                self.assertTrue(popup.is_visible())
                page.locator('#certifications-gallery[data-detail-open]').wait_for(state='detached')
                footer = frame.locator('footer.signals-collection-footer .signals-bottom-return')
                footer.wait_for(state='visible')
                footer.click()
                popup.wait_for(state='hidden')
                page.wait_for_function("!location.hash.includes('panel=credentials') && location.hash !== '#certifications-gallery'")
                self.assertEqual(popup.locator('iframe').get_attribute('src'), '/certifications/?view=popup')
                page.goto(BASE+'/', wait_until='domcontentloaded')
                page.locator('[data-music-open]').first.click()
                music = page.locator('#music-gallery')
                mf = music.frame_locator('iframe')
                mf.locator('[data-music-wall-video]').first.wait_for(state='attached')
                self.assertEqual(music.locator('[data-music-close]').text_content().strip(), 'Exit music ×')
                mf.locator('[data-music-wall-video]').first.evaluate('el=>el.click()')
                focus = mf.locator('[data-music-wall-focus]')
                focus.wait_for()
                page.locator('#music-gallery[data-detail-open]').wait_for(state='attached')
                self.assertEqual(focus.locator('[data-music-wall-close]').text_content(), 'Back to gallery')
                focus.locator('[data-music-wall-close]').click()
                focus.wait_for(state='hidden')
                self.assertTrue(music.is_visible())
                page.locator('#music-gallery[data-detail-open]').wait_for(state='detached')
                self.assertEqual(focus.locator('iframe').count(), 0)
                music.locator('[data-music-close]').click()
                music.wait_for(state='hidden')
                context.close()

    def test_disclosure_indicators(self):
        for width in (390, 1440):
            with self.subTest(width=width):
                context = self.browser.new_context(viewport={'width':width,'height':844},
                                                   has_touch=width<768, reduced_motion='reduce')
                page = context.new_page()
                page.route('https://**/*', lambda route: route.abort())
                def check(summary):
                    summary.wait_for(state='visible')
                    def marker():
                        return summary.evaluate("""el => getComputedStyle(el, '::after').content.replace(/"/g, '')""")
                    self.assertFalse(summary.evaluate('el=>el.parentElement.open'))
                    self.assertEqual(marker(), '+')
                    summary.click()
                    self.assertTrue(summary.evaluate('el=>el.parentElement.open'))
                    self.assertEqual(marker(), '−')
                    summary.click()
                    self.assertFalse(summary.evaluate('el=>el.parentElement.open'))
                    self.assertEqual(marker(), '+')
                for route in ('interactive-projects','video-campaigns','animation-cgi',
                              'training-workshops-lectures','publications','music'):
                    page.goto(f'{BASE}/{route}/', wait_until='domcontentloaded')
                    notes=page.locator('details.collection-notes > summary')
                    check(notes)
                    self.assertEqual(notes.locator('span[aria-hidden="true"]').evaluate('el=>getComputedStyle(el).display'),'none')
                    if route=='interactive-projects':
                        check(page.locator('details.project-archive > summary'))
                    self.assertFalse(page.evaluate('document.documentElement.scrollWidth > innerWidth + 1'),route)
                page.goto(BASE+'/faq/', wait_until='domcontentloaded')
                check(page.locator('.faq-item > summary').first)
                page.goto(BASE+'/', wait_until='domcontentloaded')
                for summary in page.locator('.nw-detail > summary').all():
                    check(summary)
                page.locator('[data-experience-open]').first.click()
                check(page.locator('#experience-gallery .nw-experience-record > summary:visible'))
                page.locator('[data-experience-close]').click()
                page.locator('#experience-gallery').wait_for(state='hidden')
                context.close()

if __name__ == '__main__': unittest.main()
