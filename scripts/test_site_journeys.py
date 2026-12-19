"""Responsive page/journey audit; external players stubbed, not real playback proof."""
import os,json,threading,http.server,functools,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];out=Path(tempfile.mkdtemp(prefix='onejoe-journeys-'))
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def handle(self):
  try:super().handle()
  except (BrokenPipeError,ConnectionResetError):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(ROOT)));threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
fonts=json.loads(Path(os.environ['ONEJOE_FONT_CACHE']).read_text());issues=[]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/tmp/chromium',args=['--no-sandbox'])
 for width in [360,390,600,768,1024,1440]:
  page=b.new_page(viewport={'width':width,'height':900},reduced_motion='reduce');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  def route(r):
   u=r.request.url
   if u==fonts.get('css_url'):r.fulfill(path=fonts['css_path'],content_type='text/css')
   elif u in fonts['fonts']:r.fulfill(path=fonts['fonts'][u]['path'],content_type='font/woff2')
   elif '/embed/' in u:r.fulfill(body='<title>Test player</title>',content_type='text/html')
   else:r.abort()
  page.route('https://**/*',route)
  for slug,sel in [('', '#selected-work'),('video-campaigns/','.video-card'),('animation-cgi/','[data-anim-tile]'),('interactive-projects/','#projects'),('publications/','#book-volumes'),('certifications/','.ca-tile'),('tools-technologies/','.tool-section'),('training-workshops-lectures/','main'),('music/','.video-card'),('faq/','main')]:
   page.goto(base+'/'+slug);page.evaluate('document.fonts.ready');page.locator(sel).first.wait_for()
   if slug=='video-campaigns/':page.locator('.cinema-thumb').first.wait_for()
   if page.evaluate('document.documentElement.scrollWidth>innerWidth+1'):issues.append([width,slug,'document overflow'])
   page.locator(sel).first.scroll_into_view_if_needed()
   page.wait_for_timeout(350)
   if width in [360,1440]:page.screenshot(path=str(out/f'{slug.replace("/","") or "home"}-{width}.png'))
   if slug=='video-campaigns/':
    page.locator('#search').fill('Adidas');page.locator('.cinema-thumb').first.click();page.locator('.cinema-play').click();assert page.locator('.cinema-screen iframe').count()==1
    page.locator('.cinema-close').click();assert page.locator('.cinema-screen iframe').count()==0;assert not page.locator('.cinema-stage').is_visible();assert page.locator('#search').input_value()=='Adidas'
    assert page.locator('.cinema-thumb').first.evaluate('e=>e===document.activeElement')
   if slug=='animation-cgi/':
    page.locator('[data-anim-search]').fill('Astronaut');assert page.locator('[data-anim-tile]:visible').count()==1
    page.locator('[data-anim-tile]:visible').first.click();assert not page.locator('[data-anim-play]').is_visible();assert 'Watch on YouTube' in page.locator('[data-anim-original]').inner_text()
    page.locator('[data-anim-search]').fill('Earn.Games Academy');page.locator('[data-anim-tile]:visible').first.click();page.locator('[data-anim-play]').click();assert page.locator('[data-anim-player] iframe').count()==1
    page.locator('[data-anim-player-close]').click();assert page.locator('[data-anim-player] iframe').count()==0
    assert page.locator('[data-anim-search]').input_value()=='Earn.Games Academy'
   if slug=='':
    page.locator('[data-project]').first.click();page.locator('#brand-film-collection .oj-collection-item').first.wait_for();assert page.locator('#brand-film-collection .oj-collection-item').count()==78
    page.go_back();page.wait_for_function('!document.querySelector(".nw-project-dialog").open')
  page.route('**/video-campaigns/videos.json',lambda r:r.abort())
  page.goto(base+'/video-campaigns/');page.wait_for_function('document.querySelector("#inventory-summary").textContent.includes("temporarily")')
  assert page.locator('.video-card').count()==78
  if errors:issues.append([width,'JS',errors])
  print('Checked routes',width,flush=True);page.close()
 b.close()
server.shutdown();print('Issues:',json.dumps(issues));print('Screenshots:',out);assert not issues,issues
