"""Start file for Vercel: it hands every request to the Flask app in server.py."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from server import app  # noqa: E402  pylint: disable=wrong-import-position,unused-import
