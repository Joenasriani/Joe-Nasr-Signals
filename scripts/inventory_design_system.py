"""Source-level design-system inventory for the served site (read-only).

Parses every served stylesheet, every inline <style> block and style="" attribute,
and reports colours, custom properties, typography, spacing, geometry, motion,
breakpoints, !important use, per-page load order and selectors that match no
markup or script. Output is JSON for the Phase 1 report and for the future
enforcement check.

Usage: python scripts/inventory_design_system.py OUTPUT.json
Requires: tinycss2
"""
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

import tinycss2

ROOT = Path(__file__).resolve().parents[1]
EXCLUDE = ('docs/', 'scripts/', 'tests/', '.github/', 'assets/vendor/')
HTML_EXCLUDE = ('google', 'preview-responsive.html', 'BingSiteAuth')

HEX = re.compile(r'#[0-9a-fA-F]{3,8}\b')
FUNC = re.compile(r'\b(?:rgba?|hsla?)\([^)]*\)')
LEN = re.compile(r'-?\d*\.?\d+(?:px|rem|em|vw|vh|dvh|svh|%|ch)\b|\bclamp\([^;]*?\)\)?|\bcalc\([^;]*?\)')
TIME = re.compile(r'(?<![\w.-])(\d*\.?\d+)(ms|s)\b')
EASE = re.compile(r'cubic-bezier\([^)]*\)|\b(?:ease-in-out|ease-out|ease-in|ease|linear|steps\([^)]*\))\b')
MEDIA_W = re.compile(r'\((min|max)-width:\s*(\d+(?:\.\d+)?)px\)')


def served(path):
    s = path.as_posix()
    return not s.startswith(EXCLUDE)


def norm_colour(c):
    c = c.strip().lower().replace(' ', '')
    if c.startswith('#'):
        h = c[1:]
        if len(h) in (3, 4):
            h = ''.join(ch * 2 for ch in h)
        return '#' + h
    m = re.match(r'rgba?\(([^)]*)\)', c)
    if m:
        p = [x for x in re.split(r'[,/]', m.group(1)) if x]
        try:
            r, g, b = (round(float(x.rstrip('%')) * (2.55 if x.endswith('%') else 1)) for x in p[:3])
            a = float(p[3].rstrip('%')) / (100 if p[3].endswith('%') else 1) if len(p) > 3 else 1
        except ValueError:
            return c
        base = f'#{r:02x}{g:02x}{b:02x}'
        return base if a >= 1 else f'{base}@{a:g}'
    return c


def declarations(css, origin):
    """Yield (selector, media, property, value, important) from a stylesheet string."""
    def walk(rules, media):
        for rule in rules:
            if rule.type == 'qualified-rule':
                sel = tinycss2.serialize(rule.prelude).strip()
                for d in tinycss2.parse_declaration_list(rule.content, skip_comments=True, skip_whitespace=True):
                    if d.type == 'declaration':
                        yield sel, media, d.lower_name, tinycss2.serialize(d.value).strip(), d.important
            elif rule.type == 'at-rule' and rule.content is not None:
                name = rule.lower_at_keyword
                if name in ('media', 'supports', 'layer', 'container'):
                    prelude = tinycss2.serialize(rule.prelude).strip()
                    yield from walk(tinycss2.parse_rule_list(rule.content, skip_comments=True, skip_whitespace=True),
                                    (media + ' & ' if media else '') + f'@{name} {prelude}')
                elif name == 'keyframes':
                    yield f'@keyframes {tinycss2.serialize(rule.prelude).strip()}', media, '__keyframes__', '', False
    yield from walk(tinycss2.parse_stylesheet(css, skip_comments=True, skip_whitespace=True), '')


def classes_in(selector):
    return set(re.findall(r'\.(-?[_a-zA-Z][\w-]*)', selector))


def main():
    out_path = Path(sys.argv[1])
    css_files = sorted(p for p in ROOT.rglob('*.css') if served(p.relative_to(ROOT)))
    html_files = sorted(p for p in ROOT.rglob('*.html') if served(p.relative_to(ROOT)) and not p.name.startswith(HTML_EXCLUDE))
    js_files = sorted(p for p in ROOT.rglob('*.js') if served(p.relative_to(ROOT)))

    sources = {}  # origin -> css text
    for p in css_files:
        sources[p.relative_to(ROOT).as_posix()] = p.read_text(errors='replace')
    load_order, attr_styles = {}, {}
    markup = ''
    for p in html_files:
        rel = p.relative_to(ROOT).as_posix()
        text = p.read_text(errors='replace')
        markup += text
        order = []
        for i, m in enumerate(re.finditer(r'<link[^>]+rel="stylesheet"[^>]*href="([^"]+)"|<style([^>]*)>(.*?)</style>', text, re.S)):
            if m.group(1):
                order.append(m.group(1))
            else:
                ident = re.search(r'id="([^"]+)"', m.group(2) or '')
                key = f'{rel}#style{i}' + (f'({ident.group(1)})' if ident else '')
                sources[key] = m.group(3)
                order.append(f'<inline {key} {len(m.group(3))}B>')
        load_order[rel] = order
        attrs = re.findall(r'style="([^"]*)"', text)
        attr_styles[rel] = len(attrs)
        for j, a in enumerate(attrs):
            sources[f'{rel}@attr{j}'] = f'x{{{a}}}'
    script = ''.join(p.read_text(errors='replace') for p in js_files)

    colours = defaultdict(lambda: {'n': 0, 'files': Counter(), 'props': Counter(), 'gradient_or_shadow_only': True})
    custom_defs = defaultdict(list)
    custom_uses = Counter()
    families, sizes, weights, lheights, tracking = Counter(), Counter(), Counter(), Counter(), Counter()
    spacing, gaps, radii, borders, shadows, zindex = Counter(), Counter(), Counter(), Counter(), Counter(), Counter()
    durations, easings = Counter(), Counter()
    keyframes = defaultdict(list)
    breakpoints = defaultdict(Counter)
    important = Counter()
    reduced_motion = Counter()
    selector_files = defaultdict(set)
    file_classes = defaultdict(set)
    per_file_decls = Counter()

    for origin, css in sources.items():
        file = origin.split('#')[0].split('@')[0]
        if 'prefers-reduced-motion' in css:
            reduced_motion[file] += css.count('prefers-reduced-motion')
        for sel, media, prop, val, imp in declarations(css, origin):
            if prop == '__keyframes__':
                keyframes[sel.split(' ', 1)[1]].append(file)
                continue
            per_file_decls[file] += 1
            if imp:
                important[file] += 1
            for bp in MEDIA_W.findall(media):
                breakpoints[f'{bp[0]}-{bp[1]}'][file] += 1
            selector_files[sel].add(file)
            if '@attr' not in origin:
                file_classes[file] |= classes_in(sel)
            low = val.lower()
            for c in HEX.findall(val) + FUNC.findall(val):
                k = norm_colour(c)
                rec = colours[k]
                rec['n'] += 1
                rec['files'][file] += 1
                rec['props'][prop] += 1
                if not re.search(r'gradient|shadow|filter', prop + low):
                    rec['gradient_or_shadow_only'] = False
            if prop.startswith('--'):
                custom_defs[prop].append({'file': file, 'scope': sel[:60], 'media': media, 'value': val[:80]})
            for u in re.findall(r'var\((--[\w-]+)', val):
                custom_uses[u] += 1
            if prop in ('font-family', 'font'):
                fam = re.search(r'((?:["\']?[A-Za-z][\w \-]*["\']?\s*,\s*)*["\']?[A-Za-z][\w \-]*["\']?\s*(?:,\s*(?:serif|sans-serif|monospace))?)\s*$', val)
                if prop == 'font-family':
                    families[val.replace('"', '').replace("'", '')] += 1
                elif fam:
                    families[fam.group(1).replace('"', '').replace("'", '').strip()] += 1
            if prop == 'font-size':
                sizes[val] += 1
            if prop == 'font':
                m = re.match(r'\s*(?:(italic|normal)\s+)?(\d{3}|bold|normal)?\s*([^/\s]+)(?:/([^\s]+))?', val)
                if m:
                    if m.group(2):
                        weights[m.group(2)] += 1
                    sizes[m.group(3)] += 1
                    if m.group(4):
                        lheights[m.group(4)] += 1
            if prop == 'font-weight':
                weights[val] += 1
            if prop == 'line-height':
                lheights[val] += 1
            if prop == 'letter-spacing':
                tracking[val] += 1
            if re.match(r'(padding|margin)(-|$)|inset', prop) or prop in ('padding-inline', 'padding-block', 'margin-inline', 'margin-block'):
                for v in LEN.findall(val):
                    spacing[v] += 1
            if prop in ('gap', 'row-gap', 'column-gap'):
                for v in LEN.findall(val):
                    gaps[v] += 1
            if 'radius' in prop:
                radii[val] += 1
            if re.match(r'border(-(top|right|bottom|left|block|inline))?(-width)?$', prop) or prop.startswith('outline'):
                w = re.search(r'\d*\.?\d+px', val)
                if w:
                    borders[w.group(0)] += 1
            if 'shadow' in prop and val != 'none':
                shadows[val[:70]] += 1
            if prop == 'z-index':
                zindex[val] += 1
            if prop.startswith('transition') or prop.startswith('animation'):
                for n, unit in TIME.findall(val):
                    ms = float(n) * (1 if unit == 'ms' else 1000)
                    durations[f'{ms:g}ms'] += 1
                for e in EASE.findall(val):
                    easings[e.replace(' ', '')] += 1

    # Selectors whose classes appear in no markup or script.
    dead = {}
    for file, classes in file_classes.items():
        unused = sorted(c for c in classes if not re.search(r'(?<![\w-])' + re.escape(c) + r'(?![\w-])', markup + script))
        if classes:
            dead[file] = {'classes': len(classes), 'unmatched': len(unused), 'examples': unused[:12]}

    multi = {s: sorted(f) for s, f in selector_files.items() if len(f) > 2 and s.startswith(('.', '#', 'h', 'body', ':root'))}

    data = {
        'sources': {'stylesheets': len(css_files), 'inline_style_blocks': sum(1 for k in sources if '#style' in k),
                    'style_attributes': attr_styles, 'declarations_per_file': per_file_decls.most_common()},
        'load_order': load_order,
        'colours': {k: {'n': v['n'], 'files': dict(v['files']), 'props': dict(v['props']), 'gradient_or_shadow_only': v['gradient_or_shadow_only']}
                    for k, v in sorted(colours.items(), key=lambda x: -x[1]['n'])},
        'custom_properties': {'definitions': custom_defs, 'uses': dict(custom_uses.most_common())},
        'typography': {'families': families.most_common(), 'sizes': sizes.most_common(), 'weights': weights.most_common(),
                       'line_heights': lheights.most_common(), 'letter_spacing': tracking.most_common()},
        'spacing': {'padding_margin': spacing.most_common(), 'gap': gaps.most_common()},
        'geometry': {'radius': radii.most_common(), 'border_widths': borders.most_common(), 'shadows': shadows.most_common(), 'z_index': zindex.most_common()},
        'motion': {'durations': durations.most_common(), 'easings': easings.most_common(), 'keyframes': keyframes,
                   'reduced_motion_blocks': dict(reduced_motion)},
        'breakpoints': {k: dict(v) for k, v in sorted(breakpoints.items(), key=lambda x: (x[0][:3], float(x[0][4:])))},
        'important': important.most_common(),
        'unmatched_selectors': dict(sorted(dead.items(), key=lambda x: -x[1]['unmatched'])),
        'selectors_defined_in_3plus_sources': multi,
    }
    out_path.write_text(json.dumps(data, indent=1, default=list))
    print(f'{len(sources)} style sources, {len(colours)} colours, {len(custom_defs)} custom properties -> {out_path}')


if __name__ == '__main__':
    main()
