"""Audit and apply the D7 text floors: 11 px for uppercase or numeric meta and labels, 12 px for
mixed-case text, at every width. Protected experiences and artwork are excluded.

  python3 scripts/design_system/text_floors.py --base URL [--widths 1440,390] [--apply]

Without --apply it lists every visible text element under its floor, with the source rules that
set its size. With --apply it raises the px size inside those source rules (in the owning file,
never in a new file) to the floor token: var(--oj-text-meta) or var(--oj-text-small).
Values that are not plain px are listed for a manual decision.
"""
import argparse, json, os, re, subprocess
from collections import defaultdict
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
PAGES = {'home': '/', 'training': '/training-workshops-lectures/', 'publications': '/publications/',
         'certifications': '/certifications/', 'interactive': '/interactive-projects/', 'video': '/video-campaigns/',
         'music': '/music/', 'tools': '/tools-technologies/', 'animation': '/animation-cgi/', 'faq': '/faq/', 'terms': '/terms/'}
PAGE_FILE = {v: (v.strip('/') + '/index.html' if v != '/' else 'index.html') for v in PAGES.values()}
# Protected experiences and artwork (README: Creative experiences). Their type is never touched.
EXCLUDE = ['.ca-stage', '.ca-tile', '.nw-pub-stage-index', '.nw-pub-stage-floor', '.anim-stage', '.anim-display', '.nw-pub-book', '.nw-pub-cover', '.nw-pub-stage', '.nw-pub-opening',
           '.library-cover', '.library-shelf', '.library-spread', '.library-page', '.music-wall', '.tool-orbit',
           '.nw-training-stage', '.nw-hero-art', '.oj-collection', '.cinema-stage', 'canvas', 'svg']

JS = r"""([excl]) => {
  const skip = excl.join(',');
  const rulesFor = (el) => {
    const hits = [];
    const walk = (rules, src, media) => { for (const r of rules) {
      if (r.cssRules && !r.selectorText) { let m = media;
        if (r.media) { if (!matchMedia(r.media.mediaText).matches) continue; m = r.media.mediaText; }
        walk(r.cssRules, src, m); continue; }
      if (!r.selectorText || !r.style) continue;
      let ok = false; try { ok = el.matches(r.selectorText); } catch (e) {}
      if (!ok) continue;
      const css = r.style.cssText;
      if (/(^|;\s*)font(-size)?\s*:/.test(css)) hits.push({src, media, sel: r.selectorText, css: css.slice(0, 300)});
    } };
    [...document.styleSheets].forEach((sh, i) => { const src = sh.href ? new URL(sh.href).pathname : 'inline'; try { walk(sh.cssRules, src, ''); } catch (e) {} });
    return hits;
  };
  const out = []; const seen = new Set();
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) {
    const t = w.currentNode, txt = t.textContent.trim();
    if (!txt || !/[A-Za-z0-9]/.test(txt)) continue;
    const el = t.parentElement; if (!el || seen.has(el)) continue; seen.add(el);
    if (el.closest(skip)) continue;
    const cs = getComputedStyle(el), r = el.getBoundingClientRect();
    if (!r.width || !r.height || cs.visibility === 'hidden' || el.closest('[hidden],dialog:not([open])')) continue;
    const size = parseFloat(cs.fontSize);
    const meta = cs.textTransform === 'uppercase' || !/[a-z]/.test(txt);
    const floor = meta ? 11 : 12;
    if (size + 0.01 >= floor) continue;
    out.push({tag: el.tagName.toLowerCase(), cls: typeof el.className === 'string' ? el.className : '', txt: txt.slice(0, 32), size, floor, rules: rulesFor(el)});
  }
  return out;
}"""

def nows(s): return re.sub(r'\s+', '', s)

def rules_in(css):
    """Yield (selector, body_start, body_end, enclosing @media preludes) for every style rule."""
    i, n, stack, pre = 0, len(css), [], 0
    while i < n:
        if css.startswith('/*', i):
            j = css.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        c = css[i]
        if c in '"\'':
            j = i + 1
            while j < n and css[j] != c: j += 2 if css[j] == '\\' else 1
            i = j + 1; continue
        if c == '{':
            stack.append((re.sub(r'/\*.*?\*/', '', css[pre:i], flags=re.S).strip(), i + 1)); i += 1; pre = i; continue
        if c == '}':
            if stack:
                prelude, start = stack.pop()
                if '{' not in css[start:i] and not prelude.startswith('@'):
                    medias = [p[6:].strip() for p, _ in stack if p.startswith('@media')]
                    yield prelude, start, i, medias
            i += 1; pre = i; continue
        i += 1

def audit(base, widths):
    found = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(**({'executable_path': os.environ['CHROMIUM_EXECUTABLE']} if os.environ.get('CHROMIUM_EXECUTABLE') else {}), args=['--no-sandbox'])
        for W in widths:
            pg = b.new_page(viewport={'width': W, 'height': 900})
            pg.route('**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            for name, path in PAGES.items():
                pg.goto(base + path, wait_until='load'); pg.wait_for_timeout(400)
                for e in pg.evaluate(JS, [EXCLUDE]):
                    e.update(page=name, path=path, width=W); found.append(e)
            pg.close()
    return found

ap = argparse.ArgumentParser()
ap.add_argument('--base', required=True); ap.add_argument('--widths', default='1440,390'); ap.add_argument('--apply', action='store_true')
a = ap.parse_args()
found = audit(a.base, [int(x) for x in a.widths.split(',')])

# group: (file, media, selector) -> required floor (max over its elements)
need = {}
examples = defaultdict(set)
for e in found:
    winners = e['rules']
    if not winners:
        need.setdefault(('?', '', e['tag'] + '.' + e['cls']), e['floor']); continue
    for r in winners:
        f = PAGE_FILE[e['path']] if r['src'] == 'inline' else r['src'].lstrip('/')
        k = (f, r['media'] or '', r['sel'])
        need[k] = max(need.get(k, 0), e['floor'])
        examples[k].add(f"{e['page']}@{e['width']} {e['size']}px «{e['txt']}»")

print(f'{len(found)} text elements under their floor')
TOKEN = {11: 'var(--oj-text-meta)', 12: 'var(--oj-text-small)'}
manual = []
changed = defaultdict(int)
for (f, media, sel), floor in sorted(need.items()):
    ex = '; '.join(sorted(examples[(f, media, sel)])[:2])
    if f == '?':
        manual.append(f'no source rule: {sel}'); continue
    path = ROOT / f
    src = path.read_text()
    # find the rule: selector compared without whitespace, inside the matching @media (or top level)
    hit = False
    def fix_body(body):
        def size_fix(m):
            v = float(m.group(2))
            return m.group(1) + (TOKEN[floor] if v < floor else m.group(2) + 'px')
        body2 = re.sub(r'(font-size\s*:\s*)(\d+(?:\.\d+)?)px', size_fix, body)
        body2 = re.sub(r'(font\s*:[^;]*?\b)(\d+(?:\.\d+)?)px(?=\s*(/|\s+var|\s+[A-Za-z"\']))', size_fix, body2)
        return body2
    out = []
    regions = [(m.start(1), m.group(1)) for m in re.finditer(r'<style[^>]*>(.*?)</style>', src, re.S)] if f.endswith('.html') else [(0, src)]
    found_rules = [(sl, o + b0, o + b1, md) for o, txt in regions for sl, b0, b1, md in rules_in(txt)]
    for selector, b0, b1, medias in found_rules:
        if nows(selector) != nows(sel): continue
        if nows(medias[-1] if medias else '') != nows(media): continue
        body = src[b0:b1]; nb = fix_body(body)
        if nb != body:
            out.append((b0, b1, nb)); hit = True
    if not hit:
        manual.append(f'{f} [{media}] {sel} :: {ex}'); continue
    if a.apply:
        for s0, e0, nb in sorted(out, reverse=True):
            src = src[:s0] + nb + src[e0:]
        path.write_text(src)
    changed[f] += len(out)
    print(f'  {f} [{media or "-"}] {sel[:80]} -> floor {floor}px   ({ex})')

print('\nrules raised per file:', dict(changed))
if manual:
    print('\nneeds a manual decision:')
    for m in manual: print('  ', m)
