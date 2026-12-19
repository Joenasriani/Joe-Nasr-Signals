"""Cold-cache mobile image arrival, all routes, and touch-width geometry stability.

Local images are deliberately withheld so a regression cannot pass simply because
a fast development server completed a request before scrolling. External playback
and actual phone compositor timing are outside this deterministic browser test.
"""
import functools
import http.server
import os
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
ROUTES = [
    '/', '/animation-cgi/', '/video-campaigns/', '/music/', '/music/?view=popup',
    '/interactive-projects/', '/publications/', '/certifications/',
    '/certifications/?view=popup', '/training-workshops-lectures/',
    '/tools-technologies/', '/faq/', '/terms/',
]
COLD_IMAGES = [
    ('/', '.nw-work img[src="/assets/newwebsite/adidas.jpg"]', '/assets/newwebsite/adidas.jpg'),
    ('/', '.nw-venture-card img[src="/assets/ventures/event-banner.jpg"]', '/assets/ventures/event-banner.jpg'),
    ('/animation-cgi/', '.anim-tile-image img[src="/assets/media-thumbnails/dSDKNJu2v9U.webp"]', '/assets/media-thumbnails/dSDKNJu2v9U.webp'),
    ('/video-campaigns/', '#video-list img[src="/assets/media-thumbnails/ve9qRnIJEM4.webp"]', '/assets/media-thumbnails/ve9qRnIJEM4.webp'),
    ('/music/?view=popup', '.music-wall-poster img[src="/assets/media-thumbnails/AGm32l8i_nQ.webp"]', '/assets/media-thumbnails/AGm32l8i_nQ.webp'),
    ('/interactive-projects/', '.project-art img[src="/assets/interactive-thumbs/robowebsim-512.webp"]', '/assets/interactive-thumbs/robowebsim-*.webp'),
    ('/publications/', '.reading-cover img[src="/assets/publications-featured/composers.jpg"]', '/assets/publications-featured/composers.jpg'),
    ('/certifications/', '.ca-tile img[src$="/certifications/previews/credential-001-thumb.webp"]', '/certifications/previews/credential-001-thumb.webp'),
]

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def handle(self):
        try: super().handle()
        except (BrokenPipeError, ConnectionResetError): pass

def mobile_context(browser, width, reduced='no-preference'):
    return browser.new_context(viewport={'width': width, 'height': 844},
                               device_scale_factor=2, is_mobile=True, has_touch=True,
                               reduced_motion=reduced)

def cold_image(browser, base, width, route, selector, path):
    context = mobile_context(browser, width)
    page = context.new_page()
    pending = []
    page.route('https://**/*', lambda r: r.abort())
    page.route('**' + path, lambda r: pending.append(r))
    page.goto(base + route, wait_until='domcontentloaded')
    target = page.locator(selector).first
    target.wait_for(state='attached')
    # A pending image is intentionally invisible, so scroll its parent, not it.
    target.evaluate('img => img.parentElement.scrollIntoView({block:"center",behavior:"instant"})')
    page.wait_for_function('selector => document.querySelector(selector)?.dataset.ojMediaState === "pending"', arg=selector)
    page.wait_for_function('selector => {const i=document.querySelector(selector);return i && getComputedStyle(i).visibility==="hidden" && +getComputedStyle(i).opacity===0}', arg=selector)
    before = target.evaluate('i=>({w:i.offsetWidth,h:i.offsetHeight})')
    assert before['w'] > 0 and before['h'] > 0, (route, before)
    for _ in range(40):
        if pending: break
        page.wait_for_timeout(50)
    assert pending, (route, path, 'lookahead did not request image within 2s')
    if '.ca-tile' in selector or '.nw-venture-card' in selector:
        matte = target.evaluate('i=>getComputedStyle(i.parentElement).backgroundColor')
        assert matte != 'rgb(255, 255, 255)', (route, matte)
    # Stay pending even through repeated scroll movements and a cold image delay.
    page.evaluate('window.scrollBy(0,110);window.scrollBy(0,-110)')
    page.wait_for_timeout(150)
    assert target.get_attribute('data-oj-media-state') == 'pending', route
    for request in pending[:]: request.continue_()
    page.wait_for_function('selector => {const i=document.querySelector(selector);return i?.complete && i.naturalWidth>0 && !i.hasAttribute("data-oj-media-state")}', arg=selector)
    after = target.evaluate('i=>({w:i.offsetWidth,h:i.offsetHeight})')
    assert before == after, (route, before, after)
    assert target.evaluate('i=>getComputedStyle(i).visibility') == 'visible' or route == '/music/?view=popup', route
    # A warmed element must never be put back into the loading or arrival state
    # when it is revisited in the opposite scroll direction.
    page.evaluate('window.scrollBy(0,1200);window.scrollBy(0,-1200)')
    page.wait_for_timeout(100)
    assert target.get_attribute('data-oj-media-state') is None, route
    context.close()
    print(f'PASS cold image {width}px {route} {path}: hidden during load, neutral matte, stable geometry, one arrival', flush=True)

def scroll_routes(browser, base, width):
    context = mobile_context(browser, width)
    for route in ROUTES:
        page = context.new_page()
        page.route('https://**/*', lambda r: r.abort())
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        response = page.goto(base + route, wait_until='domcontentloaded')
        assert response.status == 200, (route, response.status)
        page.evaluate('document.fonts.ready')
        # Normal-motion touch-sized viewport, continuous forward and reverse sweeps.
        # Sampling at every animation frame catches an exposed pending image.
        result = page.evaluate('''async () => {
          const bad = new Set();
          const sample = () => {
            for (const i of document.querySelectorAll('img[data-oj-media-state="pending"]')) {
              const s=getComputedStyle(i);
              if(s.visibility!=="hidden" || Number(s.opacity)!==0)bad.add(i.getAttribute("src"));
            }
          };
          const max = Math.max(0,document.documentElement.scrollHeight-innerHeight);
          for (const direction of [1,-1]) {
            for(let n=0;n<=12;n++){
              scrollTo({top:max*(direction===1?n:12-n)/12,behavior:"instant"});
              await new Promise(requestAnimationFrame);
              sample();
            }
          }
          return {bad:[...bad],overflow:document.documentElement.scrollWidth>innerWidth+1};
        }''')
        assert not result['bad'], (route, result)
        assert not result['overflow'], (route, result)
        assert not errors, (route, errors)
        page.close()
        print(f'PASS scroll both directions {width}px {route}', flush=True)
    context.close()

def main():
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(ROOT)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f'http://127.0.0.1:{server.server_port}'
    try:
        with sync_playwright() as p:
            options = {'args': ['--no-sandbox']}
            if os.environ.get('CHROMIUM_EXECUTABLE'): options['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
            browser = p.chromium.launch(**options)
            for width in (360,390):
                for route, selector, path in COLD_IMAGES: cold_image(browser,base,width,route,selector,path)
                scroll_routes(browser,base,width)
            browser.close()
    finally:
        server.shutdown()

if __name__ == '__main__': main()
