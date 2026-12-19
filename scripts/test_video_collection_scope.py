"""Ensure source preservation and distinct, complete campaign/animation views."""
import json,unittest
from pathlib import Path
from bs4 import BeautifulSoup
ROOT=Path(__file__).resolve().parents[1]
class Collections(unittest.TestCase):
 def test_membership(self):
  source=json.loads((ROOT/'video-campaigns/videos.json').read_text())
  campaigns=set(source['campaignArchiveIds'])
  animation=json.loads((ROOT/'animation-cgi/catalog.json').read_text())
  animated={x['id'] for x in animation['items']}
  self.assertEqual(len(source['videos']),201)
  self.assertEqual(len(campaigns),79);self.assertEqual(len(animated),44)
  self.assertFalse(campaigns&animated)
  self.assertTrue({'ve9qRnIJEM4','9MpVWuh_A4c','srPc8aLN3zE'}<=campaigns)
  self.assertTrue({'mhVmc-3_lEc','FEZA6HcCqPM','I4TlqhBYJiU','NEK6PraNqpg'}<=animated)
  self.assertFalse({'U0YPG5fVHSs','_FD4iFGqSHY'}&animated)
  c=BeautifulSoup((ROOT/'video-campaigns/index.html').read_text(),'html.parser')
  self.assertEqual({a['href'].split('v=')[-1] for a in c.select('.video-card .video-links a')},campaigns)
  a=BeautifulSoup((ROOT/'animation-cgi/index.html').read_text(),'html.parser')
  self.assertEqual({x['data-anim-tile'] for x in a.select('[data-anim-tile]')},animated)
  self.assertEqual(animation['count'],len(animated))
if __name__=='__main__':unittest.main()
