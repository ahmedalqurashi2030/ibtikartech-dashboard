import json
from pathlib import Path

from django.templatetags.static import static

from .manifest import REQUIRED_PAGES

_CATALOG_PATH = Path(__file__).with_name("lavender_services.json")
_CATALOG = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
_SECTIONS_PATH = Path(__file__).with_name("lavender_sections.json")
_SECTIONS = json.loads(_SECTIONS_PATH.read_text(encoding="utf-8"))
_SERVICE_TITLES = {
    service["id"]: service["title"] for group in _CATALOG for service in group["services"]
}

# The public manifest is the route inventory; request is intentionally noindex.
LAVENDER_PAGES = frozenset(Path(page).stem for page in REQUIRED_PAGES) | {"request"}


def service_title(slug):
    return _SERVICE_TITLES.get(slug, "")


def catalog_context(page):
    groups = [
        {
            **group,
            "services": [
                {
                    **service,
                    "image": {
                        **service["image"],
                        "src": static(f"public_preview/lavender{service['image']['src']}"),
                    },
                }
                for service in group["services"]
            ],
        }
        for group in _CATALOG
        if page in {"services", "contact", "request", group["slug"]}
    ]
    return {
        "lavender_sections": _SECTIONS.get(page, {}),
        "lavender_groups": groups,
        "lavender_services": [service for group in groups for service in group["services"]],
    }
