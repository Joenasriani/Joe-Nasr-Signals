#!/usr/bin/env python3
"""Render faithful first-page WebP previews from the existing credential PDFs.

Requires PyMuPDF and Pillow. Source PDFs and credentials.json are never written.
Run from any directory; optional --report writes detailed verification evidence.
"""

import argparse
import hashlib
import io
import json
from pathlib import Path
from urllib.parse import unquote, urlsplit

import fitz
from PIL import Image, ImageCms


ROOT = Path(__file__).resolve().parents[1]
CATALOGUE = ROOT / "certifications/credentials.json"
PREVIEWS = ROOT / "certifications/previews"
MANIFEST = ROOT / "certifications/archive-manifest.json"


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def encode_webp(image, long_edge, quality, profile):
    scale = long_edge / max(image.size)
    dimensions = tuple(max(1, round(value * scale)) for value in image.size)
    if image.size != dimensions:
        image = image.resize(dimensions, Image.Resampling.LANCZOS)
    output = io.BytesIO()
    image.save(output, "WEBP", quality=quality, method=6, icc_profile=profile)
    return output.getvalue(), dimensions


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--report", type=Path, help="Optional validation report path")
    args = parser.parse_args()

    catalogue_hash = sha256(CATALOGUE)
    catalogue = json.loads(CATALOGUE.read_text(encoding="utf-8"))
    records = catalogue["records"]
    if not records:
        raise ValueError("The source credential catalogue is empty")

    PREVIEWS.mkdir(parents=True, exist_ok=True)
    profile = ImageCms.ImageCmsProfile(ImageCms.createProfile("sRGB")).tobytes()
    preview_records = []
    evidence = []
    seen_sources = set()

    for number, record in enumerate(records, 1):
        identifier = f"credential-{number:03d}"
        source = urlsplit(record["evidence_url"]).path
        if not source.startswith("/certifications/evidence/"):
            raise ValueError(f"Unexpected evidence path: {identifier}")
        source_file = (ROOT / unquote(source).lstrip("/")).resolve()
        if not source_file.is_relative_to(ROOT / "certifications/evidence"):
            raise ValueError(f"Evidence path leaves its source directory: {identifier}")
        if source in seen_sources:
            raise ValueError(f"Duplicate evidence URL: {identifier}")
        seen_sources.add(source)
        before_hash = sha256(source_file)

        with fitz.open(source_file) as document:
            if document.needs_pass or len(document) < 1:
                raise ValueError(f"Unreadable evidence PDF: {identifier}")
            page = document[0]
            if not page.rect.width or not page.rect.height:
                raise ValueError(f"Invalid first-page dimensions: {identifier}")
            scale = 1600 / max(page.rect.width, page.rect.height)
            # MuPDF respects the PDF's own page bounds and rotation. No crop,
            # orientation override, cleanup, colour grading or detail synthesis.
            pixmap = page.get_pixmap(
                matrix=fitz.Matrix(scale, scale), colorspace=fitz.csRGB, alpha=False
            )
            image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pixmap.samples)
            full_bytes, dimensions = encode_webp(image, 1600, 94, profile)
            thumb_bytes, thumb_dimensions = encode_webp(image, 480, 88, profile)
            pages = len(document)
            page_points = [page.rect.width, page.rect.height]
            rotation = page.rotation

        full_path = PREVIEWS / f"{identifier}.webp"
        thumb_path = PREVIEWS / f"{identifier}-thumb.webp"
        full_path.write_bytes(full_bytes)
        thumb_path.write_bytes(thumb_bytes)
        after_hash = sha256(source_file)
        if before_hash != after_hash:
            raise AssertionError(f"Original PDF changed: {identifier}")

        for path, expected_dimensions in (
            (full_path, dimensions), (thumb_path, thumb_dimensions)
        ):
            with Image.open(path) as exported:
                exported.load()
                if exported.format != "WEBP" or exported.size != expected_dimensions:
                    raise AssertionError(f"Invalid exported preview: {path.name}")
                if not exported.info.get("icc_profile"):
                    raise AssertionError(f"Missing sRGB profile: {path.name}")

        completion_date = record.get("documented_completion_date")
        award_date = record.get("documented_award_date")
        preview_records.append({
            "id": identifier,
            "title": record["title"],
            "issuer": record["issuer"],
            "category": record["category"],
            "relationship": record["relationship"],
            "credentialId": record.get("credential_id"),
            "completionDate": completion_date,
            "awardDate": award_date,
            "dateLabel": completion_date or award_date or "",
            "datePrecision": record.get("date_precision"),
            "evidenceType": record.get("evidence_type"),
            "source": source,
            "thumbnail": f"/certifications/previews/{thumb_path.name}",
            "image": f"/certifications/previews/{full_path.name}",
            "width": dimensions[0],
            "height": dimensions[1],
            "pages": pages,
        })
        evidence.append({
            "id": identifier,
            "source": source,
            "sourceSha256Before": before_hash,
            "sourceSha256After": after_hash,
            "pagePoints": page_points,
            "pageRotation": rotation,
            "pages": pages,
            "fullDimensions": dimensions,
            "thumbnailDimensions": thumb_dimensions,
            "fullBytes": len(full_bytes),
            "thumbnailBytes": len(thumb_bytes),
        })

    if catalogue_hash != sha256(CATALOGUE):
        raise AssertionError("The source credential catalogue changed during conversion")

    result = {"version": 1, "records": preview_records}
    MANIFEST.write_text(json.dumps(result, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    saved = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if saved != result:
        raise AssertionError("Saved manifest differs from generated metadata")

    report = {
        "records": len(preview_records),
        "previewFiles": len(preview_records) * 2,
        "catalogueSha256Before": catalogue_hash,
        "catalogueSha256After": sha256(CATALOGUE),
        "allSourceHashesUnchanged": True,
        "fullPreviewBytes": sum(item["fullBytes"] for item in evidence),
        "thumbnailBytes": sum(item["thumbnailBytes"] for item in evidence),
        "multiPageDocuments": [item["id"] for item in evidence if item["pages"] > 1],
        "evidence": evidence,
    }
    if args.report:
        args.report.parent.mkdir(parents=True, exist_ok=True)
        args.report.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(json.dumps({key: value for key, value in report.items() if key != "evidence"}, indent=2))


if __name__ == "__main__":
    main()
