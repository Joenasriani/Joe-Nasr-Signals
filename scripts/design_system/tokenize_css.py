"""Phase 2 migration tool: replace raw values with design tokens where the value is identical.

Only declaration values are touched (never selectors, url(), strings or comments), and only
exact matches of the values defined in design-system/tokens.css. Rules for pseudo-elements
that may not inherit custom properties in every browser (::backdrop, ::selection,
::-webkit-scrollbar*) are left as they are.

Usage: python scripts/design_system/tokenize_css.py [--dry-run] FILE...
       (.css files, or .html files whose <style> blocks are processed)
"""
import re
import sys
from collections import Counter
from pathlib import Path

HEX = {
    'ffd21f': 'oj-accent', '806000': 'oj-accent-deep', '151e25': 'oj-ink-800', '10171d': 'oj-ink-900',
    '263740': 'oj-slate', 'f1efea': 'oj-paper', 'e8e3d8': 'oj-paper-warm', 'e4eaf0': 'oj-text-light',
    '56636c': 'oj-muted-light', 'a9b6c0': 'oj-muted-dark', '3c4853': 'oj-line-dark',
    '101317': 'oj-legacy-101317', '111820': 'oj-legacy-111820', '10181f': 'oj-legacy-10181f',
    '10191f': 'oj-legacy-10191f', 'f7f7f5': 'oj-legacy-f7f7f5', '6c6b66': 'oj-legacy-6c6b66',
    '46545e': 'oj-legacy-46545e', '71808b': 'oj-legacy-71808b', 'bac5ce': 'oj-legacy-bac5ce',
    'c8cbc7': 'oj-legacy-c8cbc7', '146c7e': 'oj-legacy-146c7e', 'd9ff4f': 'oj-legacy-d9ff4f',
}
HEX_RE = re.compile(r'(?<![\w-])#([0-9a-fA-F]{6})(?![0-9a-zA-Z_-])')
Q = r'["\']?'
FONTS = [
    (re.compile(r'(?<![\w,"\'-])Inter\s*,\s*Arial\s*,\s*sans-serif(?!\s*,)'), 'var(--oj-font-sans)'),
    (re.compile(r'(?<![\w,"\'-])Anton\s*,\s*Impact\s*,\s*["\']Arial Narrow["\']\s*,\s*sans-serif(?!\s*,)'), 'var(--oj-font-display)'),
    (re.compile(r'(?<![\w,-])' + Q + r'Courier New' + Q + r'\s*,\s*monospace(?!\s*,)'), 'var(--oj-font-mono)'),
    (re.compile(r'(?<![\w,"\'-])Georgia\s*,\s*' + Q + r'Times New Roman' + Q + r'\s*,\s*serif(?!\s*,)'), 'var(--oj-font-serif-legacy)'),
    (re.compile(r'(?<![\w,"\'-])Arial\s*,\s*Helvetica\s*,\s*sans-serif(?!\s*,)'), 'var(--oj-font-arial-legacy)'),
]
EASE = re.compile(r'cubic-bezier\(\s*\.22\s*,\s*1\s*,\s*\.36\s*,\s*1\s*\)')
SKIP_SELECTOR = re.compile(r'::?(backdrop|selection|-webkit-scrollbar)')
SKIP_AT = re.compile(r'^@(font-face|property|import|charset)', re.I)


def transform_value(text, stats):
    """Replace tokens inside one declaration block, leaving url(), strings and comments untouched."""
    out, i = [], 0
    for m in re.finditer(r'url\([^)]*\)|/\*.*?\*/', text, re.S | re.I):
        out.append(_sub(text[i:m.start()], stats))
        out.append(m.group(0))
        i = m.end()
    out.append(_sub(text[i:], stats))
    return ''.join(out)


def _sub(seg, stats):
    # Custom property definitions of a value keep working: --x: #ffd21f -> --x: var(--oj-accent)
    for rx, rep in FONTS:
        seg, n = rx.subn(rep, seg)
        if n:
            stats[rep] += n
    seg, n = EASE.subn('var(--oj-ease-out)', seg)
    if n:
        stats['var(--oj-ease-out)'] += n

    def hex_rep(m):
        key = m.group(1).lower()
        if key in HEX:
            stats[HEX[key]] += 1
            return f'var(--{HEX[key]})'
        return m.group(0)
    return HEX_RE.sub(hex_rep, seg)


def process_css(css, stats):
    """Walk the stylesheet: rewrite only the contents of declaration blocks."""
    out, i, n = [], 0, len(css)
    stack = []  # entries: 'rule' (declarations), 'group' (contains rules), 'skip'
    buf_start = 0
    prelude_start = 0
    while i < n:
        c = css[i]
        if css.startswith('/*', i):
            j = css.find('*/', i + 2)
            i = n if j < 0 else j + 2
            continue
        if c in '"\'':
            j = i + 1
            while j < n and css[j] != c:
                j += 2 if css[j] == '\\' else 1
            i = j + 1
            continue
        if c == '{':
            prelude = css[prelude_start:i].strip()
            parent = stack[-1] if stack else 'group'
            if parent in ('rule', 'skip'):
                kind = parent  # nested block inside declarations: treat like parent
            elif prelude.startswith('@'):
                if SKIP_AT.match(prelude):
                    kind = 'skip'
                elif re.match(r'@(media|supports|layer|container|document|scope|starting-style|keyframes|-webkit-keyframes)', prelude, re.I):
                    kind = 'group'
                else:
                    kind = 'rule'  # e.g. @page
            else:
                kind = 'skip' if SKIP_SELECTOR.search(prelude) else 'rule'
            out.append(css[buf_start:i + 1])
            stack.append(kind)
            i += 1
            buf_start = i
            prelude_start = i
            continue
        if c == '}':
            kind = stack.pop() if stack else 'group'
            body = css[buf_start:i]
            out.append(transform_value(body, stats) if kind == 'rule' else body)
            out.append('}')
            i += 1
            buf_start = i
            prelude_start = i
            continue
        if c == ';' and (not stack or stack[-1] == 'group'):
            prelude_start = i + 1  # end of an at-statement such as @import
        i += 1
    out.append(css[buf_start:])
    return ''.join(out)


def main():
    args = [a for a in sys.argv[1:] if a != '--dry-run']
    dry = '--dry-run' in sys.argv
    total = Counter()
    for f in args:
        p = Path(f)
        src = p.read_text()
        stats = Counter()
        if p.suffix == '.html':
            new = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + process_css(m.group(2), stats) + m.group(3), src, flags=re.S)
        else:
            new = process_css(src, stats)
        if stats:
            print(f'{f}: {sum(stats.values())} replacements')
        total += stats
        if not dry and new != src:
            p.write_text(new)
    print('total', sum(total.values()), dict(total.most_common()))


if __name__ == '__main__':
    main()
