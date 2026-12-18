"""List every CSS rule that matches an element and declares one of the given properties.

Used before migrating a component: it shows which legacy rules compete for a property,
so they can be deleted instead of overridden.

  python3 scripts/design_system/who_sets.py URL SELECTOR prop[,prop...] [--width 1440]
"""
import argparse, json, os
from playwright.sync_api import sync_playwright

JS = r"""([sel, props]) => {
  const el = document.querySelector(sel); if (!el) return {error: 'no element'};
  const want = props.map(p => p.trim());
  const hits = [];
  const walk = (rules, src, ctx) => {
    for (const r of rules) {
      if (r.cssRules && !r.selectorText) {
        let c = ctx;
        if (r.constructor.name === 'CSSLayerBlockRule') c = ctx + '@layer ' + r.name + ' ';
        else if (r.media) { if (!matchMedia(r.media.mediaText).matches) continue; c = ctx + '@media ' + r.media.mediaText + ' '; }
        else if (r.conditionText !== undefined) c = ctx + '@' + r.constructor.name + ' ';
        walk(r.cssRules, src, c); continue;
      }
      if (!r.selectorText || !r.style) continue;
      let m = false; try { m = el.matches(r.selectorText); } catch (e) {}
      if (!m) continue;
      for (const p of want) {
        const short = [...r.style].filter(x => x === p || x.startsWith(p + '-'));
        if (short.length) hits.push({src, ctx: ctx.trim(), sel: r.selectorText.slice(0, 160), decl: short.map(x => x + ':' + r.style.getPropertyValue(x) + (r.style.getPropertyPriority(x) ? '!' : '')).join('; ').slice(0, 220)});
      }
    }
  };
  [...document.styleSheets].forEach((sh, i) => { const src = sh.href ? new URL(sh.href).pathname : 'inline#' + i; try { walk(sh.cssRules, src, ''); } catch (e) {} });
  const cs = getComputedStyle(el);
  return {computed: Object.fromEntries(want.map(p => [p, cs.getPropertyValue(p)])), hits};
}"""

ap = argparse.ArgumentParser()
ap.add_argument('url'); ap.add_argument('selector'); ap.add_argument('props')
ap.add_argument('--width', type=int, default=1440)
a = ap.parse_args()
with sync_playwright() as pw:
    b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}), args=['--no-sandbox'])
    pg = b.new_page(viewport={'width': a.width, 'height': 900})
    pg.route('https://**/*', lambda r: r.abort())
    pg.goto(a.url, wait_until='load'); pg.wait_for_timeout(400)
    res = pg.evaluate(JS, [a.selector, a.props.split(',')])
    if 'error' in res: print(res['error']); raise SystemExit(1)
    print('computed:', json.dumps(res['computed']))
    for h in res['hits']:
        print(f"  {h['src']:<38} {h['ctx'][:60]:<40} {h['sel'][:70]:<70} {h['decl']}")
