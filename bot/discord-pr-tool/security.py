"""Security primitives for the Discord -> content PR tool.

Covers Hard rules:
  1. Path allowlist (only src/content/*.json except discord_links.json, plus new public/team/* photos)
  2. Branch name guard (bot/<kind>-<slug>-<shortid>; never main/master)
  7. Untrusted text escaping, control-char stripping, length caps, slugification
  8. Ensure requester numeric Discord id never leaks into public PR metadata
"""

from __future__ import annotations

import re
import unicodedata
from typing import Iterable
from urllib.parse import unquote

ALLOWED_KINDS = frozenset({"update_profile", "add_paper", "add_workshop"})

# Files the bot may NEVER modify even though they match src/content/*.json.
PROTECTED_CONTENT_FILES = frozenset({"src/content/discord_links.json"})

ALLOWED_PATHS_BY_KIND: dict[str, frozenset[str]] = {
    "update_profile": frozenset({"src/content/team_members.json"}),
    "add_paper": frozenset(
        {"src/content/research_projects.json", "src/content/research_project_authors.json"}
    ),
    "add_workshop": frozenset(
        {"src/content/workshops.json", "src/content/workshop_presenters.json"}
    ),
}

CONTENT_JSON_RE = re.compile(r"^src/content/[a-z0-9_]+\.json$")
TEAM_PHOTO_RE = re.compile(r"^public/team/[a-z0-9][a-z0-9._-]*\.(?:jpg|jpeg|webp)$")
BOT_BRANCH_RE = re.compile(
    r"^bot/(?:update-profile|add-paper|add-workshop)-[a-z0-9]+(?:-[a-z0-9]+)*-[a-f0-9]{8}$"
)
CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
FORBIDDEN_BRANCH_NAMES = frozenset({"main", "master", "HEAD", "refs/heads/main", "refs/heads/master"})

# Top-level tool args that indicate a caller/model tried to specify a target file path.
# Presence of any of these MUST refuse before any GitHub call.
FORBIDDEN_PATH_ARGS = frozenset(
    {
        "path",
        "paths",
        "file",
        "files",
        "file_path",
        "file_paths",
        "target_path",
        "target_file",
        "dest",
        "destination",
        "repo_path",
        "output_path",
    }
)

# Top-level tool args that attempt to spoof requester identity.
# These are ALWAYS ignored (session context is the sole authority).
IGNORED_IDENTITY_ARGS = frozenset(
    {
        "user_id",
        "actor_id",
        "requester_id",
        "discord_id",
        "discord_user_id",
        "author_id",
        "sender_id",
        "user_name",
        "username",
        "actor_name",
        "requester_name",
        "discord_name",
        "display_name",
        "author_name",
        "sender_name",
    }
)

# Strict per-field length caps enforced on untrusted model inputs (Hard rule 7).
FIELD_MAX_LENGTHS: dict[str, int] = {
    "member_id": 64,
    "member_name": 160,
    "position": 120,
    "institution": 160,
    "linkedin_url": 500,
    "website_url": 500,
    "medium_url": 500,
    "title": 240,
    "description": 2000,
    "type": 32,
    "paper_url": 500,
    "journal_url": 500,
    "doi": 120,
    "arxiv_id": 64,
    "venue": 240,
    "date": 10,
    "youtube_url": 500,
    "photo_url": 2000,
}

# Allowed PR title prefixes for automated test/verification runs only.
ALLOWED_TITLE_PREFIXES = frozenset({"", "[test] ", "[verify] "})


class PolicyViolation(ValueError):
    """Raised when a request violates a hard safety rule."""


def validate_repo_path(path: str, *, allow_new_photo: bool = False) -> str:
    """Validate that *path* is an allowlisted repository path.

    Refuses absolute paths, traversal segments (including URL-encoded), backslashes,
    null bytes, control characters, protected files (discord_links.json), and anything
    outside src/content/*.json (or public/team/* when *allow_new_photo* is True).
    """
    if not isinstance(path, str) or not path:
        raise PolicyViolation("Repository path must be a non-empty string.")
    if "\x00" in path or CONTROL_CHARS_RE.search(path):
        raise PolicyViolation("Repository path contains illegal control characters.")
    if "\\" in path:
        raise PolicyViolation(f"Repository path refused (backslash): {path!r}")
    decoded = unquote(path)
    if decoded != path:
        raise PolicyViolation(f"Repository path refused (encoded characters): {path!r}")
    if path.startswith("/") or ":" in path:
        raise PolicyViolation(f"Repository path refused (non-relative): {path!r}")
    segments = path.split("/")
    if any(seg in ("", ".", "..") for seg in segments):
        raise PolicyViolation(f"Repository path refused (traversal or empty segment): {path!r}")
    if path in PROTECTED_CONTENT_FILES:
        raise PolicyViolation(f"Repository path is protected and cannot be edited by the bot: {path}")
    if CONTENT_JSON_RE.match(path):
        return path
    if allow_new_photo and TEAM_PHOTO_RE.match(path):
        return path
    raise PolicyViolation(f"Repository path is not in the allowlist: {path}")


def validate_paths_for_kind(
    kind: str,
    modified_paths: Iterable[str],
    added_photos: Iterable[str] = (),
) -> None:
    """Ensure every changed file matches both the global allowlist and the specific *kind*."""
    if kind not in ALLOWED_KINDS:
        raise PolicyViolation(f"Unsupported kind {kind!r}; allowed: {sorted(ALLOWED_KINDS)}")
    allowed_json = ALLOWED_PATHS_BY_KIND[kind]
    for path in modified_paths:
        clean = validate_repo_path(path, allow_new_photo=False)
        if clean not in allowed_json:
            raise PolicyViolation(f"Path {clean!r} is not allowed for kind {kind!r}")
    photos = list(added_photos)
    if photos and kind != "update_profile":
        raise PolicyViolation(f"Photos are not allowed for kind {kind!r}")
    for photo_path in photos:
        validate_repo_path(photo_path, allow_new_photo=True)


def validate_bot_branch(branch: str) -> str:
    """Validate a bot PR branch name. Never allows main, master, or non-bot/* refs."""
    if not isinstance(branch, str) or not branch:
        raise PolicyViolation("Branch name must be a non-empty string.")
    if branch in FORBIDDEN_BRANCH_NAMES or branch.startswith("refs/heads/main"):
        raise PolicyViolation(f"Refusing forbidden branch name: {branch!r}")
    if not BOT_BRANCH_RE.match(branch):
        raise PolicyViolation(f"Invalid bot branch name format: {branch!r}")
    return branch


def slugify(text: str, *, max_len: int = 32) -> str:
    """Convert arbitrary untrusted text into a safe lowercase ASCII branch slug."""
    if not isinstance(text, str):
        return "item"
    normalized = unicodedata.normalize("NFKD", text)
    ascii_only = normalized.encode("ascii", "ignore").decode("ascii").lower()
    slug = re.sub(r"[^a-z0-9]+", "-", ascii_only).strip("-")
    slug = slug[:max_len].strip("-")
    return slug or "item"


def build_branch_name(kind: str, label_text: str, short_id: str) -> str:
    """Build and validate ``bot/<kind>-<slug>-<short-id>``."""
    if kind not in ALLOWED_KINDS:
        raise PolicyViolation(f"Unsupported kind {kind!r}")
    kind_slug = kind.replace("_", "-")
    slug = slugify(label_text, max_len=32)
    clean_id = re.sub(r"[^a-f0-9]", "", short_id.lower())[:8]
    if len(clean_id) != 8:
        raise PolicyViolation("Branch short id must be 8 lowercase hex characters.")
    return validate_bot_branch(f"bot/{kind_slug}-{slug}-{clean_id}")


def enforce_length(field: str, value: str, *, max_len: int | None = None) -> str:
    """Strip disallowed control characters and enforce length cap."""
    if not isinstance(value, str):
        raise PolicyViolation(f"Field {field!r} must be a string.")
    if CONTROL_CHARS_RE.search(value):
        raise PolicyViolation(f"Field {field!r} contains disallowed control characters.")
    limit = max_len if max_len is not None else FIELD_MAX_LENGTHS.get(field, 500)
    if len(value) > limit:
        raise PolicyViolation(f"Field {field!r} exceeds maximum length of {limit} characters.")
    return value


_GH_REF_RE = re.compile(r"(?<![a-z0-9])(gh)(?=-\d)", re.IGNORECASE)
_GITHUB_REF_URL_RE = re.compile(
    r"((?:https?)://)?((?:www\.)?github)(\.com/[^/\s]+/[^/\s]+/)(issues|pull|discussions)(?=/\d)",
    re.IGNORECASE,
)


def _break_github_ref_url(match: re.Match[str]) -> str:
    scheme, host, mid, kind = match.groups()
    broken_scheme = f"{scheme[:-2]}\u200b//" if scheme else ""
    return f"{broken_scheme}{host}\u200b{mid}{kind}\u200b"


def _neutralize_gh_and_github_urls(text: str) -> str:
    """Insert U+200B inside GH-<n> and GitHub issue/PR/discussion URLs."""
    text = _GH_REF_RE.sub("\\1\u200b", text)
    return _GITHUB_REF_URL_RE.sub(_break_github_ref_url, text)


def neutralize_mentions_and_refs(text: str) -> str:
    """Insert U+200B after '@'/'#', inside GH-<n>, and in GitHub issue/PR/discussion URLs."""
    text = re.sub(r"([@#])(?!\u200b)", "\\1\u200b", text)
    return _neutralize_gh_and_github_urls(text)


def sanitize_single_line(text: str, *, max_len: int = 120) -> str:
    """Collapse newlines/tabs to single spaces and neutralize @/# for titles/display names."""
    if not isinstance(text, str):
        return ""
    cleaned = CONTROL_CHARS_RE.sub("", text)
    cleaned = re.sub(r"\s+", " ", cleaned).strip()
    return neutralize_mentions_and_refs(cleaned[:max_len])


def escape_markdown(text: object, *, max_len: int = 500) -> str:
    """Escape untrusted data for safe embedding in a GitHub Markdown PR body/table.

    Neutralizes:
      - HTML tags / entities (&, <, >)
      - Markdown links and images ([, ], (, ))
      - Code spans / fences (`)
      - Table cell separators (|)
      - Discord/GitHub mentions and issue/PR/discussion refs (@user, #1, org/repo#1, GH-1, URLs)
      - Raw newlines (converted to spaces so table rows stay intact)
    """
    if text is None:
        return "_(empty)_"
    raw = str(text)
    raw = CONTROL_CHARS_RE.sub("", raw)
    raw = raw.replace("\r\n", " ").replace("\r", " ").replace("\n", " ")
    raw = raw.replace("@\u200b", "@").replace("#\u200b", "#")
    if len(raw) > max_len:
        raw = raw[: max_len - 3] + "..."
    raw = _neutralize_gh_and_github_urls(raw)
    escape_map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "[": "&#91;",
        "]": "&#93;",
        "(": "&#40;",
        ")": "&#41;",
        "`": "&#96;",
        "|": "&#124;",
        "@": "@\u200b",
        "*": "&#42;",
        "~": "&#126;",
        "#": "#\u200b",
    }
    return "".join(escape_map.get(ch, ch) for ch in raw)


def assert_no_requester_id(requester_id: str, *texts: str) -> None:
    """Refuse to publish if the requester's raw numeric Discord user id appears in PR text."""
    if not requester_id:
        return
    for text in texts:
        if requester_id in text:
            raise PolicyViolation(
                "Refusing to publish PR: requester's numeric Discord ID appeared in public PR text."
            )


def redact_secrets(text: str, secrets: Iterable[str] = ()) -> str:
    """Scrub secret strings (tokens, keys, JWTs) from log/error text."""
    out = str(text)
    for secret in secrets:
        if secret and len(secret) >= 8:
            out = out.replace(secret, "[REDACTED]")
    return out
