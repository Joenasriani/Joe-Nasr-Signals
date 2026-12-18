"""Phase 3 migration tool: place pre-system stylesheets in the lowest cascade layer, `legacy`.

Inside one layer, rules keep exactly the precedence they had unlayered (specificity, then
order), so rendering does not change. The design system's layers sit above `legacy`, so a
component takes over a property as soon as it declares it; legacy rules are then deleted
as each component migrates, never overridden with a new patch file.

@import and @charset statements stay at the top of a file, outside the layer, as CSS requires.

Usage: python scripts/design_system/wrap_legacy_layer.py FILE...   (.css files or .html pages)
"""
import re
import sys
from pathlib import Path

OPEN = '@layer legacy{'
CLOSE = '}/* end legacy layer */'


def split_head(css):
    """Return (leading @charset/@import statements, remainder)."""
    head, rest = [], css
    while True:
        m = re.match(r'''\s*(?:/\*.*?\*/\s*)*(@(?:charset|import)\b(?:url\((?:'[^']*'|"[^"]*"|[^)]*)\)|'[^']*'|"[^"]*"|[^;'"])*;)''', rest, re.S)
        if not m:
            break
        head.append(rest[:m.end()].strip())
        rest = rest[m.end():]
    return '\n'.join(head), rest


def wrap(css):
    if OPEN in css:
        return css
    head, rest = split_head(css)
    body = rest.strip('\n')
    return (head + '\n' if head else '') + OPEN + '\n' + body + '\n' + CLOSE + '\n'


def main():
    for f in sys.argv[1:]:
        p = Path(f)
        src = p.read_text()
        if p.suffix == '.html':
            new = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + wrap(m.group(2)) + m.group(3), src, flags=re.S)
        else:
            new = wrap(src)
        if new != src:
            p.write_text(new)
            print('wrapped', f)


if __name__ == '__main__':
    main()
