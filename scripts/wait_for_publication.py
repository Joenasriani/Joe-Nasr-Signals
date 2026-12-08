"""Wait for the checked-out public files and permanent routes before indexing."""
from concurrent.futures import ThreadPoolExecutor
import argparse
import hashlib
import json
from pathlib import Path
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin
from urllib.request import build_opener, HTTPRedirectHandler, Request

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = "https://joenasr.me"
PUBLIC_FILES = [
    "index.html", "publications/index.html", "certifications/index.html",
    "interactive-projects/index.html", "video-campaigns/index.html", "music/index.html",
    "training-workshops-lectures/index.html", "tools-technologies/index.html", "terms/index.html",
    "identity.json", "projects.json", "llms.txt", "sitemap.xml", "robots.txt",
    "games/itchio/index.html", "games/itchio/catalog.json", "games.json", "games-development.json",
    "games-preview.png", "onejoe-library-v1.2.css", "collection-visual.css", "signals-analytics.js",
    "music/app.js", "music/styles.css", "music/videos.json", "video-campaigns/app.js",
    "video-campaigns/styles.css", "video-campaigns/videos.json", "interactive-projects/projects.json",
    "certifications/credentials.json", "certifications/collection-schema.json",
    "4f2a8c9d71b64e35a0f3c8d92e7b1a56.txt", "7e0c1c9084844901915ac22afb0a5469.txt",
    "BingSiteAuth.xml", "google619265f6b5bb74b5.html"
]


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, response, code, message, headers, new_url):
        return None


def check_once(root=ROOT, origin=ORIGIN, opener=None):
    opener = opener or build_opener(NoRedirect())
    failures = []
    files = PUBLIC_FILES + [str(path.relative_to(root)) for path in sorted((root / "data").glob("projects-*.json"))]
    files += [str(path.relative_to(root)) for path in sorted((root / "certifications/evidence").glob("*.pdf"))]
    def check_file(name):
        expected = (root / name).read_bytes()
        digest = hashlib.sha256(expected).hexdigest()
        public_path = "/" if name == "index.html" else "/" + name
        from urllib.parse import quote
        url = origin + quote(public_path) + "?publication_check=" + digest
        try:
            with opener.open(Request(url, headers={"Accept-Encoding": "identity"}), timeout=15) as response:
                if response.status != 200 or response.read() != expected:
                    return name + ": deployed bytes do not match this checkout"
        except (HTTPError, URLError, TimeoutError, OSError) as error:
            return name + ": " + str(error)
        return None
    with ThreadPoolExecutor(max_workers=12) as pool:
        failures.extend(failure for failure in pool.map(check_file, files) if failure)
    for rule in json.loads((root / "vercel.json").read_text())["redirects"]:
        query = "?publication_check=1&value=a%2Bb"
        hosts = [condition["value"] for condition in rule.get("has", [])
                 if condition.get("type") == "host"]
        source_origin = "https://" + hosts[0] if hosts else origin
        paths = ["/", "/publications/"] if rule["source"] == "/:path*" else [rule["source"]]
        for path in paths:
            url = source_origin + path + query
            destination = rule["destination"].replace("/:path*", path)
            expected = urljoin(origin + "/", destination) + query
            try:
                with opener.open(Request(url), timeout=15) as response:
                    status, location = response.status, response.headers.get("Location", "")
            except HTTPError as error:
                status, location = error.code, error.headers.get("Location", "")
            except (URLError, TimeoutError, OSError) as error:
                failures.append(url + ": " + str(error))
                continue
            if status != (308 if rule.get("permanent", False) else 307) or urljoin(url, location) != expected:
                failures.append(url + ": configured redirect target or query preservation differs")
    return failures


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--timeout", type=float, default=300)
    parser.add_argument("--interval", type=float, default=10)
    args = parser.parse_args()
    if args.timeout < 0 or args.interval <= 0:
        parser.error("timeout must be nonnegative and interval must be positive")
    deadline = time.monotonic() + args.timeout
    while True:
        failures = check_once()
        if not failures:
            print("Public files match this checkout; all configured redirects preserve query strings.")
            return
        remaining = deadline - time.monotonic()
        if remaining <= 0:
            raise SystemExit("Publication is not ready; IndexNow must not run. " + "; ".join(failures[:5]))
        print("Publication pending: " + "; ".join(failures[:3]), flush=True)
        time.sleep(min(args.interval, remaining))


if __name__ == "__main__":
    main()
