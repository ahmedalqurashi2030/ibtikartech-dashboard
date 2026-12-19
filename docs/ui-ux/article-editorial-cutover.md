# Knowledge content cutover

- Existing Wagtail ArticlePage is the sole content source for /knowledge/ and its details.
- Migration 0004 imports an immutable snapshot of the six existing articles, including full body,
  table of contents, category, publication date, author, original image paths, SEO and related links.
  It refuses ambiguous existing pages rather than overwriting them. It does not delete existing data.
- The index and article records are editable through the Wagtail explorer under المقالات.
  Wagtail revisions, permissions and draft/publish/unpublish apply. The original HTML layout is
  editable through the legacy content field; new content uses Wagtail rich text. If a rich-text body
  is supplied, it takes precedence. The original formatted HTML remains available for rollback
  within the page revision. Images may be replaced through Wagtail's chooser.
- Old clean URLs and existing .html redirects remain stable. Additional slugs receive a clean URL.
  Published article URLs are included in the sitemap; unpublished URLs return 404.
- Before production rollout, back up PostgreSQL and media and run migrations and all tests on a
  restored copy; check that no conflicting index or slug already exists. Do not reverse migration
  0004: its contents may have been edited. If rollback is necessary, restore the verified backup
  with a compatible application release, retaining a separate export of any subsequent edits.

The previous JSON is retained only as historical source evidence. It is not consulted at runtime.
