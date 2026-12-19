"""Check popup history, selection restoration and training controls at four widths."""
import os,threading,http.server,functools,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(tempfile.mkdtemp(prefix='onejoe-ux-'))
class H(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
s=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root)));threading.Thread(target=s.serve_forever,daemon=True).start()
cache=os.environ.get('ONEJOE_FONT_CACHE')
f=json.loads(Path(cache).read_text()) if cache else {'fonts':{}}
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),args=['--no-sandbox'])
 for width in [1440,768,390,360]:
  page=b.new_page(viewport={'width':width,'height':1000},reduced_motion='reduce')
  def route(r):
   u=r.request.url
   if u==f.get('css_url'):r.fulfill(path=f['css_path'],content_type='text/css')
   elif u in f['fonts']:r.fulfill(path=f['fonts'][u]['path'],content_type='font/woff2')
   else:r.abort()
  page.route('https://**/*',route);page.goto(f'http://127.0.0.1:{s.server_port}');page.evaluate('document.fonts.ready')
  for trigger,selector,name in [('[data-training-open]','.nw-training-dialog','training'),('[data-faq-open]','.faq-modal','faq'),('[data-venture-open]','.nw-venture-dialog','venture'),('[data-experience-open]','.nw-experience-dialog','experience'),('[data-project]','.nw-project-dialog','film'),('[data-publication-open="composers"]','.library-reader','book'),('#learning a','.nw-certifications-dialog','credentials'),('[data-music-open]','#music-gallery','music')]:
   print("CHECK",width,name,flush=True)
   page.locator(trigger).first.click();page.wait_for_function('(s)=>document.querySelector(s)?.open',arg=selector)
   page.wait_for_function('(name)=>location.hash.includes("panel="+name)',arg=name)
   if name=='training':
    organizations=page.locator('#nw-training-organizations')
    photos=page.locator('.nw-training-photos')
    assert organizations.is_visible() and organizations.locator('.company-list li:visible').count()==34
    assert page.locator('.training-organizations-disclosure').count()==0
    assert organizations.bounding_box()['y']+organizations.bounding_box()['height']<=photos.bounding_box()['y']
    assert page.locator('.nw-training-scrubber').count()==0
   page.go_back();page.wait_for_function('(s)=>!document.querySelector(s)?.open',arg=selector)
   page.go_forward();page.wait_for_function('(s)=>document.querySelector(s)?.open',arg=selector)
   page.go_back();page.wait_for_function('(s)=>!document.querySelector(s)?.open',arg=selector)
  page.locator('[data-publication-open="composers"]').click();page.wait_for_function("document.querySelector('.library-reader').dataset.phase==='open'")
  page.locator('.library-reader-pick[data-panel-item="icf-ai"]').click();page.wait_for_function("document.querySelector('.library-reader').dataset.phase==='open'&&location.hash.includes('icf-ai')")
  page.reload();page.wait_for_function("document.querySelector('.library-reader')?.dataset.phase==='open'");assert 'ICF-AI' in page.locator('#library-title').inner_text()
  page.go_back();page.wait_for_function("!document.querySelector('.library-reader').open")
  page.locator('[data-training-open]').click();page.wait_for_function("document.querySelector('[data-training-stage]').getAttribute('aria-busy')==='false'");page.locator('.nw-training-photos').scroll_into_view_if_needed();page.screenshot(path=str(out/f'training-{width}.png'))
  page.go_back();page.wait_for_function("!document.querySelector('.nw-training-dialog').open")
  page.locator('[data-faq-open]').first.click();page.frame_locator('.faq-modal iframe').get_by_role('link',name='More about the work',exact=True).click();page.wait_for_function("!document.querySelector('.faq-modal').open&&location.hash==='#about'")
  page.goto(f'http://127.0.0.1:{s.server_port}/interactive-projects/');page.locator('.spatial-open').first.click();page.wait_for_function("location.hash.includes('panel=project')")
  page.get_by_role('button',name='Next project',exact=True).click();title=page.locator('#spatial-detail-title').inner_text();page.reload();page.wait_for_function("document.querySelector('.spatial-dialog')?.open");assert page.locator('#spatial-detail-title').inner_text()==title
  page.go_back();page.wait_for_function("!document.querySelector('.spatial-dialog').open")
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
  print('PASS UX navigation',width,flush=True);page.close()
 b.close()
