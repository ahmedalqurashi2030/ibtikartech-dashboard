from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from django import template
from django.urls import reverse

from apps.public_preview.lavender import service_title

register = template.Library()


@register.simple_tag(takes_context=True)
def service_request(context, slug, source="service-detail"):
    """Use the managed WhatsApp link; keep the inquiry route as a safe fallback."""
    config = context.get("site_config")
    contact = getattr(config, "contact", None)
    url = urlsplit(getattr(contact, "whatsapp_url", "") or "")
    number = url.path.lstrip("/")
    if url.scheme == "https" and url.netloc == "wa.me" and number.isascii() and number.isdigit():
        params = dict(parse_qsl(url.query))
        message = params.get("text", "").strip() or "مرحبًا ابتكار تك"
        title = service_title(slug)
        params["text"] = f"{message}\nأرغب في طلب خدمة: {title}"
        return {
            "href": urlunsplit((url.scheme, url.netloc, url.path, urlencode(params), "")),
            "label": "اطلب الخدمة عبر واتساب",
            "event": "whatsapp_click",
        }
    query = urlencode({"service": slug, "source": source})
    return {
        "href": f"{reverse('public_preview:request')}?{query}",
        "label": "اطلب الخدمة",
        "event": "quote_request",
    }
