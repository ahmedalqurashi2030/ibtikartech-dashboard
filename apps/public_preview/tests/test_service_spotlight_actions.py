from urllib.parse import parse_qs, urlsplit

import pytest
from django.urls import reverse
from wagtail.models import Site

from apps.content.models import SiteSettings
from apps.public_preview.manifest import CATALOG_DETAIL_SLUGS


@pytest.mark.django_db
def test_spotlight_links_every_catalog_service_to_a_real_detail(client):
    response = client.get(reverse("services:index"))
    services = response.context["lavender_services"]
    assert len(services) == 18
    assert response.content.count(b"data-request-href=") == 18
    assert b'id="spot-details"' in response.content
    for service in services:
        path = reverse(f"services:{service['id']}")
        assert service["detail_url"] == path
        assert client.get(path).status_code == 200
    assert client.get("/services/not-a-real-service/").status_code == 404


@pytest.mark.django_db
def test_whatsapp_is_managed_and_carries_the_selected_service(client):
    from apps.public_preview.templatetags.lavender_service_actions import service_request

    response = client.get(reverse("services:index"))
    site = Site.find_for_request(response.wsgi_request)
    config = SiteSettings.for_site(site)
    config.whatsapp_number = "+966500000000"
    config.whatsapp_default_message = "مرحبًا"
    config.save()
    response = client.get(reverse("services:index"))
    action = service_request(
        {"site_config": response.context["site_config"]}, "store-launch", "spotlight"
    )
    parsed = urlsplit(action["href"])
    assert parsed.netloc == "wa.me"
    assert parsed.path == "/966500000000"
    assert "إطلاق متجر إلكتروني" in parse_qs(parsed.query)["text"][0]
    assert action["event"] == "whatsapp_click"
    assert b"https://wa.me/966500000000" in response.content
    for slug in ("store-launch", "corporate"):
        detail = client.get(reverse(f"services:{slug}"))
        assert detail.status_code == 200
        assert b"https://wa.me/966500000000" in detail.content
        assert b'data-analytics="whatsapp_click"' in detail.content
    assert service_request({}, "store-launch")["href"].startswith("/request/?service=")


@pytest.mark.django_db
@pytest.mark.parametrize("slug", CATALOG_DETAIL_SLUGS)
def test_catalog_detail_is_rendered_with_the_shared_family(client, slug):
    response = client.get(reverse(f"services:{slug}"))
    assert response.status_code == 200
    assert response.context["selected_service"]["id"] == slug
    assert response.content.count(b'id="main-content"') == 1
    assert b'data-frontend="lavender"' in response.content
    assert b'content="noindex, follow"' in response.content
