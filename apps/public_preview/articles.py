"""Public editorial content: only published Wagtail articles own these routes."""

import json
from html import escape
from html.parser import HTMLParser
from urllib.parse import urlsplit

from django.http import Http404
from django.shortcuts import render
from django.urls import reverse
from django.utils import formats, timezone
from django.utils.safestring import mark_safe

from apps.content.models import ARTICLE_CATEGORIES, ArticleIndexPage, ArticlePage
from apps.core.sitemaps import PUBLIC_SITE_ORIGIN

from .manifest import PUBLIC_PAGE_ROUTES

LEGACY_ROUTES = {
    name.removeprefix("article-"): f"public_preview:{name}"
    for _, name in PUBLIC_PAGE_ROUTES.values()
    if name.startswith("article-")
}


class LegacyLayoutParser(HTMLParser):
    """Allow only the harmless editorial markup used by imported articles."""

    tags = {
        "p", "h2", "h3", "h4", "div", "strong", "em", "b", "i", "ul", "ol", "li",
        "table", "thead", "tbody", "tr", "th", "td", "a", "nav", "blockquote", "br",
    }
    classes = {
        "article-callout", "article-steps", "article-step", "article-table-wrap",
        "article-table", "article-end", "articles-hero__actions", "btn", "primary", "btn-outline",
    }

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag not in self.tags:
            return
        safe_attrs = []
        for key, value in attrs:
            if value is None:
                continue
            if key == "class":
                value = " ".join(cls for cls in value.split() if cls in self.classes)
            elif key == "id" and value.isascii():
                if not value or not all(c.isalnum() or c in "-_" for c in value):
                    continue
            elif tag == "a" and key == "href":
                if any(c.isspace() or ord(c) < 32 or c == "\\" for c in value):
                    continue
                try:
                    parsed = urlsplit(value)
                except ValueError:
                    continue
                if not (
                    (value.startswith(("/", "#")) and not value.startswith("//")
                     and not parsed.netloc and not parsed.scheme)
                    or (parsed.scheme == "https" and parsed.netloc)
                ):
                    continue
            else:
                continue
            if value:
                safe_attrs.append(f' {key}="{escape(value, quote=True)}"')
        self.parts.append(f"<{tag}{''.join(safe_attrs)}>")

    def handle_endtag(self, tag):
        if tag in self.tags and tag != "br":
            self.parts.append(f"</{tag}>")

    def handle_data(self, data):
        self.parts.append(escape(data, quote=False))


def safe_layout(value):
    parser = LegacyLayoutParser()
    parser.feed(value or "")
    parser.close()
    return mark_safe("".join(parser.parts))


def published_articles():
    index = ArticleIndexPage.objects.live().public().first()
    if index is None:
        return ArticlePage.objects.none()
    return (
        ArticlePage.objects.child_of(index).live().public()
        .select_related("cover_image", "thumbnail_image")
        .order_by("path")
    )


def article_path(slug):
    if slug in LEGACY_ROUTES:
        return reverse(LEGACY_ROUTES[slug])
    return reverse("public_preview:article-detail", kwargs={"slug": slug})


def card(page):
    date = timezone.localtime(page.published_at).date()
    original_date = page.first_published_at
    date_label = (
        page.legacy_date_label
        if original_date and original_date.date() == page.published_at.date()
        and page.legacy_date_label
        else formats.date_format(date, "j F Y")
    )
    return {
        "key": page.legacy_key or f"article-{page.slug}",
        "route": LEGACY_ROUTES.get(page.slug),
        "url": article_path(page.slug),
        "title": page.title,
        "heading": page.heading or page.title,
        "excerpt": page.excerpt,
        "deck": page.deck or page.excerpt,
        "category": page.category,
        "category_label": page.get_category_display(),
        "author": page.author_name,
        "reading": page.reading,
        "date": date.isoformat(),
        "date_label": date_label,
        "thumb": page.legacy_thumb or "public_preview/lavender/visuals/hero-ecommerce.webp",
        "cover": page.legacy_cover or "public_preview/lavender/visuals/hero-ecommerce.webp",
        "thumbnail_image": page.thumbnail_image or page.cover_image,
        "cover_image": page.cover_image,
        "width": page.legacy_width,
        "height": page.legacy_height,
    }


def catalog():
    return {"articles": [card(page) for page in published_articles()],
            "article_categories": ARTICLE_CATEGORIES}


def detail_context(page):
    article = card(page)
    others = [card(other) for other in published_articles().exclude(pk=page.pk)]
    by_key = {item["key"]: item for item in others}
    related = [by_key[key] for key in page.legacy_related if key in by_key]
    related += [item for item in others if item not in related]
    structured = {
        "@context": "https://schema.org",
        "@type": "Article",
        "headline": page.title,
        "description": page.search_description or page.excerpt,
        "datePublished": article["date"],
        "dateModified": (page.last_published_at or page.published_at).date().isoformat(),
        "inLanguage": "ar-SA",
        "author": {"@type": "Organization", "name": page.author_name},
        "publisher": {"@type": "Organization", "@id": f"{PUBLIC_SITE_ORIGIN}/#organization",
                      "name": "ابتكار تك"},
        "mainEntityOfPage": f"{PUBLIC_SITE_ORIGIN}{article['url']}",
    }
    # Escape characters that could terminate the script element.
    schema = json.dumps(structured, ensure_ascii=False, separators=(",", ":"))
    schema = schema.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    return {
        "article": article, "related_articles": related[:2],
        "article_body": page.body,
        "article_legacy_html": safe_layout(page.legacy_html),
        "article_toc": safe_layout(page.legacy_toc),
        "article_seo_title": page.seo_title or f"{page.title} | ابتكار تك",
        "meta_description": page.search_description or page.excerpt,
        "article_schema": mark_safe(schema),
    }


def render_article(request, page, preview=False):
    context = detail_context(page)
    context.update(page_key=f"article-{page.slug}", article_preview=preview)
    return render(request, "public_preview/lavender/families/article_detail.html", context)


def find_article(slug):
    page = published_articles().filter(slug=slug).first()
    if page is None:
        raise Http404("Article not published")
    return page
