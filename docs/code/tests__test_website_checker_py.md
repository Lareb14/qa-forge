# `tests/test_website_checker.py` (434 lines)

Website checker (Section 9). No test uses the internet.

32 test functions.

## Code

```python
"""Website checker (Section 9). No test uses the internet."""
from __future__ import annotations

import socket
import ssl
import urllib.error
from collections import Counter

import pytest

from core import website_checker as wc
from core.models import AltStatus, LinkCategory, Verdict
from core.website_checker import FetchResponse

PAGE_URL = "https://site.test/"
HTML_HEADERS = {"content-type": "text/html; charset=utf-8"}


class FakeFetcher:
    """Fetcher that answers from a table and records every call."""

    def __init__(self, html, statuses=None, page_ms=(420,), head_statuses=None):
        self.html = html
        self.statuses = statuses or {}
        self.head_statuses = head_statuses or {}
        self.page_ms = list(page_ms)
        self.calls = []
        self.page_gets = 0

    def __call__(self, method, url, timeout_s, max_bytes):
        self.calls.append((method, url))
        if url == PAGE_URL:
            elapsed = self.page_ms[min(self.page_gets, len(self.page_ms) - 1)]
            self.page_gets += 1
            return FetchResponse(200, url, dict(HTML_HEADERS), self.html.encode("utf-8"),
                                 elapsed, elapsed // 2, "")
        if method == "HEAD" and url in self.head_statuses:
            return FetchResponse(self.head_statuses[url], url, {}, b"", 5, 5, "")
        status = self.statuses.get(url, 200)
        if status is None:
            return FetchResponse(None, url, {}, b"", 5, 0, "Domain not found")
        if isinstance(status, tuple):
            return FetchResponse(status[0], status[1], {}, b"", 5, 5, "")
        return FetchResponse(status, url, {}, b"", 5, 5, "")


def page(body, title="Home"):
    return ('<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">'
            '<meta name="viewport" content="width=device-width, initial-scale=1">'
            f'<meta name="description" content="A test page."><title>{title}</title></head>'
            f"<body><h1>{title}</h1>{body}</body></html>")


def link_by(check, ending):
    return next(link for link in check.links if link.url.endswith(ending))


# ---- the built-in test page (Section 14.3) ----

def test_built_in_test_page_exact_result(test_site):
    check = wc.check_website(test_site.url)
    assert check.title == "QA Forge Test Page" and check.status_code == 200
    assert len(check.links) == 8
    categories = Counter(link.category for link in check.links)
    assert categories == {LinkCategory.SKIPPED: 3, LinkCategory.OK: 1, LinkCategory.REDIRECT: 1,
                          LinkCategory.BROKEN_4XX: 1, LinkCategory.BROKEN_5XX: 1,
                          LinkCategory.BLOCKED: 1}
    assert link_by(check, "about.html").category == LinkCategory.OK
    assert link_by(check, "missing.html").status_code == 404
    assert link_by(check, "/server-error").status_code == 500
    redirect = link_by(check, "/redirect")
    assert redirect.category == LinkCategory.REDIRECT and redirect.final_url.endswith("about.html")
    assert link_by(check, "/private").status_code == 403
    skipped = [link.url for link in check.links if link.category == LinkCategory.SKIPPED]
    assert skipped == ["#top", "mailto:test@example.com", "#contact"]
    assert len(check.images) == 4
    assert Counter(i.alt_status for i in check.images) == {
        AltStatus.OK: 2, AltStatus.MISSING: 1, AltStatus.EMPTY: 1}
    assert next(i for i in check.images if i.alt_status == AltStatus.MISSING).src.endswith(
        "photo.png")
    assert next(i for i in check.images if i.alt_status == AltStatus.EMPTY).src.endswith(
        "divider.png")
    broken_images = [i for i in check.images if i.category == LinkCategory.BROKEN_4XX]
    assert len(broken_images) == 1 and broken_images[0].src.endswith("missing.png")
    assert len(check.problems) == 4
    assert wc.total_problems(check) == 9 and wc.total_warnings(check) == 7
    assert sorted(i.title for i in check.issues if i.severity == "problem") == [
        "Broken same-page link", "Button has no text", "Duplicate id",
        "Form field has no label", "Stylesheet does not load"]
    assert sorted(i.title for i in check.issues if i.severity == "warning") == [
        "Heading level skipped", "Not ready for phones", "Old HTML tag",
        "Unsafe link to a new tab", "Vague link text"]
    assert check.summary.endswith(" Page quality: 5 problems, 5 warnings and 2 suggestions.")
    assert len(check.warnings) == 2
    assert check.verdict == Verdict.BAD
    assert check.summary.startswith(
        'Checked 5 links and 4 images on "QA Forge Test Page". Found 2 broken links '
        "(1 × 404 Not Found, 1 × 500 Internal Server Error), 1 broken image and 1 image "
        "without alt text. The page loaded in ")
    assert len(check.timing.runs_ms) == 3 and check.timing.rating == "Fast"
    assert check.timing.page_size_kb > 0


def test_progress_callback(test_site):
    seen = []
    wc.check_website(test_site.url, progress=lambda done, total, url: seen.append((done, total)))
    assert seen == [(n, 10) for n in range(1, 11)]


def test_links_and_images_can_be_turned_off(test_site):
    check = wc.check_website(test_site.url, {"check_links": False, "check_images": False,
                                             "load_runs": 1})
    assert all(link.category == LinkCategory.SKIPPED for link in check.links)
    assert all(image.category == LinkCategory.SKIPPED for image in check.images)
    assert link_by(check, "about.html").error == wc.REASON_LINKS_OFF
    assert check.images[0].error == wc.REASON_IMAGES_OFF
    # the missing alt text is still a problem
    assert len(check.problems) == 1 and check.verdict == Verdict.BAD
    assert len(check.timing.runs_ms) == 1


# ---- default fetcher against the local server ----

def test_timeout_with_slow_route(test_site):
    response = wc.check_url(test_site.url + "slow", 1, wc.default_fetcher)
    assert response.status_code is None
    assert response.error == "Timed out after 1 s"
    assert wc.categorize(response.status_code, test_site.url + "slow", "") == (
        LinkCategory.UNREACHABLE)
    assert wc.describe_category(LinkCategory.UNREACHABLE, None, "", response.error) == (
        "🔴 Could not reach: Timed out after 1 s")


def test_v34_page_not_reachable(test_site):
    with pytest.raises(wc.WebsiteCheckError) as error:
        wc.check_website(test_site.url + "slow", {"timeout_s": 1})
    assert str(error.value) == "Could not open the page: Timed out after 1 s."


def test_v35_page_returns_error(test_site):
    with pytest.raises(wc.WebsiteCheckError) as error:
        wc.check_website(test_site.url + "missing.html")
    assert str(error.value) == "The page returned an error: 404 Not Found."
    with pytest.raises(wc.WebsiteCheckError) as error:
        wc.check_website(test_site.url + "server-error")
    assert str(error.value) == "The page returned an error: 500 Internal Server Error."


def test_v36_not_html(test_site):
    with pytest.raises(wc.WebsiteCheckError) as error:
        wc.check_website(test_site.url + "images/logo.png")
    assert str(error.value) == "This address is not an HTML page (content type: image/png)."


def test_default_fetcher_get_head_and_redirect(test_site):
    got = wc.default_fetcher("GET", test_site.url + "about.html", 5, 1024 * 1024)
    assert got.status_code == 200 and b"About this test site" in got.body
    assert got.headers["content-type"].startswith("text/html") and got.error == ""
    head = wc.default_fetcher("HEAD", test_site.url, 5, 0)
    assert head.status_code == 200 and head.body == b""
    moved = wc.default_fetcher("GET", test_site.url + "redirect", 5, 1024)
    assert moved.status_code == 200 and moved.final_url.endswith("/about.html")
    forbidden = wc.default_fetcher("GET", test_site.url + "private", 5, 1024)
    assert forbidden.status_code == 403 and b"403" in forbidden.body
    cut = wc.default_fetcher("GET", test_site.url, 5, 10)
    assert len(cut.body) == 10


def test_default_fetcher_connection_refused():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    response = wc.default_fetcher("GET", f"http://127.0.0.1:{port}/", 5, 1024)
    assert response.status_code is None and response.error == "Connection refused"


# ---- fake fetcher ----

def test_head_to_get_fallback_on_405():
    target = PAGE_URL + "form"
    fetcher = FakeFetcher(page('<a href="form">Form</a>'), head_statuses={target: 405})
    check = wc.check_website(PAGE_URL, {"load_runs": 1}, fetcher)
    assert ("HEAD", target) in fetcher.calls and ("GET", target) in fetcher.calls
    assert check.links[0].category == LinkCategory.OK and check.links[0].status_code == 200
    assert check.verdict == Verdict.GOOD


@pytest.mark.parametrize("code", [400, 403, 501])
def test_head_retry_codes(code):
    calls = []

    def fetcher(method, url, timeout_s, max_bytes):
        calls.append((method, max_bytes))
        return FetchResponse(code if method == "HEAD" else 200, url)

    assert wc.check_url("https://x.test/a", 5, fetcher).status_code == 200
    assert calls == [("HEAD", 0), ("GET", wc.MAX_LINK_BYTES)]


def test_no_get_retry_on_404_and_fetcher_exception_is_caught():
    calls = []

    def fetcher(method, url, timeout_s, max_bytes):
        calls.append(method)
        return FetchResponse(404, url)

    assert wc.check_url("https://x.test/a", 5, fetcher).status_code == 404
    assert calls == ["HEAD"]

    def broken(method, url, timeout_s, max_bytes):
        raise RuntimeError("boom")

    response = wc.check_url("https://x.test/a", 5, broken)
    assert response.status_code is None and response.error == "RuntimeError: boom"


@pytest.mark.parametrize("status,final,category", [
    (200, "https://x.test/a", LinkCategory.OK),
    (204, "https://x.test/a/", LinkCategory.OK),
    (200, "https://x.test/b", LinkCategory.REDIRECT),
    (301, "https://x.test/a", LinkCategory.REDIRECT),
    (401, "https://x.test/a", LinkCategory.BLOCKED),
    (403, "https://x.test/a", LinkCategory.BLOCKED),
    (429, "https://x.test/a", LinkCategory.BLOCKED),
    (404, "https://x.test/a", LinkCategory.BROKEN_4XX),
    (410, "https://x.test/a", LinkCategory.BROKEN_4XX),
    (500, "https://x.test/a", LinkCategory.BROKEN_5XX),
    (503, "https://x.test/a", LinkCategory.BROKEN_5XX),
    (None, "", LinkCategory.UNREACHABLE)])
def test_categories(status, final, category):
    assert wc.categorize(status, "https://x.test/a", final) == category


def test_categories_through_a_full_check():
    body = "".join(f'<a href="l{n}">L{n}</a>' for n in range(6))
    statuses = {PAGE_URL + "l0": 200, PAGE_URL + "l1": (200, PAGE_URL + "moved"),
                PAGE_URL + "l2": 429, PAGE_URL + "l3": 404, PAGE_URL + "l4": 500,
                PAGE_URL + "l5": None}
    check = wc.check_website(PAGE_URL, None, FakeFetcher(page(body), statuses))
    assert [link.category for link in check.links] == [
        LinkCategory.OK, LinkCategory.REDIRECT, LinkCategory.BLOCKED, LinkCategory.BROKEN_4XX,
        LinkCategory.BROKEN_5XX, LinkCategory.UNREACHABLE]
    assert check.links[5].error == "Domain not found"
    assert len(check.problems) == 3 and len(check.warnings) == 1
    assert check.verdict == Verdict.BAD
    assert ("Found 3 broken links (1 × 404 Not Found, 1 × 500 Internal Server Error, "
            "1 × unreachable).") in check.summary


def test_max_links_limit_skips_the_rest():
    body = "".join(f'<a href="p{n}.html">P{n}</a>' for n in range(12))
    fetcher = FakeFetcher(page(body))
    check = wc.check_website(PAGE_URL, {"max_links": 10}, fetcher)
    skipped = [link for link in check.links if link.category == LinkCategory.SKIPPED]
    assert len(skipped) == 2
    assert skipped[0].error == "Not checked: link limit reached (10)"
    assert [link.url for link in skipped] == [PAGE_URL + "p10.html", PAGE_URL + "p11.html"]
    assert ("HEAD", PAGE_URL + "p11.html") not in fetcher.calls
    assert check.problems == [] and len(check.warnings) == 1
    assert check.verdict == Verdict.WARNING


def test_include_external_off():
    body = '<a href="https://other.org/x">Ext</a><a href="in.html">In</a>'
    fetcher = FakeFetcher(page(body))
    check = wc.check_website(PAGE_URL, {"include_external": False}, fetcher)
    external = check.links[0]
    assert external.is_external and external.category == LinkCategory.SKIPPED
    assert external.error == wc.REASON_EXTERNAL_OFF
    assert check.links[1].category == LinkCategory.OK
    assert ("HEAD", "https://other.org/x") not in fetcher.calls
    assert check.verdict == Verdict.GOOD
    on = wc.check_website(PAGE_URL, None, FakeFetcher(page(body)))
    assert on.links[0].category == LinkCategory.OK


def test_load_time_runs_and_average():
    fetcher = FakeFetcher(page(""), page_ms=(100, 200, 300))
    check = wc.check_website(PAGE_URL, {"load_runs": 3}, fetcher)
    timing = check.timing
    assert timing.runs_ms == [100, 200, 300]
    assert (timing.average_ms, timing.min_ms, timing.max_ms) == (200, 100, 300)
    assert timing.first_byte_ms == 50 and timing.rating == "Fast"
    assert fetcher.page_gets == 3
    five = FakeFetcher(page(""))
    assert len(wc.check_website(PAGE_URL, {"load_runs": 5}, five).timing.runs_ms) == 5


@pytest.mark.parametrize("ms,rating", [(0, "Fast"), (1000, "Fast"), (1001, "OK"), (3000, "OK"),
                                       (3001, "Slow")])
def test_rating_thresholds(ms, rating):
    assert wc.rating_for(ms) == rating


def test_slow_page_is_a_warning():
    check = wc.check_website(PAGE_URL, {"load_runs": 1}, FakeFetcher(page(""), page_ms=(4000,)))
    assert check.timing.rating == "Slow" and check.verdict == Verdict.WARNING
    assert "Slow page" in check.warnings[0]


def test_summary_sentence_when_nothing_is_wrong():
    body = "".join(f'<a href="p{n}.html">P{n}</a>' for n in range(12))
    body += "".join(f'<img src="i{n}.png" alt="image {n}">' for n in range(5))
    check = wc.check_website(PAGE_URL, None, FakeFetcher(page(body)))
    assert check.summary == ('Checked 12 links and 5 images on "Home". No broken links or '
                             "missing alt text were found. The page loaded in 0.42 s on "
                             "average (Fast). Page quality: 2 suggestions.")
    assert check.verdict == Verdict.GOOD and check.problems == [] and check.warnings == []


def test_summary_leaves_out_zero_parts():
    check = wc.check_website(PAGE_URL, None, FakeFetcher(page('<img src="a.png">')))
    assert check.summary == ('Checked 0 links and 1 image on "Home". Found 1 image without '
                             "alt text. The page loaded in 0.42 s on average (Fast). "
                             "Page quality: 2 suggestions.")
    assert check.verdict == Verdict.BAD


def test_verdict_rules():
    assert wc.verdict_for(["p"], ["w"]) == Verdict.BAD
    assert wc.verdict_for([], ["w"]) == Verdict.WARNING
    assert wc.verdict_for([], []) == Verdict.GOOD
    assert wc.BANNERS == {Verdict.GOOD: "No problems found",
                          Verdict.WARNING: "Minor issues to review",
                          Verdict.BAD: "Problems found"}


def test_only_warnings_gives_warning():
    body = '<a href="staff">Staff</a><img src="line.png" alt="">'
    check = wc.check_website(PAGE_URL, None, FakeFetcher(page(body), {PAGE_URL + "staff": 403}))
    assert check.problems == [] and len(check.warnings) == 2
    assert check.verdict == Verdict.WARNING


def test_broken_and_blocked_images_and_data_urls():
    body = ('<img src="gone.png" alt="x"><img src="locked.png" alt="y">'
            '<img src="data:image/png;base64,AAAA" alt="z">')
    statuses = {PAGE_URL + "gone.png": 404, PAGE_URL + "locked.png": 403}
    check = wc.check_website(PAGE_URL, None, FakeFetcher(page(body), statuses))
    assert [i.category for i in check.images] == [
        LinkCategory.BROKEN_4XX, LinkCategory.BLOCKED, LinkCategory.SKIPPED]
    assert len(check.problems) == 1 and len(check.warnings) == 1
    assert "1 broken image" in check.summary


def test_same_url_is_requested_once():
    body = '<a href="a.png">A</a><img src="a.png" alt="a"><img src="a.png" alt="again">'
    fetcher = FakeFetcher(page(body))
    wc.check_website(PAGE_URL, {"load_runs": 1}, fetcher)
    assert fetcher.calls.count(("HEAD", PAGE_URL + "a.png")) == 1


def test_charset_detection():
    text = "<html><head><title>Café</title></head></html>"
    assert "Café" in wc.decode_html(text.encode("latin-1"), "text/html; charset=ISO-8859-1")
    meta = '<html><head><meta charset="windows-1252"><title>Café</title></head></html>'
    assert "Café" in wc.decode_html(meta.encode("cp1252"), "text/html")
    assert "Café" in wc.decode_html(text.encode("utf-8"), "text/html")
    assert "Caf" in wc.decode_html(text.encode("latin-1"), "text/html")  # replaced, no crash
    assert "Café" in wc.decode_html(text.encode("utf-8"), "text/html; charset=no-such-charset")


def test_page_checks_with_fake_fetcher():
    def unreachable(method, url, timeout_s, max_bytes):
        return FetchResponse(None, url, error="Domain not found")

    with pytest.raises(wc.WebsiteCheckError, match="Could not open the page: Domain not found."):
        wc.check_website(PAGE_URL, None, unreachable)

    def pdf(method, url, timeout_s, max_bytes):
        return FetchResponse(200, url, {"content-type": "application/pdf"}, b"%PDF")

    with pytest.raises(wc.WebsiteCheckError, match=r"content type: application/pdf"):
        wc.check_website(PAGE_URL, None, pdf)

    def xhtml(method, url, timeout_s, max_bytes):
        return FetchResponse(200, url, {"content-type": "application/xhtml+xml"},
                             b"<html><head><title>X</title></head></html>", 10, 5)

    assert wc.check_website(PAGE_URL, None, xhtml).title == "X"


def test_page_over_5_mb_is_cut_with_a_note():
    def huge(method, url, timeout_s, max_bytes):
        return FetchResponse(200, url, dict(HTML_HEADERS), b"x" * max_bytes, 10, 5)

    check = wc.check_website(PAGE_URL, {"load_runs": 1}, huge)
    assert check.notes == ["Only the first 5 MB of the page was checked."]


def test_options_are_clamped():
    options = wc.normalize_options({"max_links": 1000, "timeout_s": 0, "load_runs": 99})
    assert (options["max_links"], options["timeout_s"], options["load_runs"]) == (300, 1, 5)
    defaults = wc.normalize_options(None)
    assert defaults == {"check_links": True, "check_images": True, "include_external": True,
                        "check_quality": True, "max_links": 100, "timeout_s": 10,
                        "load_runs": 3}


def test_plain_errors():
    assert wc.plain_error(socket.timeout("timed out"), 10) == "Timed out after 10 s"
    assert wc.plain_error(TimeoutError(), 2.5) == "Timed out after 2.5 s"
    assert wc.plain_error(urllib.error.URLError(socket.gaierror(11001, "x")), 5) == (
        "Domain not found")
    assert wc.plain_error(ConnectionRefusedError(), 5) == "Connection refused"
    assert wc.plain_error(urllib.error.URLError(ssl.SSLError("bad cert")), 5) == (
        "SSL certificate problem")
    assert wc.plain_error(ValueError("odd"), 5) == "ValueError: odd"


def test_descriptions():
    assert wc.describe_category(LinkCategory.OK, 200) == "🟢 OK (200)"
    assert wc.describe_category(LinkCategory.REDIRECT, 200, "https://x/y") == (
        "🟢 Redirected → https://x/y. Not a problem.")
    assert wc.describe_category(LinkCategory.BLOCKED, 403) == (
        "🟠 Blocked (403): The site refused the automated check. Open it in a browser to confirm.")
    assert wc.describe_category(LinkCategory.BROKEN_4XX, 404) == "🔴 Broken (404 Not Found)"
    assert wc.describe_category(LinkCategory.BROKEN_5XX, 500) == (
        "🔴 Server error (500 Internal Server Error)")
    assert wc.describe_category(LinkCategory.SKIPPED, error="why") == "⚪ Skipped: why"
    assert wc.describe_alt(AltStatus.MISSING, 7) == (
        "Image has no alt text (line 7). Screen readers cannot describe it.")
    assert wc.describe_alt(AltStatus.EMPTY, 8) == (
        "Empty alt text (line 8). This is fine only for decorative images.")
    assert wc.describe_alt(AltStatus.OK, 1) == "OK"
    assert wc.alt_status_of(None) == AltStatus.MISSING
    assert wc.alt_status_of("  ") == AltStatus.EMPTY
    assert wc.alt_status_of("logo") == AltStatus.OK


def test_safety_constants():
    assert wc.USER_AGENT == "QAForge/2.0 (website checker)"
    assert wc.MAX_WORKERS == 8 and wc.MAX_REDIRECTS == 5
```
