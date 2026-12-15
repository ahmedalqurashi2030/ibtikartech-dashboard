import re

import pytest
from django.urls import reverse

from apps.public_preview.manifest import (
    LEGACY_PAGE_URL_NAMES,
    PAGE_URL_NAMES,
    RETIRED_PLATFORM_PAGES,
)


@pytest.mark.django_db
@pytest.mark.parametrize("page_name,pattern_name", PAGE_URL_NAMES.items())
def test_clean_named_public_routes_render(client, page_name, pattern_name):
    response = client.get(reverse(pattern_name))

    expected_status = 404 if page_name == "404.html" else 200
    assert response.status_code == expected_status
    html = response.content.decode()
    assert html.count('data-frontend="lavender"') == 1
    assert html.count('id="main-content"') == 1
    assert 'id="ibtikarSiteHeader"' not in html
    assert 'class="ibt-shell-footer"' not in html
    assert "data-shell-header" not in html
    assert "data-shell-footer" not in html
    assert re.search(r'(?:href|action)="[^"]+\.html(?:[?#][^"]*)?"', html) is None


@pytest.mark.django_db
@pytest.mark.parametrize("page_name,pattern_name", LEGACY_PAGE_URL_NAMES.items())
def test_legacy_html_routes_permanently_redirect_to_clean_urls(client, page_name, pattern_name):
    response = client.get(f"/{page_name}", follow=False)

    assert response.status_code == 301
    assert response["Location"] == reverse(pattern_name)


@pytest.mark.django_db
def test_root_is_the_named_homepage(client):
    response = client.get(reverse("public_preview:home"))

    assert response.status_code == 200
    assert reverse("public_preview:home") == "/"


@pytest.mark.django_db
def test_services_public_index_is_explicit_and_not_model_catalog(client):
    public_response = client.get(reverse("services:index"))

    assert reverse("services:index") == "/services/"
    assert public_response.status_code == 200
    assert client.get("/services/catalog/").status_code == 404
    assert client.get("/services/a-random-model-slug/").status_code == 404


@pytest.mark.django_db
@pytest.mark.parametrize("retired_page", RETIRED_PLATFORM_PAGES)
def test_retired_platform_pages_are_not_restored(client, retired_page):
    response = client.get(f"/{retired_page}")
    assert response.status_code == 404


@pytest.mark.django_db
def test_public_pages_use_django_static_asset_prefix(client):
    response = client.get(reverse("services:index"))

    assert response.status_code == 200
    html = response.content.decode()
    assert "/static/public_preview/lavender/" in html
    assert 'src="assets/' not in html
    assert 'href="assets/' not in html
