"""Computed-style snapshot of the shared shell (header, footer index, collection footer).

Records, for every element inside each shell part, its box and the computed properties that
define its appearance, per page and width. Used to prove a component migration reproduces the
reference (the homepage) and to list the remaining differences between pages.

Usage: python scripts/design_system/shell_snapshot.py BASE_URL OUT.json [--embedded]
"""
import json
import os
import sys
from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
PAGES = {'home': '/', 'training': '/training-workshops-lectures/', 'publications': '/publications/',
         'certifications': '/certifications/', 'interactive': '/interactive-projects/', 'video': '/video-campaigns/',
         'music': '/music/', 'tools': '/tools-technologies/', 'animation': '/animation-cgi/', 'faq': '/faq/',
         'terms': '/terms/', 'itchio': '/games/itchio/'}
EMBED = {'music': '/music/?view=popup', 'certifications': '/certifications/?view=popup', 'faq': '/faq/'}
WIDTHS = [1440, 1024, 800, 600, 390]
PROPS = ['display', 'position', 'top', 'zIndex', 'boxSizing', 'width', 'height', 'minHeight', 'paddingTop', 'paddingRight',
         'paddingBottom', 'paddingLeft', 'marginTop', 'marginRight', 'marginBottom', 'marginLeft', 'gap', 'columnGap',
         'rowGap', 'flexWrap', 'justifyContent', 'alignItems', 'gridTemplateColumns', 'textAlign', 'backgroundColor',
         'color', 'borderTopWidth', 'borderTopColor', 'borderBottomWidth', 'borderBottomColor', 'borderRadius',
         'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textTransform',
         'textDecorationLine', 'whiteSpace', 'transform', 'boxShadow', 'opacity', 'visibility', 'cursor']
JS = """([sel, props]) => {
  const root = document.querySelector(sel); if (!root) return null;
  const els = [root, ...root.querySelectorAll('*')];
  return els.map((e, i) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect();
    const o = {i, tag: e.tagName.toLowerCase(), cls: (e.getAttribute('class') || ''), text: (e.childNodes[0] && e.childNodes[0].nodeType === 3 ? e.childNodes[0].textContent.trim().slice(0, 24) : ''),
      box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]};
    for (const p of props) o[p] = s[p];
    for (const pe of ['::after', '::before']) { const ps = getComputedStyle(e, pe); if (ps.content && ps.content !== 'none' && ps.content !== 'normal') o[pe] = [ps.content, ps.transform, ps.backgroundColor, ps.height, ps.display]; }
    return o; }); }"""
PARTS = {'header': 'header.nw-header, body > header, .anim-head, .faq-top', 'footer-index': '.nw-footer-index',
         'collection-footer': 'footer.signals-collection-footer'}

embedded = '--embedded' in sys.argv
res = {}
with sync_playwright() as pw:
    opts = {'args': ['--no-sandbox']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        opts['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    b = pw.chromium.launch(**opts)
    for w in WIDTHS:
        ctx = b.new_context(viewport={'width': w, 'height': 900})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        pg = ctx.new_page()
        if embedded:
            # Load each embeddable page inside a same-origin frame, as the homepage popups do.
            for name, path in EMBED.items():
                # Same-origin parent, as on the homepage (embedded modes check the parent's origin).
                pg.goto(BASE + '/terms/', wait_until='load')
                pg.evaluate("p => { document.body.innerHTML = ''; const f = document.createElement('iframe'); f.src = p; f.style.cssText = 'width:100%;height:900px;border:0'; document.body.append(f); }", path)
                pg.wait_for_timeout(1500)
                fr = pg.frames[1]
                res[f'{name}@{w}'] = {p: fr.evaluate("([sel]) => { const e = document.querySelector(sel); return e ? [getComputedStyle(e).display, getComputedStyle(e).visibility, e.getBoundingClientRect().height] : null }", [sel]) for p, sel in PARTS.items()}
        else:
            for name, path in PAGES.items():
                pg.goto(BASE + path, wait_until='load'); pg.wait_for_timeout(1500)
                res[f'{name}@{w}'] = {p: pg.evaluate(JS, [sel, PROPS]) for p, sel in PARTS.items()}
        ctx.close()
    b.close()
json.dump(res, open(OUT, 'w'))
print('snapshots', len(res))
