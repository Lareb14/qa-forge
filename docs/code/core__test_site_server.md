# `core/test_site_server.py` (197 lines)

Local test website for the demo and the tests (Section 9.7).

| Name | Kind | What it does |
|---|---|---|
| `make_png` | function | Return a tiny valid PNG of one color (standard library only). |
| `build_test_site` | function | Create the test site files (pages and tiny PNG images) when missing. |
| `_make_handler` | function | Return a request handler class that serves ``root``. |
| `TestServer` | class | A running local test site with ``.url`` and ``.stop()``. |
| `start_test_server` | function | Start the test site on 127.0.0.1 in a daemon thread (port 0 = any free port). |

## Code

```python
"""Local test website for the demo and the tests (Section 9.7).

Serves ``samples/test_site/`` on 127.0.0.1 plus a few special routes, so the
Website Checker can be shown and tested with no internet connection.
"""
from __future__ import annotations

import struct
import threading
import time
import zlib
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit

__test__ = False  # this module is not a pytest test module

HOST = "127.0.0.1"
SLOW_SECONDS = 1.5
DEFAULT_SITE_ROOT = Path(__file__).resolve().parent.parent / "samples" / "test_site"
CONTENT_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".htm": "text/html; charset=utf-8",
    ".png": "image/png",
    ".css": "text/css; charset=utf-8",
    ".txt": "text/plain; charset=utf-8",
}
IMAGE_COLORS = {
    "logo.png": (79, 70, 229),
    "photo.png": (20, 184, 166),
    "divider.png": (226, 232, 240),
}
IMAGE_SIZE = 8

INDEX_HTML = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>QA Forge Test Page</title><link rel="stylesheet" href="css/missing.css"></head>
<body>
  <h1 id="top">QA Forge Test Page</h1>
  <img src="images/logo.png" alt="QA Forge logo">
  <img src="images/photo.png">
  <img src="images/divider.png" alt="">
  <img src="images/missing.png" alt="Team photo">
  <p><a href="about.html">About us</a></p>
  <p><a href="missing.html">Old page</a></p>
  <p><a href="/server-error">Status page</a></p>
  <p><a href="/redirect">Moved page</a></p>
  <p><a href="/private">Staff area</a></p>
  <p><a href="#top">Back to top</a></p>
  <p><a href="mailto:test@example.com">Email us</a></p>
  <p><a href="#contact">Contact section</a></p>
  <h3>Newsletter</h3>
  <form action="/subscribe">
    <input type="email" name="email" placeholder="Your email">
    <button type="submit"></button>
  </form>
  <p id="top"><a href="about.html" target="_blank">click here</a></p>
  <center>Old footer</center>
</body>
</html>
"""

ABOUT_HTML = """<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>About - QA Forge Test Page</title></head>
<body>
  <h1>About this test site</h1>
  <p>This small site is used to demonstrate and test the QA Forge Website Checker.</p>
  <p><a href="index.html">Back to the home page</a></p>
</body>
</html>
"""


def make_png(width: int, height: int, color: tuple[int, int, int]) -> bytes:
    """Return a tiny valid PNG of one color (standard library only)."""
    def chunk(kind: bytes, data: bytes) -> bytes:
        body = kind + data
        return struct.pack(">I", len(data)) + body + struct.pack(">I", zlib.crc32(body))

    row = b"\x00" + bytes(color) * width
    header = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header)
            + chunk(b"IDAT", zlib.compress(row * height)) + chunk(b"IEND", b""))


def build_test_site(root: Path = DEFAULT_SITE_ROOT, overwrite: bool = False) -> Path:
    """Create the test site files (pages and tiny PNG images) when missing."""
    images = root / "images"
    images.mkdir(parents=True, exist_ok=True)
    pages = {"index.html": INDEX_HTML, "about.html": ABOUT_HTML}
    for name, content in pages.items():
        path = root / name
        if overwrite or not path.exists() or path.read_text(encoding="utf-8") != content:
            path.write_text(content, encoding="utf-8", newline="\n")
    for name, color in IMAGE_COLORS.items():
        path = images / name
        if overwrite or not path.exists():
            path.write_bytes(make_png(IMAGE_SIZE, IMAGE_SIZE, color))
    return root


def _make_handler(root: Path) -> type[BaseHTTPRequestHandler]:
    """Return a request handler class that serves ``root``."""
    base = root.resolve()

    class Handler(BaseHTTPRequestHandler):
        """Serves the test site files and the special routes (GET and HEAD)."""

        server_version = "QAForgeTestSite/2.0"

        def log_message(self, format: str, *args: object) -> None:  # pylint: disable=redefined-builtin
            """Logging is turned off."""

        def _send(self, status: int, body: bytes, content_type: str,
                  headers: dict[str, str] | None = None) -> None:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            for key, value in (headers or {}).items():
                self.send_header(key, value)
            self.end_headers()
            if self.command != "HEAD":
                self.wfile.write(body)

        def _send_status(self, status: HTTPStatus, headers: dict[str, str] | None = None) -> None:
            body = f"<html><body><h1>{status.value} {status.phrase}</h1></body></html>"
            self._send(status.value, body.encode("utf-8"), CONTENT_TYPES[".html"], headers)

        def _respond(self) -> None:
            path = unquote(urlsplit(self.path).path)
            if path == "/server-error":
                self._send_status(HTTPStatus.INTERNAL_SERVER_ERROR)
            elif path == "/redirect":
                self._send_status(HTTPStatus.MOVED_PERMANENTLY, {"Location": "/about.html"})
            elif path == "/private":
                self._send_status(HTTPStatus.FORBIDDEN)
            elif path == "/slow":
                time.sleep(SLOW_SECONDS)
                self._send(200, b"<html><head><title>Slow</title></head><body>Slow page</body></html>",
                           CONTENT_TYPES[".html"])
            else:
                relative = "index.html" if path in ("", "/") else path.lstrip("/")
                target = (base / relative).resolve()
                inside = target == base or base in target.parents
                if not inside or not target.is_file():
                    self._send_status(HTTPStatus.NOT_FOUND)
                    return
                content_type = CONTENT_TYPES.get(target.suffix.lower(), "application/octet-stream")
                self._send(200, target.read_bytes(), content_type)

        def do_GET(self) -> None:  # pylint: disable=invalid-name
            """Handle GET."""
            self._safe_respond()

        def do_HEAD(self) -> None:  # pylint: disable=invalid-name
            """Handle HEAD."""
            self._safe_respond()

        def _safe_respond(self) -> None:
            try:
                self._respond()
            except (BrokenPipeError, ConnectionError):
                pass  # the client gave up (e.g. the timeout test)

    return Handler


class TestServer:
    """A running local test site with ``.url`` and ``.stop()``."""

    __test__ = False

    def __init__(self, server: ThreadingHTTPServer, thread: threading.Thread) -> None:
        self._server = server
        self._thread = thread
        self.port = server.server_address[1]
        self.url = f"http://{HOST}:{self.port}/"

    def stop(self) -> None:
        """Stop the server and wait for its thread."""
        self._server.shutdown()
        self._server.server_close()
        self._thread.join(timeout=5)


def start_test_server(root: Path = DEFAULT_SITE_ROOT, port: int = 0) -> TestServer:
    """Start the test site on 127.0.0.1 in a daemon thread (port 0 = any free port)."""
    build_test_site(root)
    server = ThreadingHTTPServer((HOST, port), _make_handler(root))
    server.daemon_threads = True
    thread = threading.Thread(target=server.serve_forever, name="autotestgen-test-site",
                              daemon=True)
    thread.start()
    return TestServer(server, thread)
```
