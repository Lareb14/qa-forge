# `tests/test_page_audit.py` (178 lines)

Page-quality audit (accessibility, SEO, security and HTML mistakes).

11 test functions.

## Code

```python
"""Page-quality audit (accessibility, SEO, security and HTML mistakes)."""
from __future__ import annotations

from core import page_audit as pa
from core import website_checker as wc
from core.models import Verdict, WebsiteCheck
from core.website_checker import FetchResponse

URL = "https://site.test/"
SAFE_HEADERS = {"Content-Security-Policy": "default-src 'self'; frame-ancestors 'none'",
                "X-Content-Type-Options": "nosniff", "Strict-Transport-Security": "max-age=1"}
HEAD = ('<meta charset="utf-8"><meta name="viewport" content="width=device-width">'
        '<meta name="description" content="About this page."><title>Home</title>')


def doc(body, head=HEAD, lang=' lang="en"', doctype="<!DOCTYPE html>"):
    return f"{doctype}\n<html{lang}>\n<head>{head}</head>\n<body>\n{body}\n</body></html>"


def titles(html, url=URL, headers=None, severity=None):
    issues = pa.audit(html, url, SAFE_HEADERS if headers is None else headers).issues
    return [i.title for i in issues if severity in (None, i.severity)]


def test_clean_page_has_no_issues():
    body = ('<h1>Home</h1><h2>News</h2><a href="#news">Jump to the news</a><p id="news">x</p>'
            '<form><label for="q">Search</label><input id="q" type="text">'
            '<label>Size <select name="size"></select></label>'
            '<input type="text" aria-label="City"><input type="hidden" name="t">'
            '<button>Send</button><button aria-label="Close"></button></form>'
            '<a href="x.html"><img src="a.png" alt="Open the report" width="1" height="1"></a>'
            '<a href="y.html" target="_blank" rel="noopener">Partner site</a>'
            '<iframe src="map.html" title="Map"></iframe>')
    assert titles(doc(body)) == []


def test_head_issues():
    found = titles("<html><head></head><body><h1>x</h1></body></html>")
    assert found == ["Page has no title", "Missing doctype", "Page language not set",
                     "Character set not declared", "Not ready for phones", "No page description"]
    assert titles(doc("<h1>x</h1>", head=HEAD.replace("Home", " "))) == ["Page has no title"]
    long_title = HEAD.replace("Home", "t" * 66)
    assert titles(doc("<h1>x</h1>", head=long_title), severity="tip") == ["Long page title"]
    equiv = HEAD.replace('<meta charset="utf-8">',
                         '<meta http-equiv="Content-Type" content="text/html; charset=utf-8">')
    assert titles(doc("<h1>x</h1>", head=equiv)) == []
    refresh = HEAD + '<meta http-equiv="refresh" content="5">'
    assert titles(doc("<h1>x</h1>", head=refresh)) == ["Page refreshes by itself"]


def test_heading_issues():
    assert titles(doc("<p>text</p>")) == ["No main heading"]
    assert titles(doc("<h1>a</h1><h1>b</h1>")) == ["More than one main heading"]
    assert titles(doc("<h1>a</h1><h3>b</h3><h5>c</h5>")) == ["Heading level skipped"]
    assert titles(doc("<h1>a</h1><h2></h2>")) == ["Empty heading"]
    assert titles(doc("<h1>a</h1><h2>b</h2><h3>c</h3><h2>d</h2>")) == []


def test_form_and_button_issues():
    body = ('<h1>x</h1><form><input type="text" name="user" placeholder="Name">\n'
            '<select name="size"></select>\n<textarea id="note"></textarea>\n'
            '<label for="other">Other</label>\n<button></button>\n'
            '<input type="image" src="go.png"></form>')
    issues = pa.audit(doc(body), URL, SAFE_HEADERS).issues
    assert [i.title for i in issues] == [
        "Form field has no label", "Form field has no label", "Form field has no label",
        "Button has no text", "Image button has no alt text"]
    assert all(i.severity == "problem" and i.area == "Accessibility" for i in issues)
    labels = [i for i in issues if i.title == "Form field has no label"]
    assert [i.line for i in labels] == [5, 6, 7]
    assert labels[0].detail.startswith('<input type="text" name="user"> has no <label>')
    assert issues[3].line == 9 and issues[3].fix


def test_link_issues():
    body = ('<h1>x</h1><a href="a.html"></a>\n<a href="b.html">Click here</a>\n'
            '<a href="c.html" target="_blank">Other site</a>\n'
            '<a href="javascript:void(0)">Menu</a>\n<a href="#nowhere">Jump</a>\n'
            '<a href="#top">Top</a><a href="#old">Old</a><a name="old"></a>\n'
            '<a href="d.html"><img src="i.png" width="1" height="1"></a>')
    found = titles(doc(body))
    assert found == ["Link has no text", "Broken same-page link", "Link has no text",
                     "Vague link text", "Unsafe link to a new tab", "Link runs JavaScript"]
    detail = next(i.detail for i in pa.audit(doc(body), URL, SAFE_HEADERS).issues
                  if i.title == "Broken same-page link")
    assert '"#nowhere"' in detail


def test_html_issues():
    body = '<h1 id="a">x</h1>\n<p id="a">one</p>\n<p id="a">two</p>\n<center>old</center>\n' \
           '<font>old</font>\n<iframe src="f.html"></iframe>\n<img src="i.png" alt="i">'
    issues = pa.audit(doc(body), URL, SAFE_HEADERS).issues
    assert [i.title for i in issues] == ["Duplicate id", "Old HTML tag", "Old HTML tag",
                                         "Frame has no title", "Images without a size"]
    assert 'id="a" is used 3 times (lines 5, 6, 7)' in issues[0].detail
    assert [i.severity for i in issues] == ["problem", "warning", "warning", "warning", "tip"]


def test_security_issues():
    body = ('<h1>x</h1><img src="http://cdn.test/a.png" alt="a" width="1" height="1">\n'
            '<script src="http://cdn.test/a.js"></script>\n'
            '<form action="http://site.test/login"><input type="password" aria-label="Pw"></form>')
    assert titles(doc(body)) == ["Mixed content", "Mixed content", "Form sends data over HTTP"]
    assert titles(doc("<h1>x</h1>"), headers={}) == ["Security headers missing"]
    tip = pa.audit(doc("<h1>x</h1>"), URL, {"x-content-type-options": "nosniff"}).issues[0]
    assert tip.severity == "tip" and tip.detail == (
        "The server does not send: Content-Security-Policy, X-Frame-Options, "
        "Strict-Transport-Security.")
    plain = '<h1>x</h1><input type="password" aria-label="Pw">'
    assert titles(doc(plain), url="http://site.test/") == [
        "Password field on an insecure page", "Page is not HTTPS"]
    assert titles(doc(plain), url="http://127.0.0.1:8000/") == []
    assert titles(doc(plain), url="http://localhost/") == []


def test_resources_and_limit():
    head = HEAD + ('<link rel="stylesheet" href="css/site.css"><link rel="icon" href="f.ico">'
                   '<base href="https://site.test/sub/">'
                   '<script src="app.js"></script><script src="app.js#x"></script>'
                   "<script>var inline = 1;</script>")
    result = pa.audit(doc("<h1>x</h1>", head=head), URL, SAFE_HEADERS)
    assert [(r.kind, r.url) for r in result.resources] == [
        ("Stylesheet", "https://site.test/css/site.css"),
        ("Script", "https://site.test/sub/app.js")]
    many = "<h1>x</h1>" + "<font>a</font>\n" * 12
    old = [i for i in pa.audit(doc(many), URL, SAFE_HEADERS).issues if i.title == "Old HTML tag"]
    assert len(old) == pa.MAX_PER_RULE and old[-1].detail.endswith("(and 4 more like this)")
    assert pa.audit(None, URL).issues and pa.audit("", URL).resources == []


def fetcher_for(html, statuses):
    def fetch(method, url, timeout_s, max_bytes):
        if url == URL:
            return FetchResponse(200, url, {"content-type": "text/html", **{
                key.lower(): value for key, value in SAFE_HEADERS.items()}},
                                 html.encode("utf-8"), 100, 50, "")
        status = statuses.get(url, 200)
        if status is None:
            return FetchResponse(None, url, {}, b"", 5, 0, "Domain not found")
        return FetchResponse(status, url, {}, b"", 5, 5, "")
    return fetch


def test_checker_reports_broken_resources_and_verdict():
    head = HEAD + '<link rel="stylesheet" href="a.css"><script src="b.js"></script>' \
                  '<script src="https://cdn.test/c.js"></script>'
    html = doc("<h1>x</h1>", head=head)
    statuses = {URL + "a.css": 404, "https://cdn.test/c.js": None}
    check = wc.check_website(URL, {"load_runs": 1}, fetcher_for(html, statuses))
    assert [(i.title, i.line) for i in check.issues] == [
        ("Stylesheet does not load", 3), ("Script does not load", 3)]
    assert check.issues[0].detail == (
        "https://site.test/a.css – Broken (404 Not Found). The page may look or work wrong.")
    assert "Domain not found" in check.issues[1].detail
    assert check.problems == [] and wc.total_problems(check) == 2
    assert check.verdict == Verdict.BAD
    assert check.summary.endswith("Page quality: 2 problems.")
    clean = wc.check_website(URL, {"load_runs": 1}, fetcher_for(doc("<h1>x</h1>"), {}))
    assert clean.issues == [] and clean.verdict == Verdict.GOOD
    assert clean.summary.endswith("Page quality: no issues found.")


def test_warning_only_page_and_quality_switch():
    html = doc("<h1>x</h1><center>old</center>")
    check = wc.check_website(URL, {"load_runs": 1}, fetcher_for(html, {}))
    assert check.verdict == Verdict.WARNING and wc.total_warnings(check) == 1
    off = wc.check_website(URL, {"load_runs": 1, "check_quality": False}, fetcher_for(html, {}))
    assert off.issues == [] and off.verdict == Verdict.GOOD
    assert "Page quality" not in off.summary


def test_issues_survive_save_and_load():
    html = doc("<h1>x</h1><center>old</center>")
    check = wc.check_website(URL, {"load_runs": 1}, fetcher_for(html, {}))
    again = WebsiteCheck.from_dict(check.to_dict())
    assert again.issues == check.issues and again.issues[0].title == "Old HTML tag"
    assert WebsiteCheck.from_dict({"url": "x"}).issues == []
```
