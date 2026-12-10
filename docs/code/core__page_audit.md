# `core/page_audit.py` (462 lines)

Static quality audit of one HTML page.

| Name | Kind | What it does |
|---|---|---|
| `FoundResource` | class | A stylesheet or script file that the page loads. |
| `AuditResult` | class | Issues found in the HTML plus the resource files to check. |
| `_Facts` | class | What the parser saw on the page. |
| `is_local` | function | Return True for localhost / loopback addresses (test servers). |
| `_clean` | function | Join text parts and collapse white space. |
| `_Auditor` | class | HTML parser that collects facts and reports element-level issues. |
| `_head_issues` | function | Add the issues of the document head (doctype, title, lang, meta tags). |
| `_heading_issues` | function | Add the issues of the heading structure. |
| `_body_issues` | function | Add the issues that need the whole page: ids, same-page links, labels. |
| `_transport_issues` | function | Add the issues of the connection: HTTPS and security headers. |
| `_limit` | function | Keep at most MAX_PER_RULE issues per rule and say how many were left out. |
| `sort_issues` | function | Sort issues: problems first, then warnings, then tips; by line inside each. |
| `audit` | function | Return the quality issues of an HTML page and the files it loads. |

## Code

```python
"""Static quality audit of one HTML page.

Finds mistakes that the link and image checks do not see: accessibility
(labels, button text, headings), SEO (title, description), security (mixed
content, unsafe links, headers), mobile (viewport) and plain HTML mistakes
(duplicate ids, deprecated tags, same-page links that point nowhere).
Standard library only; nothing is fetched here.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from urllib.parse import unquote, urldefrag, urljoin, urlsplit

from core.models import PageIssue

SEVERITY_PROBLEM = "problem"
SEVERITY_WARNING = "warning"
SEVERITY_TIP = "tip"
SEVERITY_ORDER = (SEVERITY_PROBLEM, SEVERITY_WARNING, SEVERITY_TIP)
AREA_ACCESSIBILITY = "Accessibility"
AREA_SEO = "SEO"
AREA_SECURITY = "Security"
AREA_HTML = "HTML"
AREA_MOBILE = "Mobile"
AREA_RESOURCES = "Resources"
KIND_STYLESHEET = "Stylesheet"
KIND_SCRIPT = "Script"
MAX_PER_RULE = 8
TITLE_MAX = 65
VAGUE_TEXTS = ("click here", "here", "read more", "more", "link", "this", "learn more",
               "details", "click")
DEPRECATED_TAGS = ("font", "center", "marquee", "blink", "big", "strike", "tt", "frame",
                   "frameset", "acronym", "applet")
HEADING_TAGS = ("h1", "h2", "h3", "h4", "h5", "h6")
TEXT_TAGS = ("a", "button") + HEADING_TAGS
SRC_TAGS = ("img", "script", "iframe", "audio", "video", "source", "embed")
LABEL_FREE_INPUTS = ("hidden", "submit", "button", "reset", "image")
SECURITY_HEADERS = {
    "content-security-policy": "Content-Security-Policy",
    "x-content-type-options": "X-Content-Type-Options",
    "x-frame-options": "X-Frame-Options",
}
HSTS_HEADER = "strict-transport-security"
_SPACE_RE = re.compile(r"\s+")


@dataclass
class FoundResource:
    """A stylesheet or script file that the page loads."""

    url: str
    kind: str
    line: int


@dataclass
class AuditResult:
    """Issues found in the HTML plus the resource files to check."""

    issues: list[PageIssue] = field(default_factory=list)
    resources: list[FoundResource] = field(default_factory=list)


@dataclass
class _Facts:
    """What the parser saw on the page."""

    doctype: bool = False
    lang: bool = False
    charset: bool = False
    viewport: bool = False
    description: bool = False
    title_seen: bool = False
    title_parts: list[str] = field(default_factory=list)
    headings: list[tuple[int, int]] = field(default_factory=list)
    ids: dict[str, list[int]] = field(default_factory=dict)
    anchor_names: set[str] = field(default_factory=set)
    fragments: list[tuple[str, int]] = field(default_factory=list)
    label_for: set[str] = field(default_factory=set)
    controls: list[tuple[str, str, int]] = field(default_factory=list)
    images_without_size: int = 0


def is_local(url: str) -> bool:
    """Return True for localhost / loopback addresses (test servers)."""
    host = (urlsplit(url).hostname or "").lower()
    return host in ("localhost", "::1") or host.startswith("127.")


def _clean(parts: list[str]) -> str:
    """Join text parts and collapse white space."""
    return _SPACE_RE.sub(" ", " ".join(parts)).strip()


class _Auditor(HTMLParser):
    """HTML parser that collects facts and reports element-level issues."""

    def __init__(self, page_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.page_url = page_url
        self.base_url = page_url
        self.secure = urlsplit(page_url).scheme == "https"
        self.facts = _Facts()
        self.issues: list[PageIssue] = []
        self.resources: list[FoundResource] = []
        self._in_title = False
        self._label_depth = 0
        self._texts: list[dict] = []

    # ---- helpers ----

    def add(self, severity: str, area: str, title: str, detail: str, fix: str,
            line: int = 0) -> None:
        """Record one issue."""
        self.issues.append(PageIssue(severity=severity, area=area, title=title, detail=detail,
                                     fix=fix, line=line))

    def _open_text(self, tag: str, values: dict, line: int) -> None:
        """Start collecting the visible text of a link, button or heading."""
        named = any((values.get(key) or "").strip()
                    for key in ("aria-label", "aria-labelledby", "title", "value"))
        self._texts.append({"tag": tag, "line": line, "parts": [], "named": named})

    def _control(self, what: str, values: dict, line: int) -> None:
        """Remember a form field that has no label of its own."""
        named = any((values.get(key) or "").strip()
                    for key in ("aria-label", "aria-labelledby", "title"))
        if not named and self._label_depth == 0:
            name = (values.get("name") or values.get("id") or "").strip()
            described = f'<{what} name="{name}">' if name else f"<{what}>"
            self.facts.controls.append((described, (values.get("id") or "").strip(), line))

    def _mixed_content(self, tag: str, raw: str, line: int) -> None:
        """Report a resource loaded over plain HTTP on an HTTPS page."""
        if self.secure and raw.strip().lower().startswith("http://"):
            self.add(SEVERITY_PROBLEM, AREA_SECURITY, "Mixed content",
                     f"<{tag}> loads {raw.strip()} over plain HTTP on an HTTPS page.",
                     "Load the file over https:// so browsers do not block it.", line)

    # ---- tags ----

    def _tag_html(self, values: dict, _line: int) -> None:
        self.facts.lang = bool((values.get("lang") or "").strip())

    def _tag_meta(self, values: dict, line: int) -> None:
        name = (values.get("name") or "").strip().lower()
        equiv = (values.get("http-equiv") or "").strip().lower()
        content = (values.get("content") or "").strip()
        if "charset" in values or (equiv == "content-type" and "charset" in content.lower()):
            self.facts.charset = True
        if name == "viewport" and content:
            self.facts.viewport = True
        if name == "description" and content:
            self.facts.description = True
        if equiv == "refresh":
            self.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Page refreshes by itself",
                     f'<meta http-equiv="refresh" content="{content}"> reloads or moves the '
                     "page without asking.",
                     "Remove the automatic refresh or use a server redirect.", line)

    def _tag_title(self, _values: dict, _line: int) -> None:
        self._in_title = True
        self.facts.title_seen = True

    def _tag_base(self, values: dict, _line: int) -> None:
        if values.get("href"):
            self.base_url = urljoin(self.page_url, str(values["href"]).strip())

    def _tag_a(self, values: dict, line: int) -> None:
        if (values.get("name") or "").strip():
            self.facts.anchor_names.add(str(values["name"]).strip())
        if "href" not in values:
            return
        href = (values.get("href") or "").strip()
        self._open_text("a", values, line)
        if href.startswith("#") and len(href) > 1:
            self.facts.fragments.append((unquote(href[1:]), line))
        if href.lower().startswith("javascript:"):
            self.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Link runs JavaScript",
                     f'href="{href[:60]}" is not a real address.',
                     "Use a <button> for actions and a real URL for links.", line)
        rel = (values.get("rel") or "").lower()
        if (values.get("target") or "").strip().lower() == "_blank" and not (
                "noopener" in rel or "noreferrer" in rel):
            self.add(SEVERITY_WARNING, AREA_SECURITY, "Unsafe link to a new tab",
                     f'{href[:80] or "(empty)"} opens with target="_blank" but without '
                     'rel="noopener".',
                     'Add rel="noopener noreferrer" to the link.', line)

    def _tag_label(self, values: dict, _line: int) -> None:
        self._label_depth += 1
        if (values.get("for") or "").strip():
            self.facts.label_for.add(str(values["for"]).strip())

    def _tag_input(self, values: dict, line: int) -> None:
        kind = (values.get("type") or "text").strip().lower()
        if kind == "image" and not (values.get("alt") or "").strip():
            self.add(SEVERITY_PROBLEM, AREA_ACCESSIBILITY, "Image button has no alt text",
                     '<input type="image"> has no alt text, so its purpose is unknown.',
                     "Add an alt attribute that says what the button does.", line)
        if kind == "password" and not self.secure and not is_local(self.page_url):
            self.add(SEVERITY_PROBLEM, AREA_SECURITY, "Password field on an insecure page",
                     "The page is not HTTPS, so the password is sent as readable text.",
                     "Serve the page over HTTPS.", line)
        if kind not in LABEL_FREE_INPUTS:
            self._control(f'input type="{kind}"', values, line)

    def _tag_select(self, values: dict, line: int) -> None:
        self._control("select", values, line)

    def _tag_textarea(self, values: dict, line: int) -> None:
        self._control("textarea", values, line)

    def _tag_iframe(self, values: dict, line: int) -> None:
        if not (values.get("title") or "").strip():
            self.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Frame has no title",
                     f'<iframe src="{(values.get("src") or "")[:80]}"> has no title attribute.',
                     "Add a title that describes the frame content.", line)

    def _tag_img(self, values: dict, _line: int) -> None:
        if not (values.get("width") and values.get("height")):
            self.facts.images_without_size += 1

    def _tag_link(self, values: dict, line: int) -> None:
        href = (values.get("href") or "").strip()
        if "stylesheet" in (values.get("rel") or "").lower() and href:
            self._mixed_content("link", href, line)
            if not href.lower().startswith("data:"):
                self.resources.append(FoundResource(
                    urldefrag(urljoin(self.base_url, href)).url, KIND_STYLESHEET, line))

    def _tag_script(self, values: dict, line: int) -> None:
        src = (values.get("src") or "").strip()
        if src and not src.lower().startswith("data:"):
            self.resources.append(FoundResource(
                urldefrag(urljoin(self.base_url, src)).url, KIND_SCRIPT, line))

    def _tag_form(self, values: dict, line: int) -> None:
        action = (values.get("action") or "").strip()
        if self.secure and action.lower().startswith("http://"):
            self.add(SEVERITY_PROBLEM, AREA_SECURITY, "Form sends data over HTTP",
                     f'The form action "{action[:80]}" is not HTTPS.',
                     "Change the form action to an https:// address.", line)

    # ---- parser events ----

    def handle_decl(self, decl: str) -> None:
        if decl.strip().lower().startswith("doctype"):
            self.facts.doctype = True

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        line = self.getpos()[0]
        element_id = (values.get("id") or "").strip()
        if element_id:
            self.facts.ids.setdefault(element_id, []).append(line)
        if tag in DEPRECATED_TAGS:
            self.add(SEVERITY_WARNING, AREA_HTML, "Old HTML tag",
                     f"<{tag}> is deprecated and may stop working in browsers.",
                     "Use CSS (or a modern element) instead.", line)
        if tag in SRC_TAGS:
            self._mixed_content(tag, values.get("src") or "", line)
        if tag in ("button",) + HEADING_TAGS:
            self._open_text(tag, values, line)
        handler = getattr(self, f"_tag_{tag}", None)
        if handler is not None:
            handler(values, line)
        if tag == "img" and self._texts and (values.get("alt") or "").strip():
            for entry in self._texts:
                entry["parts"].append(str(values["alt"]))

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        if tag in TEXT_TAGS or tag in ("title", "label"):
            self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "label":
            self._label_depth = max(0, self._label_depth - 1)
        elif tag in TEXT_TAGS:
            for index in range(len(self._texts) - 1, -1, -1):
                if self._texts[index]["tag"] == tag:
                    self._close_text(self._texts.pop(index))
                    break

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self.facts.title_parts.append(data)
        for entry in self._texts:
            entry["parts"].append(data)

    def _close_text(self, entry: dict) -> None:
        """Judge the text of a finished link, button or heading."""
        text = _clean(entry["parts"])
        tag, line = entry["tag"], entry["line"]
        if tag in HEADING_TAGS:
            self.facts.headings.append((int(tag[1]), line))
            if not text:
                self.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Empty heading",
                         f"<{tag}> has no text.", "Write a heading text or remove the tag.", line)
        elif not text and not entry["named"]:
            what = "Link" if tag == "a" else "Button"
            self.add(SEVERITY_PROBLEM, AREA_ACCESSIBILITY, f"{what} has no text",
                     f"The {what.lower()} has no text, so nobody can tell what it does.",
                     f"Put text inside the {what.lower()} or add an aria-label.", line)
        elif tag == "a" and text.lower().strip(" .!>»→") in VAGUE_TEXTS:
            self.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Vague link text",
                     f'The link text "{text}" does not say where the link goes.',
                     "Use text that describes the target, e.g. \"Read the pricing guide\".", line)


def _head_issues(auditor: _Auditor) -> None:
    """Add the issues of the document head (doctype, title, lang, meta tags)."""
    facts = auditor.facts
    title = _clean(facts.title_parts)
    if not facts.doctype:
        auditor.add(SEVERITY_WARNING, AREA_HTML, "Missing doctype",
                    "The page does not start with <!DOCTYPE html>, so browsers use quirks mode.",
                    "Add <!DOCTYPE html> as the first line.")
    if not title:
        auditor.add(SEVERITY_PROBLEM, AREA_SEO, "Page has no title",
                    "The <title> is missing or empty. Tabs, bookmarks and search results "
                    "show nothing useful.", "Add a short, unique <title> in the <head>.")
    elif len(title) > TITLE_MAX:
        auditor.add(SEVERITY_TIP, AREA_SEO, "Long page title",
                    f"The title has {len(title)} characters; search engines cut it at about "
                    f"{TITLE_MAX}.", "Shorten the title.")
    if not facts.lang:
        auditor.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Page language not set",
                    "<html> has no lang attribute, so screen readers may use the wrong voice.",
                    'Add the language, e.g. <html lang="en">.')
    if not facts.charset:
        auditor.add(SEVERITY_WARNING, AREA_HTML, "Character set not declared",
                    "The page has no <meta charset>, so special characters may show wrongly.",
                    'Add <meta charset="utf-8"> at the top of the <head>.')
    if not facts.viewport:
        auditor.add(SEVERITY_WARNING, AREA_MOBILE, "Not ready for phones",
                    "The viewport meta tag is missing, so phones show a tiny desktop page.",
                    'Add <meta name="viewport" content="width=device-width, initial-scale=1">.')
    if not facts.description:
        auditor.add(SEVERITY_TIP, AREA_SEO, "No page description",
                    "The meta description is missing; search engines will guess a summary.",
                    'Add <meta name="description" content="...">.')


def _heading_issues(auditor: _Auditor) -> None:
    """Add the issues of the heading structure."""
    headings = auditor.facts.headings
    main = [line for level, line in headings if level == 1]
    if not main:
        auditor.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "No main heading",
                    "The page has no <h1>, so its main topic is unclear.",
                    "Add one <h1> with the page topic.")
    elif len(main) > 1:
        lines = ", ".join(str(line) for line in main)
        auditor.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "More than one main heading",
                    f"The page has {len(main)} <h1> headings (lines {lines}).",
                    "Keep one <h1> and use <h2> for the others.", main[1])
    previous = 0
    for level, line in headings:
        if previous and level > previous + 1:
            auditor.add(SEVERITY_WARNING, AREA_ACCESSIBILITY, "Heading level skipped",
                        f"<h{level}> follows <h{previous}>; a level is missing in between.",
                        f"Use <h{previous + 1}> here.", line)
            break
        previous = level


def _body_issues(auditor: _Auditor) -> None:
    """Add the issues that need the whole page: ids, same-page links, labels."""
    facts = auditor.facts
    for element_id, lines in facts.ids.items():
        if len(lines) > 1:
            where = ", ".join(str(line) for line in lines)
            auditor.add(SEVERITY_PROBLEM, AREA_HTML, "Duplicate id",
                        f'id="{element_id}" is used {len(lines)} times (lines {where}). Scripts, '
                        "labels and links only find the first one.",
                        "Give every element its own id.", lines[1])
    targets = set(facts.ids) | facts.anchor_names
    for fragment, line in facts.fragments:
        if fragment not in targets and fragment.lower() != "top":
            auditor.add(SEVERITY_PROBLEM, AREA_HTML, "Broken same-page link",
                        f'The link to "#{fragment}" goes nowhere: no element has that id.',
                        f'Add id="{fragment}" to the target or fix the link.', line)
    for described, element_id, line in facts.controls:
        if not element_id or element_id not in facts.label_for:
            auditor.add(SEVERITY_PROBLEM, AREA_ACCESSIBILITY, "Form field has no label",
                        f"{described} has no <label>, so users cannot tell what to type.",
                        "Add a <label for=\"...\"> that points to the field id.", line)
    if facts.images_without_size:
        count = facts.images_without_size
        auditor.add(SEVERITY_TIP, "Performance", "Images without a size",
                    f"{count} image{'s' if count != 1 else ''} have no width and height, so the "
                    "page jumps while it loads.",
                    "Add width and height attributes to every <img>.")


def _transport_issues(auditor: _Auditor, headers: dict[str, str]) -> None:
    """Add the issues of the connection: HTTPS and security headers."""
    if is_local(auditor.page_url):
        return
    if not auditor.secure:
        auditor.add(SEVERITY_WARNING, AREA_SECURITY, "Page is not HTTPS",
                    "The page is served over plain HTTP; browsers mark it as not secure.",
                    "Serve the site over HTTPS.")
        return
    lowered = {str(key).lower(): value for key, value in (headers or {}).items()}
    missing = [name for key, name in SECURITY_HEADERS.items() if key not in lowered]
    if "frame-ancestors" in str(lowered.get("content-security-policy", "")).lower():
        missing = [name for name in missing if name != "X-Frame-Options"]
    if HSTS_HEADER not in lowered:
        missing.append("Strict-Transport-Security")
    if missing:
        auditor.add(SEVERITY_TIP, AREA_SECURITY, "Security headers missing",
                    "The server does not send: " + ", ".join(missing) + ".",
                    "Ask the server administrator to add these response headers.")


def _limit(issues: list[PageIssue]) -> list[PageIssue]:
    """Keep at most MAX_PER_RULE issues per rule and say how many were left out."""
    kept: list[PageIssue] = []
    counts: dict[str, int] = {}
    for issue in issues:
        counts[issue.title] = counts.get(issue.title, 0) + 1
        if counts[issue.title] <= MAX_PER_RULE:
            kept.append(issue)
    for issue in reversed(kept):
        extra = counts.get(issue.title, 0) - MAX_PER_RULE
        if extra > 0:
            issue.detail += f" (and {extra} more like this)"
            counts[issue.title] = 0
    return kept


def sort_issues(issues: list[PageIssue]) -> list[PageIssue]:
    """Sort issues: problems first, then warnings, then tips; by line inside each."""
    def rank(issue: PageIssue) -> tuple[int, int]:
        order = SEVERITY_ORDER.index(issue.severity) if issue.severity in SEVERITY_ORDER else 9
        return order, issue.line

    return sorted(issues, key=rank)


def audit(html: str, page_url: str, headers: dict[str, str] | None = None) -> AuditResult:
    """Return the quality issues of an HTML page and the files it loads."""
    auditor = _Auditor(page_url)
    auditor.feed(html or "")
    auditor.close()
    _head_issues(auditor)
    _heading_issues(auditor)
    _body_issues(auditor)
    _transport_issues(auditor, headers or {})
    resources: list[FoundResource] = []
    for resource in auditor.resources:
        if all(resource.url != known.url for known in resources):
            resources.append(resource)
    return AuditResult(issues=sort_issues(_limit(auditor.issues)), resources=resources)
```
