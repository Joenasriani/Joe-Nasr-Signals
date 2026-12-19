"""Source-backed collection flow QA. YouTube embeds are stubbed: no streaming claim.

CHROMIUM_EXECUTABLE=/tmp/chromium python scripts/test_collection_flow.py
Optional FONT_CACHE, THUMBNAIL_CACHE, SCREENSHOT_DIR and BEFORE_HTML paths.
"""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from urllib.parse import urlparse
import json, os, subprocess, tempfile
from bs4 import BeautifulSoup
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SHOTS = Path(os.environ.get('SCREENSHOT_DIR', tempfile.mkdtemp(prefix='onejoe-collection-')))
WIDTHS = [1440, 651, 650, 390, 360]

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args): pass

def source_checks():
    current = BeautifulSoup((ROOT/'index.html').read_text(), 'html.parser')
    baseline = os.environ.get('BEFORE_HTML')
    if baseline:
        old = BeautifulSoup(Path(baseline).read_text(), 'html.parser')
        assert str(old.select_one('.nw-hero')) == str(current.select_one('.nw-hero')), 'Original hero changed'
        for selector in ['#selected-work','#interactive-featured','#featured-publications','#music-featured','#about']:
            assert str(old.select_one(selector)) == str(current.select_one(selector)), selector
        old_groups = [[x.get_text(' ',strip=True) for x in g.select('li')] for g in old.select('#client-bank .client-bank-group')]
        new_groups = [[x.get_text(' ',strip=True) for x in g.select('li')] for g in current.select('#client-bank .nw-client-group')]
        assert old_groups == new_groups, 'Client names or relationship classifications changed'
    hero = subprocess.check_output(['git','hash-object','assets/newwebsite-hero(1).webp'],cwd=ROOT).decode().strip()
    assert hero == '3eec34d88839840c8796d512ea295081675b35b2'
    assert len(current.select('#client-bank li')) == 31
    assert not current.select('#client-bank details'), 'Clients remain collapsed'
    print('PASS hero, selected artwork/content, client facts/classifications preserved',flush=True)

def width_check(page, label):
    result = page.evaluate('''() => ({width:innerWidth,document:document.documentElement.scrollWidth,
        open:[...document.querySelectorAll('dialog[open]')].map(d=>({id:d.id,width:d.clientWidth,scroll:d.scrollWidth}))})''')
    assert result['document'] <= result['width'], (label,result)
    for dialog in result['open']: assert dialog['scroll'] <= dialog['width']+1, (label,dialog)

def shelf_check(page, selector, count, active=True):
    shelf=page.locator(selector)
    expect(shelf.locator('[data-collection-item]')).to_have_count(count)
    if active: expect(shelf.locator('[aria-current="true"]')).to_have_count(1)
    assert shelf.evaluate('e=>e.scrollWidth<=e.clientWidth+1'), selector
    assert shelf.locator('img').evaluate_all('es=>es.every(e=>getComputedStyle(e).objectFit==="contain")'), selector
    ids=shelf.locator('[data-collection-item]').evaluate_all('es=>es.map(e=>e.dataset.collectionItem)')
    assert len(set(ids))==count, (selector,'duplicate source IDs')
    return shelf

def screenshot(page,name,selector):
    page.locator(selector).evaluate('e=>e.scrollIntoView({block:"start",behavior:"instant"})')
    page.screenshot(path=str(SHOTS/name))

def native_collection(page,base,width,opener,dialog_id,shelf_id,count,detail_attr):
    page.goto(base,wait_until='domcontentloaded')
    trigger=page.locator(opener).first
    trigger.click()
    dialog=page.locator(dialog_id)
    expect(dialog).to_be_visible()
    window_y=page.evaluate('scrollY')
    rect=dialog.bounding_box()
    assert abs(rect['x'])<1 and abs(rect['y'])<1 and abs(rect['width']-width)<1 and abs(rect['height']-1000)<1, (dialog_id,rect)
    shelf=shelf_check(page,shelf_id,count)
    detail=dialog.locator(f'[{detail_attr}]:not([hidden])')
    assert shelf.evaluate('(s,d)=>s.getBoundingClientRect().top>=d.getBoundingClientRect().bottom-2',detail.element_handle()), (shelf_id,'not below detail')
    selected=shelf.locator('[data-collection-item]').nth(count-1)
    key=selected.get_attribute('data-collection-item')
    selected.click()
    assert abs(page.evaluate('scrollY')-window_y)<1, (dialog_id,'background scrolled during selection')
    expect(dialog.locator(f'[{detail_attr}="{key}"]')).to_be_visible()
    expect(shelf.locator(f'[data-collection-item="{key}"]')).to_have_attribute('aria-current','true')
    expect(dialog.locator('iframe')).to_have_count(0)
    assert page.url.startswith(base+'/'), page.url
    expect(dialog.locator(f'[{detail_attr}="{key}"] h2')).to_be_focused()
    width_check(page,shelf_id+str(width))
    # Test shelf keys without activating a different item and search recovery.
    first=shelf.locator('[data-collection-item]').first
    first.focus();first.press('End')
    expect(selected).to_be_focused()
    selected.press('Home');expect(first).to_be_focused()
    if count>12:
        search=shelf.locator('input[type=search]')
        search.fill('no-such-collection-record-999')
        expect(shelf.locator('li:not([hidden])')).to_have_count(0)
        expect(shelf.locator('[role=status]')).to_contain_text('No matching')
        search.fill('');expect(shelf.locator('li:not([hidden])')).to_have_count(count)
    if width in [1440,390]: screenshot(page,f'{shelf_id[1:]}-{width}.png',shelf_id)
    assert abs(page.evaluate('scrollY')-window_y)<1, (dialog_id,'background scrolled while browsing shelf')
    page.keyboard.press('Escape');expect(dialog).not_to_be_visible();expect(trigger).to_be_focused()
    print(f'PASS {shelf_id} {count} items, same-viewer switching, complete counts, keys/search/close at {width}px',flush=True)

def book_reader_check(page,base,width):
    page.goto(base,wait_until='domcontentloaded')
    trigger=page.locator('[data-publication-open="dorking"]')
    trigger.click()
    reader=page.locator('#library-reader')
    expect(reader).to_have_attribute('data-phase','open')
    picks=reader.locator('.library-reader-pick')
    expect(picks).to_have_count(7)
    picks.last.click()
    expect(reader).to_have_attribute('data-phase','open')
    expect(picks.last).to_have_attribute('aria-pressed','true')
    assert 'Quest-XSA' in reader.locator('#library-title').inner_text()
    assert reader.locator('.library-reading-links a').count()>0
    width_check(page,'reader'+str(width))
    if width in [1440,390]: screenshot(page,f'book-reader-{width}.png','#library-reader')
    page.keyboard.press('Escape');expect(reader).to_be_hidden();expect(page.locator('[data-publication-open="quest-xsa"]')).to_be_focused()
    print(f'PASS current book reader, seven volumes, switch/close {width}px',flush=True)

def brand_check(page,base,width):
    page.goto(base,wait_until='domcontentloaded')
    opener=page.locator('[data-project="adidas"]');opener.click()
    shelf=shelf_check(page,'#brand-film-collection',78)
    expect(page.locator('.nw-project-dialog iframe')).to_have_count(0)
    # Select a non-featured film so the source-backed fallback detail is covered.
    target=shelf.locator('[data-collection-item]').nth(5)
    video=target.get_attribute('data-collection-item');title=target.locator('.oj-collection-name').inner_text()
    target.click()
    record=next(v for v in json.loads((ROOT/'video-campaigns/videos.json').read_text())['videos'] if v['videoId']==video)
    expect(page.locator('[data-project-title]')).to_have_text(record.get('displayTitle') or title)
    expect(page.locator('.nw-project-dialog iframe')).to_have_count(0)
    play=page.locator('.nw-project-dialog button.nw-play-video')
    play.click();expect(page.locator('.nw-project-dialog iframe')).to_have_count(1)
    assert video in page.locator('.nw-project-dialog iframe').get_attribute('src')
    shelf.locator('[data-collection-item]').nth(2).click()
    expect(page.locator('.nw-project-dialog iframe')).to_have_count(0)
    width_check(page,'brand'+str(width))
    if width in [1440,390]: screenshot(page,f'brand-shelf-{width}.png','#brand-film-collection')
    page.keyboard.press('Escape');expect(page.locator('.nw-project-dialog')).not_to_be_visible();expect(opener).to_be_focused()
    print(f'PASS brand78 select/play/replace/stop/close {width}px (embed wiring only)',flush=True)

def standalone_check(page,base,width):
    page.goto(base+'/animation-cgi/?project=mhVmc-3_lEc',wait_until='domcontentloaded')
    tiles=page.locator('#archive [data-anim-tile]')
    expect(tiles).to_have_count(36)
    target=tiles.nth(10);id=target.get_attribute('data-anim-tile');title=target.get_attribute('data-anim-title')
    target.click();expect(page.locator('[data-anim-title]').first).to_have_attribute('aria-label', title.replace(' | ', ', '))
    expect(page.locator('[data-anim-player] iframe')).to_have_count(0)
    page.locator('[data-anim-play]').click();expect(page.locator('[data-anim-player] iframe')).to_have_count(1)
    tiles.nth(3).click();expect(page.locator('[data-anim-player] iframe')).to_have_count(0)
    width_check(page,'animation'+str(width))
    if width in [1440,390]: screenshot(page,f'animation-archive-{width}.png','#archive')
    page.goto(base+'/music/?view=popup&video=PQgbUvz5Q0M',wait_until='domcontentloaded')
    shelf=shelf_check(page,'#music-stage-collection',80)
    target=shelf.locator('[data-collection-item]').nth(10);target.click()
    expect(page.locator('[data-music-player] iframe')).to_have_count(0)
    page.locator('[data-music-play]').click();expect(page.locator('[data-music-player] iframe')).to_have_count(1)
    shelf.locator('[data-collection-item]').nth(3).click();expect(page.locator('[data-music-player] iframe')).to_have_count(0)
    width_check(page,'music'+str(width))
    if width in [1440,390]: screenshot(page,f'music-shelf-{width}.png','#music-stage-collection')
    # A clicked cylindrical poster still opens its focused player; that view also
    # has the full shelf below it, and a shelf selection itself does not autoplay.
    from test_music_wall import visible_poster
    page.locator('[data-music-wall-viewport]').scroll_into_view_if_needed()
    page.wait_for_timeout(700)
    poster=visible_poster(page)
    page.mouse.click(poster['x'],poster['y'])
    focus=page.locator('[data-music-wall-focus]');expect(focus).to_be_visible()
    focused_shelf=shelf_check(page,'#music-focus-collection',80)
    expect(page.locator('[data-music-wall-player] iframe')).to_have_count(1)
    target=focused_shelf.locator('[data-collection-item]').nth(12)
    return_id=target.get_attribute('data-collection-item');target.click()
    expect(page.locator('[data-music-wall-player] iframe')).to_have_count(0)
    page.locator('[data-music-wall-play]').click()
    expect(page.locator('[data-music-wall-player] iframe')).to_have_count(1)
    width_check(page,'music-focused'+str(width))
    page.keyboard.press('Escape');expect(focus).to_be_hidden()
    expect(page.locator('[data-music-wall-player] iframe')).to_have_count(0)
    expect(page.locator(f'[data-music-wall-video="{return_id}"]')).to_be_focused()
    print(f'PASS animation36/music80 shelf selection, explicit playback, stop-on-switch {width}px',flush=True)

def evidence_collections(page,base,width):
    page.goto(base+'/certifications/?view=popup',wait_until='domcontentloaded')
    tile=page.locator('.ca-tile').first
    expect(tile).to_be_attached(timeout=15000)
    tile.focus();tile.press('Enter')
    dialog=page.locator('.ca-dialog');expect(dialog).to_be_visible()
    shelf=shelf_check(page,'#credential-collection',65)
    last=shelf.locator('[data-collection-item]').last
    title=last.locator('.oj-collection-name').inner_text();last.click()
    expect(page.locator('#ca-detail-title')).to_have_text(title)
    expect(page.locator('#ca-detail-title')).to_be_focused()
    expect(dialog.locator('.ca-source')).to_have_attribute('href',__import__('re').compile('.+'))
    width_check(page,'credentials'+str(width))
    if width in [1440,390]:screenshot(page,f'credentials-shelf-{width}.png','#credential-collection')
    page.keyboard.press('Escape');expect(dialog).to_be_hidden()
    page.goto(base,wait_until='domcontentloaded')
    page.locator('[data-training-open]').first.click()
    gallery=page.locator('#training-gallery')
    expect(gallery).to_be_visible()
    expect(gallery.locator('[data-training-count]')).to_have_text('01 / 38')
    gallery.locator('[data-training-next]').click()
    expect(gallery.locator('[data-training-count]')).to_have_text('02 / 38')
    gallery.locator('[data-training-previous]').click()
    expect(gallery.locator('[data-training-count]')).to_have_text('01 / 38')
    width_check(page,'training'+str(width))
    if width in [1440,390]:screenshot(page,f'training-gallery-{width}.png','#training-gallery')
    page.keyboard.press('Escape');expect(gallery).to_be_hidden()
    print(f'PASS credentials65/training38 select/close {width}px',flush=True)

def main():
    source_checks();SHOTS.mkdir(parents=True,exist_ok=True)
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(ROOT)))
    Thread(target=server.serve_forever,daemon=True).start()
    errors=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE','/tmp/chromium'),headless=True,args=['--no-sandbox'])
            context=browser.new_context(viewport={'width':1440,'height':1000},reduced_motion='reduce')
            if os.environ.get('FONT_CACHE'):
                path=Path(os.environ['FONT_CACHE']);path=path/'manifest.json' if path.is_dir() else path
                fonts=json.loads(path.read_text())
                context.route('https://fonts.googleapis.com/**',lambda r:r.fulfill(status=200,content_type='text/css',body=Path(fonts['css_path']).read_bytes()))
                def font(r):
                    cached=fonts['fonts'].get(r.request.url)
                    if cached:r.fulfill(status=200,content_type='font/woff2',body=Path(cached['path']).read_bytes())
                    else:r.abort()
                context.route('https://fonts.gstatic.com/**',font)
            if os.environ.get('THUMBNAIL_CACHE'):
                cache=Path(os.environ['THUMBNAIL_CACHE'])
                def thumbnail(r):
                    parts=urlparse(r.request.url).path.split('/');file=cache/(parts[2]+'.jpg')
                    if file.exists():r.fulfill(status=200,content_type='image/jpeg',body=file.read_bytes())
                    else:r.abort()
                context.route('https://i.ytimg.com/**',thumbnail)
            context.route('https://www.youtube-nocookie.com/embed/**',lambda r:r.fulfill(status=200,content_type='text/html',body='<title>Playback wiring fixture</title>'))
            page=context.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
            base=f'http://127.0.0.1:{server.server_port}'
            for width in WIDTHS:
                page.set_viewport_size({'width':width,'height':1000})
                page.goto(base,wait_until='domcontentloaded')
                page.evaluate('document.fonts.ready');width_check(page,'homepage'+str(width))
                expect(page.locator('#client-bank li:visible')).to_have_count(31)
                if width in [1440,390]:screenshot(page,f'clients-{width}.png','#client-bank')
                if width not in [1440,390]:
                    print(f'PASS homepage overflow and visible31 clients {width}px',flush=True)
                    continue
                native_collection(page,base,width,'[data-experience-open="brick-xr"]','#experience-gallery','#experience-continuation',24,'data-experience-detail')
                book_reader_check(page,base,width)
                native_collection(page,base,width,'[data-venture-open]','#venture-gallery','#venture-continuation',4,'data-venture-detail')
                brand_check(page,base,width)
                standalone_check(page,base,width)
                if width in [1440,390,360]:evidence_collections(page,base,width)
            assert not errors,errors
            browser.close()
        print('PASS collection flow; source-backed local Chromium only; YouTube streaming untested',flush=True)
    finally:server.shutdown()

if __name__=='__main__':main()
