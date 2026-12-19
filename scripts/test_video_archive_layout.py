"""Video archive thumbnail/content separation across mobile and desktop breakpoints."""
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
 for width in [320,360,390,412,600,601,768,1000,1001,1440]:
  page=browser.new_page(viewport={'width':width,'height':900},reduced_motion='reduce')
  def route(r):
   u=r.request.url
   if u==fonts.get('css_url'):r.fulfill(path=fonts['css_path'],content_type='text/css')
   elif u in fonts['fonts']:r.fulfill(path=fonts['fonts'][u]['path'],content_type='font/woff2')
   else:r.abort()
  page.route('https://**/*',route)
  page.goto(base+'/video-campaigns/')
  page.locator('.cinema-thumb').first.wait_for()
  page.evaluate('document.fonts.ready')
  # The list shows 12 videos at a time; Show more reveals the rest (Joe, 18 Dec 2026).
  total=len(json.loads((ROOT/'video-campaigns/videos.json').read_text())['campaignArchiveIds'])
  assert page.locator('.video-card').count()==min(12,total)
  while page.locator('.list-more button').is_visible():page.locator('.list-more button').click()
  assert page.locator('.video-card').count()==total
  problems=page.locator('.video-card').evaluate_all("""cards=>cards.flatMap((c,i)=>{
   const thumb=c.querySelector('.cinema-thumb').getBoundingClientRect();
   const content=c.children[1].getBoundingClientRect(), links=c.querySelector('.video-links').getBoundingClientRect();
   const overlap=r=>Math.min(thumb.right,r.right)-Math.max(thumb.left,r.left)>1&&Math.min(thumb.bottom,r.bottom)-Math.max(thumb.top,r.top)>1;
   return overlap(content)||overlap(links)||c.scrollWidth>c.clientWidth+1?[i]:[];
  })""")
  assert not problems,(width,problems)
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
  page.locator('.video-card').first.scroll_into_view_if_needed()
  page.screenshot(path=str(out/f'video-archive-{width}.png'))
  page.locator('#search').fill('Adidas')
  assert page.locator('.cinema-thumb').count()>0
  page.locator('.cinema-thumb').first.click()
  assert page.locator('.cinema-stage').is_visible()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print('PASS video archive layout',width,flush=True);page.close()
 browser.close()
server.shutdown();print('Screenshots:',out)
