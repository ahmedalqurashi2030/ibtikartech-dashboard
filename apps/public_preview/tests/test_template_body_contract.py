import re
from pathlib import Path

from django.conf import settings

from apps.public_preview.manifest import (
    PAGE_URL_NAMES,
    PUBLIC_PAGE_ROUTES,
    REQUIRED_PAGES,
    SERVICE_PAGE_ROUTES,
)
from apps.public_preview.template_contract import (
    BASE_TEMPLATE_PARENT,
    FAMILY_ALLOWED_PARTIALS,
    FAMILY_EXTENSION_BLOCKS,
    FAMILY_REQUIRED_BLOCKS,
    FAMILY_REQUIRED_MARKERS,
    PAGE_ALLOWED_PARTIALS,
    block_tag,
    extends_tag,
    page_parent,
)

TEMPLATES_DIR = Path(settings.BASE_DIR) / "templates" / "public_preview"
PAGES_DIR = TEMPLATES_DIR / "pages"
BASE_TEMPLATE = TEMPLATES_DIR / "base.html"
COMPONENTS_DIR = TEMPLATES_DIR / "components"


def _family_path(parent: str) -> Path:
    return Path(settings.BASE_DIR) / "templates" / parent


def _shared_template_sources() -> list[Path]:
    components = [
        COMPONENTS_DIR / name
        for name in ("header.html", "mobile_menu.html", "footer.html")
    ]
    families = [_family_path(parent) for parent in FAMILY_REQUIRED_BLOCKS]
    return [*components, *families]


def _known_clean_paths() -> dict[str, str]:
    paths = {"/services/": "services:index"}
    for page_name, (route, _view_name) in PUBLIC_PAGE_ROUTES.items():
        paths[f"/{route}" if route else "/"] = PAGE_URL_NAMES[page_name]
    for page_name, (route, _view_name) in SERVICE_PAGE_ROUTES.items():
        paths[f"/services/{route}"] = PAGE_URL_NAMES[page_name]
    return paths


KNOWN_CLEAN_PATHS = _known_clean_paths()


def test_public_children_use_an_approved_presentation_contract():
    for page_name in REQUIRED_PAGES:
        source = (PAGES_DIR / page_name).read_text(encoding="utf-8")
        parent = page_parent(page_name)

        assert source.lstrip().startswith(extends_tag(parent)), page_name
        assert "{% block content %}" not in source, page_name
        assert "{% block page_scripts %}" not in source, page_name
        assert "page_scripts" not in source, page_name

        if parent == BASE_TEMPLATE_PARENT:
            assert source.count("{% block body %}") == 1, page_name
        else:
            assert source.count("{% block body %}") == 0, page_name
            for block_name in FAMILY_REQUIRED_BLOCKS[parent]:
                assert source.count(block_tag(block_name)) == 1, (
                    page_name,
                    block_name,
                )

        # Page content never owns the global shell or imports arbitrary partials.
        includes = tuple(re.findall(r'{%\s*include\s+"([^"]+)"', source))
        assert includes == PAGE_ALLOWED_PARTIALS.get(page_name, ()), page_name
        assert 'id="ibtikarSiteHeader"' not in source, page_name
        assert 'class="ibt-shell-footer"' not in source, page_name


def test_public_base_owns_the_global_shell():
    base = BASE_TEMPLATE.read_text(encoding="utf-8")

    assert '{% block body %}{% endblock %}' in base
    assert "{% block content %}" not in base
    assert "{% block page_scripts %}" not in base
    assert "page_scripts" not in base

    for component in ("document_head.html", "header.html", "footer.html", "runtime.html"):
        assert f'include "public_preview/components/{component}"' in base
        assert (COMPONENTS_DIR / component).is_file()

    document_head = (COMPONENTS_DIR / "document_head.html").read_text(encoding="utf-8")
    assert document_head.count('name="description"') == 1
    assert document_head.count('rel="canonical"') == 1


def test_approved_family_templates_own_one_stable_page_structure():
    include_pattern = re.compile(r'{%\s*include\s+"([^"]+)"')

    for parent, required_blocks in FAMILY_REQUIRED_BLOCKS.items():
        path = _family_path(parent)
        source = path.read_text(encoding="utf-8")

        assert source.lstrip().startswith(extends_tag(BASE_TEMPLATE_PARENT)), parent
        assert source.count("{% block body %}") == 1, parent

        allowed_partials = set(FAMILY_ALLOWED_PARTIALS[parent])
        actual_partials = include_pattern.findall(source)
        assert set(actual_partials) <= allowed_partials, (parent, actual_partials)
        for partial in allowed_partials:
            assert actual_partials.count(partial) == 1, (parent, partial)
            assert (Path(settings.BASE_DIR) / "templates" / partial).is_file(), partial

        for marker in FAMILY_REQUIRED_MARKERS[parent]:
            assert source.count(marker) == 1, (parent, marker)

        for block_name in required_blocks:
            assert source.count(block_tag(block_name)) == 1, (
                parent,
                block_name,
            )

        for block_name in FAMILY_EXTENSION_BLOCKS[parent]:
            assert source.count(block_tag(block_name)) == 1, (
                parent,
                block_name,
            )

        if "service_after_main" in FAMILY_EXTENSION_BLOCKS[parent]:
            assert source.index("</main>") < source.index(
                block_tag("service_after_main")
            )
            assert source.index(block_tag("service_after_main")) < source.index(
                block_tag("service_scripts")
            )


def test_service_detail_children_keep_explicit_asset_and_after_main_exceptions():
    product_source = (
        PAGES_DIR / "product-page-optimization.html"
    ).read_text(encoding="utf-8")

    # Product detail now inherits shared family owners and declares only its
    # route-specific exceptions. It must not duplicate the full family bundle.
    assert product_source.count(block_tag("service_styles")) == 0
    assert product_source.count(block_tag("service_scripts")) == 0
    assert product_source.count(block_tag("service_page_styles_before_family")) == 1
    assert product_source.count(block_tag("service_page_styles")) == 1
    assert product_source.count(block_tag("service_route_scripts_before_tail")) == 1
    assert product_source.count(block_tag("service_family_primitives_styles")) == 1
    assert product_source.count(block_tag("service_family_primitives_scripts")) == 1

    for asset in (
        "product-page.css",
        "source-product-page.js",
        "approved-source.js",
    ):
        assert product_source.count(asset) == 1, asset

    # Retired legacy presentation layers must not return to Product.
    assert "source-product-page.css" not in product_source
    assert "approved-source.css" not in product_source

    # Foundation and shared family assets have exactly one canonical owner.
    for inherited_asset in (
        "tokens.css",
        "commerce-service-detail.css",
        "continuous-flow.css",
        "frontend-final.css",
        "launch-readiness.css",
        "section-layout-refinement-v2.css",
        "service-related-cards.css",
        "page-shell.js",
        "site-config.js",
        "modules/analytics.js",
        "ibtikar-shell.js",
        "app.js",
        "commerce-service-detail.js",
        "service-related-cards.js",
        "service-primitives.css",
        "service-primitives.js",
    ):
        assert inherited_asset not in product_source, inherited_asset

    sticky_cta_markers = {
        "storefront-customization.html": 'class="service-sticky-cta"',
        "product-page-optimization.html": 'class="sticky-service-cta"',
    }
    for page_name, marker in sticky_cta_markers.items():
        source = (PAGES_DIR / page_name).read_text(encoding="utf-8")
        assert source.count(block_tag("service_after_main")) == 1, page_name
        assert source.count(marker) == 1, page_name



def test_article_detail_children_keep_page_owned_seo_and_semantic_content():
    article_pages = (
        "article-product-page.html",
        "article-store-launch.html",
        "article-store-redesign.html",
        "article-ecommerce-cost-saudi.html",
        "article-website-cost-saudi.html",
        "article-automation-first.html",
    )
    for page_name in article_pages:
        source = (PAGES_DIR / page_name).read_text(encoding="utf-8")
        metadata = block_tag("article_head_metadata")
        structured_data = block_tag("article_structured_data")
        content = block_tag("article_content")

        assert source.count(metadata) == 1, page_name
        assert source.count(structured_data) == 1, page_name
        assert source.count(content) == 1, page_name
        assert source.count("<title>") == 1, page_name
        # Route-owned descriptions render once from document_head.html.
        assert source.count('name="description"') == 0, page_name
        assert source.count('property="og:type" content="article"') == 1, page_name
        assert source.count('type="application/ld+json"') == 1, page_name
        assert source.count("<article>") == 1, page_name
        assert source.count('class="article-body"') == 1, page_name
        # Related-content sections are editorially optional.


def test_known_internal_page_links_use_django_named_urls_in_templates():
    sources = [
        *(PAGES_DIR / page_name for page_name in REQUIRED_PAGES),
        *_shared_template_sources(),
    ]

    for path in sources:
        source = path.read_text(encoding="utf-8")
        for clean_path, route_name in KNOWN_CLEAN_PATHS.items():
            literal = re.compile(
                rf'(?:href|action)=(["\']){re.escape(clean_path)}(?:[?#][^"\']*)?\1'
            )
            assert literal.search(source) is None, (
                f"{path.relative_to(settings.BASE_DIR)} contains literal internal route "
                f"{clean_path}; use {{% url '{route_name}' %}} instead"
            )


def test_named_url_tags_cover_all_public_route_names():
    sources = [
        *(PAGES_DIR / page_name for page_name in REQUIRED_PAGES),
        *_shared_template_sources(),
    ]
    combined = "\n".join(path.read_text(encoding="utf-8") for path in sources)

    # This is a routing-contract guard, not a requirement that every route must
    # appear in every page. Any rendered cross-page link must use a known name.
    for route_name in set(PAGE_URL_NAMES.values()):
        if route_name in combined:
            assert f"{{% url '{route_name}' %}}" in combined
