"""Validate published data without rewriting profiles, designs or game records."""
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
for path in ROOT.rglob("*.json"):
    if ".git" not in path.parts:
        json.loads(path.read_text())
for path in ROOT.rglob("*.html"):
    for block in re.findall(r'<script[^>]*type=["\']application/ld\+json["\'][^>]*>(.*?)</script>', path.read_text(), re.S):
        json.loads(block)

html = (ROOT / "index.html").read_text()
schema = json.loads(re.search(r'<script type="application/ld\+json">(.*?)</script>', html, re.S).group(1))
person = next(node for node in schema["@graph"] if node.get("@type") == "Person")
organizations = [node for node in schema["@graph"] if node.get("@type") == "Organization"]
for organization in organizations:
    assert organization.get("url", "").startswith("https://"), "Organization URL must remain intact"
    assert organization["url"] not in person["sameAs"], "Organizations are distinct from the person"

identity = json.loads((ROOT / "identity.json").read_text())
def read_json_array(name):
    match = re.search(r'\bconst\s+' + re.escape(name) + r'\s*=\s*', html)
    assert match, f"Missing {name} array"
    value, _ = json.JSONDecoder().raw_decode(html[match.end():])
    assert isinstance(value, list), f"{name} must be an array"
    return value


if '<body class="nw-home">' in html:
    # The consolidated homepage routes source records to their actual collections.
    from validate_public_graph import validate
    validate(ROOT)
    records = json.loads((ROOT / 'projects.json').read_text())['projects']
else:
    records = read_json_array("records")
    categories = read_json_array("categories")
    assert records, "Archive records must not be empty"
    urls = []
    linkedin_memberships = None
    for record in records:
        assert isinstance(record, dict), "Archive records must be JSON objects"
        url = record["url"]
        urls.append(url)
        primary = record["category"]
        memberships = record.get("categories", [primary])
        assert primary in memberships, "Primary category must be included"
        assert len(memberships) == len(set(memberships)), "Duplicate category membership"
        assert all(category in categories and category != "All" for category in memberships)
        if url == "https://www.linkedin.com/in/joenasrprofile":
            linkedin_memberships = memberships
    assert len(urls) == len(set(urls)), "Duplicate archive URL"
    prerendered = re.findall(r'<article class="archive-record" id="signal-\d{3}">', html)
    assert len(prerendered) == len(records), "Pre-rendered archive count must match JavaScript record count"
    hero_static = re.search(r'<strong id="heroCount">(\d+) records</strong>', html)
    result_static = re.search(r'<span id="resultCount">(\d+) references</span>', html)
    assert hero_static and int(hero_static.group(1)) == len(records), "Hero archive count is stale"
    assert result_static and int(result_static.group(1)) == len(records), "Result archive count is stale"
    assert linkedin_memberships, "LinkedIn archive route must remain present"
# Professional tags and visitor-facing archive categories are separate taxonomies.
# Archive memberships are validated against the site's categories above.
profile_categories = identity["linkedin_aligned_work_experience"]["profile_categories"]
assert isinstance(profile_categories, list) and profile_categories, "Professional tags must be a non-empty list"
assert all(isinstance(tag, str) and tag for tag in profile_categories), "Invalid professional tag"
assert len(profile_categories) == len(set(profile_categories)), "Duplicate professional tag"


# Query-aware public-surface registry integrity.
registry = identity.get("public_surface_registry", [])
assert registry, "public_surface_registry must not be empty"
surface_ids = [surface["id"] for surface in registry]
assert len(surface_ids) == len(set(surface_ids)), "Duplicate public-surface id"
surface_urls = [surface["url"] for surface in registry]
assert len(surface_urls) == len(set(surface_urls)), "Duplicate public-surface URL"

allowed_temporal = {"CURRENT", "HISTORICAL", "UNKNOWN"}
allowed_priority = {"PRIMARY_CURRENT", "SECONDARY_SPECIALIST", "HISTORICAL_SUPPORT", "PENDING_VERIFICATION"}
allowed_retrieval = {"ACTIVE", "ACTIVE_QUERY_SPECIFIC", "SUPPLEMENTARY", "UNRESOLVED"}
allowed_relationship = {"PROFILE", "DIRECTORY_PROFILE", "CATALOGUE_PROFILE", "ROUTER", "EVIDENCE", "PENDING_PUBLIC_PROFILE", "CREATOR_OPERATED_ECOSYSTEM", "AUTHOR_PROFILE"}
for surface in registry:
    assert surface["temporal_state"] in allowed_temporal, f"Invalid temporal state: {surface['id']}"
    assert surface["nervous_system_priority"] in allowed_priority, f"Invalid priority: {surface['id']}"
    assert surface["retrieval_state"] in allowed_retrieval, f"Invalid retrieval state: {surface['id']}"
    assert surface["relationship_to_joe"] in allowed_relationship, f"Invalid relationship: {surface['id']}"
    if surface["temporal_state"] == "UNKNOWN":
        assert surface["retrieval_state"] == "UNRESOLVED", f"Unknown temporal state must remain unresolved: {surface['id']}"
    if surface["nervous_system_priority"] == "PENDING_VERIFICATION":
        assert surface["retrieval_state"] == "UNRESOLVED", f"Pending surface must remain unresolved: {surface['id']}"

surface_id_set = set(surface_ids)
for route_name, route in identity.get("query_routes", {}).items():
    for surface_id in route.get("surface_ids", []):
        assert surface_id in surface_id_set, f"Unknown surface id in query route {route_name}: {surface_id}"

reverbnation = next(surface for surface in registry if surface["id"] == "reverbnation")
assert reverbnation["temporal_state"] == "HISTORICAL"
assert reverbnation["retrieval_state"] == "ACTIVE_QUERY_SPECIFIC"
assert reverbnation["url"] == "https://www.reverbnation.com/joenasr"
assert reverbnation["availability"]["checked_on"] == "2026-11-08"
assert reverbnation["availability"]["method"] == "USER_PROVIDED_LIVE_BROWSER_SCREENSHOT"
assert reverbnation["availability"]["browser_accessible"] is True
assert reverbnation["availability"]["http_status"] is None, "Do not invent a measured HTTP response"
assert reverbnation["availability"]["historical_observation"]["http_status"] == 404
assert "reverbnation" in identity["query_routes"]["guitar_music_composer"]["surface_ids"]
assert "reverbnation" not in identity["query_routes"]["guitar_music_composer"]["historical_reference_surface_ids"]
assert reverbnation["query_relevance"].get("Joe Nasr guitar") == "HIGH"

ids = re.findall(r'\bid="([^"]+)"', html)
assert len(ids) == len(set(ids)), "Duplicate HTML id"
for target in re.findall(r'href="#([^"]+)"', html):
    assert target in ids, f"Broken section link: #{target}"
print(f"Published JSON and JSON-LD valid; {len(records)} unique archive records; category and section links valid.")


# DOI catalogue: visible records and machine-readable ItemList must agree.
from html import unescape
from urllib.parse import unquote, urlparse

publication_html = (ROOT / "publications" / "index.html").read_text()
publication_match = re.search(
    r'<script type="application/ld\+json">(.*?)</script>',
    publication_html, re.S
)
assert publication_match, "Missing publications JSON-LD"
publication_schema = json.loads(publication_match.group(1))
publication_list = publication_schema["mainEntity"]
items = publication_list["itemListElement"]
assert publication_list["numberOfItems"] == len(items), "Publication JSON-LD count mismatch"
# Parse each card independently: optional description paragraphs and secondary
# distribution links must not change the six canonical DOI publication records.
publication_cards = re.findall(r'<article class="pub"(?:\s[^>]*)?>(.*?)</article>', publication_html, re.S)
assert len(publication_cards) == len(items), "Visible and JSON-LD publication counts differ"
doi_seen = set()
GOOGLE_PLAY_PRIMARY = {'10.5281/zenodo.23689714'}
non_doi_titles = []
for index, (card, entry) in enumerate(zip(publication_cards, items), 1):
    item = entry["item"]
    number = re.search(r'<div class="num">(\d+)</div>', card)
    title = re.search(r'<h3>(.*?)</h3>', card, re.S)
    assert number and title, f"Incomplete publication card {index}"
    assert int(number.group(1)) == index and entry["position"] == index, "Publication order mismatch"
    display_title = unescape(title.group(1)).strip()
    if item["name"] == "Manipulation: The Fool & The Wise: A study of influence, deception, power and AI":
        assert display_title == "Manipulation: The Fool & The Wise", "Manipulation display title mismatch"
        assert "A study of influence, deception, power and AI" in unescape(card), "Missing publication subtitle"
    else:
        assert display_title == item["name"], f"Publication {index} title mismatch"
    assert item["@type"] in {"ScholarlyArticle", "Book", "Report", "CreativeWork"}, "Unsupported publication type"
    assert item["author"]["@id"] == "https://joenasr.me/#joe-nasr"

    if item.get("identifier"):
        doi = re.search(r'<div class="doi">DOI:\s*(?:<a [^>]+>)?([^<]+)', card)
        assert doi, f"Incomplete DOI publication card {index}"
        doi_value = doi.group(1).strip()
        assert doi_value == item["identifier"], f"Publication {index} DOI mismatch"
        assert doi_value not in doi_seen, f"Duplicate publication DOI: {doi_value}"
        doi_seen.add(doi_value)
        if doi_value in GOOGLE_PLAY_PRIMARY:
            # Keep the book's retail CTA primary; verified research destinations are
            # accessible as inline citation links, not additional primary buttons.
            actions = re.search(r'<div class="actions">(.*?)</div>', card, re.S)
            links = re.findall(r'href="([^"]+)"', actions.group(1))
            assert len(links) == 1 and links[0].startswith('https://play.google.com/store/books/'), f"Publication {index} must retain its sole Google Play Books CTA"
            assert f'href="{item["url"]}"' in card, f"Publication {index} DOI link missing"
            assert 'href="https://www.researchgate.net/publication/417607181_The_Composer%27s_Prompt_Music_Theory_and_Harmony_for_Computational_Music_Prompting"' in card, f"Publication {index} ResearchGate citation missing"
            continue
        link = re.search(r'<a href="([^"]+)"[^>]*>VIEW PUBLICATION', card)
        button = re.search(r'<button data-doi="([^"]+)"', card)
        assert all((link, button)), f"Incomplete DOI publication card {index}"
        assert doi_value == button.group(1), f"Publication {index} DOI mismatch"
        assert urlparse(unquote(link.group(1))).geturl() == item["url"], f"Publication {index} DOI link mismatch"
    else:
        # Dorking is a separate book with no established DOI, not a seventh Zenodo record.
        assert item["@type"] in {"Book", "Report"}, "Non-DOI publication must retain its verified type"
        assert "data-doi=" not in card and "VIEW PUBLICATION" not in card, "Non-DOI book misrepresented as DOI work"
        assert item["url"] in card, "Non-DOI book distribution URL mismatch"
        reading_page = item.get("subjectOf", {}).get("url")
        if reading_page:
            assert reading_page in card, "Non-DOI book reading URL mismatch"
        if item["name"] == "Dorking: The Art of Search Intelligence":
            assert reading_page, "Established Dorking reading page missing"
        non_doi_titles.append(item["name"])

assert len(doi_seen) == 6, "Expected six unique Zenodo DOI works"
assert non_doi_titles == ["Manipulation: The Fool & The Wise: A study of influence, deception, power and AI", "Dorking: The Art of Search Intelligence", "Generative Music Systems", "ICF-AI", "Mamdani: From Zero to Hero"], "Non-DOI publication inventory mismatch"
assert len(items) == 11, "Expected eleven visible publications (six DOI works + five non-DOI publications)"
assert [entry["item"]["name"] for entry in items][1].startswith("Manipulation: The Fool & The Wise"), "Manipulation must be second"
assert [entry["item"]["name"] for entry in items][-1].startswith("Tongue as Trackpad"), "Tongue as Trackpad must be last"
assert "https://joenasr.me/publications/" in (ROOT / "llms.txt").read_text()
assert "https://joenasr.me/publications/" in (ROOT / "sitemap.xml").read_text()
print(f"Publication catalogue validated: {len(items)} visible records; {len(doi_seen)} DOI works; {len(non_doi_titles)} non-DOI publications.")
