import pytest


@pytest.mark.django_db
@pytest.mark.parametrize(
    "path",
    [
        "/knowledge/",
        "/portfolio/",
        "/knowledge/product-page/",
        "/knowledge/store-launch/",
        "/knowledge/store-redesign/",
        "/knowledge/ecommerce-cost-saudi/",
        "/knowledge/website-cost-saudi/",
        "/knowledge/automation-first/",
    ],
)
def test_editorial_pages_use_the_lavender_shell(client, settings, path):
    settings.ENABLE_LAVENDER_FRONTEND = True
    response = client.get(path)
    assert response.status_code == 200
    html = response.content.decode()
    assert "/lavender/css/global.css" in html
    assert "/lavender/css/pages/editorial.css" in html
    assert html.count('id="main-content"') == 1
    assert html.count('rel="canonical"') == 1
    assert html.count('name="description"') == 1
    assert 'id="ibtikarSiteHeader"' not in html
    assert "/assets/css/pages/articles.css" not in html
    if path.startswith("/knowledge/") and path != "/knowledge/":
        assert 'property="og:type" content="article"' in html
        assert '"@type":"Article"' in html


@pytest.mark.django_db
def test_lavender_error_page_keeps_real_404_status(client, settings):
    settings.ENABLE_LAVENDER_FRONTEND = True
    response = client.get("/404/")
    assert response.status_code == 404
    assert b"/lavender/css/pages/editorial.css" in response.content
    assert b'content="noindex, follow"' in response.content
