"""Public content authority and Wagtail activation gates.

The public shell and non-editorial content remain Django-template owned.
The knowledge library uses published Wagtail ArticlePage records only;
its approved templates are presentation, not a second content source.
"""

from apps.public_preview.manifest import REQUIRED_PAGES

PUBLIC_CONTENT_OWNER = "django-templates"
SHARED_SETTINGS_OWNER = "wagtail-site-settings"
WAGTAIL_PAGE_BINDING = True
ARTICLE_CONTENT_OWNER = "wagtail-article-page"

PUBLIC_TEMPLATE_OWNED_PAGES = tuple(
    page for page in REQUIRED_PAGES
    if page != "knowledge.html" and not page.startswith("article-")
)
ACTIVE_SHARED_SETTING_MODELS = ("SiteSettings", "TrackingSettings")
EDITORIAL_PAGE_CANDIDATES = (
    "HomePage",
    "SolutionPage",
    "PlatformPage",
    "TharaaPage",
    "CaseStudyPage",
    "PortfolioPage",
    "AboutPage",
    "LegalPage",
    "LandingPage",
)

WAGTAIL_ACTIVATION_GATES = (
    "field-level source mapping",
    "content migration and rollback plan",
    "SEO and structured-data parity",
    "preview and publishing workflow",
    "route cutover without dual ownership",
    "rendering and visual regression approval",
)
