"""Rendered inventory: computed styles, components and CSS rule usage per page and width."""
import json, os, sys
from playwright.sync_api import sync_playwright

BASE = sys.argv[1]
OUT = sys.argv[2]
PAGES = {'home': '/', 'training': '/training-workshops-lectures/', 'publications': '/publications/', 'certifications': '/certifications/',
         'interactive': '/interactive-projects/', 'video': '/video-campaigns/', 'music': '/music/', 'tools': '/tools-technologies/',
         'animation': '/animation-cgi/', 'faq': '/faq/', 'terms': '/terms/', 'itchio': '/games/itchio/'}
VPS = {'1440': (1440, 900), '768': (768, 1024), '390': (390, 844)}
POPUPS = {'project': '.nw-gallery-grid a', 'experience': 'a[data-experience-open]', 'publication': 'a[data-publication-open]',
          'venture': 'a[data-venture-open]', 'music': 'a[data-music-open]', 'training': '[data-training-open]',
          'certifications': '#learning a[href*="certifications"]'}

JS = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render_probe.js')).read()


def settle(pg, h):
    H = pg.evaluate('document.documentElement.scrollHeight'); y = 0
    while y < H:
        pg.evaluate(f'scrollTo(0,{y})'); pg.wait_for_timeout(90); y += h
        H = pg.evaluate('document.documentElement.scrollHeight')
    pg.evaluate('scrollTo(0,0)'); pg.wait_for_timeout(700)


res = {'pages': {}, 'popups': {}, 'rule_usage': {}}
with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}), args=['--no-sandbox'])
    usage = {}  # stylesheet url -> {rules: set, used: set}
    for vp, (w, h) in VPS.items():
        ctx = b.new_context(viewport={'width': w, 'height': h})
        ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) or r.request.url.startswith('data:') else r.abort())
        pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg)
        cdp.send('DOM.enable'); cdp.send('CSS.enable')
        sheets = {}
        cdp.on('CSS.styleSheetAdded', lambda e: sheets.__setitem__(e['header']['styleSheetId'], e['header']))
        for name, path in PAGES.items():
            sheets.clear()
            cdp.send('CSS.startRuleUsageTracking')
            pg.goto(BASE + path, wait_until='load'); settle(pg, h)
            res['pages'][f'{name}@{vp}'] = pg.evaluate(JS, 'body')
            if name == 'home':
                for pn, sel in POPUPS.items():
                    try:
                        o = pg.locator(sel).first; o.scroll_into_view_if_needed(timeout=4000); o.click(timeout=4000)
                        pg.wait_for_selector('dialog[open]', timeout=4000); pg.wait_for_timeout(900)
                        res['popups'][f'{pn}@{vp}'] = pg.evaluate(JS, 'dialog[open]')
                        pg.keyboard.press('Escape'); pg.wait_for_timeout(500)
                        if pg.evaluate("!!document.querySelector('dialog[open]')"):
                            pg.evaluate("document.querySelector('dialog[open]').close()"); pg.wait_for_timeout(300)
                    except Exception as e:
                        res['popups'][f'{pn}@{vp}'] = {'error': str(e)[:150]}
            used = cdp.send('CSS.stopRuleUsageTracking')['ruleUsage']
            for u in used:
                hdr = sheets.get(u['styleSheetId'])
                if not hdr: continue
                key = (hdr['sourceURL'].replace(BASE, '') or path) + ('#inline' if hdr.get('isInline') else '')
                if hdr.get('isInline'): key = f'{path}#inline@{hdr["startLine"]}'
                rec = usage.setdefault(key, {'all': set(), 'used': set(), 'pages': set()})
                rec['all'].add(u['startOffset']); rec['pages'].add(name)
                if u['used']: rec['used'].add(u['startOffset'])
        ctx.close()
    b.close()
res['rule_usage'] = {k: {'rules': len(v['all']), 'used': len(v['used']), 'unused_pct': round(100 * (1 - len(v['used']) / max(1, len(v['all'])))), 'pages': sorted(v['pages'])}
                     for k, v in sorted(usage.items())}
json.dump(res, open(OUT, 'w'), indent=1)
print('ok', len(res['pages']), len(res['popups']), len(res['rule_usage']))
