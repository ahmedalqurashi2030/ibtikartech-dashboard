#!/usr/bin/env python3
"""Guard the dashboard repository as the only active public presentation owner."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from apps.public_preview.content_contract import (  # noqa: E402
    PUBLIC_CONTENT_OWNER, PUBLIC_EDITORIAL_CONTENT_OWNER, SHARED_SETTINGS_OWNER, WAGTAIL_PAGE_BINDING,
)
from apps.public_preview.manifest import REQUIRED_PAGES, RETIRED_PLATFORM_PAGES  # noqa: E402
from verify_django_template_contract import verify  # noqa: E402


def main():
    data = json.loads((ROOT / "docs/frontend-preview-manifest.json").read_text(encoding="utf-8"))
    assert data["source_repository"] == "ahmedalqurashi2030/ibtikartech-dashboard"
    assert data["source_ref"] == "main"
    assert data["mode"] == "dashboard-authoritative"
    assert data["external_frontend_import"] is False
    assert data["public_content_owner"] == PUBLIC_CONTENT_OWNER
    assert data["public_editorial_content_owner"] == PUBLIC_EDITORIAL_CONTENT_OWNER
    assert not (ROOT / "apps/public_preview/lavender_articles.json").exists()
    assert data["shared_settings_owner"] == SHARED_SETTINGS_OWNER
    assert data["wagtail_page_binding"] is WAGTAIL_PAGE_BINDING
    assert data["required_pages"] == list(REQUIRED_PAGES)
    assert data["retired_platform_pages"] == list(RETIRED_PLATFORM_PAGES)
    assert data["presentation_owner"] == "public_preview/lavender"
    assert data["retired_visual_shell"] is True
    for name in ("scripts/import_frontend_preview.py", ".github/workflows/frontend-preview-import.yml",
                 ".github/workflows/frontend-refinement-import-qa.yml", "scripts/verify_public_section_preservation.py"):
        assert not (ROOT / name).exists(), name
    for name in ("assets", "foundation", "dashboard"):
        assert not (ROOT / "static/public_preview" / name).exists(), name
    views = (ROOT / "apps/public_preview/views.py").read_text(encoding="utf-8")
    assert "public_preview/pages/" not in views
    assert "ENABLE_LAVENDER_FRONTEND" not in views
    verify()
    print("Single-repository Lavender ownership verified.")


if __name__ == "__main__":
    main()
