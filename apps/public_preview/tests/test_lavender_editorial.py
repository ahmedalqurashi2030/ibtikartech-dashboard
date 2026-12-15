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


@pytest.mark.django_db
def test_article_catalog_uses_approved_hero_and_single_card_component(client):
    from django.contrib.staticfiles import finders
    from django.urls import reverse
    response = client.get("/knowledge/")
    html = response.content.decode()
    articles = response.context["articles"]
    assert len(articles) == 6
    assert html.count("data-article-card") == len(articles)
    assert "editorial-art" in html and "data-article-search" in html
    assert \'class="article-tools" inert\' in html
    assert "عدد المقالات المعروضة: 6" in html
    assert "featured-article" not in html and "اختيار المحرر" not in html
    for item in articles:
        assert reverse(item["route"]) in html
        assert finders.find(item["thumb"])
        assert finders.find(item["cover"])
        detail = client.get(reverse(item["route"]))
        assert detail.status_code == 200
        assert detail.context["article"]["key"] == item["key"]
        template_names = {template.name for template in detail.templates}
        assert "public_preview/lavender/families/article_detail.html" in template_names
        assert len(detail.context["related_articles"]) == 2
        assert b'class="article-cover"' in detail.content
