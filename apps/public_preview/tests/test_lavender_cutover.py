from pathlib import Path

import pytest
from django.urls import reverse

from apps.public_preview.lavender import LAVENDER_PAGES
from apps.public_preview.manifest import PAGE_URL_NAMES, REQUIRED_PAGES


def test_lavender_registry_and_templates_cover_public_manifest(settings):
    directory = Path(settings.BASE_DIR) / "templates/public_preview/lavender/pages"
    expected = {Path(page).stem for page in REQUIRED_PAGES} | {"request"}
    assert expected == LAVENDER_PAGES
    assert {file.stem for file in directory.glob("*.html")} == expected
    for page in directory.glob("*.html"):
        source = page.read_text(encoding="utf-8")
        parent = "families/article_detail.html" if page.stem.startswith("article-") else "base.html"
        assert source.startswith('{% extends "public_preview/lavender/' + parent + '" %}')
        assert "/assets/css/" not in source
        assert "/foundation/" not in source
        assert "/dashboard/" not in source


@pytest.mark.django_db
@pytest.mark.parametrize("name", [*PAGE_URL_NAMES.values(), "public_preview:request"])
def test_all_public_routes_use_only_active_lavender_shell(client, settings, name):
    settings.ENABLE_LAVENDER_FRONTEND = True
    response = client.get(reverse(name))
    assert response.status_code == (404 if name.endswith(":not-found-preview") else 200)
    html = response.content.decode()
    assert 'data-frontend="lavender"' in html
    assert html.count('id="main-content"') == 1
    assert html.count('rel="canonical"') == 1
    assert html.count('class="mobile-nav"') == 1
    assert html.count('id="site-menu"') == 1
    assert html.count('aria-controls="site-menu"') == 2
    assert 'id="ibtikarSiteHeader"' not in html
    assert 'class="ibt-shell-footer"' not in html
    assert "public_preview/assets/css/" not in html
    assert "public_preview/foundation/" not in html
    assert "public_preview/assets/js/app.js" not in html
    assert "public_preview/assets/js/modules/analytics.js" not in html
    if name in {"public_preview:contact", "public_preview:request"}:
        assert "/lavender/js/inquiry.js" in html


@pytest.mark.django_db
def test_unknown_service_uses_lavender_404(client, settings):
    settings.ENABLE_LAVENDER_FRONTEND = True
    response = client.get("/services/unknown-service/")
    assert response.status_code == 404
    assert b'data-frontend="lavender"' in response.content
    assert b'content="noindex, follow"' in response.content


def test_lavender_inquiry_runtime_has_no_mock_storage(settings):
    source = (
        Path(settings.BASE_DIR) / "static/public_preview/lavender/js/inquiry.js"
    ).read_text(encoding="utf-8")
    assert "localStorage" not in source
    assert "data-mock-form" not in source
    assert "new FormData(form)" in source
    assert "credentials: 'same-origin'" in source
    assert "ibtikar:focus-field" in source
    assert "if (submitting) return;" in source


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("route", "shared"),
    [
        ("services:index", "service-family.css"),
        ("public_preview:ecommerce", "service-family.css"),
        ("public_preview:websites", "service-family.css"),
        ("public_preview:brand-content", "service-family.css"),
        ("public_preview:growth", "service-family.css"),
        ("public_preview:custom-systems", "service-family.css"),
        ("public_preview:contact", "inquiry-family.css"),
        ("public_preview:request", "inquiry-family.css"),
        ("public_preview:home", None),
        ("public_preview:tharaa", None),
    ],
)
def test_shared_family_styles_load_only_on_matching_pages(client, route, shared):
    html = client.get(reverse(route)).content.decode()
    for filename in ("service-family.css", "inquiry-family.css"):
        assert html.count(f"/lavender/css/{filename}") == int(filename == shared)
    if shared:
        assert html.index(f"/lavender/css/{shared}") < html.index("/lavender/css/pages/")


@pytest.mark.django_db
@pytest.mark.parametrize(
    ("route", "page", "has_scope"),
    [
        ("ecommerce", "ecommerce", False),
        ("websites", "websites", False),
        ("brand-content", "brand-content", True),
        ("growth", "growth", True),
        ("custom-systems", "custom-systems", True),
    ],
)
def test_shared_category_sections_render_once(client, route, page, has_scope):
    response = client.get(reverse(f"public_preview:{route}"))
    assert response.status_code == 200
    html = response.content.decode()
    templates = {template.name for template in response.templates}
    prefix = "public_preview/lavender/components/"
    assert prefix + "category_faq.html" in templates
    assert prefix + "category_cta.html" in templates
    assert html.count('id="faq"') == 1
    assert f"?category={page}" in html
    sections = response.context["lavender_sections"]
    for item in sections["faq"]["items"]:
        assert item["question"] in html
        assert item["answer"] in html
    if has_scope:
        assert prefix + "category_scope.html" in templates
        assert prefix + "category_process.html" in templates
        assert html.count('id="scope"') == 1
        assert html.count('id="process"') == 1


@pytest.mark.django_db
@pytest.mark.parametrize(
    "slug",
    [
        "store-launch",
        "storefront-customization",
        "store-redesign",
        "product-page-optimization",
        "ecommerce-growth",
        "ecommerce-support",
        "seo",
    ],
)
def test_service_decision_nav_uses_shared_template(client, slug):
    response = client.get(reverse(f"services:{slug}"))
    assert response.status_code == 200
    assert response.content.count(b'id="decision-center"') == 1
    assert "public_preview/lavender/components/service_decision_nav.html" in {
        template.name for template in response.templates
    }


def test_shared_design_tokens_are_defined_and_consumed(settings):
    css = Path(settings.BASE_DIR) / "static/public_preview/lavender/css"
    global_source = (css / "global.css").read_text(encoding="utf-8")
    shared_source = "\n".join(
        (css / name).read_text(encoding="utf-8")
        for name in (
            "global.css",
            "interior.css",
            "service-family.css",
            "inquiry-family.css",
            "spotlight.css",
            "spotlight-dialog.css",
            "inquiry.css",
            "service-visuals.css",
            "pages/service-detail.css",
            "pages/editorial.css",
            "pages/index.css",
        )
    )
    for token in (
        "--color-white",
        "--color-surface",
        "--color-focus",
        "--color-dialog-border",
        "--color-dialog-backdrop",
        "--color-field-bg",
        "--color-field-border",
        "--color-hero-copy",
        "--color-crumb",
        "--color-accent-light",
        "--type-control",
        "--type-compact",
        "--type-base",
        "--radius-xs",
        "--radius-button",
        "--radius-control",
        "--radius-sm",
        "--radius-md",
        "--radius-card",
        "--radius-dialog",
        "--radius-dialog-mobile",
        "--radius-panel",
        "--radius-spotlight",
        "--radius-pill",
        "--size-touch",
        "--size-control",
        "--container-max",
        "--shadow-dialog",
        "--shadow-form",
        "--shadow-focus",
        "--shadow-spotlight",
        "--duration-fast",
        "--duration-ui",
        "--duration-dialog",
        "--duration-spotlight",
        "--duration-preview",
        "--ease-enter",
        "--ease-standard",
    ):
        assert f"{token}:" in global_source
        assert f"var({token})" in shared_source
