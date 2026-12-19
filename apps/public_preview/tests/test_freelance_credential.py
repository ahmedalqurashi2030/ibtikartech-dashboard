import pytest
from bs4 import BeautifulSoup


@pytest.mark.django_db
@pytest.mark.parametrize("path", ["/", "/tharaa/", "/contact/"])
def test_public_freelance_credential_shows_single_logo_and_number(client, path):
    response = client.get(path)
    assert response.status_code == 200
    page = BeautifulSoup(response.content, "html.parser")
    badges = page.select("footer .footer-credential")
    assert len(badges) == 1
    badge = badges[0]
    assert badge.select_one("img")["src"].endswith("freelance-logo.png")
    number = badge.select_one("bdi")
    assert number["dir"] == "ltr"
    assert number.get_text(strip=True) == "FL-389398534"
