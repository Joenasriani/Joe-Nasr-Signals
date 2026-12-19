"""Check spatial module selection, artwork ratios, player lifecycle, mobile overflow and return focus. Does not verify remote video playback or WebXR."""
import threading,http.server,functools,json,os,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];OUT=Path(os.environ.get('SPATIAL_SCREENSHOTS',tempfile.mkdtemp(prefix='onejoe-spatial-')));OUT.mkdir(exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
font_manifest=os.environ.get('ONEJOE_FONT_CACHE');fonts=json.loads(Path(font_manifest).read_text()) if font_manifest else {'fonts':{}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox'])
 for width in [1440,768,390,360]:
  page=b.new_page(viewport={'width':width,'height':950 if width>768 else 844},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u==fonts.get('css_url'):r.fulfill(path=fonts['css_path'],content_type='text/css')
   elif u in fonts['fonts']:r.fulfill(path=fonts['fonts'][u]['path'],content_type='font/woff2')
   else:r.abort()
  page.route('https://**/*',route)
  for slug in ['', 'interactive-projects/','publications/','video-campaigns/','animation-cgi/','tools-technologies/','certifications/']:
   page.goto(base+'/'+slug,wait_until='networkidle');page.evaluate('document.fonts.ready')
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(slug,width,'overflow')
   if slug=='':
    assert page.locator('#signal-map').count()==0
    assert page.locator('.nw-cta').first.get_attribute('href')=='#selected-work'
    for selector in ['#client-bank','#featured-publications']:
     assert page.locator(selector).evaluate("e=>getComputedStyle(e).backgroundColor")==('rgb(241, 239, 234)' if selector=='#featured-publications' else 'rgb(21, 30, 37)')
     page.locator(selector).scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'{selector[1:]}-{width}.png'))
   elif slug=='interactive-projects/':
    assert page.locator('#projects>.record').count()==29
    page.locator('#project-search').fill('Ascension');assert page.locator('#projects>.record:visible').count()==1
    art=page.locator('#ascension .project-art');r=art.bounding_box();assert art.locator('img').evaluate('e=>Math.abs(e.clientWidth/e.clientHeight-e.naturalWidth/e.naturalHeight)<.02'),(width,r)
    origin=page.locator('#ascension .spatial-open');origin.scroll_into_view_if_needed();y=page.evaluate('scrollY');origin.click();expect(page.locator('.spatial-dialog')).to_be_visible();assert page.locator('.spatial-dialog iframe').count()==0
    page.screenshot(path=str(OUT/f'project-open-{width}.png'));page.locator('.spatial-close').click();assert abs(page.evaluate('scrollY')-y)<3;assert page.locator('#ascension .spatial-open').evaluate('e=>e===document.activeElement')
    page.locator('#clear').click();assert page.locator('#projects>.record:visible').count()==29
    page.locator('#projects').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'projects-{width}.png'))
   elif slug=='publications/':
    page.locator('.library-archive-pick').first.click();assert page.locator('.library-reader a').count()>=1;page.screenshot(path=str(OUT/f'books-{width}.png'));page.keyboard.press('Escape');expect(page.locator('.library-reader')).not_to_be_visible()
   elif slug=='video-campaigns/':
    expect(page.locator('.cinema-stage')).to_be_visible();assert page.locator('.video-card').count()==min(12,len(json.loads((ROOT/'video-campaigns/videos.json').read_text())['campaignArchiveIds']))  # 12 at a time with Show more (Joe, 18 Dec 2026)
    assert page.locator('.cinema-screen iframe').count()==0
    page.locator('.cinema-play').click();assert page.locator('.cinema-screen iframe').count()==1
    page.locator('.cinema-strip button').first.click();assert page.locator('.cinema-screen iframe').count()==0
    page.locator('.cinema-stage').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'cinema-{width}.png'))
   elif slug=='animation-cgi/':
    page.get_by_role('button',name='Next film',exact=True).click();assert page.locator('[data-anim-featured]').nth(1).get_attribute('aria-current')=='true'
    page.locator('.spatial-reel').scroll_into_view_if_needed();page.screenshot(path=str(OUT/f'animation-{width}.png'))
   elif slug=='tools-technologies/':
    page.locator('.tool-orbit-nav button').nth(1).click();assert page.locator('.tool-item:visible').count()==8
    page.locator('#tool-reset').click();assert page.locator('.tool-item:visible').count()==64
   elif slug=='certifications/':
    expect(page.locator('.ca-tile').first).to_be_attached();page.locator('.ca-tile').first.focus();page.locator('.ca-tile').first.press('Enter');expect(page.locator('.ca-dialog')).to_be_visible();page.get_by_role('button',name='Close certificate',exact=True).click();expect(page.locator('.ca-dialog')).not_to_be_visible()
   assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),(slug,width,'post overflow')
  assert not errors,errors
  page.close();print('PASS',width,flush=True)
 # Normal motion: rapid close/reopen must leave no animation clones or scroll lock.
 page=b.new_page(viewport={'width':390,'height':844},reduced_motion='no-preference')
 page.route('https://**/*',lambda r:r.abort())
 page.goto(base+'/interactive-projects/',wait_until='networkidle')
 origin=page.locator('#ascension .spatial-open');origin.click();page.keyboard.press('Escape');expect(page.locator('.spatial-dialog')).not_to_be_visible();origin.click();expect(page.locator('.spatial-dialog')).to_be_visible();page.locator('.spatial-close').click();expect(page.locator('.spatial-dialog')).not_to_be_visible()
 expect(page.locator('.spatial-flight')).to_have_count(0);assert page.evaluate('document.body.style.overflow')!='hidden'
 page.goto(base,wait_until='networkidle');page.locator('[data-experience-open]').first.click()
 shelf=page.locator('#experience-continuation .oj-collection-art').first;expect(shelf).to_be_visible();rect=shelf.bounding_box();assert shelf.locator('img').evaluate('e=>Math.abs(e.clientWidth/e.clientHeight-e.naturalWidth/e.naturalHeight)<.02'),rect
 page.keyboard.press('Escape')
 page.locator('[data-venture-open]').first.click();expect(page.locator('#venture-gallery')).to_be_visible();page.locator('[data-venture-close]').click();expect(page.locator('#venture-gallery')).not_to_be_visible()
 page.close();print('PASS normal motion, Interactive shelf, Ventures',flush=True)
 b.close()
server.shutdown()
