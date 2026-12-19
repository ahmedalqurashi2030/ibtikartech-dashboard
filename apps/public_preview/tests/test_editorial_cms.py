import json

import pytest
from bs4 import BeautifulSoup
from django.urls import reverse

from apps.content.editorial import EditorialArticle
from apps.public_preview.content_contract import PUBLIC_EDITORIAL_CONTENT_OWNER


def _new_draft():
    return EditorialArticle.objects.create(
        title="مقال تجريبي لم يُنشر",
        slug="editorial-draft-test",
        category="growth",
        excerpt="ملخص تجريبي",
        body="<h2>عنوان القسم</h2><p>النص الأول</p>",
        live=False,
    )


@pytest.mark.django_db
def test_seed_retains_original_assets_anchors_and_routes(client):
    assert PUBLIC_EDITORIAL_CONTENT_OWNER == "wagtail-editorial-articles"
    assert EditorialArticle.objects.filter(live=True).count() == 6
    url = reverse("public_preview:article-store-launch")
    article = EditorialArticle.objects.get(slug="store-launch")
    assert article.get_absolute_url() == url
    response = client.get(url)
    assert response.status_code == 200
    assert b'class="article-table"' in response.content
    assert b'id="before-build"' in response.content
    assert b'href="#before-build"' in response.content
    assert response.context["article"]["cover"] == article.seed_cover
    assert article.seo_description in response.content.decode()


@pytest.mark.django_db
def test_wagtail_publish_drafts_revisions_and_unpublish_control_public_output(client):
    article = _new_draft()
    url = article.get_absolute_url()
    draft = article.save_revision()
    assert client.get(url).status_code == 404
    assert url not in client.get("/knowledge/").content.decode()
    assert url not in client.get("/sitemap.xml").content.decode()

    draft.publish()
    article.refresh_from_db()
    assert article.live
    assert url in client.get("/knowledge/").content.decode()
    assert url in client.get("/sitemap.xml").content.decode()
    page = client.get(url)
    assert page.status_code == 200
    assert "النص الأول" in page.content.decode()
    assert "عنوان القسم" in page.content.decode()

    article.title = "عنوان المراجعة الجديدة"
    article.body = "<h2>عنوان جديد</h2><p>محتوى التعديل فقط</p>"
    article.seo_description = "وصف المقال بعد النشر"
    revision = article.save_revision()
    assert "محتوى التعديل فقط" not in client.get(url).content.decode()

    revision.publish()
    page = client.get(url)
    assert "محتوى التعديل فقط" in page.content.decode()
    soup = BeautifulSoup(page.content, "html.parser")
    assert soup.select_one('meta[name="description"]')["content"] == "وصف المقال بعد النشر"
    article_json = [
        json.loads(tag.string)
        for tag in soup.select('script[type="application/ld+json"]')
        if tag.string and '"@type":"Article"' in tag.string
    ][0]
    assert article_json["headline"] == "عنوان المراجعة الجديدة"
    assert article_json["mainEntityOfPage"].endswith(url)

    article.refresh_from_db()
    article.unpublish()
    assert client.get(url).status_code == 404
    assert url not in client.get("/sitemap.xml").content.decode()
    assert url not in client.get("/knowledge/").content.decode()


@pytest.mark.django_db
def test_staff_can_open_editor_and_preview_draft_with_public_design(admin_client):
    article = _new_draft()
    article.save_revision()
    namespace = "wagtailsnippets_content_editorialarticle"
    url = reverse(f"{namespace}:edit", args=[article.pk])
    assert admin_client.get(url).status_code == 200
    preview = article.serve_preview(admin_client.get(url).wsgi_request, "")
    html = preview.render().content.decode()
    assert "النص الأول" in html
    assert 'content="noindex, nofollow"' in html
    assert "editorial-article" in html


@pytest.mark.django_db
def test_wagtail_form_saves_draft_then_publishes_without_renaming_url(admin_client, client):
    from wagtail.admin.rich_text.converters.contentstate import ContentstateConverter

    from apps.content.editorial import ARTICLE_FEATURES

    namespace = "wagtailsnippets_content_editorialarticle"
    add_url = reverse(f"{namespace}:add")
    assert client.get(add_url).status_code == 302
    body = ContentstateConverter(features=ARTICLE_FEATURES).from_database_format(
        "<h2>عنوان للتجربة</h2><p>نص من نموذج لوحة التحكم</p>"
    )
    form = {
        "title": "تجربة نموذج المقالات",
        "slug": "form-editorial-test",
        "category": "growth",
        "excerpt": "ملخص المقال التجريبي",
        "author": "فريق ابتكار تك",
        "date": "2026-12-19",
        "body": body,
    }
    saved = admin_client.post(add_url, form)
    assert saved.status_code == 302, saved.context and saved.context["form"].errors
    article = EditorialArticle.objects.get(slug="form-editorial-test")
    assert not article.live
    article_url = article.get_absolute_url()
    assert client.get(article_url).status_code == 404

    edit_url = reverse(f"{namespace}:edit", args=[article.pk])
    edit = admin_client.get(edit_url)
    assert edit.context["form"].fields["slug"].disabled
    published = admin_client.post(
        edit_url, {**form, "slug": "different-slug", "action-publish": "action-publish"}
    )
    assert published.status_code == 302, published.context and published.context["form"].errors
    article.refresh_from_db()
    assert article.live
    assert article.get_absolute_url() == article_url
    assert "نص من نموذج لوحة التحكم" in client.get(article_url).content.decode()
