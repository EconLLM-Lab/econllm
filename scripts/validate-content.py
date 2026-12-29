#!/usr/bin/env python3
"""Validate site content JSON files in src/content/ (stdlib only).

Used both by GitHub Actions CI (.github/workflows/content.yml) and by the
Discord -> content-PR plugin (bot/discord-pr-tool/) before pushing any commit.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import date
from pathlib import Path
from typing import Any, Mapping
from urllib.parse import urlsplit

UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SNOWFLAKE_RE = re.compile(r"^\d{15,22}$")
TIMESTAMP_RE = re.compile(
    r"^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|\+00(?::00)?)$"
)
TEAM_IMAGE_RE = re.compile(r"^/team/[A-Za-z0-9][A-Za-z0-9._-]*\.(?:jpg|jpeg|png|webp)$", re.IGNORECASE)
ROOT_IMAGE_RE = re.compile(r"^/[A-Za-z0-9][A-Za-z0-9._/-]*\.(?:jpg|jpeg|png|webp|svg)$", re.IGNORECASE)
CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")

VALID_PAPER_TYPES = frozenset({"e-print", "peer-reviewed", "opinion", "blog"})

# Single grandfathered non-HTTPS URL already present in owner-locked src/content/team_members.json
# before this validator was added. Any other http:// URL (or any edit to this field) is rejected.
LEGACY_HTTP_ALLOWLIST = frozenset(
    {
        (
            "team_members.json",
            "675feac6-72c9-46ac-af24-4eebab0c547a",
            "linkedin_url",
            "http://linkedin.com/in/sujing-luo",
        ),
    }
)

REQUIRED_FILES = (
    "team_members.json",
    "research_projects.json",
    "research_project_authors.json",
    "workshops.json",
    "workshop_presenters.json",
    "affiliate_labs.json",
    "discord_links.json",
)

EXPECTED_KEYS: dict[str, frozenset[str]] = {
    "team_members.json": frozenset(
        {
            "id",
            "name",
            "position",
            "institution",
            "profile_image_url",
            "linkedin_url",
            "website_url",
            "medium_url",
            "created_at",
            "updated_at",
        }
    ),
    "research_projects.json": frozenset(
        {
            "id",
            "title",
            "description",
            "type",
            "paper_url",
            "journal_url",
            "published_year",
            "doi",
            "arxiv_id",
            "venue",
            "created_at",
            "updated_at",
        }
    ),
    "research_project_authors.json": frozenset({"research_project_id", "team_member_id"}),
    "workshops.json": frozenset(
        {"id", "title", "description", "date", "youtube_url", "created_at", "updated_at"}
    ),
    "workshop_presenters.json": frozenset({"workshop_id", "team_member_id"}),
    "affiliate_labs.json": frozenset(
        {"id", "name", "description", "url", "image_url", "sort_order", "created_at", "updated_at"}
    ),
    "discord_links.json": frozenset({"discord_id", "team_member_id"}),
}

LENGTH_LIMITS: dict[str, int] = {
    "name": 160,
    "position": 160,
    "institution": 200,
    "title": 300,
    "description": 4000,
    "venue": 300,
    "doi": 120,
    "arxiv_id": 64,
    "url": 500,
    "linkedin_url": 500,
    "website_url": 500,
    "medium_url": 500,
    "paper_url": 500,
    "journal_url": 500,
    "youtube_url": 500,
    "profile_image_url": 240,
    "image_url": 240,
}


def is_https_url(value: str) -> bool:
    """Return True iff *value* is a syntactically valid https:// URL with a non-empty host."""
    if not value or any(ch.isspace() for ch in value) or CONTROL_CHARS_RE.search(value):
        return False
    parts = urlsplit(value)
    if parts.scheme != "https" or not parts.hostname:
        return False
    if parts.username is not None or parts.password is not None:
        return False
    return True


def _check_exact_keys(filename: str, idx: int, row: Any, errors: list[str]) -> bool:
    if not isinstance(row, dict):
        errors.append(f"{filename}[{idx}]: expected object, got {type(row).__name__}")
        return False
    expected = EXPECTED_KEYS[filename]
    actual = set(row.keys())
    unknown = sorted(actual - expected)
    missing = sorted(expected - actual)
    ok = True
    if unknown:
        errors.append(f"{filename}[{idx}]: unknown field(s): {', '.join(unknown)}")
        ok = False
    if missing:
        errors.append(f"{filename}[{idx}]: missing field(s): {', '.join(missing)}")
        ok = False
    return ok


def _check_str(
    filename: str,
    idx: int,
    field: str,
    value: Any,
    errors: list[str],
    *,
    nullable: bool = False,
    non_empty: bool = False,
    max_len: int | None = None,
) -> bool:
    if value is None:
        if nullable:
            return True
        errors.append(f"{filename}[{idx}].{field}: must be string, got null")
        return False
    if not isinstance(value, str):
        errors.append(f"{filename}[{idx}].{field}: expected string, got {type(value).__name__}")
        return False
    if CONTROL_CHARS_RE.search(value):
        errors.append(f"{filename}[{idx}].{field}: contains control character")
        return False
    if non_empty and not value.strip():
        errors.append(f"{filename}[{idx}].{field}: must not be empty")
        return False
    limit = max_len if max_len is not None else LENGTH_LIMITS.get(field)
    if limit is not None and len(value) > limit:
        errors.append(f"{filename}[{idx}].{field}: length {len(value)} exceeds max {limit}")
        return False
    return True


def _check_url(
    filename: str,
    idx: int,
    row_id: str | None,
    field: str,
    value: Any,
    errors: list[str],
    *,
    allow_legacy: bool = True,
) -> None:
    if value is None:
        return
    if not _check_str(filename, idx, field, value, errors, nullable=True, non_empty=True):
        return
    if is_https_url(value):
        return
    if allow_legacy and row_id and (filename, row_id, field, value) in LEGACY_HTTP_ALLOWLIST:
        return
    errors.append(f"{filename}[{idx}].{field}: must be an https:// URL (got {value!r})")


def _check_uuid(filename: str, idx: int, field: str, value: Any, errors: list[str]) -> bool:
    if not isinstance(value, str) or not UUID_RE.match(value):
        errors.append(f"{filename}[{idx}].{field}: expected UUID string, got {value!r}")
        return False
    return True


def _check_timestamp(filename: str, idx: int, field: str, value: Any, errors: list[str]) -> None:
    if not isinstance(value, str) or not TIMESTAMP_RE.match(value):
        errors.append(f"{filename}[{idx}].{field}: invalid UTC timestamp {value!r}")


def _check_int(
    filename: str,
    idx: int,
    field: str,
    value: Any,
    errors: list[str],
    *,
    nullable: bool = False,
    min_val: int | None = None,
    max_val: int | None = None,
) -> None:
    if value is None:
        if nullable:
            return
        errors.append(f"{filename}[{idx}].{field}: must be integer, got null")
        return
    if isinstance(value, bool) or not isinstance(value, int):
        errors.append(f"{filename}[{idx}].{field}: expected integer, got {type(value).__name__}")
        return
    if min_val is not None and value < min_val:
        errors.append(f"{filename}[{idx}].{field}: value {value} below minimum {min_val}")
    if max_val is not None and value > max_val:
        errors.append(f"{filename}[{idx}].{field}: value {value} above maximum {max_val}")


def _check_image_path(
    filename: str,
    idx: int,
    field: str,
    value: Any,
    errors: list[str],
    *,
    pattern: re.Pattern[str],
    repo_root: Path | None,
    extra_public_paths: set[str],
) -> None:
    if value is None:
        return
    if not _check_str(filename, idx, field, value, errors, nullable=True, non_empty=True):
        return
    if ".." in value or "\\" in value or not pattern.match(value):
        errors.append(f"{filename}[{idx}].{field}: invalid site image path {value!r}")
        return
    rel = f"public{value}"
    if rel in extra_public_paths:
        return
    if repo_root is not None and not (repo_root / rel).is_file():
        errors.append(f"{filename}[{idx}].{field}: referenced image file missing: {rel}")


def validate_content_data(
    tables: Mapping[str, Any],
    *,
    repo_root: Path | None = None,
    extra_public_paths: Mapping[str, bytes] | set[str] | frozenset[str] = frozenset(),
    allow_legacy_http: bool = True,
) -> list[str]:
    """Validate all content tables in memory and return a list of human-readable errors."""
    errors: list[str] = []
    extra_paths = set(extra_public_paths.keys() if isinstance(extra_public_paths, Mapping) else extra_public_paths)

    for fname in REQUIRED_FILES:
        if fname not in tables:
            errors.append(f"{fname}: missing required content file")
        elif not isinstance(tables[fname], list):
            errors.append(f"{fname}: root value must be a JSON array")

    if errors:
        return errors

    member_ids: set[str] = set()
    member_names: set[str] = set()
    for idx, row in enumerate(tables["team_members.json"]):
        if not _check_exact_keys("team_members.json", idx, row, errors):
            continue
        rid = row.get("id")
        if _check_uuid("team_members.json", idx, "id", rid, errors):
            if rid in member_ids:
                errors.append(f"team_members.json[{idx}].id: duplicate id {rid!r}")
            member_ids.add(rid)
        if _check_str("team_members.json", idx, "name", row.get("name"), errors, non_empty=True):
            norm = row["name"].strip().lower()
            if norm in member_names:
                errors.append(f"team_members.json[{idx}].name: duplicate name {row['name']!r}")
            member_names.add(norm)
        _check_str("team_members.json", idx, "position", row.get("position"), errors, non_empty=True)
        _check_str("team_members.json", idx, "institution", row.get("institution"), errors, nullable=True)
        _check_image_path(
            "team_members.json",
            idx,
            "profile_image_url",
            row.get("profile_image_url"),
            errors,
            pattern=TEAM_IMAGE_RE,
            repo_root=repo_root,
            extra_public_paths=extra_paths,
        )
        for url_field in ("linkedin_url", "website_url", "medium_url"):
            _check_url(
                "team_members.json",
                idx,
                rid if isinstance(rid, str) else None,
                url_field,
                row.get(url_field),
                errors,
                allow_legacy=allow_legacy_http,
            )
        _check_timestamp("team_members.json", idx, "created_at", row.get("created_at"), errors)
        _check_timestamp("team_members.json", idx, "updated_at", row.get("updated_at"), errors)

    project_ids: set[str] = set()
    project_titles: set[str] = set()
    for idx, row in enumerate(tables["research_projects.json"]):
        if not _check_exact_keys("research_projects.json", idx, row, errors):
            continue
        rid = row.get("id")
        if _check_uuid("research_projects.json", idx, "id", rid, errors):
            if rid in project_ids:
                errors.append(f"research_projects.json[{idx}].id: duplicate id {rid!r}")
            project_ids.add(rid)
        if _check_str("research_projects.json", idx, "title", row.get("title"), errors, non_empty=True):
            norm = row["title"].strip().lower()
            if norm in project_titles:
                errors.append(f"research_projects.json[{idx}].title: duplicate title {row['title']!r}")
            project_titles.add(norm)
        _check_str("research_projects.json", idx, "description", row.get("description"), errors, nullable=True)
        ptype = row.get("type")
        if ptype is not None:
            if not isinstance(ptype, str) or ptype not in VALID_PAPER_TYPES:
                errors.append(
                    f"research_projects.json[{idx}].type: must be one of {sorted(VALID_PAPER_TYPES)} or null, got {ptype!r}"
                )
        for url_field in ("paper_url", "journal_url"):
            _check_url(
                "research_projects.json",
                idx,
                rid if isinstance(rid, str) else None,
                url_field,
                row.get(url_field),
                errors,
                allow_legacy=allow_legacy_http,
            )
        _check_int(
            "research_projects.json",
            idx,
            "published_year",
            row.get("published_year"),
            errors,
            nullable=True,
            min_val=1900,
            max_val=2100,
        )
        _check_str("research_projects.json", idx, "doi", row.get("doi"), errors, nullable=True)
        _check_str("research_projects.json", idx, "arxiv_id", row.get("arxiv_id"), errors, nullable=True)
        _check_str("research_projects.json", idx, "venue", row.get("venue"), errors, nullable=True)
        _check_timestamp("research_projects.json", idx, "created_at", row.get("created_at"), errors)
        _check_timestamp("research_projects.json", idx, "updated_at", row.get("updated_at"), errors)

    seen_paper_authors: set[tuple[str, str]] = set()
    for idx, row in enumerate(tables["research_project_authors.json"]):
        if not _check_exact_keys("research_project_authors.json", idx, row, errors):
            continue
        pid = row.get("research_project_id")
        mid = row.get("team_member_id")
        pid_ok = _check_uuid("research_project_authors.json", idx, "research_project_id", pid, errors)
        mid_ok = _check_uuid("research_project_authors.json", idx, "team_member_id", mid, errors)
        if pid_ok and pid not in project_ids:
            errors.append(f"research_project_authors.json[{idx}]: unknown research_project_id {pid!r}")
        if mid_ok and mid not in member_ids:
            errors.append(f"research_project_authors.json[{idx}]: unknown team_member_id {mid!r}")
        if pid_ok and mid_ok:
            pair = (pid, mid)
            if pair in seen_paper_authors:
                errors.append(f"research_project_authors.json[{idx}]: duplicate link {pair}")
            seen_paper_authors.add(pair)

    workshop_ids: set[str] = set()
    workshop_titles: set[str] = set()
    for idx, row in enumerate(tables["workshops.json"]):
        if not _check_exact_keys("workshops.json", idx, row, errors):
            continue
        rid = row.get("id")
        if _check_uuid("workshops.json", idx, "id", rid, errors):
            if rid in workshop_ids:
                errors.append(f"workshops.json[{idx}].id: duplicate id {rid!r}")
            workshop_ids.add(rid)
        if _check_str("workshops.json", idx, "title", row.get("title"), errors, non_empty=True):
            norm = row["title"].strip().lower()
            if norm in workshop_titles:
                errors.append(f"workshops.json[{idx}].title: duplicate title {row['title']!r}")
            workshop_titles.add(norm)
        _check_str("workshops.json", idx, "description", row.get("description"), errors, nullable=True)
        wdate = row.get("date")
        if not isinstance(wdate, str) or not ISO_DATE_RE.match(wdate):
            errors.append(f"workshops.json[{idx}].date: expected YYYY-MM-DD, got {wdate!r}")
        else:
            try:
                date.fromisoformat(wdate)
            except ValueError:
                errors.append(f"workshops.json[{idx}].date: invalid calendar date {wdate!r}")
        _check_url(
            "workshops.json",
            idx,
            rid if isinstance(rid, str) else None,
            "youtube_url",
            row.get("youtube_url"),
            errors,
            allow_legacy=allow_legacy_http,
        )
        _check_timestamp("workshops.json", idx, "created_at", row.get("created_at"), errors)
        _check_timestamp("workshops.json", idx, "updated_at", row.get("updated_at"), errors)

    seen_workshop_presenters: set[tuple[str, str]] = set()
    for idx, row in enumerate(tables["workshop_presenters.json"]):
        if not _check_exact_keys("workshop_presenters.json", idx, row, errors):
            continue
        wid = row.get("workshop_id")
        mid = row.get("team_member_id")
        wid_ok = _check_uuid("workshop_presenters.json", idx, "workshop_id", wid, errors)
        mid_ok = _check_uuid("workshop_presenters.json", idx, "team_member_id", mid, errors)
        if wid_ok and wid not in workshop_ids:
            errors.append(f"workshop_presenters.json[{idx}]: unknown workshop_id {wid!r}")
        if mid_ok and mid not in member_ids:
            errors.append(f"workshop_presenters.json[{idx}]: unknown team_member_id {mid!r}")
        if wid_ok and mid_ok:
            pair = (wid, mid)
            if pair in seen_workshop_presenters:
                errors.append(f"workshop_presenters.json[{idx}]: duplicate link {pair}")
            seen_workshop_presenters.add(pair)

    lab_ids: set[str] = set()
    lab_names: set[str] = set()
    for idx, row in enumerate(tables["affiliate_labs.json"]):
        if not _check_exact_keys("affiliate_labs.json", idx, row, errors):
            continue
        rid = row.get("id")
        if _check_uuid("affiliate_labs.json", idx, "id", rid, errors):
            if rid in lab_ids:
                errors.append(f"affiliate_labs.json[{idx}].id: duplicate id {rid!r}")
            lab_ids.add(rid)
        if _check_str("affiliate_labs.json", idx, "name", row.get("name"), errors, non_empty=True):
            norm = row["name"].strip().lower()
            if norm in lab_names:
                errors.append(f"affiliate_labs.json[{idx}].name: duplicate name {row['name']!r}")
            lab_names.add(norm)
        _check_str("affiliate_labs.json", idx, "description", row.get("description"), errors, nullable=True)
        _check_url(
            "affiliate_labs.json",
            idx,
            rid if isinstance(rid, str) else None,
            "url",
            row.get("url"),
            errors,
            allow_legacy=allow_legacy_http,
        )
        img_url = row.get("image_url")
        if isinstance(img_url, str) and img_url.startswith("https://"):
            _check_url(
                "affiliate_labs.json",
                idx,
                rid if isinstance(rid, str) else None,
                "image_url",
                img_url,
                errors,
                allow_legacy=allow_legacy_http,
            )
        else:
            _check_image_path(
                "affiliate_labs.json",
                idx,
                "image_url",
                img_url,
                errors,
                pattern=ROOT_IMAGE_RE,
                repo_root=repo_root,
                extra_public_paths=extra_paths,
            )
        _check_int("affiliate_labs.json", idx, "sort_order", row.get("sort_order"), errors, min_val=0)
        _check_timestamp("affiliate_labs.json", idx, "created_at", row.get("created_at"), errors)
        _check_timestamp("affiliate_labs.json", idx, "updated_at", row.get("updated_at"), errors)

    linked_discord_ids: set[str] = set()
    linked_member_ids: set[str] = set()
    for idx, row in enumerate(tables["discord_links.json"]):
        if not _check_exact_keys("discord_links.json", idx, row, errors):
            continue
        did = row.get("discord_id")
        mid = row.get("team_member_id")
        if not isinstance(did, str) or not SNOWFLAKE_RE.match(did):
            errors.append(f"discord_links.json[{idx}].discord_id: expected Discord snowflake string, got {did!r}")
        elif did in linked_discord_ids:
            errors.append(f"discord_links.json[{idx}].discord_id: duplicate discord_id {did!r}")
        else:
            linked_discord_ids.add(did)
        if _check_uuid("discord_links.json", idx, "team_member_id", mid, errors):
            if mid not in member_ids:
                errors.append(f"discord_links.json[{idx}]: unknown team_member_id {mid!r}")
            elif mid in linked_member_ids:
                errors.append(f"discord_links.json[{idx}].team_member_id: duplicate team_member_id {mid!r}")
            else:
                linked_member_ids.add(mid)

    return errors


def validate_repo_dir(repo_root: Path) -> list[str]:
    """Load and validate all JSON files under *repo_root*/src/content/."""
    content_dir = repo_root / "src" / "content"
    tables: dict[str, Any] = {}
    errors: list[str] = []
    for fname in REQUIRED_FILES:
        path = content_dir / fname
        if not path.is_file():
            errors.append(f"{fname}: file not found at {path}")
            continue
        try:
            tables[fname] = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"{fname}: invalid JSON: {exc}")
    if errors:
        return errors
    return validate_content_data(tables, repo_root=repo_root)


def main(argv: list[str] | None = None) -> int:
    args = argv if argv is not None else sys.argv[1:]
    repo_root = Path(args[0]).resolve() if args else Path(__file__).resolve().parent.parent
    errors = validate_repo_dir(repo_root)
    if errors:
        print(f"Content validation failed ({len(errors)} error(s)):", file=sys.stderr)
        for err in errors:
            print(f"  - {err}", file=sys.stderr)
        return 1
    print(f"Content validation passed ({len(REQUIRED_FILES)} files checked in {repo_root / 'src' / 'content'}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
