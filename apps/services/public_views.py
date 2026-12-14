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
