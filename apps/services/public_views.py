from django.shortcuts import render
from django.views.decorators.http import require_safe

from apps.core.seo_views import page_not_found
from apps.public_preview.lavender import catalog_detail_context
from apps.public_preview.manifest import CATALOG_DETAIL_SLUGS
from apps.public_preview.views import render_public_page


def services(request):
    return render_public_page(request, "services.html", "services")


def store_launch(request):
    return render_public_page(request, "store-launch.html", "store-launch")


def storefront_customization(request):
    return render_public_page(
        request,
        "storefront-customization.html",
        "storefront-customization",
    )


def store_redesign(request):
    return render_public_page(request, "store-redesign.html", "store-redesign")


def product_page_optimization(request):
    return render_public_page(
        request,
        "product-page-optimization.html",
        "product-page-optimization",
    )


def ecommerce_growth(request):
    return render_public_page(request, "ecommerce-growth.html", "ecommerce-growth")


def ecommerce_support(request):
    return render_public_page(request, "ecommerce-support.html", "ecommerce-support")


def seo(request):
    return render_public_page(request, "seo.html", "seo")


@require_safe
def catalog_detail(request, slug):
    if slug not in CATALOG_DETAIL_SLUGS or not (context := catalog_detail_context(slug)):
        return page_not_found(request)
    return render(
        request,
        "public_preview/lavender/families/catalog_service_detail.html",
        {
            **context,
            "page_key": "catalog-detail",
            "meta_description": context["selected_service"]["desc"],
            "source_page_name": "catalog_service_detail.html",
        },
    )
