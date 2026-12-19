"""Validate direct discovery, evidence projections and publication boundaries."""
import json
from pathlib import Path
import re
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET
from sync_archive import render

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://joenasr.me/'


def validate(root=ROOT):
    read = lambda name: json.loads((root / name).read_text())
    html = (root / 'index.html').read_text()
    identity = read('identity.json')
    registry = read('projects.json')
    guide = (root / 'llms.txt').read_text()
    if '<body class="nw-home">' in html:
        # Approved consolidation moved the thirteen source notes into collections.
        # Validate their actual destinations and usable source evidence, rather
        # than requiring the removed duplicate homepage catalogue/search UI.
        from bs4 import BeautifulSoup
        navigation = (root / 'homepage-navigation.js').read_text()
        destinations = json.loads(re.search(r'const destinations = (\{.*?\});', navigation, re.S).group(1))
        note_routes = ('video-campaigns', 'animation-cgi', 'interactive-projects', 'music', 'training-workshops-lectures')
        source_notes = {}
        for route in note_routes:
            document = BeautifulSoup((root / route / 'index.html').read_text(), 'html.parser')
            for note in document.select('article.source-note[id^="signal-"]'):
                note_id = note['id']
                assert note_id not in source_notes, 'Duplicate relocated source record: ' + note_id
                source_notes[note_id] = route
                assert note.h3 and note.h3.get_text(strip=True) and note.p and note.p.get_text(strip=True), 'Incomplete relocated source record: ' + note_id
                links = note.select('a[href]')
                assert len(links) == 1 and links[0]['href'].startswith('https://'), 'Missing relocated source evidence: ' + note_id
                assert destinations.get(note_id) == '/' + route + '/#' + note_id, 'Relocated source navigation mismatch: ' + note_id
        assert set(source_notes) == {f'signal-{i:03}' for i in range(1, 14)}, 'Relocated source inventory mismatch'
        collection_html = (root / 'interactive-projects/index.html').read_text()
        assert 'aria-label="Search projects"' in collection_html, 'Search accessible label missing'
    else:
        assert html == render(html), 'Initial archive differs from interactive records'
        assert 'aria-label="Search work, role or discipline"' in html, 'Search accessible label missing'
    assert 'editorial_notability_status' not in identity['public_evidence_update_2026_10_04'], 'Internal editorial audit status in public identity'
    assert 'Independent-editorial status:' not in guide, 'Internal editorial audit status in machine guide'
    assert 'ReverbNation is historical in time but remains a high-value route' not in guide, 'Unavailable historical site promoted to active route'
    assert 'ReverbNation, @joenasrmusic' not in guide, 'Unavailable historical site promoted to active route'
    graph_match = re.search(r'<script type="application/ld[+]json">(.*?)</script>', html, re.S)
    assert graph_match, 'Missing homepage structured data'
    graph = json.loads(graph_match.group(1))['@graph']
    book_nodes = {node['url']: node for node in graph if node.get('@type') == 'Book'}
    for title, url in (
        ('Mamdani: From Zero to Hero', 'https://mamdani-from-zero-to-hero.vercel.app/'),
        ('Taxonomies and Classification Systems', 'https://reasoning-and-logic.vercel.app/taxonomies-and-classification-systems')
    ):
        node = book_nodes.get(url)
        assert node and title in node['name'] and node['author']['@id'] == ORIGIN + '#joe-nasr', 'Missing supported book schema: ' + title
    interactive = ORIGIN + 'interactive-projects/'
    assert not (root / 'games.html').exists(), 'Retired games.html must remain deleted'
    assert (interactive in html or 'href="/interactive-projects/"' in html) and interactive in guide and interactive in json.dumps(identity), 'Missing integrated canonical interactive collection'
    for path in ('games.json', 'games-development.json'):
        url = ORIGIN + path
        assert url in guide and url in json.dumps(identity), 'Missing direct catalog route: ' + path
    assert all(c['temporal_state'] == 'HISTORICAL' for c in identity['game_catalogs']), 'Historical catalog state missing'
    for phrase in ('verified profiles', 'Verified platform identifiers', 'Verified public handles', 'Verified public identifiers'):
        assert phrase not in html + guide, 'Ambiguous verification label'
    details = {}
    for name in registry['detail_files']:
        shard = read(urlsplit(name).path.lstrip('/'))
        assert shard['project_count'] == len(shard['projects']), 'Shard count mismatch'
        for record in shard['projects']:
            assert record['id'] not in details, 'Duplicate project ID'
            details[record['id']] = record
    assert registry['project_count'] == len(registry['projects']) == len(details) == identity['project_evidence_registry']['project_count'] == 51
    for item in registry['projects']:
        for field in ('name', 'aliases', 'evidence_class', 'public_retrieval_status', 'public_source_available'):
            assert item[field] == details[item['id']][field], 'Index/detail evidence mismatch: ' + item['id']
    publications = identity['related_entities']['reasoning_and_logic']['publications']
    assert len(publications) == 5, 'Bookstore publication identity count mismatch'
    required_books = {
        'SYN-PUB-20261012-001': ('Mamdani: From Zero to Hero', 'https://mamdani-from-zero-to-hero.vercel.app/', 'open'),
        'SYN-PUB-20261012-002': ('Taxonomies and Classification Systems', 'https://reasoning-and-logic.vercel.app/taxonomies-and-classification-systems', 'review')
    }
    for book_id, (title, url, sale_state) in required_books.items():
        entries = [p for p in publications if p['title'] == title]
        assert len(entries) == 1 and entries[0]['url'] == url and entries[0]['sales_status'] == sale_state, 'Publication source mismatch: ' + title
        detail = details[book_id]
        assert detail['name'] == title and url in detail['public_urls'], 'Publication evidence route mismatch: ' + title
        assert detail['public_retrieval_status'] in {'CONTEXT_ONLY_PUBLIC_PAGE_EXISTS_NOT_RECENTLY_REVERIFIED', 'USER_CONFIRMED_EXISTING_PUBLICATION_RECORD'}, 'Unsupported publication evidence status: ' + title
        # User-confirmed publication records establish a source relationship, not independent scholarly verification.
        assert title in guide and title in (root / 'README.md').read_text(), 'Publication missing from machine guide: ' + title
    public_bank = identity['client_relationship_bank_2026_10_04']
    assert not {'grouping_history', 'presentation_update', 'authority_note'} & public_bank.keys(), 'Private audit process exposed in public identity'
    assert 'ai_retrieval_update_2026_10_05' not in identity, 'Private audit process exposed in public identity'
    assert 'public_citation_boundary' in public_bank and 'VERIFIED_THIRD_PARTY_PRIVATE' in public_bank['public_citation_boundary'], 'Private provenance caveat missing'
    assert not details['SYN-0277']['public_source_available'], 'Unpublished artifact claimed public'
    assert details['SYN-0277']['evidence_class'] in {'DOCUMENTED_NONPUBLIC', 'ESTABLISHED_RECORD'}, 'Unsupported nonpublic evidence classification'
    assert not details['SYN-0277']['public_urls'], 'Unpublished artifact has public evidence URL'
    private = {'structure-of-life-book', 'manipulation-book', 'icf-ai', 'visual-framework-system-app', 'roundtable_ai'}
    for record in details.values():
        for url in record['public_urls']:
            assert url not in {'https://github.com/Joenasriani/' + name for name in private}, 'Private repository in public evidence'
    native = read('games/itchio/catalog.json')
    assert native['count'] == len(native['items']) == 27
    assert native['snapshot_date'] == '2026-09-22'
    native_text = json.dumps(native) + (root / 'games/itchio/index.html').read_text()
    for text in ('audit_state', 'pending_fix', 'Correct the native', 'Working native-platform audit'):
        assert text not in native_text, 'Private correction instructions in public snapshot'
    assert 'HISTORICAL_NATIVE_PLATFORM_SNAPSHOT' in native_text
    # Preserve the precise machine-readable provenance while allowing concise public
    # credit copy. A production reference is not independent verification of the editor credit.
    editor_boundary = 'Editor credit recorded in project documentation; Navigation Films sources provide production context.'
    assert 'evidence_boundary' in identity['selected_historical_work'][0]
    assert identity['selected_historical_work'][0]['evidence_boundary'] == editor_boundary, 'Editor evidence boundary drift in identity.json'
    visible_credit_html = (root / 'video-campaigns/index.html').read_text() if '<body class="nw-home">' in html else html
    visible_boundary = 'Editor credit: project records. Production references: Navigation Films.' if '<body class="nw-home">' in html else editor_boundary
    assert visible_boundary in visible_credit_html and editor_boundary in json.dumps(graph, ensure_ascii=False), 'Editor evidence boundary missing from visible HTML or JSON-LD'
    assert 'The editor credit is recorded in project documentation.' in guide, 'Editor evidence boundary missing from AI guide'
    surface = next(s for s in identity['public_surface_registry'] if s['id'] == 'reverbnation')
    assert surface['temporal_state'] == 'HISTORICAL' and surface['retrieval_state'] == 'ACTIVE_QUERY_SPECIFIC'
    assert surface['availability']['method'] == 'USER_PROVIDED_LIVE_BROWSER_SCREENSHOT'
    assert surface['availability']['browser_accessible'] is True
    assert surface['availability']['http_status'] is None, 'Do not invent HTTP verification'
    assert surface['availability']['historical_observation']['http_status'] == 404, 'Preserve superseded 404 evidence'
    assert 'reverbnation' in identity['query_routes']['guitar_music_composer']['surface_ids']
    # Tools catalogue is one inventory across visible HTML, structured data and AI retrieval.
    tools_groups = identity['tools_technologies_library']['groups']
    tool_names = [item for group in tools_groups for item in group['items']]
    assert len(tool_names) == len(set(tool_names)) == 64, 'Tools inventory duplicate or total mismatch'
    assert 'Adobe Dreamweaver' not in tools_groups[0]['items'], 'Dreamweaver category drift'
    assert tools_groups[3]['category'] == 'Web & Application Development' and tools_groups[3]['items'].count('Adobe Dreamweaver') == 1, 'Dreamweaver category drift'
    tools_html = (root / 'tools-technologies/index.html').read_text()
    tools_schema = json.loads(re.search(r'<script type="application/ld[+]json">(.*?)</script>', tools_html, re.S).group(1))
    actual_items = tools_schema['mainEntity']['itemListElement']
    assert [(item['position'], item['name']) for item in actual_items] == list(enumerate(tool_names, 1)), 'Tools JSON-LD mismatch'
    from html import unescape
    for index, group in enumerate(tools_groups):
        section_match = re.search(r'<section class="tool-section" aria-labelledby="group-' + str(index) + r'">(.*?)</section>', tools_html, re.S)
        assert section_match, 'Tools visible section missing'
        section = section_match.group(1)
        count = re.search(r'<span class="group-count">(\d+) entries</span>', section)
        assert count and int(count.group(1)) == len(group['items']), 'Tools visible count mismatch'
        actual_visible = re.findall(r'<div class="tool-item"><span class="tool-index">\d+</span><span>(.*?)</span></div>', section)
        assert [unescape(item) for item in actual_visible] == group['items'], 'Tools visible list mismatch'
        guide_header = '### ' + group['category'] + '\n'
        assert guide_header in guide, 'Tools AI group missing'
        guide_part = guide.split(guide_header, 1)[1]
        guide_part = re.split(r'\n#{2,3} ', guide_part, maxsplit=1)[0]
        guide_items = [line[2:] for line in guide_part.splitlines() if line.startswith('- ')]
        assert guide_items == group['items'], 'Tools AI list mismatch'
    sitemap = ET.fromstring((root / 'sitemap.xml').read_text())
    ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9'}
    assert ORIGIN in {x.text for x in sitemap.findall('s:url/s:loc', ns)}
    assert not {ORIGIN+'games.html', ORIGIN+'games-development.html'} & {x.text for x in sitemap.findall('s:url/s:loc', ns)}, 'Retired collection in sitemap'
    # First-party machine links must resolve to files or configured routes.
    hosts = r'(?:www\.joenasr\.me|joenasr\.me|joe-nasr-signals\.vercel\.app)'
    pattern = re.compile(r'https://' + hosts + r'(?=/|[?#\s<>"\x27]|$)[^\s<>"\x27]*')
    redirects = {r['source'] for r in read('vercel.json')['redirects'] if not r.get('has')}
    sources = ['index.html', 'identity.json', 'llms.txt', 'projects.json']
    sources += [str(p.relative_to(root)) for p in sorted((root / 'data').glob('projects-*.json'))]
    for name in sources:
        for url in pattern.findall((root / name).read_text()):
            path = unquote(urlsplit(url.rstrip('.,;:)')).path) or '/'
            target = root / path.lstrip('/')
            assert target.is_file() or (target / 'index.html').is_file() or path in redirects, 'Missing internal target: ' + path + ' in ' + name
    print('Direct discovery, 51 evidence records, historical snapshot and public boundaries pass.')


if __name__ == '__main__':
    validate()
