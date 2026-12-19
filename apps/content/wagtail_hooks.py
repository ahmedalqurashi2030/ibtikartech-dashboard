from wagtail.snippets.models import register_snippet
from wagtail.snippets.views.snippets import SnippetViewSet

from .editorial import EditorialArticle


class EditorialArticleViewSet(SnippetViewSet):
    model = EditorialArticle
    icon = "doc-full"
    add_to_admin_menu = True
    menu_label = "مقالات الموقع"
    menu_order = 210
    list_display = ("title", "category", "date", "live")
    list_filter = ("category", "live")
    search_fields = ("title", "excerpt", "slug")
    inspect_view_enabled = True


register_snippet(EditorialArticleViewSet)
