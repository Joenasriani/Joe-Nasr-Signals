"""Compare shell snapshots: every page's part against a reference page's part from a baseline.

Usage: python scripts/design_system/shell_compare.py BEFORE.json AFTER.json PART [REFPAGE] [PAGES...]
Prints, per page and width, the computed-style properties that differ from the reference
(by element position in the part), so a migration can show "identical to reference" or list
every remaining difference.
"""
import json
import sys

before, after, part = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), sys.argv[3]
ref = sys.argv[4] if len(sys.argv) > 4 else 'home'
pages = sys.argv[5:] or sorted({k.split('@')[0] for k in after})
IGNORE = {'i', 'text'}
total = 0
for key in sorted(after):
    page, w = key.split('@')
    if page not in pages:
        continue
    a = (after[key] or {}).get(part)
    r = (before.get(f'{ref}@{w}') or {}).get(part)
    if a is None or r is None:
        print(f'{key:22} {part}: missing ({"page" if a is None else "reference"})')
        continue
    diffs = []
    if len(a) != len(r):
        diffs.append(f'element count {len(r)} -> {len(a)}')
    for x, y in zip(r, a):
        for k in x:
            if k in IGNORE or k == 'box' and part != 'header':
                continue
            if k == 'box' and x['box'][0] != y['box'][0] and False:
                pass
            if x.get(k) != y.get(k):
                if k == 'box' and x['box'][1:] == y['box'][1:] and abs(x['box'][0] - y['box'][0]) == 0:
                    continue
                if k == 'box' and part == 'header':
                    # vertical position within the page differs legitimately for footers; header compares full box
                    pass
                diffs.append(f"{x['tag']}.{x['cls'][:16]} {k}: {x.get(k)} -> {y.get(k)}")
    total += len(diffs)
    print(f'{key:22} {"identical to " + ref if not diffs else str(len(diffs)) + " differences"}')
    for d in diffs[:8]:
        print('     ', d)
print('total differences', total)
