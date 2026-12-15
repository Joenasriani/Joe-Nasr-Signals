"""Whole-card continuation-shelf navigation and responsive layout regression.

Uses the real shared CSS/JS with local image bytes. No external media or
hosted-preview behavior is asserted. Optional CHROMIUM_EXECUTABLE/SCREENSHOT_DIR.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import os
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HTML = b'''<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="stylesheet" href="/collection-strip.css">
<style>body{margin:0;background:#10181f}main{margin:20px;max-width:1100px}</style>
<main id="fixture"></main><script src="/collection-strip.js"></script>
<script>
for(const format of ['landscape','portrait','document']) {
  OneJoeCollectionStrip.mount({container:document.querySelector('main'),id:format,
    title:'Explore this collection',activeId:'0',onSelect:()=>true,
    items:Array.from({length:13},(_,i)=>({id:String(i),title:'Project '+i,
      meta:'Source collection',format,image:'/assets/newwebsite/diorama.jpg'}))});
}
</script>'''

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass
    def do_GET(self):
        if self.path == '/__shelf_layout_test__':
            self.send_response(200)
            self.send_header('Content-Type', 'text/html')
            self.end_headers(); self.wfile.write(HTML)
        else: super().do_GET()

def layout(shelf, expected):
    result = shelf.evaluate('''s=>{
      const track=s.querySelector('ul'),r=track.getBoundingClientRect();
      const boxes=[...track.querySelectorAll('li:not([hidden])')].map(c=>c.getBoundingClientRect());
      const intersect=boxes.filter(c=>c.right>r.left+3&&c.left<r.right-3);
      return {scrollLeft:track.scrollLeft,trackWidth:track.clientWidth,boxes:intersect.map(c=>({left:c.left-r.left,right:c.right-r.left})),visible:intersect.length,partial:intersect.filter(c=>c.left<r.left-1||c.right>r.right+1).length,
        overflow:s.scrollWidth>s.clientWidth+1,
        contain:[...s.querySelectorAll('img')].every(i=>getComputedStyle(i).objectFit==='contain')};
    }''')
    assert not result['overflow'] and result['contain'], result
    assert result['visible'] == expected and result['partial'] == 0, result

def settle(shelf):
    # Observe the settled position, including native smooth scroll and snapping.
    # A fixed timeout can inspect an in-flight frame on a busy browser.
    last, steady = None, 0
    for _ in range(60):
        position = shelf.locator('ul').evaluate('e=>e.scrollLeft')
        steady = steady + 1 if last is not None and abs(position-last)<.1 else 0
        if steady >= 3: return
        last = position
        shelf.page.wait_for_timeout(100)
    raise AssertionError('Shelf did not finish scrolling')

server = ThreadingHTTPServer(('127.0.0.1',0), partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox'])
        for motion in ['reduce','no-preference']:
            page=browser.new_page(viewport={'width':390,'height':1000},reduced_motion=motion)
            errors=[]; page.on('pageerror',lambda e: errors.append(str(e)))
            for width in [320,360,390,650]:
                page.set_viewport_size({'width':width,'height':1000})
                page.goto(f'http://127.0.0.1:{server.server_port}/__shelf_layout_test__',wait_until='load')
                for format in ['landscape','portrait','document']:
                    shelf=page.locator('#'+format)
                    shelf.scroll_into_view_if_needed()
                    number=2 if format=='portrait' else 1
                    assert shelf.locator('.oj-collection-search').evaluate('''e=>{
                        const label=e.querySelector('span').getBoundingClientRect();
                        const input=e.querySelector('input').getBoundingClientRect();
                        return input.top-label.bottom>=6 && input.height>=44;
                    }'''), 'Search focus outline overlaps label or hit area is too small'
                    layout(shelf,number)
                    previous,next_=shelf.locator('.oj-collection-arrow').all()
                    expect(previous).to_be_disabled();expect(next_).to_be_enabled()
                    for _ in range(3):
                        next_.click();settle(shelf);layout(shelf,number)
                    previous.click();settle(shelf);layout(shelf,number)
                    first=shelf.locator('[data-collection-item]').first
                    first.focus();first.press('End');settle(shelf)
                    expect(shelf.locator('[data-collection-item]').last).to_be_focused()
                    layout(shelf,number);expect(next_).to_be_disabled()
                    page.keyboard.press('Home');settle(shelf)
                    expect(first).to_be_focused();expect(previous).to_be_disabled()
                    layout(shelf,number)
                    first.press('ArrowRight');settle(shelf);layout(shelf,number)
                    shelf.locator('input').fill('Project 12');settle(shelf)
                    expect(shelf.locator('li:not([hidden])')).to_have_count(1)
                    layout(shelf,1)
                    shelf.locator('input').fill('absent');expect(shelf.locator('[role=status]')).to_contain_text('No matching')
                    expect(previous).to_be_disabled();expect(next_).to_be_disabled()
                    shelf.locator('input').fill('');settle(shelf);layout(shelf,number)
                    first.click();expect(first).to_have_attribute('aria-current','true')
                    if width==390 and motion=='reduce' and os.environ.get('SCREENSHOT_DIR'):
                        shelf.screenshot(path=str(Path(os.environ['SCREENSHOT_DIR'])/f'shelf-{format}-{width}.png'))
                    print(f'PASS {format} {width}px {motion}: whole cards, arrows, keyboard, search, active state',flush=True)
                assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
            assert not errors,errors
            page.close()
        browser.close()
finally:
    server.shutdown()
