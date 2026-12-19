from django.urls import reverse
from wagtail import hooks
from wagtail.admin.menu import MenuItem

from .models import ArticleIndexPage


@hooks.register("construct_main_menu")
def add_articles_menu(request, menu_items):
    index = ArticleIndexPage.objects.first()
    if index is None:
        return
    permissions = index.permissions_for_user(request.user)
    if permissions.can_edit() or permissions.can_add_subpage():
        menu_items.append(
            MenuItem(
                "المقالات", reverse("wagtailadmin_explore", args=(index.pk,)),
                name="articles", icon_name="doc-full", order=350,
            )
        )
