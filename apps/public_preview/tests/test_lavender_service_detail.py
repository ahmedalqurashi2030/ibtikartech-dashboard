import pytest
from django.urls import reverse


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
def test_service_detail_uses_lavender_and_keeps_request_choice(client, settings, slug):
    settings.ENABLE_LAVENDER_FRONTEND = True
    response = client.get(reverse(f"services:{slug}"))
    assert response.status_code == 200
    html = response.content.decode()
    assert "/lavender/css/pages/service-detail.css" in html
    assert "/lavender/js/service-detail.js" in html
    assert html.count('id="main-content"') == 1
    assert 'id="ibtikarSiteHeader"' not in html
    assert f"/request/?service={slug}" in html
    assert f"card-{slug}.webp" in html
    for key in ("problems", "fit", "scope", "deliverables", "exclusions"):
        assert f'data-service-decision-panel="{key}"' in html
    assert "/assets/css/pages/commerce-service-detail.css" not in html
    assert "/assets/js/commerce-service-detail.js" not in html
