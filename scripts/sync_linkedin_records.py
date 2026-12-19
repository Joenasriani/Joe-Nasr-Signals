"""Synchronize LinkedIn role summaries and FAQ metadata without rewriting curated teaching or evidence sections."""
from html import escape, unescape
import argparse
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]


def year_range(role):
    start = str(role["start"])[:4]
    end = role["end"] if role["end"] == "Present" else str(role["end"])[:4]
    return f"{start}–{end}"


def replace_once(pattern, replacement, value, label, flags=0):
    matches = list(re.finditer(pattern, value, flags))
    if len(matches) != 1:
        raise ValueError(f"Expected one {label}; found {len(matches)}")
    match = matches[0]
    return value[:match.start()] + replacement(match) + value[match.end():]


def plain(value):
    value = re.sub(r'</li>\s*<li\b[^>]*>', '; ', value)
    value = re.sub(r'</p>\s*<(?:ol|ul)\b[^>]*>', ' ', value)
    value = re.sub(r'</(?:ol|ul)>\s*<p\b[^>]*>', '. ', value)
    value = " ".join(unescape(re.sub(r'<[^>]+>', ' ', value)).split())
    return re.sub(r'\s+([.,;:!?])', r'\1', value)


def sync_role_section(text, current_roles, previous_roles, source_url, name):
    pattern = r'(^## (?:Work experience|LinkedIn Experience)\n)(.*?)(?=^## |\Z)'

    def update_section(match):
        body = match.group(2)
        current = "".join("- " + role["title"] + "\n" for role in current_roles)
        previous = "".join("- " + role["title"] + " – " + year_range(role) + "\n"
                           for role in previous_roles)
        for label, rows in (("Current roles", current), ("Previous roles", previous)):
            body = replace_once(
                r'(^' + label + r':\n)(?:- [^\n]*\n)+',
                lambda m: m.group(1) + rows,
                body, name + " " + label, flags=re.M,
            )
        body = replace_once(r'^Source: [^\n]*$', lambda _: "Source: " + source_url,
                            body, name + " career source", flags=re.M)
        return match.group(1) + body

    return replace_once(pattern, update_section, text, name + " career section",
                        flags=re.M | re.S)


def sync_faq_schema(html):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    questions = []
    for card in soup.select("details.faq-item"):
        summary = card.select_one("summary")
        for decoration in summary.select(".faq-number, [aria-hidden]"):
            decoration.decompose()
        questions.append({"@type": "Question", "name": plain(str(summary)),
                          "acceptedAnswer": {"@type": "Answer", "text": plain(str(card.select_one(".faq-answer")))}})
    if not questions:
        raise ValueError("Expected visible FAQ entries")
    matches = list(re.finditer(r'(<script type="application/ld\+json">)(.*?)(</script>)', html, re.S))
    faq = [m for m in matches if json.loads(m.group(2)).get("@type") == "FAQPage"]
    if len(faq) != 1:
        raise ValueError("Expected one FAQPage node on the FAQ page")
    match = faq[0]
    schema = json.loads(match.group(2))
    comparable = [{"@type": q["@type"], "name": plain(q["name"]), "acceptedAnswer": {"@type": q["acceptedAnswer"]["@type"], "text": plain(q["acceptedAnswer"]["text"])}} for q in schema["mainEntity"]]
    if comparable == questions:
        return html
    schema["mainEntity"] = questions
    return html[:match.start(2)] + json.dumps(schema, ensure_ascii=False, indent=2) + html[match.end(2):]


def sync_visible_roles(html, selector, roles, source_url):
    from bs4 import BeautifulSoup
    soup = BeautifulSoup(html, "html.parser")
    blocks = soup.select(selector)
    if len(blocks) != 1:
        raise ValueError("Expected one role summary: " + selector)
    block = blocks[0]
    lists = block.select("ul")
    if len(lists) != 2:
        raise ValueError("Expected current and previous role lists")
    for listing, expected in zip(lists, roles):
        actual = [li.get_text(" ", strip=True) for li in listing.select("li")]
        if actual != expected:
            original = str(listing)
            # Only replace the exact role list, never its surrounding design.
            if original not in html:
                raise ValueError("Role list formatting requires manual synchronization")
            html = html.replace(original, "<ul>" + "".join("<li>" + escape(t) + "</li>" for t in expected) + "</ul>", 1)
    if not block.select_one('a[href="' + source_url + '"]'):
        raise ValueError("LinkedIn role source URL mismatch")
    return html


def render_files():
    identity = json.loads((ROOT / "identity.json").read_text())
    roles = identity["linkedin_aligned_work_experience"]["roles"]
    current_roles = [role for role in roles if role["end"] == "Present"]
    previous_roles = [role for role in roles if role["end"] != "Present"]
    source_url = identity["linkedin_aligned_work_experience"]["source_url"]
    labels = [[r["title"] for r in current_roles],
              [r["title"] + " – " + year_range(r) for r in previous_roles]]
    homepage = sync_visible_roles((ROOT / "index.html").read_text(), "#linkedin-experience", labels, source_url)
    faq = sync_visible_roles((ROOT / "faq/index.html").read_text(), "#question-2 .faq-answer", labels, source_url)
    outputs = {"index.html": homepage, "faq/index.html": sync_faq_schema(faq)}
    for name in ("README.md", "llms.txt"):
        outputs[name] = sync_role_section(
            (ROOT / name).read_text(), current_roles, previous_roles, source_url, name,
        )
    return outputs


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="Validate synchronization without writing")
    args = parser.parse_args()
    outputs = render_files()
    changed = [name for name, value in outputs.items() if (ROOT / name).read_text() != value]
    if args.check:
        if changed:
            raise SystemExit("LinkedIn role summaries or FAQ metadata need synchronization: " + ", ".join(changed))
        print("LinkedIn role summaries and visible FAQ metadata are aligned.")
    else:
        for name in changed:
            (ROOT / name).write_text(outputs[name])
        print("Updated: " + (", ".join(changed) or "already aligned"))
