"""Delete named declarations from rules whose selector list matches exactly, in one source file.

Used when a design-system component or module takes over a property: the competing legacy
declarations are removed (never overridden). Rules left empty are deleted. Prints every change.

  python3 scripts/design_system/remove_decls.py FILE "SELECTOR" prop[,prop...] [--dry-run]

FILE may be a .css file or an .html file with inline <style> blocks. SELECTOR is compared after
collapsing whitespace. Property names match exactly (background also removes background-*).
"""
import argparse, re, sys

ap = argparse.ArgumentParser()
ap.add_argument('file'); ap.add_argument('selector'); ap.add_argument('props')
ap.add_argument('--dry-run', action='store_true')
a = ap.parse_args()
norm = lambda s: re.sub(r'\s+', ' ', re.sub(r'/\*.*?\*/', '', s, flags=re.S)).strip()
want = norm(a.selector)
props = [p.strip() for p in a.props.split(',')]

def prop_hit(name):
    name = name.strip().lower()
    return any(name == p or (p == 'background' and name.startswith('background-')) for p in props)

src = open(a.file, encoding='utf-8').read()
changes = []
# rule bodies never contain braces in these sources; at-rule blocks do, so match innermost rules only
rule_re = re.compile(r'([^{}]+)\{([^{}]*)\}')

def edit(m):
    sel, body = m.group(1), m.group(2)
    lead = re.match(r'\s*', sel).group(0)
    if norm(sel) != want:
        return m.group(0)
    decls = [d for d in re.split(r';(?![^(]*\))', body)]
    kept, gone = [], []
    for d in decls:
        if ':' in d and prop_hit(d.split(':', 1)[0]):
            gone.append(d.strip())
        else:
            kept.append(d)
    if not gone:
        return m.group(0)
    newbody = ';'.join(kept)
    changes.append((norm(sel), gone))
    if not newbody.strip(' \n\t;'):
        return lead
    return f'{sel}{{{newbody}}}'

out = rule_re.sub(edit, src)
for sel, gone in changes:
    print(f'{a.file}: {sel} -> removed {"; ".join(gone)}')
if not changes:
    print(f'{a.file}: no rule "{want}" declares {",".join(props)}', file=sys.stderr); sys.exit(1)
if not a.dry_run:
    open(a.file, 'w', encoding='utf-8').write(out)
