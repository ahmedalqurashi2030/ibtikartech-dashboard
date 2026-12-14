import pytest
from django.urls import reverse

from apps.crm.models import Contact
from apps.sales.models import Inquiry


def inquiry_payload(**overrides):
    payload = {
        "full_name": "أحمد القحطاني",
        "phone": "0501234567",
        "email": "ahmed@example.com",
        "company": "متجر أحمد",
        "goal": "تطوير متجر قائم",
        "stage": "جاهز للتنفيذ",
        "platform": "سلة",
        "timeline": "خلال شهر",
        "details": "نحتاج تحسين تجربة المتجر وصفحة المنتج.",
        "source": "website-test",
        "service": "",
        "ibt_website": "",
    }
    payload.update(overrides)
    return payload


@pytest.mark.django_db
def test_contact_post_creates_contact_and_inquiry_without_account(client):
    response = client.post(reverse("public_preview:contact"), inquiry_payload())

    assert response.status_code == 201
    assert response.json()["ok"] is True
    assert response.json()["reference"].startswith("IBT-")
    contact = Contact.objects.get()
    inquiry = Inquiry.objects.get()
    assert contact.user is None
    assert contact.phone == "0501234567"
    assert inquiry.contact == contact
    assert inquiry.source == "website-test"
    assert inquiry.requirements_data["platform"] == "سلة"


@pytest.mark.django_db
def test_contact_post_reuses_existing_contact(client):
    first = client.post(reverse("public_preview:contact"), inquiry_payload())
    second = client.post(
        reverse("public_preview:contact"),
        inquiry_payload(full_name="أحمد المحدّث", details="طلب ثانٍ"),
    )

    assert first.status_code == second.status_code == 201
    assert Contact.objects.count() == 1
    assert Inquiry.objects.count() == 2
    assert Contact.objects.get().full_name == "أحمد المحدّث"


@pytest.mark.django_db
def test_contact_post_rejects_invalid_and_honeypot_submissions(client):
    invalid = client.post(reverse("public_preview:contact"), inquiry_payload(phone="123"))
    spam = client.post(
        reverse("public_preview:contact"), inquiry_payload(ibt_website="bot.example")
    )

    assert invalid.status_code == 400
    assert invalid.json()["ok"] is False
    assert invalid.json()["errors"]["phone"][0]["message"] == "أدخل رقم تواصل صحيحًا."
    assert spam.status_code == 400
    assert Contact.objects.count() == 0
    assert Inquiry.objects.count() == 0


def test_live_conversion_template_keeps_explicit_endpoint_and_measurement(settings):
    root = settings.BASE_DIR / "templates/public_preview"
    form = (root / "components/inquiry_form.html").read_text(encoding="utf-8")
    assert 'data-success-event="inquiry_submitted"' in form
    assert 'data-analytics="inquiry_submitted"' not in form
    assert "{% csrf_token %}" in form
    assert "data-submit-endpoint" in form
    for name in ("contact", "request"):
        page = (root / f"lavender/pages/{name}.html").read_text(encoding="utf-8")
        assert "public_preview/lavender/js/inquiry.js" in page
