"""Public presentation of published Wagtail editorial records."""

import json

from bs4 import BeautifulSoup
from django.shortcuts import get_object_or_404
from django.templatetags.static import static
from django.urls import reverse
from django.utils.formats import date_format
from django.utils.safestring import mark_safe
from django.utils.text import slugify
from wagtail.rich_text import expand_db_html

from apps.content.editorial import ARTICLE_CATEGORIES, EditorialArticle
from apps.core.sitemaps import PUBLIC_SITE_ORIGIN
from apps.public_preview.manifest import PUBLIC_PAGE_ROUTES

LEGACY_ROUTES = {
    path.rstrip("/").split("/")[-1]: f"public_preview:{name}"
    for path, name in PUBLIC_PAGE_ROUTES.values()
    if name.startswith("article-")
}
DEFAULT_COVER = "public_preview/lavender/visuals/hero-ecommerce.webp"


def articles_live():
    return EditorialArticle.objects.filter(live=True).select_related(
        "cover_image", "thumbnail_image"
    )


def _card(record):
    return {
        "key": f"article-{record.slug}",
        "url": record.get_absolute_url(),
        "route": LEGACY_ROUTES.get(record.slug, "public_preview:article"),
        "title": record.title,
        "heading": record.heading or record.title,
        "category": record.category,
        "category_label": record.get_category_display(),
        "excerpt": record.excerpt,
        "deck": record.deck or record.excerpt,
        "reading": record.reading,
        "date": record.date.isoformat(),
        "date_label": (
            record.seed_date_label
            if record.date == record.seed_date
            else date_format(record.date, "j F Y")
        ),
        "author": record.author,
        "thumb": record.seed_thumbnail or DEFAULT_COVER,
        "width": record.seed_width,
        "height": record.seed_height,
        "cover": record.seed_cover or DEFAULT_COVER,
        "thumbnail_image": record.thumbnail_image or record.cover_image,
        "cover_image": record.cover_image,
    }


def catalog_editorial_context():
    return {
        "articles": [_card(record) for record in articles_live()],
        "article_categories": ARTICLE_CATEGORIES,
    }


def load_public_article(slug):
    return get_object_or_404(articles_live(), slug=slug)


def _body_and_toc(record):
    if record.seed_html and record.body == record.seed_rich_text:
        # This snapshot is imported exclusively by the repository's data migration.
        return mark_safe(record.seed_html), record.seed_toc
    # Draftail serializes and sanitizes editor input; Wagtail resolves its internal links.
    doc = BeautifulSoup(expand_db_html(record.body), "html.parser")
    toc = []
    used = set()
    for h2 in doc.find_all("h2"):
        label = h2.get_text(" ", strip=True)
        if not label:
            continue
        base = slugify(label, allow_unicode=True) or "section"
        anchor = base
        suffix = 2
        while anchor in used:
            anchor = f"{base}-{suffix}"
            suffix += 1
        used.add(anchor)
        h2["id"] = anchor
        toc.append((anchor, label))
    return mark_safe(str(doc)), toc


def article_detail_context(record):
    card = _card(record)
    pool = articles_live().exclude(pk=record.pk)
    selected = {a.slug: a for a in pool.filter(slug__in=record.seed_related)}
    related = [selected[slug] for slug in record.seed_related if slug in selected]
    if len(related) < 2:
        excluded = [a.pk for a in related]
        related.extend(
            pool.filter(category=record.category).exclude(pk__in=excluded)[: 2 - len(related)]
        )
    if len(related) < 2:
        related.extend(pool.exclude(pk__in=[a.pk for a in related])[: 2 - len(related)])
    body, toc = _body_and_toc(record)
    canonical = f"{PUBLIC_SITE_ORIGIN}{card['url']}"
    description = record.seo_description or record.excerpt
    title = record.seo_title or f"{record.title} | ابتكار تك"
    updated = (
        record.last_published_at.date().isoformat() if record.last_published_at else card["date"]
    )
    schema = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": record.title,
        "description": description,
        "datePublished": card["date"],
        "dateModified": updated,
        "inLanguage": "ar-SA",
        "author": {
            "@type": "Organization",
            "name": record.author,
            "url": f"{PUBLIC_SITE_ORIGIN}/about/",
        },
        "publisher": {
            "@type": "Organization",
            "@id": f"{PUBLIC_SITE_ORIGIN}/#organization",
            "name": "ابتكار تك",
        },
        "isPartOf": {"@id": f"{PUBLIC_SITE_ORIGIN}/#website"},
        "mainEntityOfPage": canonical,
    }
    if not record.cover_image:
        schema["image"] = f"{PUBLIC_SITE_ORIGIN}{static(card['cover'])}"
    safe_schema = json.dumps(schema, ensure_ascii=False, separators=(",", ":")).translate(
        {ord("<"): r"\u003c", ord(">"): r"\u003e", ord("&"): r"\u0026"}
    )
    return {
        "article": card,
        "related_articles": [_card(a) for a in related[:2]],
        "article_body": body,
        "article_toc": toc,
        "article_structured_data": mark_safe(safe_schema),
        "editorial_title": title,
        "meta_description": description,
        "editorial_url": canonical,
        "seo_breadcrumbs": (
            {"name": "الرئيسية", "url": PUBLIC_SITE_ORIGIN + reverse("public_preview:home")},
            {"name": "المقالات", "url": PUBLIC_SITE_ORIGIN + reverse("public_preview:knowledge")},
            {"name": record.title, "url": canonical},
        ),
    }
