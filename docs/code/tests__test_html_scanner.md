# `tests/test_html_scanner.py` (139 lines)

HTML scanner (Section 9.3).

14 test functions.

## Code

```python
"""HTML scanner (Section 9.3)."""
from __future__ import annotations

from core import html_scanner as hs
from core.test_site_server import INDEX_HTML

BASE = "https://example.com/dir/page.html"
PAGE = """<!DOCTYPE html>
<html>
<head><title>  My
  Page </title></head>
<body>
<a href="about.html">About   us
   now</a>
<a href="/contact#team">Contact</a>
<a href="https://www.example.com/x">Same host</a>
<a href="https://other.org/y">Other host</a>
<a href="about.html">About again</a>
<a href="logo.html"><img src="img/logo.png" alt="Company logo"></a>
<a href="empty.html"></a>
<img src="img/photo.png">
<img src="img/line.png" alt="">
<img src="data:image/png;base64,AAAA" alt="inline">
<map><area href="region.html" alt="Region"></map>
</body>
</html>
"""


def by_raw(scan, raw):
    return next(link for link in scan.links if link.raw == raw)


def test_title_links_and_line_numbers():
    scan = hs.scan(PAGE, BASE)
    assert scan.title == "My Page"
    about = by_raw(scan, "about.html")
    assert about.url == "https://example.com/dir/about.html"
    assert about.text == "About us now"
    assert about.line == 6
    assert by_raw(scan, "https://other.org/y").line == 10


def test_images_with_line_numbers_and_alt_none_vs_empty():
    images = hs.scan(PAGE, BASE).images
    assert [(i.src.rsplit("/", 1)[-1], i.alt, i.line) for i in images[:3]] == [
        ("logo.png", "Company logo", 12), ("photo.png", None, 14), ("line.png", "", 15)]
    assert images[0].src == "https://example.com/dir/img/logo.png"
    assert images[3].skip_reason and images[3].alt == "inline"
    assert all(not i.skip_reason for i in images[:3])


def test_fragments_removed():
    assert by_raw(hs.scan(PAGE, BASE), "/contact#team").url == "https://example.com/contact"
    assert hs.absolute_url("x.html#part", BASE) == "https://example.com/dir/x.html"


def test_duplicates_counted_first_line_kept():
    scan = hs.scan(PAGE, BASE)
    about = [link for link in scan.links if link.url.endswith("/about.html")]
    assert len(about) == 1
    assert about[0].occurrences == 2 and about[0].line == 6 and about[0].text == "About us now"


def test_external_detection_ignores_www_and_case():
    scan = hs.scan(PAGE, BASE)
    assert by_raw(scan, "https://www.example.com/x").is_external is False
    assert by_raw(scan, "https://other.org/y").is_external is True
    assert by_raw(scan, "about.html").is_external is False
    assert hs.is_external("https://WWW.Example.COM/a", "https://example.com/") is False
    assert hs.host_key("https://www.Example.com:8080/a") == "example.com"


def test_link_text_from_image_alt_and_no_text():
    scan = hs.scan(PAGE, BASE)
    assert by_raw(scan, "logo.html").text == "Company logo"
    assert by_raw(scan, "empty.html").text == "(no text)"


def test_area_links():
    region = by_raw(hs.scan(PAGE, BASE), "region.html")
    assert region.url == "https://example.com/dir/region.html" and region.text == "Region"


def test_link_text_cut_to_80_chars():
    scan = hs.scan(f'<a href="a.html">{"x" * 200}</a>', BASE)
    assert len(scan.links[0].text) == 80


def test_base_href_changes_the_base_url():
    html = ('<html><head><base href="https://cdn.example.net/assets/"></head><body>'
            '<a href="a.html">A</a><img src="i.png" alt="i"></body></html>')
    scan = hs.scan(html, BASE)
    assert scan.links[0].url == "https://cdn.example.net/assets/a.html"
    assert scan.links[0].is_external is True
    assert scan.images[0].src == "https://cdn.example.net/assets/i.png"


def test_skipped_schemes_and_same_page_links():
    html = "".join(f'<a href="{href}">x</a>\n' for href in [
        "", "#top", "mailto:a@b.com", "tel:+123", "sms:+123", "javascript:void(0)",
        "data:text/plain,hi", "ftp://files.example.com/x", "MAILTO:b@c.com", "real.html"])
    scan = hs.scan(html, BASE)
    assert len(scan.links) == 10
    assert [bool(link.skip_reason) for link in scan.links] == [True] * 9 + [False]
    assert scan.links[0].skip_reason == hs.REASON_EMPTY_HREF
    assert scan.links[1].skip_reason == hs.REASON_SAME_PAGE
    assert "mailto:" in scan.links[2].skip_reason
    assert hs.skip_reason("page.html") == ""


def test_anchor_without_href_is_not_a_link_and_unclosed_link_is_kept():
    scan = hs.scan('<a name="x">anchor</a><a href="open.html">never closed', BASE)
    assert len(scan.links) == 1 and scan.links[0].text == "never closed"


def test_image_without_src_and_self_closing_tags():
    scan = hs.scan('<img alt="x"><img src="a.png" alt/><br/>', BASE)
    assert scan.images[0].skip_reason == "Image has no src"
    assert scan.images[1].alt == "" and scan.images[1].src.endswith("/dir/a.png")


def test_empty_html():
    scan = hs.scan("", BASE)
    assert scan.title == "" and scan.links == [] and scan.images == []
    assert hs.scan(None, BASE).links == []


def test_built_in_test_page():
    scan = hs.scan(INDEX_HTML, "http://127.0.0.1:8000/")
    assert scan.title == "QA Forge Test Page"
    assert len(scan.links) == 8
    assert [link.text for link in scan.links] == [
        "About us", "Old page", "Status page", "Moved page", "Staff area", "Back to top",
        "Email us", "Contact section"]
    assert sum(1 for link in scan.links if link.skip_reason) == 3
    assert [image.alt for image in scan.images] == ["QA Forge logo", None, "", "Team photo"]
    assert [image.line for image in scan.images] == [6, 7, 8, 9]
```
