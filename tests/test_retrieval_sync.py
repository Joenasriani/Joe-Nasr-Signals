"""Cross-check the published collection inventory against retrieval projections."""
import json
from pathlib import Path
import re
import unittest
import xml.etree.ElementTree as ET


ROOT = Path(__file__).resolve().parents[1]


def read_data(path):
    return json.loads((ROOT / path).read_text())


def read_schema(path):
    text = (ROOT / path).read_text()
    match = re.search(r'<script type="application/ld\+json">(.*?)</script>', text, re.S)
    return json.loads(match.group(1))


class RetrievalSyncTests(unittest.TestCase):
    def test_publication_identity_projection(self):
        schema = read_schema('publications/index.html')['mainEntity']
        items = [entry['item'] for entry in schema['itemListElement']]
        ref = read_data('identity.json')['research_publication_references']
        self.assertEqual(ref['publications_page_visible_entries'], len(items))
        dois = {item['identifier'] for item in items if 'identifier' in item}
        self.assertEqual({entry['doi'] for entry in ref['doi_catalogue']}, dois)
        self.assertEqual(ref['zenodo_doi_publications'], len(dois))
        non_doi = {item['name']: item for item in items if 'identifier' not in item}
        projected = ref['non_doi_books'] + ref['non_doi_research_publications']
        self.assertEqual(ref['non_doi_publication_count'], len(non_doi))
        self.assertEqual(len(projected), len(non_doi))
        for item in projected:
            self.assertEqual(item['type'], non_doi[item['title']]['@type'])
            self.assertIsNone(item['doi'])
            self.assertEqual(item.get('url', item.get('google_play_books')), non_doi[item['title']]['url'])
        self.assertEqual(ref['publication_page_display_order'], [item['name'] for item in items])

    def test_generative_music_systems_preview(self):
        preview = 'https://books.google.com/books/about?id=sAZCEgAAQBAJ'
        edition = 'https://generative-music-systems.vercel.app/'
        archive = (ROOT / 'publications/index.html').read_text()
        card = re.search(r'<article class="pub"[^>]*id="publication-generative-music-systems"[^>]*>.*?</article>', archive, re.S).group()
        actions = re.search(r'<div class="actions">(.*?)</div>', card, re.S).group(1)
        self.assertEqual(re.findall(r'<a href="([^"]+)" target="_blank" rel="noopener noreferrer" class="oj-btn (oj-btn--[^"]+)">', actions),
                         [(preview, 'oj-btn--primary'), (edition, 'oj-btn--secondary')])
        self.assertEqual(actions.count('GOOGLE BOOKS ↗'), 1)
        self.assertEqual(actions.count('VIEW EDITION ↗'), 1)
        items = read_schema('publications/index.html')['mainEntity']['itemListElement']
        item = next(entry['item'] for entry in items if entry['item']['name'] == 'Generative Music Systems')
        self.assertEqual(item['@type'], 'Report')
        self.assertEqual(item['url'], edition)
        self.assertEqual(item['subjectOf']['url'], preview)
        self.assertNotIn('identifier', item)
        fields = next(entry for entry in read_data('identity.json')['research_publication_references']['non_doi_research_publications'] if entry['title'] == 'Generative Music Systems')
        self.assertEqual(fields['google_books'], preview)
        self.assertEqual(fields['google_books_volume_id'], 'sAZCEgAAQBAJ')
        self.assertEqual(fields['pages_as_displayed'], 41)
        self.assertIsNone(fields['doi'])
        self.assertIn(preview, (ROOT / 'llms.txt').read_text())

    def test_google_books_primary_actions(self):
        archive = (ROOT / 'publications/index.html').read_text()
        homepage = (ROOT / 'index.html').read_text()
        google_url = r'https://(?:books\.google\.com/books/|play\.google\.com/store/books/)'
        for html, pattern, action, primary, secondary in [
            (archive, r'<article class="pub"[^>]*>.*?</article>', 'actions', 'oj-btn--primary', 'oj-btn--secondary'),
            (homepage, r'<article class="nw-publication-detail"[^>]*>.*?</article>', 'nw-pub-actions', 'nw-pub-action-primary', 'nw-pub-action-secondary'),
        ]:
            found = 0
            for card in re.findall(pattern, html, re.S):
                actions = re.search(r'<div class="' + action + r'">(.*?)</div>', card, re.S).group(1)
                links = re.findall(r'<a\b[^>]*>', actions)
                if not any(re.search(google_url, link) for link in links):
                    continue
                found += 1
                self.assertRegex(links[0], google_url)
                self.assertIn(primary, links[0])
                self.assertEqual(sum(bool(re.search(google_url, link)) for link in links), 1)
                for other in links[1:]:
                    self.assertIn(secondary, other)
            self.assertEqual(found, 5)

    def test_homepage_publication_shelf(self):
        homepage = (ROOT / 'index.html').read_text()
        archive = (ROOT / 'publications/index.html').read_text()
        refs = read_data('identity.json')['research_publication_references']
        shelf = re.search(r'<ul class="nw-pub-books".*?</ul>', homepage, re.S).group()
        openers = re.findall(r'data-publication-open="([^"]+)"', shelf)
        details = re.findall(r'data-publication-detail="([^"]+)"', homepage)
        covers = re.findall(r'<img src="([^"]+)"', shelf)
        archive_covers = [
            re.search(r'<img src="([^"]+)"', card).group(1)
            for card in re.findall(r'<article class="pub"[^>]*>.*?</article>', archive, re.S)
        ]
        self.assertEqual(openers, details)
        self.assertEqual(len(openers), len(set(openers)))
        self.assertEqual(covers, archive_covers)
        self.assertEqual(len(openers), refs['publications_page_visible_entries'])
        self.assertEqual(len(openers), refs['homepage_publication_shelf']['visible_entries'])

    def test_interactive_projection(self):
        catalogue = read_data('interactive-projects/projects.json')
        schema = read_schema('interactive-projects/index.html')['mainEntity']
        records = catalogue['projects']
        visible = {item['title'] for item in records if item.get('visible_in_collection', True)}
        public = {entry.get('name', entry.get('item', {}).get('name')) for entry in schema['itemListElement']}
        self.assertTrue(visible <= public)
        self.assertTrue(public <= {item['title'] for item in records})
        self.assertEqual(catalogue['visible_count'], len(visible))
        self.assertEqual(catalogue['development_archive_count'], len(public - visible))
        self.assertEqual(catalogue['public_page_item_count'], len(public))
        self.assertEqual(schema['numberOfItems'], len(public))
        self.assertEqual(catalogue['count'], len(records))
        projection = read_data('identity.json')['interactive_research_classification_2026_11_02']
        self.assertEqual(projection['interactive_visible_entries'], len(visible))
        self.assertEqual(projection['development_archive_entries'], len(public - visible))
        self.assertEqual(projection['interactive_public_page_schema_items'], len(public))
        self.assertEqual(projection['interactive_catalog_records'], len(records))

    def test_media_inventory_and_music_scope(self):
        libraries = {i['name']: i for i in read_data('identity.json')['external_libraries']['libraries']}
        campaign = read_data('video-campaigns/videos.json')
        animation = read_data('animation-cgi/catalog.json')
        music = read_data('music/videos.json')
        campaign_ids = campaign['campaignArchiveIds']
        animation_ids = [x['id'] for x in animation['items']]
        music_ids = music['pageVideoIds']
        self.assertEqual(len(campaign_ids + animation_ids + music_ids), len(set(campaign_ids + animation_ids + music_ids)))
        self.assertEqual(libraries['Campaigns & Video Productions']['viewer_entry_count'], len(campaign_ids))
        self.assertEqual(libraries['Animation & CGI']['displayed_video_count'], len(animation_ids))
        self.assertEqual(libraries['Music & Performance']['page_video_count'], len(music_ids))
        self.assertEqual(libraries['Music & Performance']['searchable_list_count'], len(music['listedVideoIds']))
        self.assertEqual(libraries['Music & Performance']['source_record_count'], len(music['videos']))
        for path, count in [('video-campaigns/index.html', len(campaign_ids)), ('animation-cgi/index.html', len(animation_ids)), ('music/index.html', len(music_ids))]:
            self.assertEqual(read_schema(path)['mainEntity']['numberOfItems'], count)
        hobby = libraries['Music & Performance']['description'].casefold()
        self.assertIn(hobby.rstrip('.'), read_schema('music/index.html')['description'].casefold())
        self.assertIn(hobby.rstrip('.'), (ROOT / 'llms.txt').read_text().casefold())

    def test_music_artist_strip(self):
        music = (ROOT / 'music/index.html').read_text()
        strip = re.search(r'<nav class="music-streaming"[^>]*>(.*?)</nav>', music, re.S)
        self.assertIsNotNone(strip)
        self.assertEqual(music.count('<nav class="music-streaming"'), 1)
        self.assertNotIn('aria-labelledby="streaming-heading"', music)
        urls = re.findall(r'href="([^"]+)"', strip.group(1))
        self.assertEqual(urls, read_schema('music/index.html')['about']['sameAs'])
        self.assertEqual(len(urls), 6)
        self.assertEqual(music.count('href="https://www.reverbnation.com/joenasr"'), 1)
        self.assertEqual(urls[1], 'https://www.reverbnation.com/joenasr')
        self.assertEqual(urls[2], 'https://play.anghami.com/artist/12198154')
        self.assertEqual(urls[0], 'https://soundcloud.com/joenasrmusic')
        self.assertNotIn('music-streaming-title', strip.group(1))
        self.assertEqual(len(re.findall(r'aria-label="Joe Nasr on [^"]+"', strip.group(1))), 6)
        identity = (ROOT / 'identity.json').read_text()
        for url in urls:
            for source in (identity, (ROOT / 'llms.txt').read_text(), (ROOT / 'README.md').read_text()):
                self.assertIn(url, source)
        for asset in re.findall(r'src="/(assets/music-platforms/[^"]+)"', strip.group(1)):
            self.assertTrue((ROOT / asset).is_file(), asset)
        self.assertLess(music.index('class="music-wall-shell"'), strip.start())
        self.assertLess(music.index('class="nw-featured"'), strip.start())
        popup = (ROOT / 'music/popup-mode.js').read_text()
        self.assertIn('gallery.after(streaming)', popup)
        self.assertNotIn('id="music-popup-intro"', music)
        self.assertNotIn('OneJoeCollectionStrip', popup)
        self.assertIn('playWallVideo(id,preview)', popup)
        self.assertIn('playWallVideo(id,button)', popup)
        self.assertEqual(popup.count("document.createElement('iframe')"), 1)

    def test_canonical_documentation_directory(self):
        sitemap = ET.parse(ROOT / 'sitemap.xml').findall('./{*}url/{*}loc')
        routes = {entry.text for entry in sitemap}
        for name in ('README.md', 'AI_HANDOFF_CURRENT.md'):
            doc = (ROOT / name).read_text()
            table_routes = set(re.findall(r'^\| [^|]+ \| (https://joenasr\.me/[^| ]*) \|', doc, re.M))
            self.assertEqual(table_routes, routes, name)
            for stale in ('Prepared on newwebsite only; not merged to main.', 'PR #105 (newwebsite → main) stays a draft', 'The prepared newwebsite release contains'):
                self.assertNotIn(stale, doc, name)
        guide = (ROOT / 'llms.txt').read_text()
        for route in routes:
            self.assertIn(route, guide)
        self.assertNotIn('The visible Areas of Practice section', guide)
        self.assertNotIn('These are the current human-facing selected-evidence labels', guide)

    def test_modified_dates_match_sitemap(self):
        sitemap = {entry.find('{*}loc').text: entry.find('{*}lastmod').text
                   for entry in ET.parse(ROOT / 'sitemap.xml').findall('./{*}url')}
        for path in ('publications/index.html', 'interactive-projects/index.html'):
            schema = read_schema(path)
            self.assertEqual(schema['dateModified'], sitemap[schema['url']], path)


if __name__ == '__main__':
    unittest.main()
