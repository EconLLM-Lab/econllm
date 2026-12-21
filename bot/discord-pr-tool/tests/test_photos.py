"""Unit tests for photos.py (Hard rule 6)."""

from __future__ import annotations

import io
import urllib.error
from email.message import Message

import pytest
from PIL import Image

from photos import (
    MAX_IMAGE_EDGE,
    download_photo_bytes,
    reencode_photo,
    validate_photo_url,
)
from security import PolicyViolation


@pytest.mark.parametrize(
    "bad_url",
    [
        "https://evil.example.com/photo.jpg",
        "https://cdn.discordapp.com.evil.com/photo.jpg",
        "http://cdn.discordapp.com/attachments/1/2/a.png",
        "https://user:pass@cdn.discordapp.com/a.png",
        "https://cdn.discordapp.com:8443/a.png",
        "file:///etc/passwd",
        "https://imgur.com/abc.jpg",
        "",
    ],
)
def test_validate_photo_url_refuses_disallowed_hosts_and_schemes(bad_url: str) -> None:
    with pytest.raises(PolicyViolation):
        validate_photo_url(bad_url)


def test_validate_photo_url_accepts_discord_cdn() -> None:
    for url in (
        "https://cdn.discordapp.com/attachments/123/456/avatar.png",
        "https://media.discordapp.net/attachments/123/456/avatar.jpg?width=800",
    ):
        assert validate_photo_url(url) == url


class _FakeResponse:
    def __init__(self, data: bytes, *, status: int = 200, headers: dict[str, str] | None = None):
        self._buf = io.BytesIO(data)
        self.status = status
        msg = Message()
        for k, v in (headers or {}).items():
            msg[k] = v
        self.headers = msg

    def read(self, n: int = -1) -> bytes:
        return self._buf.read(n)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class _FakeOpener:
    def __init__(self, responses):
        self._responses = list(responses)
        self.seen_urls: list[str] = []

    def open(self, req, timeout=15):
        self.seen_urls.append(req.full_url)
        item = self._responses.pop(0)
        if isinstance(item, Exception):
            raise item
        return item


def test_download_photo_blocks_redirect_to_off_allowlist_host() -> None:
    headers = Message()
    headers["Location"] = "https://evil.example.com/payload.jpg"
    err = urllib.error.HTTPError(
        "https://cdn.discordapp.com/a.jpg", 302, "Found", headers, io.BytesIO(b"")
    )
    opener = _FakeOpener([err])
    with pytest.raises(PolicyViolation, match="not allowed"):
        download_photo_bytes("https://cdn.discordapp.com/a.jpg", opener=opener)  # type: ignore[arg-type]
    assert opener.seen_urls == ["https://cdn.discordapp.com/a.jpg"]


def test_download_photo_enforces_10mb_cap_via_header_and_stream() -> None:
    ten_mb = 10 * 1024 * 1024
    opener_hdr = _FakeOpener(
        [_FakeResponse(b"x", headers={"Content-Length": str(ten_mb + 1)})]
    )
    with pytest.raises(PolicyViolation, match="maximum size"):
        download_photo_bytes("https://cdn.discordapp.com/big.jpg", opener=opener_hdr)  # type: ignore[arg-type]

    opener_stream = _FakeOpener([_FakeResponse(b"x" * (ten_mb + 10))])
    with pytest.raises(PolicyViolation, match="maximum size"):
        download_photo_bytes("https://cdn.discordapp.com/big2.jpg", opener=opener_stream)  # type: ignore[arg-type]

    with pytest.raises(PolicyViolation, match="maximum size"):
        reencode_photo(b"x" * (ten_mb + 1))


def test_reencode_photo_rejects_non_image_bytes() -> None:
    with pytest.raises(PolicyViolation, match="not a valid image"):
        reencode_photo(b"<html>not an image</html>")


def test_reencode_photo_resizes_and_strips_exif_metadata() -> None:
    img = Image.new("RGB", (1600, 1200), color=(40, 120, 200))
    exif = Image.Exif()
    exif[0x010E] = "SECRET_GPS_CAMERA_DESCRIPTION"
    exif[0x013B] = "SECRET_ARTIST_NAME"
    buf = io.BytesIO()
    img.save(buf, format="JPEG", exif=exif.tobytes(), quality=90)
    raw = buf.getvalue()
    assert b"SECRET_GPS_CAMERA_DESCRIPTION" in raw

    processed = reencode_photo(raw)
    assert processed.extension == "jpg"
    assert max(processed.width, processed.height) == MAX_IMAGE_EDGE
    assert processed.width == 800
    assert processed.height == 600
    assert b"SECRET_GPS_CAMERA_DESCRIPTION" not in processed.data
    assert b"SECRET_ARTIST_NAME" not in processed.data

    with Image.open(io.BytesIO(processed.data)) as out:
        assert len(out.getexif()) == 0
        assert out.size == (800, 600)


def test_reencode_photo_preserves_alpha_as_webp_without_metadata() -> None:
    img = Image.new("RGBA", (1000, 500), color=(10, 20, 30, 128))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    processed = reencode_photo(buf.getvalue())
    assert processed.extension == "webp"
    assert processed.width == 800
    assert processed.height == 400
