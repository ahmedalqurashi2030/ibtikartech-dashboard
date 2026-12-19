import pytest
from django.urls import reverse

from apps.content.models import ArticleIndexPage, ArticlePage
from apps.public_preview.articles import safe_layout


@pytest.mark.django_db
def test_seeded_articles_are_editable_and_keep_original_urls(client):
    index = ArticleIndexPage.objects.get()
    assert ArticlePage.objects.child_of(index).count() == 6
    article = ArticlePage.objects.get(slug="store-launch")
    url = reverse("public_preview:article-store-launch")
    response = client.get(url)
    assert response.status_code == 200
    assert '<table class="article-table">' in response.content.decode()
    old_title = article.title
    article.title = "عنوان جديد للمقال"
    article.save_revision()
    assert old_title in client.get(url).content.decode()
    article.get_latest_revision().publish()
    assert "عنوان جديد للمقال" in client.get(url).content.decode()
    assert "عنوان جديد للمقال" in client.get("/knowledge/").content.decode()
    article.refresh_from_db()
    article.unpublish()
    assert client.get(url).status_code == 404
    assert url not in client.get("/sitemap.xml").content.decode()


@pytest.mark.django_db
def test_new_article_only_visible_after_publish(client):
    index = ArticleIndexPage.objects.get()
    article = ArticlePage(title="New editorial article", slug="new-editorial",
                          body="<p>New content</p>", live=False)
    index.add_child(instance=article)
    revision = article.save_revision()
    url = reverse("public_preview:article-detail", kwargs={"slug": article.slug})
    assert client.get(url).status_code == 404
    revision.publish()
    assert client.get(url).status_code == 200
    assert b"New content" in client.get(url).content
    assert b"New editorial article" in client.get("/knowledge/").content
    assert url in client.get("/sitemap.xml").content.decode()


def test_legacy_layout_does_not_execute_untrusted_html():
    result = safe_layout(
        '<p onclick="alert(1)">Text</p><a href="javascript:alert(1)">Link</a>'
        '<script>alert(1)</script><img src=x onerror=alert(1)>'
    )
    assert "onclick" not in result
    assert "javascript:" not in result
    assert "<script" not in result
    assert "<img" not in result
    assert "<p>Text</p>" in result


@pytest.mark.django_db
def test_wagtail_article_explorer_and_editor_requires_login(client, django_user_model):
    index = ArticleIndexPage.objects.get()
    article = ArticlePage.objects.get(slug="store-launch")
    edit_url = reverse("wagtailadmin_pages:edit", args=(article.pk,))
    assert client.get(edit_url).status_code == 302
    admin = django_user_model.objects.create_superuser(
        email="articles-test@example.com", password="test-only-password",
    )
    client.force_login(admin)
    assert client.get(reverse("wagtailadmin_explore", args=(index.pk,))).status_code == 200
    result = client.get(edit_url)
    assert result.status_code == 200
    assert b'name="legacy_html"' in result.content
    assert b'name="body"' in result.content
