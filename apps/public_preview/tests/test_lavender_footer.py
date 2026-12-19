import re
from html.parser import HTMLParser
from pathlib import Path

import pytest
from django.test import RequestFactory
from wagtail.models import Site

from apps.content.models import SiteSettings


class FooterParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.in_footer = False
        self.footer_count = 0
        self.links = []
        self.images = []

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag == "footer" and attrs.get("class") == "footer":
            self.in_footer = True
            self.footer_count += 1
        if self.in_footer and tag == "a":
            self.links.append(attrs)
        if self.in_footer and tag == "img":
            self.images.append(attrs)

    def handle_endtag(self, tag):
        if tag == "footer":
            self.in_footer = False


@pytest.mark.django_db
@pytest.mark.parametrize("path", ["/", "/about/", "/services/", "/knowledge/", "/contact/"])
def test_shared_footer_uses_configured_social_links_and_original_credential(client, path):
    site = Site.find_for_request(RequestFactory().get("/", HTTP_HOST="testserver"))
    config = SiteSettings.for_site(site)
    config.instagram_url = "https://instagram.com/example"
    config.linkedin_url = "https://linkedin.com/company/example"
    config.x_url = ""
    config.phone_number = "+966511111111"
    config.whatsapp_number = "+966500000000"
    config.contact_email = "hello@example.com"
    config.save()
    response = client.get(path)
    assert response.status_code == 200
    parser = FooterParser()
    parser.feed(response.content.decode())
    assert parser.footer_count == 1
    social = {a.get("aria-label"): a for a in parser.links if a.get("aria-label")}
    assert social["Instagram"]["href"] == config.instagram_url
    assert social["LinkedIn"]["href"] == config.linkedin_url
    assert "X" not in social
    assert social["Instagram"]["rel"] == "noopener noreferrer"
    assert any(a.get("href", "").startswith("https://wa.me/966500000000") for a in parser.links)
    contacts = {a.get("data-analytics"): a for a in parser.links}
    assert contacts["phone_click"]["href"] == "tel:+966511111111"
    assert contacts["email_click"]["href"] == "mailto:hello@example.com"
    assert contacts["whatsapp_click"]["href"].startswith("https://wa.me/966500000000")
    floating = re.findall(r'<a class="site-whatsapp" href="([^"]+)"', response.content.decode())
    assert len(floating) == 1
    assert floating[0] == contacts["whatsapp_click"]["href"]
    assert 'data-analytics-label="زر واتساب الثابت"' in response.content.decode()
    footer_html = (
        response.content.decode().split('<footer class="footer">', 1)[1].split("</footer>", 1)[0]
    )
    for value in (config.phone_number, config.whatsapp_number, config.contact_email):
        assert f'<bdi dir="ltr">{value}</bdi>' in footer_html
    assert not any(a.get("data-analytics") == "quote_request" for a in parser.links)
    assert len(parser.images) == 1
    assert "freelance-logo" in parser.images[0]["src"]
    assert parser.images[0]["src"].endswith(".png")
    assert parser.images[0]["width"] == "160"
    assert parser.images[0]["height"] == "72"


def test_footer_css_has_one_shared_owner(settings):
    root = Path(settings.BASE_DIR) / "static/public_preview/lavender/css"
    for path in root.rglob("*.css"):
        source = path.read_text(encoding="utf-8")
        if path.name == "global.css":
            assert re.search(r"(?m)^\.footer \{", source)
        else:
            assert not re.search(r"\.foot(?:er|grid|bottom)\b", source), str(path)
