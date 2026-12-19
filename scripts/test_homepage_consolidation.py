"""Regression checks for the 2026-12-15 content move; requires BeautifulSoup4."""
import re
import json
import subprocess
import unittest
from pathlib import Path
from collections import Counter
from bs4 import BeautifulSoup
ROOT = Path(__file__).resolve().parents[1]
BASE = '2fb16325f630729d224c73ab129ed8e6e745fb09'
ROUTES = ['video-campaigns','animation-cgi','interactive-projects','music','publications','training-workshops-lectures']
def parse(text): return BeautifulSoup(text, 'html.parser')
def normalized(text): return re.sub(r'\s+', ' ', text).strip().lower().replace('&','and')
# Brand names Joe corrected on 18 Dec 2026: B.Game and Earn.Games, the same everywhere.
def renamed(text): return text.replace('b.games','b.game').replace('daoversal multiverse','daoversal metaverse')  # one Daoversal name (Joe, 19 Dec 2026)
class Consolidation(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.old = parse(subprocess.check_output(['git','show',BASE+':index.html'],cwd=ROOT).decode())
  cls.home = parse((ROOT/'index.html').read_text())
  cls.docs = [cls.home]+[parse((ROOT/r/'index.html').read_text()) for r in ROUTES]
  cls.text = normalized(' '.join(d.get_text(' ',strip=True) for d in cls.docs))
 def test_unique_facts_preserved(self):
  for selector in ['#practice article p','#archive .record-description','#work-credits article p','#client-bank li']:
   for el in self.old.select(selector):
    self.assertIn(renamed(normalized(el.get_text(' ',strip=True))),self.text)
  for i,el in enumerate(self.old.select('#questions .faq-answer')):
   text=el.get_text(' ',strip=True)
   pieces=text.split('Formal education includes ') if i==3 else [text]
   for piece in pieces:self.assertIn(normalized(piece),self.text)
 def test_source_links_preserved(self):
  old={a['href'] for a in self.old.select('main a[href]') if not a['href'].startswith('#')}
  new={a['href'] for d in self.docs for a in d.select('a[href]')}
  # The Composer's Prompt shows only Google Play Books, like Manipulation (Joe, 18-19 Dec 2026); its DOI stays in the page data.
  retired={'https://doi.org/10.5281/zenodo.23689714'}
  self.assertFalse({u.rstrip('/') for u in old}-{u.rstrip('/') for u in new}-retired)
 def test_no_duplicate_ids(self):
  for doc in self.docs:
   ids=Counter(el['id'] for el in doc.select('[id]'))
   self.assertFalse([key for key,count in ids.items() if count>1])
 def test_homepage_hierarchy(self):
  for selector in ['.practice-section','.archive-section','.faq-section','.method-section','.signal-ticker-divider','.search-profile-section','.client-bank-group-training']:
   self.assertIsNone(self.home.select_one(selector),selector)
  sections=[el.get('id') for el in self.home.main.find_all('section',recursive=False)]
  self.assertEqual(sections[-3:],['music-featured','about','contact'])
  self.assertEqual(sections[sections.index('selected-work')+1],'client-bank')
 def test_protected_metadata(self):
  before=json.loads(self.old.select_one('script[type="application/ld+json"]').text)
  before['@graph']=[x for x in before['@graph'] if x.get('@type')!='FAQPage']
  self.assertEqual(before,json.loads(self.home.select_one('script[type="application/ld+json"]').text))
  # Video titles follow one Brand | Project | Work structure since 18 Dec 2026 (Joe); every other field must stay the same.
  # Title Case text fixes (Joe, 19 Dec 2026) touch title, description and alt only.
  untitled=lambda text:[{k:v for k,v in item.items() if k not in ('title','description','alt')} for item in json.loads(text)]
  for x in self.old.select('script[type="application/json"]'):
   now=self.home.find('script',id=x.get('id')).text
   if x.get('id') in ('nw-brand-playlist-data','nw-brand-archive-data','nw-project-data'):self.assertEqual(untitled(x.text),untitled(now))
   else:self.assertEqual(x.text,now)
  source=json.loads((ROOT/'video-campaigns/videos.json').read_text())
  shelf=json.loads(self.home.select_one('#nw-brand-archive-data').text)
  self.assertEqual({x['videoId'] for x in shelf},set(source['campaignArchiveIds']))
 def test_signal_map_removed(self):
  self.assertIsNone(self.home.select_one('#signal-map'))
  for doc in self.docs:self.assertIsNone(doc.select_one('a[href="/#signal-map"]'))
  for destination in ['about','selected-work','interactive-featured','music-featured','featured-publications','learning']:
   self.assertIsNotNone(self.home.select_one('#'+destination))
 def test_original_module_content(self):
  for id in ['selected-work','training','learning','interactive-featured','featured-publications','music-featured']:
   before=parse(str(self.old.select_one('#'+id)));after=parse(str(self.home.select_one('#'+id)))
   for doc in [before,after]:
    for span in doc.select('.nw-legacy-anchor'):span.decompose()
    for link in doc.select('[data-training-open]'):del link['data-training-open']
    labels={'Explore all campaigns & videos':'View all campaigns & videos','Explore all animation & CGI works':'View all animation & CGI works','Explore all interactive projects':'View all interactive projects','Explore the complete publication archive':'View all publications','Explore the full music collection':'Open music collection','View all organizations & photographs':'Open training gallery','Explore the collection':'Open credentials'}
    for text in list(doc.find_all(string=True)):
     value=str(text)
     for old,new in labels.items():value=value.replace(old,new)
     if value!=str(text):text.replace_with(value)
    for heading in doc.select('h2.art-title'):
     heading.string=heading.get_text()
     del heading['class']
    if id=='selected-work':
     for icon in doc.select('.nw-animation-label>svg'):icon.decompose()
     doc.select_one('.nw-animation-bottom>span').string='04 selected / 73 videos'
    if id=='signal-map':
     node=doc.select_one('.nw-node[aria-label=Credentials]')
     for el in node.select('image'):el.decompose()
     for el in node.select('text[y="202"]'):el.decompose()
    if id=='featured-publications':
     for added in doc.select('[data-library-added]'):added.decompose()
     for number in doc.select('.nw-pub-card-number'):number.decompose()
     books=doc.select_one('.nw-pub-books')
     if books:books['aria-label']='Four selected publications'
     footer=doc.select_one('.nw-pub-strip-footer>span')
     if footer:footer.string='Four selected works / Books + Research'
     stage_index=doc.select_one('.nw-pub-stage-index')
     if stage_index:stage_index.decompose()
    if id=='interactive-featured':
     for featured in doc.select('[data-experience-open=robowebsim], [data-experience-open=diorama]'):featured.find_parent('li').decompose()
     doc.select_one('.nw-experiences-heading>p').decompose()
     doc.select_one('#nw-experiences-title').string='Interactive work.'
     for key in ['ascension','spatial-tetris','brick-xr']:
      img=doc.select_one('[data-experience-open="'+key+'"] img')
      for attr in ['src','alt','width','height']:img.attrs.pop(attr,None)
   self.assertEqual(str(before),str(after),id)
if __name__=='__main__':unittest.main()
