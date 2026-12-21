"""Safe photo download, validation, resize, metadata-stripping, and re-encoding.

Hard rule 6:
  - Fetch only from Discord CDN hosts (cdn.discordapp.com, media.discordapp.net) over https://
  - Max 10 MB download (enforced via Content-Length AND streaming read cap)
  - Re-validate every redirect target (max 3 redirects)
  - Must decode as a real image (Pillow + decompression-bomb cap)
  - Re-encode to JPEG or WebP, max 800 px on the long side, all metadata stripped
"""

from __future__ import annotations

import io
import urllib.error
import urllib.request
from dataclasses import dataclass
from typing import Callable, Optional
from urllib.parse import urljoin, urlsplit

from PIL import Image, ImageOps, UnidentifiedImageError

if __package__:
    from .security import PolicyViolation, validate_repo_path
else:
    from security import PolicyViolation, validate_repo_path

ALLOWED_PHOTO_HOSTS = frozenset({"cdn.discordapp.com", "media.discordapp.net"})
MAX_PHOTO_BYTES = 10 * 1024 * 1024  # 10 MB
MAX_IMAGE_EDGE = 800
MAX_REDIRECTS = 3
MAX_IMAGE_PIXELS = 40_000_000
FETCH_TIMEOUT_SECONDS = 15

# Guard against decompression bombs.
Image.MAX_IMAGE_PIXELS = MAX_IMAGE_PIXELS


@dataclass(frozen=True)
class ProcessedPhoto:
    """Re-encoded, metadata-stripped photo ready for public/team/."""

    data: bytes
    extension: str  # "jpg" or "webp"
    width: int
    height: int

    def repo_path(self, slug: str, short_id: str) -> str:
        """Build a validated repo path under public/team/."""
        path = f"public/team/{slug}-{short_id}.{self.extension}"
        return validate_repo_path(path, allow_new_photo=True)


def validate_photo_url(url: str) -> str:
    """Validate that *url* points strictly to an allowlisted Discord CDN host over HTTPS."""
    if not isinstance(url, str) or not url.strip():
        raise PolicyViolation("Photo URL must be a non-empty string.")
    if any(ch.isspace() for ch in url) or "\x00" in url:
        raise PolicyViolation("Photo URL contains whitespace or control characters.")
    if len(url) > 2000:
        raise PolicyViolation("Photo URL exceeds maximum length (2000 characters).")
    parts = urlsplit(url)
    if parts.scheme != "https":
        raise PolicyViolation(f"Photo URL must use https:// (got scheme {parts.scheme!r}).")
    if parts.username is not None or parts.password is not None:
        raise PolicyViolation("Photo URL must not contain userinfo credentials.")
    host = (parts.hostname or "").lower()
    if host not in ALLOWED_PHOTO_HOSTS:
        raise PolicyViolation(
            f"Photo host {host!r} is not allowed; allowed hosts: {sorted(ALLOWED_PHOTO_HOSTS)}"
        )
    if parts.port not in (None, 443):
        raise PolicyViolation(f"Photo URL port {parts.port!r} is not allowed.")
    return url


class _NoRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Disable automatic redirects so every hop is re-validated against the CDN allowlist."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def download_photo_bytes(
    url: str,
    *,
    max_bytes: int = MAX_PHOTO_BYTES,
    timeout: int = FETCH_TIMEOUT_SECONDS,
    opener: Optional[urllib.request.OpenerDirector] = None,
) -> bytes:
    """Fetch photo bytes from an allowlisted Discord CDN URL with strict redirect & size checks."""
    current = validate_photo_url(url)
    http = opener or urllib.request.build_opener(_NoRedirectHandler())

    for _hop in range(MAX_REDIRECTS + 1):
        validate_photo_url(current)
        req = urllib.request.Request(
            current,
            headers={"User-Agent": "econllm-lab-site-bot/0.1"},
            method="GET",
        )
        try:
            with http.open(req, timeout=timeout) as resp:
                status = getattr(resp, "status", 200)
                if status in (301, 302, 303, 307, 308):
                    location = resp.headers.get("Location")
                    if not location:
                        raise PolicyViolation("Photo redirect missing Location header.")
                    current = validate_photo_url(urljoin(current, location))
                    continue
                if status != 200:
                    raise PolicyViolation(f"Photo download failed with HTTP {status}.")
                content_length = resp.headers.get("Content-Length")
                if content_length is not None:
                    try:
                        parsed_length = int(content_length)
                    except ValueError:
                        parsed_length = None
                    if parsed_length is not None and parsed_length > max_bytes:
                        raise PolicyViolation(
                            f"Photo exceeds maximum size of {max_bytes} bytes."
                        )
                chunks: list[bytes] = []
                total = 0
                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > max_bytes:
                        raise PolicyViolation(
                            f"Photo exceeds maximum size of {max_bytes} bytes."
                        )
                    chunks.append(chunk)
                if total == 0:
                    raise PolicyViolation("Downloaded photo is empty.")
                return b"".join(chunks)
        except urllib.error.HTTPError as exc:
            if exc.code in (301, 302, 303, 307, 308):
                location = exc.headers.get("Location") if exc.headers else None
                if not location:
                    raise PolicyViolation("Photo redirect missing Location header.") from exc
                current = validate_photo_url(urljoin(current, location))
                continue
            raise PolicyViolation(f"Photo download failed with HTTP {exc.code}.") from exc
        except urllib.error.URLError as exc:
            raise PolicyViolation(f"Photo download failed: {exc.reason}") from exc

    raise PolicyViolation(f"Photo exceeded maximum redirects ({MAX_REDIRECTS}).")


def reencode_photo(raw_bytes: bytes, *, max_edge: int = MAX_IMAGE_EDGE) -> ProcessedPhoto:
    """Decode *raw_bytes* as an image, resize to <= *max_edge*, strip all metadata, and re-encode.

    Produces clean JPEG (for opaque images) or WebP (when alpha transparency is present) by
    copying only raw pixel data into a fresh Image canvas so EXIF/IPTC/XMP/ICC/comment chunks
    cannot survive.
    """
    if not raw_bytes:
        raise PolicyViolation("Photo data is empty.")
    if len(raw_bytes) > MAX_PHOTO_BYTES:
        raise PolicyViolation(f"Photo exceeds maximum size of {MAX_PHOTO_BYTES} bytes.")

    try:
        with Image.open(io.BytesIO(raw_bytes)) as src:
            src.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            if img.format not in ("JPEG", "PNG", "WEBP", "GIF", "BMP", "TIFF", "MPO"):
                raise PolicyViolation(f"Unsupported image format: {img.format!r}")
            # Apply EXIF orientation before stripping EXIF metadata.
            img = ImageOps.exif_transpose(img)
            img.load()
            has_alpha = img.mode in ("RGBA", "LA") or (
                img.mode == "P" and "transparency" in img.info
            )
            if has_alpha:
                rgba = img.convert("RGBA")
                clean = Image.new("RGBA", rgba.size)
                clean.paste(rgba)
                extension = "webp"
                fmt = "WEBP"
                save_kwargs = {"quality": 85, "method": 4}
            else:
                rgb = img.convert("RGB")
                clean = Image.new("RGB", rgb.size)
                clean.paste(rgb)
                extension = "jpg"
                fmt = "JPEG"
                save_kwargs = {"quality": 85, "optimize": True, "progressive": False}
    except (UnidentifiedImageError, OSError, Image.DecompressionBombError) as exc:
        raise PolicyViolation(f"Uploaded file is not a valid image: {exc}") from exc

    if max(clean.size) > max_edge:
        clean.thumbnail((max_edge, max_edge), Image.Resampling.LANCZOS)

    out = io.BytesIO()
    clean.save(out, format=fmt, **save_kwargs)
    return ProcessedPhoto(
        data=out.getvalue(),
        extension=extension,
        width=clean.width,
        height=clean.height,
    )


def fetch_and_process_photo(
    url: str,
    *,
    fetcher: Callable[[str], bytes] = download_photo_bytes,
    max_edge: int = MAX_IMAGE_EDGE,
) -> ProcessedPhoto:
    """Validate URL, download bytes, decode, resize, strip metadata, and re-encode."""
    clean_url = validate_photo_url(url)
    raw = fetcher(clean_url)
    return reencode_photo(raw, max_edge=max_edge)
