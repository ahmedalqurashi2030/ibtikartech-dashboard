import json
from pathlib import Path

from django.templatetags.static import static
from django.urls import reverse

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


_ARTICLES = json.loads(
    Path(__file__).with_name("lavender_articles.json").read_text(encoding="utf-8")
)
_ARTICLE_BY_KEY = {article["key"]: article for article in _ARTICLES}
_ARTICLE_CATEGORIES = (
    ("commerce", "التجارة الإلكترونية"),
    ("web", "المواقع والمنصات"),
    ("brand", "التصميم والهوية"),
    ("growth", "التسويق والنمو"),
    ("systems", "الأنظمة والأتمتة"),
)


def article_context(page):
    if page == "knowledge":
        return {"articles": _ARTICLES, "article_categories": _ARTICLE_CATEGORIES}
    if article := _ARTICLE_BY_KEY.get(page):
        return {
            "article": article,
            "related_articles": [_ARTICLE_BY_KEY[key] for key in article["related"]],
        }
    return {}


def _public_service(service):
    return {
        **service,
        "detail_url": reverse(f"services:{service['id']}"),
        "image": {
            **service["image"],
            "src": static(f"public_preview/lavender{service['image']['src']}"),
        },
    }


def catalog_detail_context(slug):
    for group in _CATALOG:
        for service in group["services"]:
            if service["id"] == slug:
                return {
                    "selected_service": _public_service(service),
                    "category_title": group["title"],
                    "category_url": reverse(f"public_preview:{group['slug']}"),
                }
    return None


def catalog_context(page):
    groups = [
        {
            **group,
            "services": [_public_service(service) for service in group["services"]],
        }
        for group in _CATALOG
        if page in {"services", "contact", "request", group["slug"]}
    ]
    return {
        "lavender_sections": _SECTIONS.get(page, {}),
        **article_context(page),
        "lavender_groups": groups,
        "lavender_services": [service for group in groups for service in group["services"]],
    }
