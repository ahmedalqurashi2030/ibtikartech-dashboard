import json
from pathlib import Path

from django.templatetags.static import static

_CATALOG_PATH = Path(__file__).with_name("lavender_services.json")
_CATALOG = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
_SERVICE_TITLES = {
    service["id"]: service["title"] for group in _CATALOG for service in group["services"]
}

LAVENDER_PAGES = frozenset(
    {
        "index",
        "services",
        "ecommerce",
        "websites",
        "brand-content",
        "growth",
        "custom-systems",
        "tharaa",
        "about",
        "contact",
        "request",
        "store-launch",
        "storefront-customization",
        "store-redesign",
        "product-page-optimization",
        "ecommerce-growth",
        "ecommerce-support",
        "seo",
        "knowledge",
        "portfolio",
        "article-product-page",
        "article-store-launch",
        "article-store-redesign",
        "article-ecommerce-cost-saudi",
        "article-website-cost-saudi",
        "article-automation-first",
        "404",
    }
)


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
        "lavender_groups": groups,
        "lavender_services": [service for group in groups for service in group["services"]],
    }
