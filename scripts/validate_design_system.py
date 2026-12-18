"""ONEJOE design-system validation.

Counts design-system violations in every served stylesheet, inline <style> block and
style attribute, applies the documented exceptions in docs/design-system/exceptions.json and
compares the result with the ratchet baseline in docs/design-system/enforcement-baseline.json.

  python scripts/validate_design_system.py            report, then fail if any count rose
  python scripts/validate_design_system.py --report   report only
  python scripts/validate_design_system.py --init-baseline   (once, when no counts are stored)
  python scripts/validate_design_system.py --update-baseline
                                                      lower the stored counts to the current ones
                                                      (refuses to raise any count)

Rules
  colour-literal     raw colour values outside design-system/tokens.css
  legacy-token       use of transitional --oj-legacy-* tokens
  font-literal       font families named directly instead of var(--oj-font-*)
  important          !important declarations
  inline-style       <style> blocks in HTML, and style="" attributes other than data variables
  breakpoint         width media queries outside the target set (D9: a target, report only)
  ease-literal       easing curves written out instead of tokens
  correction-layer   stylesheet names that describe a fix, refinement or override (always fails for new files)
  unlayered-system   design-system/ stylesheets whose rules are not inside @layer (always fails)
  undefined-token    var(--oj-*) used but not defined in design-system/tokens.css (always fails)

Each exception names one rule, one file and, where possible, a selector pattern, with a reason,
a category (artwork, interactive-experience, third-party, technical) and a review date.
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DS = ROOT / 'design-system'          # served: tokens and layered system files
CONF = ROOT / 'docs' / 'design-system'  # not served: exceptions, ratchet baseline, documentation
EXCLUDE = ('docs/', 'scripts/', 'tests/', '.github/', 'assets/vendor/')
HTML_EXCLUDE = ('google', 'preview-responsive.html')

COLOUR = re.compile(r'(?<![\w-])#[0-9a-fA-F]{3,8}(?![\w-])|\b(?:rgba?|hsla?)\(')
FONT_NAMES = re.compile(r'\b(Inter|Anton|Arial|Helvetica|Georgia|Courier|Times|JetBrains|Impact|Roboto|system-ui)\b', re.I)
EASE = re.compile(r'cubic-bezier\(')
MEDIA_W = re.compile(r'\((?:min|max)-width:\s*(\d+(?:\.\d+)?)px\)')
TARGET_BREAKPOINTS = {600, 980, 1280}
CORRECTION_NAME = re.compile(r'(refine|fix|patch|override|consisten|hotfix|tweak)', re.I)
DATA_VARS = re.compile(r'^\s*(--[\w-]+\s*:[^;]*;?\s*)+$')


def served(rel):
    return not rel.startswith(EXCLUDE)


def blocks(css):
    """Yield (selector_or_at_prelude, declarations_text, inside_at) for every style rule."""
    i, n, stack, pre = 0, len(css), [], 0
    while i < n:
        if css.startswith('/*', i):
            j = css.find('*/', i + 2); i = n if j < 0 else j + 2; continue
        c = css[i]
        if c in '"\'':
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == '\\' else 1
            i = j + 1; continue
        if c == '{':
            prelude = re.sub(r'\s+', ' ', re.sub(r'/\*.*?\*/', '', css[pre:i], flags=re.S)).strip()
            stack.append((prelude, i + 1))
            i += 1; pre = i; continue
        if c == '}':
            if stack:
                prelude, start = stack.pop()
                body = css[start:i]
                if '{' not in body:
                    yield prelude, body, [p for p, _ in stack]
            i += 1; pre = i; continue
        if c == ';' and (not stack or stack[-1][0].startswith('@')):
            pre = i + 1
        i += 1


def collect():
    sources = {}
    for p in sorted(ROOT.rglob('*.css')):
        rel = p.relative_to(ROOT).as_posix()
        if served(rel):
            sources[rel] = p.read_text(errors='replace')
    attrs = {}
    for p in sorted(ROOT.rglob('*.html')):
        rel = p.relative_to(ROOT).as_posix()
        if not served(rel) or p.name.startswith(HTML_EXCLUDE) or rel.startswith(HTML_EXCLUDE):
            continue
        text = p.read_text(errors='replace')
        for k, m in enumerate(re.finditer(r'<style[^>]*>(.*?)</style>', text, re.S)):
            sources[f'{rel}#style{k}'] = m.group(1)
        attrs[rel] = re.findall(r'\sstyle="([^"]*)"', text)
    return sources, attrs


def load_exceptions():
    path = CONF / 'exceptions.json'
    data = json.loads(path.read_text()) if path.exists() else {'exceptions': []}
    for e in data['exceptions']:
        e['_rx'] = re.compile(e['selector']) if e.get('selector') else None
    return data['exceptions']


def exempt(exceptions, rule, file, selector):
    base = file.split('#')[0]
    for e in exceptions:
        if e['rule'] == rule and e['path'] in (base, '*') and (e['_rx'] is None or (selector and e['_rx'].search(selector))):
            e['_used'] = e.get('_used', 0) + 1
            return True
    return False


def scan():
    sources, attrs = collect()
    exceptions = load_exceptions()
    counts = defaultdict(Counter)   # rule -> file -> n
    hard = []                       # always-failing findings
    for file, css in sources.items():
        base = file.split('#')[0]
        is_tokens = base == 'design-system/tokens.css'
        if '#style' in file:
            counts['inline-style'][base] += 1
        if base.startswith('design-system/') and not is_tokens:
            stripped = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
            outside = re.sub(r'@layer[^{;]*\{(?:[^{}]|\{(?:[^{}]|\{[^{}]*\})*\})*\}', '', stripped)
            outside = re.sub(r'@layer[^{;]*;', '', outside)
            if re.search(r'\{', outside):
                hard.append(f'unlayered-system: {file} has rules outside @layer')
        for selector, body, ats in blocks(css):
            if selector.startswith('@font-face') or is_tokens:
                continue
            context = ' '.join(ats + [selector])  # exceptions match the selector or an enclosing at-rule
            for m in COLOUR.finditer(body):
                if not exempt(exceptions, 'colour-literal', file, context):
                    counts['colour-literal'][base] += 1
            n = len(re.findall(r'var\(--oj-legacy-', body))
            for _ in range(n):
                if not exempt(exceptions, 'legacy-token', file, context):
                    counts['legacy-token'][base] += 1
            for prop, val in re.findall(r'(?:^|;)\s*(font(?:-family)?)\s*:\s*([^;]*)', body):
                if FONT_NAMES.search(re.sub(r'var\([^)]*\)', '', val)) and not exempt(exceptions, 'font-literal', file, context):
                    counts['font-literal'][base] += 1
            for _ in re.finditer(r'!\s*important', body):
                if not exempt(exceptions, 'important', file, context):
                    counts['important'][base] += 1
            for _ in EASE.finditer(body):
                if not exempt(exceptions, 'ease-literal', file, context):
                    counts['ease-literal'][base] += 1
            for at in ats:
                for w in MEDIA_W.findall(at):
                    if float(w) not in TARGET_BREAKPOINTS:
                        counts['breakpoint'][base] += 1
    for file, values in attrs.items():
        for v in values:
            if not DATA_VARS.match(v) and not exempt(exceptions, 'inline-style', file, v):
                counts['inline-style'][file] += 1
    grandfathered = set(json.loads((CONF / 'enforcement-baseline.json').read_text()).get('grandfathered_correction_layers', [])) if (CONF / 'enforcement-baseline.json').exists() else set()
    for file in sources:
        base = file.split('#')[0]
        if base.endswith('.css') and CORRECTION_NAME.search(Path(base).stem) and base not in grandfathered:
            hard.append(f'correction-layer: {base} — fold the change into the component or module that owns it')
    tokens_css = (DS / 'tokens.css').read_text() if (DS / 'tokens.css').exists() else ''
    defined = set(re.findall(r'(--oj-[\w-]+)\s*:', tokens_css))
    used = set()
    for file, css in sources.items():
        if file.split('#')[0] != 'design-system/tokens.css':
            used |= set(re.findall(r'var\(\s*(--oj-[\w-]+)', css))
    for v in attrs.values():
        for a in v:
            used |= set(re.findall(r'var\(\s*(--oj-[\w-]+)', a))
    # --oj-yellow is a legacy name defined in collection-strip.css, not a design token.
    for name in sorted(used - defined - {'--oj-yellow'}):
        hard.append(f'undefined-token: {name} is used but not defined in design-system/tokens.css')
    unused = [e['id'] for e in exceptions if not e.get('_used')]
    return counts, hard, unused


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else '--check'
    counts, hard, unused = scan()
    bpath = CONF / 'enforcement-baseline.json'
    base = json.loads(bpath.read_text()) if bpath.exists() else {'counts': {}}
    stored = base.get('counts', {})
    print('Design-system validation')
    worse = []
    for rule in sorted(set(counts) | set(stored)):
        now = sum(counts.get(rule, {}).values())
        was = sum(stored.get(rule, {}).values())
        note = 'report only' if rule == 'breakpoint' else ''
        print(f'  {rule:18} {now:6}  (baseline {was}) {note}')
        if rule == 'breakpoint':
            continue
        for f, n in counts.get(rule, {}).items():
            if n > stored.get(rule, {}).get(f, 0):
                worse.append(f'{rule}: {f} {stored.get(rule, {}).get(f, 0)} -> {n}')
    for h in hard:
        print('  FAIL', h)
    for u in unused:
        print('  note: exception not used by any finding:', u)
    if mode == '--init-baseline':
        if stored:
            print('A baseline already exists; use --update-baseline (counts may only fall).'); sys.exit(1)
        base['counts'] = {r: dict(sorted(c.items())) for r, c in sorted(counts.items())}
        bpath.write_text(json.dumps(base, indent=1) + '\n')
        print('Baseline initialised.')
        return
    if mode == '--update-baseline':
        if worse:
            print('Refusing to raise baseline counts:'); [print('  ', w) for w in worse]; sys.exit(1)
        base['counts'] = {r: dict(sorted(c.items())) for r, c in sorted(counts.items())}
        bpath.write_text(json.dumps(base, indent=1) + '\n')
        print('Baseline updated.')
        return
    if worse:
        print('Counts rose above the ratchet baseline:'); [print('  ', w) for w in worse]
    if mode == '--check' and (worse or hard):
        sys.exit(1)
    print('OK' if not (worse or hard) else 'Report only: issues above.')


if __name__ == '__main__':
    main()
