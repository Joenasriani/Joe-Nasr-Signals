"""Verify visible training labels agree with the public identity and legacy projections.

This validator reads only local repository content. It does not publish,
rewrite, or expose private training evidence.
"""
import html
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
page = (ROOT / "index.html").read_text()
if '<body class="nw-home">' in page:
    from bs4 import BeautifulSoup
    document = BeautifulSoup(page, 'html.parser')
    organization_panel = document.select_one('#nw-training-organizations')
    assert organization_panel, 'Training organization panel missing'
    visible = []
    for row in organization_panel.select('.company-list li'):
        audience = row.select_one('.company-audience')
        assert audience, 'Training audience missing'
        name = ''.join(str(text) for text in row.find_all(string=True, recursive=False)).strip()
        visible.append((name, audience.get_text(strip=True)))
    assert document.select_one('#training'), 'Training return anchor missing'
    # The standalone page must retain the same audience relationships.
    standalone = BeautifulSoup((ROOT / 'training-workshops-lectures/index.html').read_text(), 'html.parser')
    standalone_rows = [( ''.join(str(t) for t in row.find_all(string=True, recursive=False)).strip(), row.select_one('.company-audience').get_text(strip=True)) for row in standalone.select('.company-list li')]
    assert visible == standalone_rows, 'Training page and dialog diverged'
else:
    # The training group gained an id in 4e5605c so the training subpage can link
    # back to it; locate the group by its class and require that return anchor.
    opening = re.search(r'<div class="client-bank-group client-bank-group-training"[^>]*>', page)
    assert opening, "Training group missing from homepage"
    assert 'id="training-workshops-lectures"' in opening.group(0), "Training return anchor missing"
    start = opening.start()
    end = page.index('<div class="faq-more">', start)
    section = page[start:end]
    visible = [
        (html.unescape(name.strip()), html.unescape(audience.strip()))
        for name, audience in re.findall(
            r'<li>([^<]+)<span class="training-audience">([^<]+)</span></li>',
            section,
        )
    ]
canonical = json.loads((ROOT / "identity.json").read_text())
records = canonical["client_relationship_bank_2026_10_04"]["workshops_and_training_for"]
aliases = {"Ministry of Culture and Knowledge Development":
           "Ministry of Culture & Knowledge Development"}

assert len(records) == 25, "Canonical training record count mismatch"
assert len({name for name, _ in visible}) == len(visible), "Duplicate organizations"
visible_by_name = dict(visible)
# The existing training page includes nine additional context entries. These are
# not silently promoted into the canonical identity's 25 audience records.
page_context = {
    "Abu Dhabi Culture": "National Theatre of Abu Dhabi Team",
    "Abu Dhabi National Theatre": "Same Abu Dhabi Culture engagement",
    "Egyptian Ministry of Culture": "Media Department",
    "Emaar Properties": "Media Department",
    "Meraas": "Media Department",
    "Vida Hotels and Resorts": "Photography & Video Editing Participants",
    "The Address Hotels + Resorts": "Photography & Video Editing Participants",
    "A.W. Rostamani": "Media Production",
    "SAE Institute Abu Dhabi / SAE Arabia": "Training Provider / Abu Dhabi Delivery Route",
}
expected_names = {entry['name'] for entry in records}
if '<body class="nw-home">' in page:
    assert set(visible_by_name) == expected_names | set(page_context), 'Training page context inventory changed'
    for name, audience in page_context.items():
        assert visible_by_name[name] == audience, 'Training context label changed: ' + name
else:
    assert len(visible) == 25, 'Legacy training record count mismatch'
for entry in records:
    name = entry['name'] if entry['name'] in visible_by_name else aliases.get(entry['name'], entry['name'])
    assert name in visible_by_name, 'Missing canonical audience: ' + name
    audience = visible_by_name[name]
    field = entry["training_audience"]
    assert field["display_label"] == audience, f"Audience mismatch: {name}"
    assert field["audience_kind"], f"Unclassified audience: {name}"
    assert field["evidence_status"], f"Missing evidence qualification: {name}"
    assert field["boundary"], f"Missing inference boundary: {name}"
assert any(r["name"] == "GEMS Education" and "sponsor" in r.get("boundary", "").lower() and "students" in r["training_audience"]["boundary"].lower() for r in records), "Canon/GEMS evidence boundary missing"
assert "Training delivered to the entire Executive Editors department, as recorded by Joe Nasr." in str(records), "ITP scope boundary missing"
print(f"Training alignment passed: 25 canonical audiences and {len(visible)-25} existing page-context entries; identity unchanged.")
