"""Turn a Discord attachment into a small JPEG with no metadata."""

from __future__ import annotations

import io

try:
    from .propose import Refusal
except ImportError:
    from propose import Refusal

MAX_BYTES = 10_000_000
MAX_EDGE = 800


def reencode_discord_photo(data: bytes) -> bytes:
    if not isinstance(data, (bytes, bytearray)) or not data:
        raise Refusal("The photo was empty.")
    if len(data) > MAX_BYTES:
        raise Refusal("The photo is over 10 MB.")
    try:
        from PIL import Image
    except ImportError as exc:
        raise Refusal("Photo updates are unavailable on this host.") from exc
    try:
        image = Image.open(io.BytesIO(data))
        image.load()
    except Exception as exc:
        raise Refusal("That file is not an image.") from exc
    image = image.convert("RGB")
    image.thumbnail((MAX_EDGE, MAX_EDGE))
    out = io.BytesIO()
    image.save(out, format="JPEG", quality=85)
    return out.getvalue()
