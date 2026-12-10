# `core/website_checker.py` (555 lines)

Website checker: broken links, image alt text, load time and page quality (Section 9).

| Name | Kind | What it does |
|---|---|---|
| `FetchResponse` | class | Result of one HTTP request. |
| `WebsiteCheckError` | class | Raised when the page itself cannot be checked (V34-V36). |
| `_LimitedRedirectHandler` | class | Follows at most five redirects. |
| `_seconds_text` | function | Return the timeout as text ('1' for 1.0, '2.5' for 2.5). |
| `plain_error` | function | Turn a network exception into a plain-language message. |
| `_ms_since` | function | Return the milliseconds since ``start``. |
| `_ssl_context` | function | Verified SSL context; uses the certifi certificates when that package is installed. |
| `default_fetcher` | function | Fetch a URL with urllib (redirects followed, SSL verified, timeout set). |
| `normalize_options` | function | Fill in defaults and clamp the numeric options to their ranges. |
| `rating_for` | function | Return Fast / OK / Slow for an average load time. |
| `_same_url` | function | Return True when two URLs are the same apart from fragment and trailing slash. |
| `categorize` | function | Return the link category of a response (Section 9.4). |
| `describe_category` | function | Return the text shown for a link category (with an emoji, never color alone). |
| `describe_alt` | function | Return the text shown for an image alt status. |
| `alt_status_of` | function | Return the alt status of an image. |
| `decode_html` | function | Decode HTML using the header charset, then <meta charset>, then UTF-8. |
| `check_url` | function | Check one link: HEAD first, then one GET retry for servers that refuse HEAD. |
| `_fetch_page` | function | GET the page ``load_runs`` times; return the first response and all timings. |
| `_timing` | function | Build the load-time numbers. |
| `_plan_links` | function | Turn the found links into results; the ones to check keep category None. |
| `_plan_images` | function | Turn the found images into results; the ones to check get status -1. |
| `_run_requests` | function | Check the URLs in parallel (at most 8 at a time) and report progress. |
| `_plural` | function | Return '1 link' / '2 links'. |
| `build_summary` | function | Return the summary sentence (parts that are zero are left out). |
| `collect_findings` | function | Return (problems, warnings) of a check (Section 9.5). |
| `issue_count` | function | Return how many page-quality issues of one severity a check has. |
| `total_problems` | function | Return all problems: broken links and images plus page-quality problems. |
| `total_warnings` | function | Return all warnings: link and image warnings plus page-quality warnings. |
| `quality_sentence` | function | Return the page-quality part of the summary ('' when quality was not checked). |
| `_resource_issues` | function | Return one problem for every stylesheet or script that does not load. |
| `verdict_for` | function | Return BAD with any problem, WARNING with only warnings, GOOD otherwise. |
| `source_snippet` | function | Return the HTML at ``line`` (counted from 1); a long line is cut around ``hint``. |
| `_add_snippets` | function | Give every link, image and issue the HTML it was found in. |
| `check_website` | function | Check one web page: links, image alt text, load time and page quality. |

## Code

```python
"""Website checker: broken links, image alt text, load time and page quality (Section 9).

Checks one page only (no crawling). All network access goes through an
injectable ``Fetcher`` so the tests never need the internet.
"""
from __future__ import annotations

import re
import socket
import ssl
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from dataclasses import dataclass, field
from typing import Any, Callable

from core import html_scanner, page_audit
from core.models import (AltStatus, ImageResult, LinkCategory, LinkResult, LoadTiming, PageIssue,
                         Verdict, WebsiteCheck)
from core.validators import msg_not_html, msg_page_error, msg_page_unreachable, status_phrase

USER_AGENT = "QAForge/2.0 (website checker)"
ACCEPT = "text/html,*/*"
MAX_REDIRECTS = 5
MAX_WORKERS = 8
MAX_PAGE_BYTES = 5 * 1024 * 1024
MAX_LINK_BYTES = 64 * 1024
MAX_RESOURCES = 40
HEAD_RETRY_CODES = (400, 403, 405, 501)
BLOCKED_CODES = (401, 403, 429)
HTML_TYPES = ("text/html", "application/xhtml+xml")
FAST_MS = 1000
OK_MS = 3000
RATING_FAST = "Fast"
RATING_OK = "OK"
RATING_SLOW = "Slow"
NOTE_PAGE_CUT = "Only the first 5 MB of the page was checked."
REASON_LIMIT = "Not checked: link limit reached ({n})"
REASON_EXTERNAL_OFF = "Not checked: external links are turned off"
REASON_LINKS_OFF = "Not checked: link checking is turned off"
REASON_IMAGES_OFF = "Not checked: image checking is turned off"
BANNERS = {
    Verdict.GOOD: "No problems found",
    Verdict.WARNING: "Minor issues to review",
    Verdict.BAD: "Problems found",
}
DEFAULT_OPTIONS: dict[str, Any] = {
    "check_links": True,
    "check_images": True,
    "include_external": True,
    "check_quality": True,
    "max_links": 100,
    "timeout_s": 10,
    "load_runs": 3,
}
OPTION_RANGES = {"max_links": (10, 300), "timeout_s": (1, 30), "load_runs": (1, 5)}
_META_CHARSET_RE = re.compile(rb"<meta[^>]+charset\s*=\s*[\"']?\s*([A-Za-z0-9_\-]+)", re.I)
_HEADER_CHARSET_RE = re.compile(r"charset\s*=\s*[\"']?([A-Za-z0-9_\-]+)", re.I)


@dataclass
class FetchResponse:
    """Result of one HTTP request."""

    status_code: int | None = None   # None when no HTTP response was received
    final_url: str = ""              # after redirects
    headers: dict[str, str] = field(default_factory=dict)
    body: bytes = b""                # at most max_bytes
    elapsed_ms: int = 0              # request start -> body read
    first_byte_ms: int = 0           # request start -> headers received
    error: str = ""                  # "" or a plain-language error


Fetcher = Callable[[str, str, float, int], FetchResponse]   # (method, url, timeout_s, max_bytes)
Progress = Callable[[int, int, str], None]


class WebsiteCheckError(Exception):
    """Raised when the page itself cannot be checked (V34-V36)."""


class _LimitedRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Follows at most five redirects."""

    max_redirections = MAX_REDIRECTS
    max_repeats = MAX_REDIRECTS


def _seconds_text(timeout_s: float) -> str:
    """Return the timeout as text ('1' for 1.0, '2.5' for 2.5)."""
    return str(int(timeout_s)) if float(timeout_s) == int(timeout_s) else str(timeout_s)


def plain_error(error: BaseException, timeout_s: float) -> str:
    """Turn a network exception into a plain-language message."""
    cause = getattr(error, "reason", None)
    if isinstance(cause, BaseException):
        error = cause
    if isinstance(error, (socket.timeout, TimeoutError)) or "timed out" in str(error).lower():
        return f"Timed out after {_seconds_text(timeout_s)} s"
    if isinstance(error, socket.gaierror):
        return "Domain not found"
    if isinstance(error, ConnectionRefusedError):
        return "Connection refused"
    if isinstance(error, ssl.SSLError):
        return "SSL certificate problem"
    return f"{type(error).__name__}: {error}"


def _ms_since(start: float) -> int:
    """Return the milliseconds since ``start``."""
    return int(round((time.perf_counter() - start) * 1000))


def _ssl_context() -> ssl.SSLContext:
    """Verified SSL context; uses the certifi certificates when that package is installed."""
    try:
        import certifi  # pylint: disable=import-outside-toplevel
    except ImportError:
        return ssl.create_default_context()
    return ssl.create_default_context(cafile=certifi.where())


def default_fetcher(method: str, url: str, timeout_s: float, max_bytes: int) -> FetchResponse:
    """Fetch a URL with urllib (redirects followed, SSL verified, timeout set)."""
    opener = urllib.request.build_opener(
        _LimitedRedirectHandler(),
        urllib.request.HTTPSHandler(context=_ssl_context()),
    )
    request = urllib.request.Request(
        url, method=method, headers={"User-Agent": USER_AGENT, "Accept": ACCEPT})
    start = time.perf_counter()
    try:
        with opener.open(request, timeout=timeout_s) as response:
            first_byte = _ms_since(start)
            body = b"" if method == "HEAD" else response.read(max_bytes)
            return FetchResponse(
                status_code=response.status, final_url=response.geturl(),
                headers={key.lower(): value for key, value in response.headers.items()},
                body=body, elapsed_ms=_ms_since(start), first_byte_ms=first_byte)
    except urllib.error.HTTPError as error:
        first_byte = _ms_since(start)
        try:
            body = b"" if method == "HEAD" else error.read(max_bytes)
        except (OSError, ValueError):
            body = b""
        return FetchResponse(
            status_code=error.code, final_url=error.geturl() or url,
            headers={key.lower(): value for key, value in (error.headers or {}).items()},
            body=body, elapsed_ms=_ms_since(start), first_byte_ms=first_byte)
    except Exception as error:  # pylint: disable=broad-exception-caught
        return FetchResponse(status_code=None, final_url=url, elapsed_ms=_ms_since(start),
                             error=plain_error(error, timeout_s))


def normalize_options(options: dict[str, Any] | None) -> dict[str, Any]:
    """Fill in defaults and clamp the numeric options to their ranges."""
    merged = {**DEFAULT_OPTIONS, **(options or {})}
    for key, (low, high) in OPTION_RANGES.items():
        merged[key] = max(low, min(high, merged[key]))
    merged["max_links"] = int(merged["max_links"])
    merged["load_runs"] = int(merged["load_runs"])
    return merged


def rating_for(average_ms: float) -> str:
    """Return Fast / OK / Slow for an average load time."""
    if average_ms <= FAST_MS:
        return RATING_FAST
    if average_ms <= OK_MS:
        return RATING_OK
    return RATING_SLOW


def _same_url(first: str, second: str) -> bool:
    """Return True when two URLs are the same apart from fragment and trailing slash."""
    def clean(url: str) -> str:
        return url.split("#", 1)[0].rstrip("/")
    return clean(first) == clean(second)


def categorize(status_code: int | None, url: str, final_url: str) -> LinkCategory:
    """Return the link category of a response (Section 9.4)."""
    if status_code is None:
        return LinkCategory.UNREACHABLE
    if status_code in BLOCKED_CODES:
        return LinkCategory.BLOCKED
    if 400 <= status_code <= 499:
        return LinkCategory.BROKEN_4XX
    if status_code >= 500:
        return LinkCategory.BROKEN_5XX
    if 300 <= status_code <= 399 or not _same_url(url, final_url or url):
        return LinkCategory.REDIRECT
    return LinkCategory.OK


def describe_category(category: LinkCategory, status_code: int | None = None,
                      final_url: str = "", error: str = "") -> str:
    """Return the text shown for a link category (with an emoji, never color alone)."""
    if category == LinkCategory.OK:
        return f"🟢 OK ({status_code})"
    if category == LinkCategory.REDIRECT:
        return f"🟢 Redirected → {final_url}. Not a problem."
    if category == LinkCategory.BLOCKED:
        return (f"🟠 Blocked ({status_code}): The site refused the automated check. "
                "Open it in a browser to confirm.")
    if category == LinkCategory.BROKEN_4XX:
        return f"🔴 Broken ({status_code} {status_phrase(status_code or 0)})"
    if category == LinkCategory.BROKEN_5XX:
        return f"🔴 Server error ({status_code} {status_phrase(status_code or 0)})"
    if category == LinkCategory.UNREACHABLE:
        return f"🔴 Could not reach: {error}"
    return f"⚪ Skipped: {error}"


def describe_alt(status: AltStatus, line: int) -> str:
    """Return the text shown for an image alt status."""
    if status == AltStatus.MISSING:
        return f"Image has no alt text (line {line}). Screen readers cannot describe it."
    if status == AltStatus.EMPTY:
        return f"Empty alt text (line {line}). This is fine only for decorative images."
    return "OK"


def alt_status_of(alt: str | None) -> AltStatus:
    """Return the alt status of an image."""
    if alt is None:
        return AltStatus.MISSING
    return AltStatus.OK if alt.strip() else AltStatus.EMPTY


def decode_html(body: bytes, content_type: str) -> str:
    """Decode HTML using the header charset, then <meta charset>, then UTF-8."""
    candidates: list[str] = []
    header = _HEADER_CHARSET_RE.search(content_type or "")
    if header:
        candidates.append(header.group(1))
    meta = _META_CHARSET_RE.search(body[:4096])
    if meta:
        candidates.append(meta.group(1).decode("ascii", errors="ignore"))
    for charset in candidates:
        try:
            return body.decode(charset, errors="replace")
        except LookupError:
            continue
    return body.decode("utf-8", errors="replace")


def check_url(url: str, timeout_s: float, fetcher: Fetcher) -> FetchResponse:
    """Check one link: HEAD first, then one GET retry for servers that refuse HEAD."""
    try:
        response = fetcher("HEAD", url, timeout_s, 0)
        if response.status_code in HEAD_RETRY_CODES:
            response = fetcher("GET", url, timeout_s, MAX_LINK_BYTES)
        return response
    except Exception as error:  # pylint: disable=broad-exception-caught
        return FetchResponse(status_code=None, final_url=url, error=plain_error(error, timeout_s))


def _fetch_page(url: str, opts: dict[str, Any], fetcher: Fetcher) -> tuple[FetchResponse, list[int]]:
    """GET the page ``load_runs`` times; return the first response and all timings."""
    first = fetcher("GET", url, opts["timeout_s"], MAX_PAGE_BYTES)
    if first.status_code is None:
        raise WebsiteCheckError(msg_page_unreachable(first.error or "no response"))
    if first.status_code >= 400:
        raise WebsiteCheckError(msg_page_error(first.status_code))
    content_type = first.headers.get("content-type", "")
    if content_type.split(";")[0].strip().lower() not in HTML_TYPES:
        raise WebsiteCheckError(msg_not_html(content_type.split(";")[0].strip()))
    runs = [first.elapsed_ms]
    for _ in range(opts["load_runs"] - 1):
        again = fetcher("GET", url, opts["timeout_s"], MAX_PAGE_BYTES)
        if again.status_code is not None:
            runs.append(again.elapsed_ms)
    return first, runs


def _timing(first: FetchResponse, runs: list[int]) -> LoadTiming:
    """Build the load-time numbers."""
    average = int(round(sum(runs) / len(runs)))
    return LoadTiming(runs_ms=runs, average_ms=average, min_ms=min(runs), max_ms=max(runs),
                      first_byte_ms=first.first_byte_ms,
                      page_size_kb=round(len(first.body) / 1024, 1), rating=rating_for(average))


def _plan_links(found: list[html_scanner.FoundLink], opts: dict[str, Any]) -> list[LinkResult]:
    """Turn the found links into results; the ones to check keep category None."""
    results: list[LinkResult] = []
    planned = 0
    for link in found:
        result = LinkResult(url=link.url, text=link.text, line=link.line,
                            is_external=link.is_external, occurrences=link.occurrences,
                            category=LinkCategory.SKIPPED)
        if link.skip_reason:
            result.error = link.skip_reason
        elif not opts["check_links"]:
            result.error = REASON_LINKS_OFF
        elif link.is_external and not opts["include_external"]:
            result.error = REASON_EXTERNAL_OFF
        elif planned >= opts["max_links"]:
            result.error = REASON_LIMIT.format(n=opts["max_links"])
        else:
            planned += 1
            result.error = ""
            result.category = LinkCategory.OK
            result.status_code = -1  # marker: still to be checked
        results.append(result)
    return results


def _plan_images(found: list[html_scanner.FoundImage], opts: dict[str, Any]) -> list[ImageResult]:
    """Turn the found images into results; the ones to check get status -1."""
    results: list[ImageResult] = []
    for image in found:
        result = ImageResult(src=image.src, alt=image.alt, alt_status=alt_status_of(image.alt),
                             line=image.line, category=LinkCategory.SKIPPED)
        if image.skip_reason:
            result.error = image.skip_reason
        elif not opts["check_images"]:
            result.error = REASON_IMAGES_OFF
        else:
            result.status_code = -1
        results.append(result)
    return results


def _run_requests(urls: list[str], opts: dict[str, Any], fetcher: Fetcher,
                  progress: Progress | None) -> dict[str, FetchResponse]:
    """Check the URLs in parallel (at most 8 at a time) and report progress."""
    responses: dict[str, FetchResponse] = {}
    if not urls:
        return responses
    with ThreadPoolExecutor(max_workers=MAX_WORKERS) as pool:
        futures = {pool.submit(check_url, url, opts["timeout_s"], fetcher): url for url in urls}
        for done, future in enumerate(as_completed(futures), start=1):
            url = futures[future]
            try:
                responses[url] = future.result()
            except Exception as error:  # pylint: disable=broad-exception-caught
                responses[url] = FetchResponse(status_code=None, final_url=url,
                                               error=plain_error(error, opts["timeout_s"]))
            if progress is not None:
                progress(done, len(urls), url)
    return responses


def _plural(count: int, word: str) -> str:
    """Return '1 link' / '2 links'."""
    return f"{count} {word}" if count == 1 else f"{count} {word}s"


def build_summary(check: WebsiteCheck) -> str:
    """Return the summary sentence (parts that are zero are left out)."""
    checked_links = [l for l in check.links if l.category != LinkCategory.SKIPPED]
    broken = [l for l in checked_links if l.category in PROBLEM_CATEGORIES]
    broken_images = [i for i in check.images if i.category in PROBLEM_CATEGORIES]
    missing_alt = [i for i in check.images if i.alt_status == AltStatus.MISSING]
    title = check.title or check.url
    text = (f"Checked {_plural(len(checked_links), 'link')} and "
            f"{_plural(len(check.images), 'image')} on \"{title}\". ")
    parts: list[str] = []
    if broken:
        counts: dict[str, int] = {}
        for link in broken:
            label = "unreachable" if link.status_code is None else \
                f"{link.status_code} {status_phrase(link.status_code)}"
            counts[label] = counts.get(label, 0) + 1
        breakdown = ", ".join(f"{count} × {label}" for label, count in counts.items())
        parts.append(f"{_plural(len(broken), 'broken link')} ({breakdown})")
    if broken_images:
        parts.append(_plural(len(broken_images), "broken image"))
    if missing_alt:
        parts.append(f"{_plural(len(missing_alt), 'image')} without alt text")
    if parts:
        joined = parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]
        text += f"Found {joined}. "
    else:
        text += "No broken links or missing alt text were found. "
    seconds = check.timing.average_ms / 1000
    return text + f"The page loaded in {seconds:.2f} s on average ({check.timing.rating})."


PROBLEM_CATEGORIES = (LinkCategory.BROKEN_4XX, LinkCategory.BROKEN_5XX, LinkCategory.UNREACHABLE)


def collect_findings(check: WebsiteCheck) -> tuple[list[str], list[str]]:
    """Return (problems, warnings) of a check (Section 9.5)."""
    problems: list[str] = []
    warnings: list[str] = []
    limit_reached = False
    for link in check.links:
        text = describe_category(link.category, link.status_code, link.final_url, link.error)
        if link.category in PROBLEM_CATEGORIES:
            problems.append(f"Broken link (line {link.line}): {link.url} – {text}")
        elif link.category == LinkCategory.BLOCKED:
            warnings.append(f"Blocked link (line {link.line}): {link.url} – {text}")
        elif link.error.startswith(REASON_LIMIT.split("(", maxsplit=1)[0]):
            limit_reached = True
    for image in check.images:
        text = describe_category(image.category, image.status_code, image.src, image.error)
        if image.category in PROBLEM_CATEGORIES:
            problems.append(f"Broken image (line {image.line}): {image.src} – {text}")
        elif image.category == LinkCategory.BLOCKED:
            warnings.append(f"Blocked image (line {image.line}): {image.src} – {text}")
        if image.alt_status == AltStatus.MISSING:
            problems.append(f"Missing alt text: {image.src} – "
                            f"{describe_alt(image.alt_status, image.line)}")
        elif image.alt_status == AltStatus.EMPTY:
            warnings.append(f"Empty alt text: {image.src} – "
                            f"{describe_alt(image.alt_status, image.line)}")
    if check.timing.rating == RATING_SLOW:
        warnings.append(f"Slow page: it took {check.timing.average_ms / 1000:.2f} s "
                        "on average to load.")
    if limit_reached:
        warnings.append(f"The link limit ({check.options.get('max_links')}) was reached, "
                        "so some links were not checked.")
    return problems, warnings


def issue_count(check: WebsiteCheck, severity: str) -> int:
    """Return how many page-quality issues of one severity a check has."""
    return sum(1 for issue in check.issues if issue.severity == severity)


def total_problems(check: WebsiteCheck) -> int:
    """Return all problems: broken links and images plus page-quality problems."""
    return len(check.problems) + issue_count(check, page_audit.SEVERITY_PROBLEM)


def total_warnings(check: WebsiteCheck) -> int:
    """Return all warnings: link and image warnings plus page-quality warnings."""
    return len(check.warnings) + issue_count(check, page_audit.SEVERITY_WARNING)


def quality_sentence(check: WebsiteCheck) -> str:
    """Return the page-quality part of the summary ('' when quality was not checked)."""
    if not check.options.get("check_quality", False):
        return ""
    parts = [_plural(issue_count(check, severity), word) for severity, word in (
        (page_audit.SEVERITY_PROBLEM, "problem"), (page_audit.SEVERITY_WARNING, "warning"),
        (page_audit.SEVERITY_TIP, "suggestion")) if issue_count(check, severity)]
    if not parts:
        return " Page quality: no issues found."
    joined = parts[0] if len(parts) == 1 else ", ".join(parts[:-1]) + " and " + parts[-1]
    return f" Page quality: {joined}."


def _resource_issues(resources: list[page_audit.FoundResource],
                     responses: dict[str, FetchResponse]) -> list[PageIssue]:
    """Return one problem for every stylesheet or script that does not load."""
    issues: list[PageIssue] = []
    for resource in resources:
        response = responses.get(resource.url)
        if response is None:
            continue
        category = categorize(response.status_code, resource.url,
                              response.final_url or resource.url)
        if category in PROBLEM_CATEGORIES:
            reason = describe_category(category, response.status_code, resource.url,
                                       response.error)
            reason = reason.split(" ", maxsplit=1)[-1]
            issues.append(PageIssue(
                severity=page_audit.SEVERITY_PROBLEM, area=page_audit.AREA_RESOURCES,
                title=f"{resource.kind} does not load",
                detail=f"{resource.url} – {reason}. The page may look or work wrong.",
                fix="Fix the file address or upload the missing file.", line=resource.line))
    return issues


def verdict_for(problems: list[str], warnings: list[str]) -> Verdict:
    """Return BAD with any problem, WARNING with only warnings, GOOD otherwise."""
    if problems:
        return Verdict.BAD
    return Verdict.WARNING if warnings else Verdict.GOOD


SNIPPET_LENGTH = 170


def source_snippet(lines: list[str], line: int, hint: str = "") -> str:
    """Return the HTML at ``line`` (counted from 1); a long line is cut around ``hint``."""
    if not 0 < line <= len(lines):
        return ""
    text = " ".join(lines[line - 1].split())
    if len(text) <= SNIPPET_LENGTH:
        return text
    start = max(text.find(hint) - 50, 0) if hint and hint in text else 0
    piece = text[start:start + SNIPPET_LENGTH]
    return ("… " if start else "") + piece + (" …" if start + SNIPPET_LENGTH < len(text) else "")


def _add_snippets(check: WebsiteCheck, html: str) -> None:
    """Give every link, image and issue the HTML it was found in."""
    lines = html.splitlines()
    for link in check.links:
        link.snippet = source_snippet(lines, link.line, link.url.rstrip("/").rsplit("/", 1)[-1])
    for image in check.images:
        image.snippet = source_snippet(lines, image.line, image.src.rsplit("/", 1)[-1])
    for issue in check.issues:
        issue.snippet = source_snippet(lines, issue.line)


def check_website(url: str, options: dict[str, Any] | None = None,
                  fetcher: Fetcher = default_fetcher,
                  progress: Progress | None = None) -> WebsiteCheck:
    """Check one web page: links, image alt text, load time and page quality.

    Raises ``WebsiteCheckError`` (V34-V36) when the page itself cannot be
    opened or is not HTML. A failing link never stops the rest of the check.
    """
    opts = normalize_options(options)
    first, runs = _fetch_page(url, opts, fetcher)
    content_type = first.headers.get("content-type", "")
    page_url = first.final_url or url
    html = decode_html(first.body, content_type)
    scan = html_scanner.scan(html, page_url)
    quality = page_audit.audit(html, page_url, first.headers) if opts["check_quality"] \
        else page_audit.AuditResult()
    resources = quality.resources[:MAX_RESOURCES]
    check = WebsiteCheck(url=url, final_url=page_url, status_code=first.status_code,
                         title=scan.title, timing=_timing(first, runs), options=opts)
    if len(first.body) >= MAX_PAGE_BYTES:
        check.notes.append(NOTE_PAGE_CUT)
    check.links = _plan_links(scan.links, opts)
    check.images = _plan_images(scan.images, opts)
    urls: list[str] = []
    for target in [l.url for l in check.links if l.status_code == -1] + \
            [i.src for i in check.images if i.status_code == -1] + \
            [resource.url for resource in resources]:
        if target not in urls:
            urls.append(target)
    responses = _run_requests(urls, opts, fetcher, progress)
    for link in check.links:
        if link.status_code == -1:
            response = responses[link.url]
            link.status_code = response.status_code
            link.final_url = response.final_url or link.url
            link.response_ms = response.elapsed_ms
            link.error = response.error
            link.category = categorize(response.status_code, link.url, link.final_url)
    for image in check.images:
        if image.status_code == -1:
            response = responses[image.src]
            image.status_code = response.status_code
            image.error = response.error
            image.category = categorize(response.status_code, image.src,
                                        response.final_url or image.src)
    check.issues = page_audit.sort_issues(quality.issues + _resource_issues(resources, responses))
    _add_snippets(check, html)
    check.problems, check.warnings = collect_findings(check)
    check.verdict = verdict_for(["x"] * total_problems(check), ["x"] * total_warnings(check))
    check.summary = build_summary(check) + quality_sentence(check)
    return check
```
