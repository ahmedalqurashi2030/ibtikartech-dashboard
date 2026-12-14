import hashlib

from django.conf import settings
from django.core.cache import cache
from django.db import transaction
from django.http import HttpResponsePermanentRedirect, JsonResponse
from django.shortcuts import redirect, render
from django.urls import reverse
from django.utils import timezone
from django.views.decorators.http import require_safe

from apps.crm.models import Contact
from apps.sales.models import Inquiry
from apps.services.models import Service

from .forms import PublicInquiryForm
from .lavender import LAVENDER_PAGES, catalog_context, service_title
from .metadata import public_meta_description


def render_public_page(request, template_name: str, page_key: str, **extra_context):
    """Render the current public template for the canonical Django route."""
    context = {
        "page_key": page_key,
        "meta_description": public_meta_description(page_key),
        "source_page_name": template_name,
        **extra_context,
    }
    if settings.ENABLE_LAVENDER_FRONTEND:
        # Never silently render the retired design on the active public site.
        if page_key not in LAVENDER_PAGES:
            raise ValueError(f"Public page is not registered: {page_key}")
        context.update(catalog_context(page_key))
        return render(request, f"public_preview/lavender/pages/{template_name}", context)
    return render(request, f"public_preview/pages/{template_name}", context)


def home(request):
    return render_public_page(request, "index.html", "index")


def ecommerce(request):
    return render_public_page(request, "ecommerce.html", "ecommerce")


def websites(request):
    return render_public_page(request, "websites.html", "websites")


def brand_content(request):
    return render_public_page(request, "brand-content.html", "brand-content")


def growth(request):
    return render_public_page(request, "growth.html", "growth")


def custom_systems(request):
    return render_public_page(request, "custom-systems.html", "custom-systems")


def tharaa(request):
    return render_public_page(request, "tharaa.html", "tharaa")


def portfolio(request):
    return render_public_page(request, "portfolio.html", "portfolio")


def knowledge(request):
    return render_public_page(request, "knowledge.html", "knowledge")


def article_product_page(request):
    return render_public_page(request, "article-product-page.html", "article-product-page")


def article_store_launch(request):
    return render_public_page(request, "article-store-launch.html", "article-store-launch")


def article_store_redesign(request):
    return render_public_page(request, "article-store-redesign.html", "article-store-redesign")


def article_ecommerce_cost_saudi(request):
    return render_public_page(
        request,
        "article-ecommerce-cost-saudi.html",
        "article-ecommerce-cost-saudi",
    )


def article_website_cost_saudi(request):
    return render_public_page(
        request,
        "article-website-cost-saudi.html",
        "article-website-cost-saudi",
    )


def article_automation_first(request):
    return render_public_page(
        request,
        "article-automation-first.html",
        "article-automation-first",
    )


def about(request):
    return render_public_page(request, "about.html", "about")


def _inquiry_initial(request):
    service = request.GET.get("service", "")[:140]
    return {
        "service": service,
        "service_title": service_title(service) if settings.ENABLE_LAVENDER_FRONTEND else "",
        "source": request.GET.get("source", "website")[:120],
        "goal": request.GET.get("goal", "")[:120],
    }


@require_safe
def request_service(request):
    if not settings.ENABLE_LAVENDER_FRONTEND:
        response = redirect("public_preview:contact")
        query = request.GET.urlencode()
        if query:
            response["Location"] += f"?{query}"
        return response
    return render_public_page(
        request, "request.html", "request", inquiry_initial=_inquiry_initial(request)
    )


def contact(request):
    if request.method == "GET":
        return render_public_page(
            request, "contact.html", "contact", inquiry_initial=_inquiry_initial(request)
        )

    fingerprint = (
        f"{request.META.get('REMOTE_ADDR', '')}:{request.META.get('HTTP_USER_AGENT', '')[:120]}"
    )
    rate_key = f"public-inquiry:{hashlib.sha256(fingerprint.encode()).hexdigest()}"
    attempts = cache.get(rate_key, 0)
    if attempts >= 5:
        return JsonResponse(
            {
                "ok": False,
                "message": "تم تجاوز عدد المحاولات. حاول بعد دقيقة.",
            },
            status=429,
        )
    cache.set(rate_key, attempts + 1, timeout=60)

    form = PublicInquiryForm(request.POST)
    if not form.is_valid():
        return JsonResponse(
            {
                "ok": False,
                "message": "راجع الحقول المطلوبة ثم أعد الإرسال.",
                "errors": form.errors.get_json_data(),
            },
            status=400,
        )

    data = form.cleaned_data
    now = timezone.now()
    with transaction.atomic():
        contact_match = Contact.objects.none()
        if data["email"]:
            contact_match = Contact.objects.filter(email__iexact=data["email"])
        contact = contact_match.first() or Contact.objects.filter(phone=data["phone"]).first()
        if contact is None:
            contact = Contact.objects.create(
                full_name=data["full_name"],
                email=data["email"],
                phone=data["phone"],
                first_source=data["source"] or "website",
                first_contact_at=now,
                last_activity_at=now,
            )
        else:
            contact.full_name = data["full_name"]
            if data["email"]:
                contact.email = data["email"]
            contact.phone = data["phone"]
            contact.last_activity_at = now
            if not contact.first_contact_at:
                contact.first_contact_at = now
            if not contact.first_source:
                contact.first_source = data["source"] or "website"
            contact.save()

        service = (
            Service.objects.filter(slug=data["service"], is_active=True).first()
            if data["service"]
            else None
        )
        requirements = {
            "company": data["company"],
            "goal": data["goal"],
            "stage": data["stage"],
            "platform": data["platform"],
            "timeline": data["timeline"],
        }
        if settings.ENABLE_LAVENDER_FRONTEND and (
            requested_service := service_title(data["service"])
        ):
            requirements["requested_service"] = requested_service

        inquiry = Inquiry.objects.create(
            contact=contact,
            service=service,
            message=data["details"],
            source=data["source"] or "website",
            requirements_data=requirements,
        )

    return JsonResponse(
        {
            "ok": True,
            "reference": f"IBT-{inquiry.id.hex[:8].upper()}",
            "message": (
                "وصل طلبك إلى الفريق. سنراجع النطاق ونتواصل معك عبر بيانات التواصل المرسلة."
            ),
        },
        status=201,
    )


def legacy_page_redirect(request, route_name: str):
    """Move old *.html inbound URLs permanently to the canonical clean URL."""
    target = reverse(route_name)
    query_string = request.META.get("QUERY_STRING", "")
    if query_string:
        target = f"{target}?{query_string}"
    return HttpResponsePermanentRedirect(target)
