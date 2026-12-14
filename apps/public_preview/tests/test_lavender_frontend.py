import re

import pytest
from django.test import Client
from django.urls import reverse

from apps.sales.models import Inquiry
from apps.services.choices import PriceType
from apps.services.models import Service, ServiceCategory

from .test_contact_submission import inquiry_payload


@pytest.mark.django_db
@pytest.mark.parametrize(
    "path",
    [
        "/",
        "/services/",
        "/ecommerce/",
        "/websites/",
        "/brand-content/",
        "/growth/",
        "/custom-systems/",
        "/tharaa/",
        "/about/",
        "/contact/",
        "/request/",
    ],
)
def test_review_renders_rtl_public_pages(client, settings, path):
    settings.ENABLE_LAVENDER_FRONTEND = True

    response = client.get(path)

    assert response.status_code == 200
    assert b'<html lang="ar" dir="rtl">' in response.content
    assert b'id="main-content"' in response.content
    assert b"/lavender/css/global.css" in response.content
    assert b'href="/knowledge/"' in response.content
    if path == "/services/":
        assert response.content.count(b"data-spot=") == 18
    if path == "/tharaa/":
        assert b"https://salla.com/themes/1609470678" in response.content
        assert b'data-device="desktop"' in response.content


@pytest.mark.django_db
def test_public_request_keeps_the_catalog_choice_and_writes_the_existing_inquiry(settings):
    settings.ENABLE_LAVENDER_FRONTEND = True
    client = Client(enforce_csrf_checks=True, HTTP_USER_AGENT="Lavender inquiry integration test")
    service = Service.objects.create(
        category=ServiceCategory.objects.create(name="المتاجر", slug="ecommerce"),
        name="إطلاق متجر",
        slug="store-launch",
        price_type=PriceType.QUOTE,
    )
    request = client.get(reverse("public_preview:request"), {"service": service.slug})
    token = re.search(rb'name="csrfmiddlewaretoken" value="([^"]+)"', request.content)[1].decode()

    assert b'<option value="store-launch" selected>' in request.content
    assert b'<meta name="robots" content="noindex, follow">' in request.content
    response = client.post(
        reverse("public_preview:contact"),
        inquiry_payload(service=service.slug, csrfmiddlewaretoken=token),
    )

    assert response.status_code == 201
    assert response.json()["reference"].startswith("IBT-")
    inquiry = Inquiry.objects.get()
    assert inquiry.service == service
    assert inquiry.contact.user is None
    assert inquiry.requirements_data["requested_service"] == "إطلاق متجر إلكتروني"


@pytest.mark.django_db
def test_review_preserves_indexed_knowledge_service_and_article_routes(client, settings):
    settings.ENABLE_LAVENDER_FRONTEND = True
    for path in ("/knowledge/", "/knowledge/store-launch/", "/services/store-launch/"):
        response = client.get(path)
        assert response.status_code == 200
        assert response.context["site_config"].seo.canonical_url.endswith(path)
    assert client.get("/services/unknown-service/").status_code == 404


@pytest.mark.django_db
def test_flag_defaults_to_established_site(client, settings):
    settings.ENABLE_LAVENDER_FRONTEND = False
    assert b"/lavender/css/global.css" not in client.get("/").content
    assert client.get("/request/?service=store-launch")["Location"] == (
        "/contact/?service=store-launch"
    )
