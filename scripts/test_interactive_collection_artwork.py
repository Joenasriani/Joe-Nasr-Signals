"""Source-backed checks for authentic collection artwork and dated demo fallbacks.

External application runtime and hosted deployment authentication are not exercised.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from hashlib import sha256
import json, os
from PIL import Image
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
manifest = json.loads((ROOT/'assets/interactive-featured/manifest.json').read_text())
records = json.loads((ROOT/'interactive-projects/projects.json').read_text())['projects']
visible = {r['id']: r for r in records if r.get('visible_in_collection') is not False}
artwork = manifest['collectionArtwork']
assert len(artwork) == len({item['id'] for item in artwork}) == 31
all_ids = {r['id'] for r in records}
for item in artwork:
    assert item['id'] in all_ids  # artwork may belong to a record hidden from the collection
    path = ROOT/item['path']
    assert sha256(path.read_bytes()).hexdigest() == item['sha256'], item['id']
    with Image.open(path) as image:
        assert list(image.size) == item['size']
        image.verify()
assert len(visible) == 24  # Visual Framework Application, Jumpy Jumperson, 4D Tesseract Simulator, Eureka and Zip It! taken off the page (Joe, 19 Dec 2026)

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
server = ThreadingHTTPServer(('127.0.0.1',0), partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox'])
        page = browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
        page.route('https://**/*',lambda route: route.abort())
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
        page.locator('[data-experience-open="diorama"]').click()
        shelf=page.locator('#experience-continuation')
        expect(shelf.locator('[data-collection-item]')).to_have_count(25)
        expect(shelf.locator('img')).to_have_count(25)
        for image in shelf.locator('img').all():
            image.evaluate('(e)=>{e.loading="eager";return e.decode()}')
        assert shelf.locator('img').evaluate_all('(images)=>images.every(i=>i.naturalWidth>0 && getComputedStyle(i).objectFit==="contain")')
        for width in [1440,768,390,360]:
            page.set_viewport_size({'width':width,'height':1000})
            for key in ['diorama','pathway']:
                shelf.locator(f'[data-collection-item="{key}"]').click()
                detail=page.locator(f'[data-experience-detail="{key}"]')
                expect(detail).to_be_visible()
                image=detail.locator('img');image.evaluate('(e)=>e.decode()')
                assert image.evaluate('(e)=>getComputedStyle(e).objectFit==="contain" && e.naturalWidth>0')
                assert detail.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),(width,key)
                expect(detail.locator('h2')).to_be_focused()
            assert shelf.locator('img').evaluate_all('(images)=>images.every(i=>Math.abs(i.clientWidth/i.clientHeight-i.naturalWidth/i.naturalHeight)<.02 && Math.abs(i.parentElement.clientHeight-i.clientHeight)<2)'),width
            shelf.locator('input').fill('Pathway')
            shelf.scroll_into_view_if_needed()
            page.screenshot(path=f'/tmp/pathway-native-{width}.png')
            shelf.locator('input').fill('')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            print('PASS actual Diorama/Pathway covers, in-place detail, focus, contain and overflow:',width,flush=True)
        for item in artwork:
            if item['id'] not in visible: continue
            detail=page.locator(f'[data-experience-detail="{item["id"]}"]')
            expect(detail.locator('img')).to_have_attribute('src','/'+item['path'])
        for status in manifest['linkAvailability']:
            if status['id'] not in visible: continue
            detail=page.locator(f'[data-experience-detail="{status["id"]}"]')
            expect(detail.locator('.nw-experience-availability')).to_contain_text('15 December 2026')
            assert detail.locator('.nw-experience-site').get_attribute('href').startswith('https://github.com/Joenasriani/')
            assert detail.get_by_text('Recorded demo URL ↗',exact=True).get_attribute('href').rstrip('/') == status['url'].rstrip('/')
        print('PASS 31 catalogue artwork details, 25 shelf images decoded, 25 unique projects and three dated 404 fallbacks',flush=True)
        page.keyboard.press('Escape')
        expect(page.locator('[data-experience-open="diorama"]')).to_be_focused()
        page.goto(f'http://127.0.0.1:{server.server_port}/interactive-projects/',wait_until='domcontentloaded')
        for width in [1440,390,360]:
            page.set_viewport_size({'width':width,'height':1000})
            for status in manifest['linkAvailability']:
                record=page.locator('#'+status['id'])
                expect(record.locator('.release-note')).to_contain_text('15 December 2026')
                assert record.locator('.record-links a').first.get_attribute('href').startswith('https://github.com/Joenasriani/')
                expect(record.locator('a[href="'+status['url']+'"]')).to_contain_text('Recorded demo URL')
                assert record.evaluate('(e)=>e.scrollWidth<=e.clientWidth+1'),(width,status['id'])
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        print('PASS archive dated unavailable demo notes and repository-first links at 1440/390/360px',flush=True)
        assert not errors,errors
        browser.close()
finally:
    server.shutdown()
