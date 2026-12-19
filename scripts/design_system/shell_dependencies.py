"""Map which style sources style the shared shell (header, footer, footer index) on each page.

For every element inside the shell, asks the browser which CSS rules match it and records the
source of each rule. The result shows, per page, every stylesheet or inline block a component
depends on today — the list that must be resolved before the component moves into its layer.

Usage: python scripts/design_system/shell_dependencies.py BASE_URL OUT.json
"""
import json
import os
import sys
from collections import defaultdict
from playwright.sync_api import sync_playwright

BASE, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
PAGES = {'home': '/', 'training': '/training-workshops-lectures/', 'publications': '/publications/',
         'certifications': '/certifications/', 'interactive': '/interactive-projects/', 'video': '/video-campaigns/',
         'music': '/music/', 'tools': '/tools-technologies/', 'animation': '/animation-cgi/', 'faq': '/faq/',
         'terms': '/terms/', 'itchio': '/games/itchio/'}
PARTS = {'header': 'body > header, .site-header, .anim-head, .faq-top',
         'footer': 'footer.site-footer, .signals-collection-footer, .anim-end, .faq-end, body > footer',
         'footer-index': '.nw-footer-index'}

result = {}
with sync_playwright() as pw:
    opts = {'args': ['--no-sandbox']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        opts['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    browser = pw.chromium.launch(**opts)
    for width in (1440, 390):
        page = browser.new_page(viewport={'width': width, 'height': 900})
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(BASE) else r.abort())
        cdp = page.context.new_cdp_session(page)
        sheets = {}
        cdp.on('CSS.styleSheetAdded', lambda e: sheets.__setitem__(e['header']['styleSheetId'], e['header']))
        cdp.send('DOM.enable'); cdp.send('CSS.enable')
        for name, path in PAGES.items():
            sheets.clear()
            cdp.send('CSS.disable'); cdp.send('CSS.enable')
            page.goto(BASE + path, wait_until='load'); page.wait_for_timeout(600)
            root = cdp.send('DOM.getDocument', {'depth': -1})['root']['nodeId']
            for part, sel in PARTS.items():
                ids = cdp.send('DOM.querySelectorAll', {'nodeId': root, 'selector': sel})['nodeIds']
                if not ids:
                    continue
                nodes = set()
                for nid in ids[:1]:
                    nodes.add(nid)
                    nodes.update(cdp.send('DOM.querySelectorAll', {'nodeId': nid, 'selector': '*'})['nodeIds'])
                deps = defaultdict(set)
                for nid in nodes:
                    try:
                        m = cdp.send('CSS.getMatchedStylesForNode', {'nodeId': nid})
                    except Exception:
                        continue
                    for match in m.get('matchedCSSRules', []):
                        rule = match['rule']
                        if rule.get('origin') != 'regular':
                            continue
                        hdr = sheets.get(rule.get('styleSheetId'), {})
                        src = hdr.get('sourceURL', '').replace(BASE, '') or path
                        if hdr.get('isInline'):
                            src = f'{path} inline@{hdr.get("startLine")}'
                        deps[src].add(rule['selectorList']['text'][:90])
                key = f'{name}@{width}'
                result.setdefault(key, {})[part] = {s: sorted(v) for s, v in sorted(deps.items())}
        page.close()
    browser.close()
json.dump(result, open(OUT, 'w'), indent=1)
print('pages', len(result))
