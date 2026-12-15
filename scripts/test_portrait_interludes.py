from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os
from pathlib import Path
from functools import partial
ROOT=Path(__file__).resolve().parents[1]
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)));Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox'])
 page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(base,wait_until='load');page.wait_for_timeout(400)
 for width in [1440,1550,768,390,360]:
  page.set_viewport_size({'width':width,'height':1000})
  for section in ['creative-practice','about']:
   page.locator('#'+section).evaluate('(el)=>window.scrollTo({top:el.getBoundingClientRect().top+scrollY-90,behavior:"instant"})');page.wait_for_timeout(350)
   page.locator('#'+section+' img').evaluate('(el)=>el.decode()')
   page.wait_for_timeout(200)
   if os.environ.get('SCREENSHOT_DIR'):
    page.screenshot(path=str(Path(os.environ['SCREENSHOT_DIR'])/f'portrait-{section}-{width}.png'))
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
   assert page.locator('#'+section+' .nw-portrait-window').evaluate('(el)=>Math.abs(el.getBoundingClientRect().width-innerWidth)<2'),(width,section,'banner must fill viewport')
   assert page.locator('#'+section+' img').evaluate('(el)=>el.complete&&el.naturalWidth>0')
   offset=page.locator('#'+section).evaluate('(el)=>getComputedStyle(el).getPropertyValue("--portrait-offset")')
   print(width,section,'offset',offset)
   if width<=900:assert float(offset.replace('px','') or 0)==0
  page.locator('#background>summary').click();assert page.locator('#linkedin-experience').is_visible()
  assert page.locator('#background').evaluate('(el)=>el.scrollWidth<=el.clientWidth+1')
  page.locator('#background>summary').click()
 page.set_viewport_size({'width':1440,'height':1000});page.goto(base+'/#creative-practice',wait_until='load');page.wait_for_timeout(200)
 before=page.locator('#creative-practice').evaluate('(el)=>getComputedStyle(el).getPropertyValue("--portrait-offset")')
 page.evaluate('scrollBy({top:220,behavior:"instant"})');page.wait_for_timeout(200)
 after=page.locator('#creative-practice').evaluate('(el)=>getComputedStyle(el).getPropertyValue("--portrait-offset")');assert before!=after,(before,after)
 page.emulate_media(reduced_motion='reduce');page.wait_for_timeout(100)
 for section in ['creative-practice','about']:
  assert page.locator('#'+section+' img').evaluate('(el)=>getComputedStyle(el).transform')=='none'
  assert float(page.locator('#'+section).evaluate('(el)=>getComputedStyle(el).getPropertyValue("--portrait-offset")').replace('px','') or 0)==0
 page.goto(base+'/#linkedin-experience',wait_until='load');assert page.locator('#background').get_attribute('open') is not None
 page.locator('#background>summary').focus();page.keyboard.press('Enter');assert page.locator('#background').get_attribute('open') is None
 print('parallax/reduced-motion/deep-link/keyboard passed; errors',errors);assert not errors
 b.close()
server.shutdown()
