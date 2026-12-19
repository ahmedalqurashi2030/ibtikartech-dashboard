# Ibtikar Tech editorial publishing
- The public layout is still rendered by Django. The authoritative article content is
  the EditorialArticle Wagtail snippet, not the legacy Wagtail ArticlePage type.
- In /control/ choose **مقالات الموقع**. Create a record with a unique slug, enter
  title, classification, summary, body, author/date and optional SEO and images.
  Use preview or save draft; only Publish makes the detail, catalog and sitemap public.
  After creation the form keeps the link slug fixed so existing links remain stable.
- Run python manage.py migrate before switching app processes to this version.
  Migration 0004 imports the six existing entries and never overwrites records on
  duplicate slugs. The imported cover, thumbnail, anchor links and complex markup
  are retained until the body is edited; the editor starts with the original text.
  Visually edited articles use the same shell and native rich-text formatting.
- For rollback redeploy the previous app build against the same database and retain
  migrations 0003–0004. Do not reverse the schema migration on a live site with edits.
  This keeps editor data intact while the prior build renders its prior static content.
