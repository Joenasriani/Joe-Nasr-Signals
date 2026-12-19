"""Check deployable routes, local dependencies and canonical discovery metadata."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
from urllib.parse import unquote, urljoin, urlsplit
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://joenasr.me'
ALIASES = {'joenasr.me', 'www.joenasr.me', 'joe-nasr-signals.vercel.app'}
INDEXABLE = {'/', '/training-workshops-lectures/', '/publications/', '/certifications/',
             '/interactive-projects/', '/video-campaigns/', '/music/', '/tools-technologies/', '/faq/', '/animation-cgi/'}
PREVIEW_ONLY = set()  # Preview indexing protection belongs to the deployment host.

class Page(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=True)
        self.links, self.ids, self.canonicals, self.meta = [], set(), [], {}
        self.feed(text)
    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get('id'):
            assert attrs['id'] not in self.ids, 'Duplicate HTML id: ' + attrs['id']
            self.ids.add(attrs['id'])
        for key in ('href', 'src', 'poster'):
            if attrs.get(key): self.links.append(attrs[key])
        if tag == 'link' and attrs.get('rel') == 'canonical': self.canonicals.append(attrs['href'])
        if tag == 'meta': self.meta[attrs.get('name', attrs.get('property'))] = attrs.get('content', '')

def public_files(root):
    excluded = {'.git', '.github', 'scripts', 'tests', 'docs', '__pycache__', 'node_modules'}
    return [p for p in root.rglob('*') if p.is_file() and not excluded.intersection(p.relative_to(root).parts)
            and not p.name.startswith('.') and not p.name.endswith('.pyc')]

def validate(root=ROOT):
    config = json.loads((root / 'vercel.json').read_text())
    redirects = {r['source']: r for r in config['redirects'] if not r.get('has')}
    files = public_files(root)
    pages = {p: Page(p.read_text()) for p in files if p.suffix == '.html' and p.name != 'google619265f6b5bb74b5.html'}
    routes = {'/' + str(p.relative_to(root)).removesuffix('index.html') for p in pages if p.name == 'index.html'}
    seen = set()
    def check(url, source, fragment=True):
        if url.startswith(('mailto:', 'tel:', 'data:', 'javascript:')): return
        base = ORIGIN + '/' + str(source.relative_to(root)).removesuffix('index.html')
        absolute = urlsplit(urljoin(base, url))
        if absolute.hostname not in ALIASES: return
        path = unquote(absolute.path) or '/'
        if path in redirects: return  # Historic fragments retain their redirected route.
        target = root / path.lstrip('/')
        if target.is_dir(): target /= 'index.html'
        assert target in files, f'Missing deployed target: {path} in {source.relative_to(root)}'
        if fragment and absolute.fragment and target in pages:
            assert unquote(absolute.fragment) in pages[target].ids, f'Missing fragment: {url} in {source.relative_to(root)}'
        seen.add(path)
    for path, page in pages.items():
        text = path.read_text()
        route = '/' + str(path.relative_to(root)).removesuffix('index.html')
        if route in PREVIEW_ONLY:
            robots_directives = {part.strip().lower() for part in page.meta.get('robots', '').split(',')}
            assert {'noindex', 'nofollow'} <= robots_directives, 'Preview route requires noindex,nofollow: ' + route
            assert not page.canonicals, 'Preview route must not claim a public canonical: ' + route
        else:
            assert page.canonicals == [ORIGIN + route], 'Canonical mismatch: ' + route
        assert re.search(r'<title>[^<]+</title>', text), 'Missing title: ' + route
        assert page.meta.get('description'), 'Missing description: ' + route
        assert 'vercel.live/_next-live/feedback' not in text, 'Copied preview tooling: ' + route
        assert 'https://www.joenasr.me/' not in text, 'Old canonical host: ' + route
        if route in INDEXABLE:
            assert 'noindex' not in page.meta.get('robots', ''), 'Canonical route noindex: ' + route
            assert page.meta.get('og:url') == ORIGIN + route, 'OG URL mismatch: ' + route
            assert page.meta.get('og:title') and page.meta.get('og:description') and page.meta.get('og:image'), 'Missing sharing metadata: ' + route
        else:
            assert 'noindex' in page.meta.get('robots', ''), 'Utility route unexpectedly indexable: ' + route
        for url in page.links: check(url, path)
        for block in re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', text, re.S):
            schema = json.loads(block)
            nodes = schema.get('@graph', [schema])
            for node in nodes:
                if node.get('@type') == 'ProfilePage' and 'dateModified' in node:
                    assert re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:Z|[+-]\d{2}:\d{2})', node['dateModified']), 'ProfilePage dateModified requires a recorded datetime'
    animation = (root / 'animation-cgi/index.html').read_text()
    animation_schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', animation, re.S).group(1))
    from bs4 import BeautifulSoup
    tiles = BeautifulSoup(animation, 'html.parser').select('[data-anim-tile]')
    listing = animation_schema['mainEntity']
    assert listing['numberOfItems'] == len(tiles) == len(listing['itemListElement']), 'Animation schema count mismatch'
    for position, (tile, entry) in enumerate(zip(tiles, listing['itemListElement']), 1):
        assert (entry['position'], entry['name'], entry['url']) == (position, tile['data-anim-title'], tile['href']), 'Animation schema record mismatch'
    assert animation_schema['about']['@id'] == ORIGIN + '/#joe-nasr'
    def values(value):
        if isinstance(value, dict):
            for v in value.values(): yield from values(v)
        elif isinstance(value, list):
            for v in value: yield from values(v)
        elif isinstance(value, str): yield value
    for path in files:
        if path.suffix == '.json' and path.name != 'vercel.json':
            for value in values(json.loads(path.read_text())):
                if value.startswith('https://') and not re.search(r'\s', value) and urlsplit(value).hostname in ALIASES: check(value, path, fragment=False)
        if path.suffix in {'.js', '.css'}:
            for url in re.findall(r'''(?:fetch\(|url\()\s*['"]([^'"]+)['"]''', path.read_text()): check(url, path)
    sitemap = ET.fromstring((root / 'sitemap.xml').read_text())
    locations = [x.text for x in sitemap.iter() if x.tag.endswith('}loc')]
    assert len(locations) == len(set(locations)) == len(INDEXABLE)
    assert set(locations) == {ORIGIN + p for p in INDEXABLE}
    assert INDEXABLE <= routes
    robots = (root / 'robots.txt').read_text()
    assert 'Sitemap: ' + ORIGIN + '/sitemap.xml' in robots and 'User-agent: OAI-SearchBot\nAllow: /' in robots
    ignore = (root / '.vercelignore').read_text().splitlines()
    assert {'docs', 'scripts', 'tests', '.github'} <= set(ignore), 'Maintenance files deployed'
    for host in ALIASES - {'joenasr.me'}:
        assert any(r.get('has') == [{'type': 'host', 'value': host}] and r['destination'] == ORIGIN + '/:path*' and r.get('permanent') for r in config['redirects'])
    print(f'Site integrity passed: {len(pages)} public pages, {len(locations)} canonical routes, {len(seen)} internal targets; metadata, JSON-LD, local links and deployment boundaries valid.')

if __name__ == '__main__': validate()
