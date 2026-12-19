#!/usr/bin/env python3
"""Validate the sole active public shell, its routes and local asset references."""
from __future__ import annotations

import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from apps.public_preview.manifest import PAGE_URL_NAMES, REQUIRED_PAGES  # noqa: E402

TEMPLATES = ROOT / "templates"
PUBLIC = TEMPLATES / "public_preview"
ACTIVE = PUBLIC / "lavender"
EXPECTED = set(REQUIRED_PAGES) | {"request.html"}


def verify() -> None:
    assert {p.name for p in (ACTIVE / "pages").glob("*.html")} == EXPECTED
    for retired in ("base.html", "pages", "families"):
        assert not (PUBLIC / retired).exists(), retired
    sources = list(ACTIVE.rglob("*.html")) + list((PUBLIC / "components").glob("*.html"))
    combined = ""
    for path in sources:
        source = path.read_text(encoding="utf-8")
        combined += source
        if path.parent == ACTIVE / "pages":
            if path.stem.startswith("article-"):
                family = ACTIVE / "families/article_detail.html"
                family_source = family.read_text(encoding="utf-8")
                assert source.startswith(
                    '{% extends "public_preview/lavender/families/article_detail.html" %}'
                ), path
                assert family_source.startswith(
                    '{% extends "public_preview/lavender/base.html" %}'
                ), family
                assert family_source.count('id="main-content"') == 1, family
                assert 'id="main-content"' not in source, path
                assert "{{ article_body|richtext }}" in family_source, family
                assert "{{ article_legacy_html }}" in family_source, family
                assert source.strip().count("{%") == 1, path
            else:
                assert source.startswith('{% extends "public_preview/lavender/base.html" %}'), path
                assert source.count('id="main-content"') == 1, path
        for marker in ("public_preview/assets/css/", "public_preview/assets/js/", "public_preview/dashboard/", "public_preview/foundation/", "ibtikar-tech-frontend-rc.dev-sakhr.chatgpt.site"):
            assert marker not in source, (path, marker)
        for target in re.findall(r"""\{%\s*(?:include|extends)\s+["']([^"']+)["']""", source):
            assert (TEMPLATES / target).is_file(), (path, target)
        for target in re.findall(r"""\{%\s*static\s+["']([^"']+)["']""", source):
            assert (ROOT / "static" / target).is_file(), (path, target)
        assert not re.search(r"""(?:href|action)=["'][^"']+\.html(?:[?#][^"']*)?["']""", source), path
        for tag in re.findall(r"<script\b[^>]*>", source, re.I):
            if "src=" in tag:
                assert re.search(r"""\b(?:defer|async)\b|type=["']module["']""", tag), (path, tag)
    base = (ACTIVE / "base.html").read_text(encoding="utf-8")
    for component in ("header", "footer", "menu"):
        assert base.count(f'public_preview/lavender/components/{component}.html') == 1
    for route in set(PAGE_URL_NAMES.values()) - {"public_preview:not-found-preview"}:
        # Canonical routes need not all appear in navigation; article/detail routes
        # must still resolve via the explicit Django manifest (covered by pytest).
        assert ":" in route
    assert 'data-frontend="lavender"' in base
    print(f"Validated {len(EXPECTED)} Lavender pages and shared template assets.")


if __name__ == "__main__":
    verify()
