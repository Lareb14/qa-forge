# `core/html_scanner.py` (186 lines)

Finds the links and images of an HTML page (Section 9.3).

| Name | Kind | What it does |
|---|---|---|
| `FoundLink` | class | One link found on the page. |
| `FoundImage` | class | One image found on the page (``alt`` is None when the attribute is absent). |
| `PageScan` | class | Everything the scanner found on a page. |
| `host_key` | function | Return the host of a URL in lower case without a leading 'www.'. |
| `is_external` | function | Return True when the URL points to a different host than the page. |
| `skip_reason` | function | Return why a raw href is not checked ('' when it should be checked). |
| `absolute_url` | function | Make a raw href absolute and remove the fragment. |
| `_Scanner` | class | HTML parser that collects the title, links and images. |
| `scan` | function | Return the title, links and images of an HTML page. |

## Code

```python
"""Finds the links and images of an HTML page (Section 9.3)."""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from html.parser import HTMLParser
from urllib.parse import urldefrag, urljoin, urlsplit

MAX_LINK_TEXT = 80
NO_TEXT = "(no text)"
SKIPPED_SCHEMES = ("mailto:", "tel:", "sms:", "javascript:", "data:", "ftp:")
REASON_EMPTY_HREF = "Empty link address"
REASON_SAME_PAGE = "Link to a place on the same page"
REASON_SCHEME = "Not a web link ({scheme})"
_SPACE_RE = re.compile(r"\s+")


@dataclass
class FoundLink:
    """One link found on the page."""

    url: str
    raw: str
    text: str
    line: int
    is_external: bool = False
    skip_reason: str = ""
    occurrences: int = 1


@dataclass
class FoundImage:
    """One image found on the page (``alt`` is None when the attribute is absent)."""

    src: str
    raw: str
    alt: str | None
    line: int
    skip_reason: str = ""


@dataclass
class PageScan:
    """Everything the scanner found on a page."""

    title: str = ""
    links: list[FoundLink] = field(default_factory=list)
    images: list[FoundImage] = field(default_factory=list)


def host_key(url: str) -> str:
    """Return the host of a URL in lower case without a leading 'www.'."""
    host = (urlsplit(url).hostname or "").lower()
    return host[4:] if host.startswith("www.") else host


def is_external(url: str, page_url: str) -> bool:
    """Return True when the URL points to a different host than the page."""
    return host_key(url) != host_key(page_url)


def skip_reason(raw: str) -> str:
    """Return why a raw href is not checked ('' when it should be checked)."""
    href = raw.strip()
    if not href:
        return REASON_EMPTY_HREF
    if href.startswith("#"):
        return REASON_SAME_PAGE
    lowered = href.lower()
    for scheme in SKIPPED_SCHEMES:
        if lowered.startswith(scheme):
            return REASON_SCHEME.format(scheme=scheme)
    return ""


def absolute_url(raw: str, base_url: str) -> str:
    """Make a raw href absolute and remove the fragment."""
    return urldefrag(urljoin(base_url, raw.strip())).url


class _Scanner(HTMLParser):
    """HTML parser that collects the title, links and images."""

    def __init__(self, base_url: str) -> None:
        super().__init__(convert_charrefs=True)
        self.page_url = base_url
        self.base_url = base_url
        self.scan = PageScan()
        self._in_title = False
        self._title_parts: list[str] = []
        self._open_link: FoundLink | None = None
        self._link_text: list[str] = []
        self._link_alt: list[str] = []
        self._by_url: dict[str, FoundLink] = {}

    def _add_link(self, raw: str | None, line: int) -> FoundLink:
        """Record a link (duplicates of the same absolute URL are counted)."""
        href = raw or ""
        reason = skip_reason(href)
        url = href.strip() if reason else absolute_url(href, self.base_url)
        key = f"skip:{url}" if reason else url
        existing = self._by_url.get(key)
        if existing is not None:
            existing.occurrences += 1
            return existing
        link = FoundLink(url=url, raw=href, text="", line=line, skip_reason=reason,
                         is_external=False if reason else is_external(url, self.page_url))
        self._by_url[key] = link
        self.scan.links.append(link)
        return link

    def _close_link(self) -> None:
        """Finish the open <a> tag and set its text."""
        link = self._open_link
        if link is None:
            return
        text = _SPACE_RE.sub(" ", "".join(self._link_text)).strip()
        if not text:
            text = _SPACE_RE.sub(" ", " ".join(self._link_alt)).strip()
        if not link.text or link.text == NO_TEXT:
            link.text = (text or NO_TEXT)[:MAX_LINK_TEXT]
        self._open_link = None
        self._link_text, self._link_alt = [], []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        line = self.getpos()[0]
        if tag == "title":
            self._in_title = True
        elif tag == "base" and values.get("href"):
            self.base_url = urljoin(self.page_url, str(values["href"]).strip())
        elif tag == "a" and "href" in values:
            self._close_link()
            self._open_link = self._add_link(values.get("href"), line)
        elif tag == "area" and "href" in values:
            link = self._add_link(values.get("href"), line)
            if not link.text:
                link.text = ((values.get("alt") or "").strip() or NO_TEXT)[:MAX_LINK_TEXT]
        elif tag == "img":
            raw = values.get("src") or ""
            alt = values.get("alt") if "alt" in values else None
            if "alt" in values and alt is None:
                alt = ""
            lowered = raw.strip().lower()
            reason = "Inline image (data: URL)" if lowered.startswith("data:") else ""
            if not raw.strip():
                reason = "Image has no src"
            src = raw.strip() if reason else absolute_url(raw, self.base_url)
            self.scan.images.append(FoundImage(src=src, raw=raw, alt=alt, line=line,
                                               skip_reason=reason))
            if self._open_link is not None and alt:
                self._link_alt.append(alt)

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title":
            self._in_title = False
        elif tag == "a":
            self._close_link()

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self._title_parts.append(data)
        if self._open_link is not None:
            self._link_text.append(data)

    def finish(self) -> PageScan:
        """Close anything left open and return the scan."""
        self._close_link()
        self.scan.title = _SPACE_RE.sub(" ", "".join(self._title_parts)).strip()
        return self.scan


def scan(html: str, base_url: str) -> PageScan:
    """Return the title, links and images of an HTML page.

    Links come from ``<a href>`` and ``<area href>``; duplicates of the same
    absolute URL are listed once with their number of occurrences.
    """
    scanner = _Scanner(base_url)
    scanner.feed(html or "")
    scanner.close()
    return scanner.finish()
```
