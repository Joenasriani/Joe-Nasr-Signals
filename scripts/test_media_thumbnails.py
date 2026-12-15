"""Decode every media thumbnail with all external network requests blocked.

This checks image availability and same-view selection, not YouTube playback.
CHROMIUM_EXECUTABLE=/tmp/chromium python scripts/test_media_thumbnails.py
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import json, os
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def loaded(page, selector, count):
    images = page.locator(selector).locator('img')
    expect(images).to_have_count(count)
    images.evaluate_all("es=>es.forEach(e=>e.loading='eager')")
    page.wait_for_function("""({selector,count})=>{
      const images=[...document.querySelectorAll(selector+' img')];
      return images.length===count && images.every(e=>e.complete&&e.naturalWidth>0);
    }""",arg={'selector':selector,'count':count})
    assert images.evaluate_all("es=>es.every(e=>new URL(e.src).origin===location.origin)")
    print(f'PASS {selector}: {count} decoded local images with external requests blocked',flush=True)

def main():
    manifest=json.loads((ROOT/'assets/media-thumbnails/manifest.json').read_text())
    assert not [r for r in manifest['records'] if 'error' in r], 'Unresolved thumbnail source'
    import hashlib
    for r in manifest['records']:
        assert hashlib.sha256((ROOT/r['path'].lstrip('/')).read_bytes()).hexdigest()==r['web_sha256'],r['id']
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    base=f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox'])
            page=browser.new_page(viewport={'width':390,'height':1000},reduced_motion='reduce')
            page.route('https://**/*',lambda route:route.abort())
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(base,wait_until='domcontentloaded')
            page.locator('[data-project="adidas"]').click()
            loaded(page,'#brand-film-collection',60)
            page.locator('#brand-film-collection [data-collection-item="2lmn_UKAFds"]').click()
            loaded(page,'.nw-project-dialog [data-project-media]',1)
            page.goto(base+'/animation-cgi/',wait_until='domcontentloaded')
            loaded(page,'#animation-continuation',73)
            loaded(page,'#archive',73)
            page.locator('#animation-continuation [data-collection-item]').nth(8).click()
            loaded(page,'[data-anim-stage]',1)
            page.goto(base+'/music/?view=popup',wait_until='domcontentloaded')
            loaded(page,'#music-stage-collection',82)
            loaded(page,'#music-focus-collection',82)
            loaded(page,'[data-music-wall-rail]',82)
            page.locator('#music-stage-collection [data-collection-item]').nth(8).click()
            # Intro contains its continuation shelf as well as the selected image.
            image=page.locator('[data-music-image]')
            expect(image).to_be_visible()
            page.wait_for_function("()=>{let i=document.querySelector('[data-music-image]');return i.complete&&i.naturalWidth>0}")
            assert not errors,errors
            browser.close()
    finally:server.shutdown()

if __name__=='__main__':main()
