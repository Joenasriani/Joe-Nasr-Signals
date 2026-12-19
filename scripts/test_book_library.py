"""Check real-book interaction on desktop/mobile, including cancellation and return state."""
import os,threading,http.server,functools,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('BOOK_SCREENSHOTS',tempfile.mkdtemp(prefix='onejoe-books-')));OUT.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
fpath=os.environ.get('ONEJOE_FONT_CACHE');fonts=json.loads(Path(fpath).read_text()) if fpath else {'fonts':{}}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox'])
 for width in json.loads(os.environ.get('BOOK_WIDTHS','[1440,768,390,360]')):
  page=browser.new_page(viewport={'width':width,'height':900},reduced_motion='no-preference',has_touch=width<500);errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u==fonts.get('css_url'):r.fulfill(path=fonts['css_path'],content_type='text/css')
   elif u in fonts['fonts']:r.fulfill(path=fonts['fonts'][u]['path'],content_type='font/woff2')
   else:r.abort()
  page.route('https://**/*',route);page.goto(base,wait_until='networkidle');page.evaluate('document.fonts.ready')
  shelf=page.locator('.library-shelf');expect(shelf.locator('li')).to_have_count(7);expect(page.locator('.library-research')).to_have_count(0)
  shelf.scroll_into_view_if_needed();page.get_by_role('button',name='Next book',exact=True).click();page.wait_for_function("document.querySelectorAll('.library-shelf .is-current')[0]?.querySelector('a').dataset.publicationOpen==='manipulation'")
  origin=shelf.locator('[data-publication-open="manipulation"]');origin.scroll_into_view_if_needed();page.wait_for_function("[...document.querySelectorAll('.library-shelf img')].filter(i=>i.getBoundingClientRect().left<innerWidth&&i.getBoundingClientRect().right>0).every(i=>i.complete&&i.naturalWidth>0)")
  page.screenshot(path=str(OUT/f'shelf-{width}.png'));position=shelf.evaluate('e=>e.scrollLeft');y=page.evaluate('scrollY')
  origin.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open',timeout=5000);expect(page.locator('#publication-gallery')).not_to_be_visible();assert 'Manipulation' in page.locator('#library-title').inner_text();assert page.locator('.library-reading-links a').count()>0
  assert page.locator('.library-reading-page').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  page.screenshot(path=str(OUT/f'open-{width}.png'))
  # Browse and switch without dismissing the reader; the selected cover is explicit.
  picks=page.locator('.library-reader-pick');expect(picks).to_have_count(7)
  picks.nth(4).click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open',timeout=5000)
  expect(picks.nth(4)).to_have_attribute('aria-pressed','true');assert 'ICF-AI' in page.locator('#library-title').inner_text()
  picks.last.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open',timeout=5000);assert 'Quest-XSA' in page.locator('#library-title').inner_text()
  assert page.locator('.library-reader-scroll').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
  page.locator('.library-reader-browse').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'reader-shelf-{width}.png'))
  picks.nth(1).click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open',timeout=5000)
  assert 'Manipulation' in page.locator('#library-title').inner_text()

  page.get_by_role('button',name='Close book and return to shelf').click();expect(page.locator('.library-reader')).not_to_be_visible();assert abs(shelf.evaluate('e=>e.scrollLeft')-position)<2;assert abs(page.evaluate('scrollY')-y)<3;assert origin.evaluate('e=>e===document.activeElement');expect(page.locator('.library-flight')).to_have_count(0)
  # Cancel while the cover is being lifted, then reopen it.
  origin.click();page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible();origin.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open');page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible()
  # Every real cover must retain readable content and settle without leftover animations.
  if width in [1440,390]:
   for item in shelf.locator('a').all():
    item.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open',timeout=5000)
    assert page.locator('.library-turn-cover').evaluate('e=>!e.hidden')
    assert page.locator('.library-reading-page').evaluate('e=>!e.inert&&e.scrollWidth<=e.clientWidth+1')
    assert page.locator('.library-reader').evaluate('e=>e.getAnimations({subtree:true}).length===0')
    page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible();expect(page.locator('.library-flight')).to_have_count(0)
   origin.click();page.wait_for_function("document.querySelector('.library-reader').dataset.phase==='opening'")
   page.wait_for_timeout(220);page.screenshot(path=str(OUT/f'hinge-{width}.png'))
   if width>=700:assert page.locator('.library-turn-cover').bounding_box()['y']>=page.locator('.library-reader-bar').bounding_box()['height']-1
   page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible();assert origin.evaluate('e=>e===document.activeElement')
   # Resize during lift/turn and while open: no stale flight or stuck dialog.
   origin.click();page.set_viewport_size({'width':390 if width==1440 else 900,'height':700})
   expect(page.locator('.library-reader')).to_have_attribute('data-phase','open');expect(page.locator('.library-flight')).to_have_count(0)
   assert page.locator('.library-reading-page').evaluate('e=>e.scrollWidth<=e.clientWidth+1')
   page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible()
   page.set_viewport_size({'width':width,'height':900})
   # Switching motion preference mid-turn must finish cleanly.
   origin.click();page.emulate_media(reduced_motion='reduce');expect(page.locator('.library-reader')).to_have_attribute('data-phase','open');page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible();page.emulate_media(reduced_motion='no-preference')
  # Desktop drag changes browse position without opening a book.
  shelf.scroll_into_view_if_needed();box=shelf.bounding_box();page.mouse.move(box['x']+box['width']*.75,box['y']+100);page.mouse.down();page.mouse.move(box['x']+box['width']*.25,box['y']+100,steps=15);page.mouse.up();assert not page.locator('.library-reader').is_visible()
  if width<500:
   page.get_by_role('button',name='Previous book',exact=True).click();page.wait_for_timeout(600)
   box=shelf.bounding_box();before=shelf.evaluate('e=>e.scrollLeft');cdp=page.context.new_cdp_session(page)
   x=box['x']+box['width']*.8;y=box['y']+120
   cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
   for step in range(1,11):
    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x-step*20,'y':y}]});page.wait_for_timeout(20)
   cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});page.wait_for_timeout(700)
   assert shelf.evaluate('e=>e.scrollLeft')>before+30,'Touch swipe must browse the shelf'
   assert not page.locator('.library-reader').is_visible();cdp.detach()
  # Archive uses the same book reader, with all original and new records.
  page.goto(base+'/publications/',wait_until='networkidle');expect(page.locator('#publications>.pub')).to_have_count(11);expect(page.locator('.library-archive-pick')).to_have_count(6)
  page.locator('.library-archive-pick').last.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open');assert page.locator('.library-reading-links a').count()>0;page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth');assert not errors,errors
  page.emulate_media(reduced_motion='reduce');page.locator('.library-archive-pick').first.click();expect(page.locator('.library-reader')).to_have_attribute('data-phase','open');page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible()
  page.close();print('PASS book shelf/open/return',width,flush=True)
 browser.close()
server.shutdown();print('Screenshots:',OUT,flush=True)
