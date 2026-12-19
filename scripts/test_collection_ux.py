"""Collection context, grouped publications, launch parity and responsive dialogs."""
import os,threading,http.server,functools,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='onejoe-collection-ux-'))
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}'
cache=os.environ.get('ONEJOE_FONT_CACHE');fonts=json.loads(Path(cache).read_text()) if cache else {'fonts':{}}
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox'])
 for width in [1440,768,390,360]:
  page=browser.new_page(viewport={'width':width,'height':1000},reduced_motion='reduce')
  def route(r):
   u=r.request.url
   if u==fonts.get('css_url'):r.fulfill(path=fonts['css_path'],content_type='text/css')
   elif u in fonts['fonts']:r.fulfill(path=fonts['fonts'][u]['path'],content_type='font/woff2')
   else:r.abort()
  page.route('https://**/*',route)
  page.goto(base+'/interactive-projects/')
  page.locator('#project-search').fill('Diorama')
  page.locator('#diorama .spatial-open').click()
  assert page.locator('.panel-item-navigation').inner_text().startswith('1 / 1')
  assert page.get_by_role('button',name='Next project',exact=True).is_disabled()
  assert page.get_by_role('button',name='Previous project',exact=True).is_disabled()
  assert page.locator('.spatial-dialog').bounding_box()['width']==width
  launch=page.locator('.spatial-dialog .project-launch').get_attribute('href')
  page.go_back();page.wait_for_function("!document.querySelector('.spatial-dialog').open")
  assert page.locator('#project-search').input_value()=='Diorama'
  page.locator('#clear').click();page.locator('#category').select_option(label='XR & Immersive')
  ids=page.locator('#projects>.record:visible').evaluate_all('(es)=>es.map(e=>e.id)')
  page.locator('#'+ids[0]+' .spatial-open').click();page.get_by_role('button',name='Next project',exact=True).click()
  assert page.locator('.spatial-dialog').get_attribute('data-panel-item')==ids[1]
  page.screenshot(path=str(out/f'projects-{width}.png'))
  page.goto(base)
  assert page.locator('[data-experience-detail="diorama"] .nw-experience-site').get_attribute('href')==launch
  assert page.locator('#contact a[href="mailto:joenasr@gmail.com"]').count()==1
  page.locator('[data-project]').first.click();page.wait_for_selector('.nw-project-dialog[open] .oj-collection')
  page.locator('.nw-project-dialog .oj-collection a[href$="/video-campaigns/"]').wait_for()
  assert page.locator('.nw-project-dialog a[href$="/video-campaigns/"]:visible').count()==1
  page.go_back();page.wait_for_function("!document.querySelector('.nw-project-dialog').open")
  page.locator('[data-experience-open]').first.click()
  page.wait_for_function("!!document.querySelector('[data-experience-detail=pathway]')")
  pathway=page.locator('[data-experience-detail="pathway"]')
  urls=pathway.locator('a').evaluate_all(r'(es)=>es.map(e=>e.href.replace(/\/$/,""))')
  assert len(urls)==len(set(urls))
  assert not pathway.locator('details').evaluate('e=>e.open')
  assert pathway.locator('figcaption').count()==0
  page.goto(base+'/publications/');page.evaluate('document.fonts.ready')
  records=page.locator('#publications>.pub').evaluate_all('(es)=>es.map(e=>({id:e.id,cover:!!e.querySelector(".reading-cover")}))')
  assert all(r['cover'] for r in records[:6]) and not any(r['cover'] for r in records[6:])
  assert page.locator('#publications .verification').count()==0
  assert page.locator('#practice-and-sources').inner_text().find('Background')>=0
  assert 'descriptive subtitle' not in page.locator('#publications').inner_text()
  for img in page.locator('.reading-cover img').all():
   img.scroll_into_view_if_needed();img.evaluate('e=>e.decode()')
   ratio=img.evaluate('e=>Math.abs(e.clientWidth/e.clientHeight-e.naturalWidth/e.naturalHeight)')
   assert ratio<.025,ratio
  page.locator('#book-volumes').scroll_into_view_if_needed();page.screenshot(path=str(out/f'publications-{width}.png'))
  page.locator('.library-archive-pick').first.click();page.wait_for_function("document.querySelector('.library-reader').dataset.phase==='open'")
  assert page.locator('.library-reader-pick').count()==6
  page.locator('.library-reader-pick').last.click();page.wait_for_function("document.querySelector('.library-reader').dataset.phase==='open'")
  assert 'Mamdani' in page.locator('#library-title').inner_text()  # Mamdani moved to the end of the books (Joe, 19 Dec 2026)
  page.get_by_role('button',name='Close book and return to shelf').click();page.wait_for_function("!document.querySelector('.library-reader').open")
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print('PASS collection UX',width,flush=True);page.close()
 browser.close()
server.shutdown();print('Screenshots:',out)
