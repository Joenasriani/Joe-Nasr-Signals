"""Remove legacy selectors that a migrated component now owns.

For every style rule, splits the selector list at top-level commas and drops the selectors
matching PATTERN. A rule with no selectors left is deleted; an @media/@supports block left
empty is deleted too. Everything else is kept byte for byte. Works on .css files and on the
<style> blocks of .html pages. Prints every removed selector, so each step is reviewable.

Usage: python scripts/design_system/remove_rules.py PATTERN FILE... [--dry-run]
       PATTERN is a Python regular expression tested against each individual selector.
"""
import re
import sys
from pathlib import Path


def split_selectors(prelude):
    parts, depth, cur = [], 0, ''
    for ch in prelude:
        if ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == ',' and depth == 0:
            parts.append(cur); cur = ''
        else:
            cur += ch
    parts.append(cur)
    return parts


def process(css, rx, log, where):
    out, i, n = [], 0, len(css)

    def parse_block(i, depth):
        """Parse rules from i until a closing brace at this depth; return (text, i, kept_any)."""
        buf, start, kept = [], i, False
        while i < n:
            if css.startswith('/*', i):
                j = css.find('*/', i + 2); j = n if j < 0 else j + 2
                buf.append(css[i:j]); i = j; continue
            if css[i] == '}':
                return ''.join(buf), i, kept
            # read a prelude up to { or ;
            j = i
            while j < n and css[j] not in '{};':
                if css.startswith('/*', j):
                    k = css.find('*/', j + 2); j = n if k < 0 else k + 2; continue
                if css[j] in '"\'':
                    q = css[j]; j += 1
                    while j < n and css[j] != q:
                        j += 2 if css[j] == '\\' else 1
                j += 1
            if j >= n:
                buf.append(css[i:]); return ''.join(buf), n, kept
            if css[j] == ';':
                buf.append(css[i:j + 1]); i = j + 1; kept = kept or bool(css[i - 1:j + 1].strip()); continue
            if css[j] == '}':
                buf.append(css[i:j]); i = j; continue
            prelude = css[i:j]
            if prelude.strip().startswith('@') and re.match(r'\s*@(media|supports|layer|container)', prelude):
                inner, k, inner_kept = parse_block(j + 1, depth + 1)
                if inner_kept or not re.match(r'\s*@(media|supports|container)', prelude):
                    buf.append(prelude + '{' + inner + '}'); kept = True
                else:
                    log.append(f'{where}: removed empty block {prelude.strip()[:60]}')
                i = k + 1
                continue
            # style rule or other at-rule with a body: find matching close brace
            k, d = j + 1, 1
            while k < n and d:
                if css.startswith('/*', k):
                    e = css.find('*/', k + 2); k = n if e < 0 else e + 2; continue
                if css[k] in '"\'':
                    q = css[k]; k += 1
                    while k < n and css[k] != q:
                        k += 2 if css[k] == '\\' else 1
                    k += 1; continue
                d += css[k] == '{'
                d -= css[k] == '}'
                k += 1
            body = css[j:k]
            if prelude.strip().startswith('@'):
                buf.append(prelude + body); kept = True; i = k; continue
            sels = split_selectors(prelude)
            keep = [s for s in sels if not rx.search(re.sub(r'/\*.*?\*/', '', s, flags=re.S).strip())]
            dropped = [s.strip() for s in sels if s not in keep]
            for s in dropped:
                log.append(f'{where}: {s[:110]}')
            if keep:
                lead = re.match(r'\s*', prelude).group(0)
                new_prelude = prelude if len(keep) == len(sels) else lead + ','.join(x.strip() and x for x in keep).strip() + ' '
                if len(keep) != len(sels):
                    new_prelude = lead + ', '.join(x.strip() for x in keep) + ' '
                buf.append(new_prelude + body); kept = True
            i = k
        return ''.join(buf), i, kept

    text, _, _ = parse_block(0, 0)
    return text


def main():
    args = [a for a in sys.argv[1:] if a != '--dry-run']
    dry = '--dry-run' in sys.argv
    rx = re.compile(args[0], re.S)
    total = 0
    for f in args[1:]:
        p = Path(f); src = p.read_text(); log = []
        if p.suffix == '.html':
            new = re.sub(r'(<style[^>]*>)(.*?)(</style>)', lambda m: m.group(1) + process(m.group(2), rx, log, f) + m.group(3), src, flags=re.S)
        else:
            new = process(src, rx, log, f)
        for line in log:
            print(line)
        total += len(log)
        if not dry and new != src:
            p.write_text(new)
    print(f'{total} selectors or blocks removed')


if __name__ == '__main__':
    main()
