"""Source-backed browser regression for the wide interactive thumbnails."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox'])
 page=browser.new_page(viewport={'width':1440,'height':1000},reduced_motion='reduce')
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(f'http://127.0.0.1:{server.server_port}/',wait_until='domcontentloaded')
 page.locator('#interactive-featured').scroll_into_view_if_needed()
 for img in page.locator('.nw-experience-grid img').all():img.evaluate('(el)=>el.decode()')
 for width in [1440,1101,980,768,390,360]:
  page.set_viewport_size({'width':width,'height':1000})
  page.locator('#interactive-featured').evaluate('(el)=>scrollTo({top:el.offsetTop-90,behavior:"instant"})')
  page.wait_for_timeout(150)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  assert page.locator('.nw-experience-grid').evaluate('(el)=>getComputedStyle(el).gridTemplateColumns.split(" ").length')==(4 if width>1100 else 2 if width>600 else 1)
  for img in page.locator('.nw-experience-grid img').all():
   actual=img.evaluate('(el)=>{const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {ratio:r.width/r.height,fit:s.objectFit,loaded:el.complete&&el.naturalWidth>0,src:el.getAttribute("src")}}')
   assert abs(actual['ratio']-2.5)<.01,(width,actual)
   assert actual['fit']=='contain' and actual['loaded'],actual
   img.hover()
   assert img.evaluate('(el)=>getComputedStyle(el).transform')=='none'
  page.mouse.move(0,0)
  if os.environ.get('SCREENSHOT_DIR') and width in [1440,980,390]:
   page.locator('#interactive-featured').evaluate('(el)=>scrollTo({top:el.offsetTop-90,behavior:"instant"})')
   page.wait_for_timeout(100)
   page.screenshot(path=str(Path(os.environ['SCREENSHOT_DIR'])/f'interactive-wide-{width}.png'))
  print('PASS frame, image, hover, columns and overflow:',width)
 for key in ['robowebsim','ascension','spatial-tetris','brick-xr']:
  opener=page.locator('[data-experience-open="'+key+'"]')
  opener.click();page.locator('#experience-gallery').wait_for(state='visible')
  page.keyboard.press('Escape');page.locator('#experience-gallery').wait_for(state='hidden')
  assert opener.evaluate('(el)=>document.activeElement===el')
  print('PASS popup and focus return:',key)
 assert not errors,errors
 print('PASS zero page errors')
 browser.close()
server.shutdown()
