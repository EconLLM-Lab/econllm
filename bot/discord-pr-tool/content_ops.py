"""Pure content operations, validation bridge, and PR body/title rendering.

Covers Hard rules:
  1. Kind-scoped path allowlist
  4. discord_links.json lookup for needs-identity-check labelling (read-only)
  5. Calls scripts/validate-content.py directly (zero duplicated validator logic)
  7. Untrusted text length caps and escaping
  8. PR body with kind, exact before/after table, escaped Discord display name,
     message link, zero numeric requester Discord IDs, and from-discord label
"""

from __future__ import annotations

import copy
import importlib.util
import json
import os
import re
import uuid
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Mapping, Optional
from urllib.parse import urlsplit

if __package__:
    from .identity import RequesterIdentity
    from .photos import ProcessedPhoto
    from .security import (
        ALLOWED_KINDS,
        ALLOWED_TITLE_PREFIXES,
        PolicyViolation,
        assert_no_requester_id,
        build_branch_name,
        enforce_length,
        escape_markdown,
        sanitize_single_line,
        slugify,
        validate_paths_for_kind,
    )
else:
    from identity import RequesterIdentity
    from photos import ProcessedPhoto
    from security import (
        ALLOWED_KINDS,
        ALLOWED_TITLE_PREFIXES,
        PolicyViolation,
        assert_no_requester_id,
        build_branch_name,
        enforce_length,
        escape_markdown,
        sanitize_single_line,
        slugify,
        validate_paths_for_kind,
    )

VALID_PAPER_TYPES = ("e-print", "peer-reviewed", "opinion", "blog")
PROFILE_EDITABLE_FIELDS = frozenset(
    {"position", "institution", "linkedin_url", "website_url", "medium_url"}
)
PROFILE_URL_FIELDS = frozenset({"linkedin_url", "website_url", "medium_url"})
PROFILE_LOOKUP_FIELDS = frozenset({"member_id", "member_name"})
PROFILE_LOCKED_FIELDS = frozenset({"id", "name", "profile_image_url", "created_at", "updated_at"})

PAPER_REQUIRED_FIELDS = frozenset({"title", "type"})
PAPER_OPTIONAL_FIELDS = frozenset(
    {
        "description",
        "paper_url",
        "journal_url",
        "published_year",
        "doi",
        "arxiv_id",
        "venue",
        "author_ids",
        "author_names",
    }
)
PAPER_URL_FIELDS = frozenset({"paper_url", "journal_url"})

WORKSHOP_REQUIRED_FIELDS = frozenset({"title", "date"})
WORKSHOP_OPTIONAL_FIELDS = frozenset(
    {"description", "youtube_url", "presenter_ids", "presenter_names"}
)
WORKSHOP_URL_FIELDS = frozenset({"youtube_url"})

ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
UUID_RE = re.compile(
    r"^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$",
    re.IGNORECASE,
)

_VALIDATOR_MODULE_CACHE = None


def _load_validator_module():
    """Load the repo's scripts/validate-content.py as the single source of truth."""
    global _VALIDATOR_MODULE_CACHE
    if _VALIDATOR_MODULE_CACHE is not None:
        return _VALIDATOR_MODULE_CACHE

    candidates: list[Path] = []
    explicit = os.getenv("ECONLLM_VALIDATOR_PATH", "").strip()
    if explicit:
        candidates.append(Path(explicit).expanduser().resolve())
    here = Path(__file__).resolve()
    candidates.append(here.parents[2] / "scripts" / "validate-content.py")
    candidates.append(here.parent / "validate-content.py")

    validator_path = next((p for p in candidates if p.is_file()), None)
    if validator_path is None:
        raise RuntimeError(
            "Could not locate scripts/validate-content.py "
            f"(checked: {[str(p) for p in candidates]}). Set ECONLLM_VALIDATOR_PATH."
        )

    spec = importlib.util.spec_from_file_location("econllm_validate_content", validator_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Failed to load validator module from {validator_path}")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    _VALIDATOR_MODULE_CACHE = module
    return module


def validate_content_tables(
    tables: Mapping[str, Any],
    *,
    existing_public_paths: frozenset[str] = frozenset(),
    new_photo_paths: frozenset[str] = frozenset(),
) -> list[str]:
    """Validate *tables* with the exact same validator CI runs."""
    validator = _load_validator_module()
    all_public = existing_public_paths | new_photo_paths
    return validator.validate_content_data(
        tables,
        repo_root=None,
        extra_public_paths=all_public,
        allow_legacy_http=True,
    )


def _now_timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f+00")


def _check_https_url(field: str, value: Any) -> Optional[str]:
    if value is None:
        return None
    if not isinstance(value, str):
        raise PolicyViolation(f"Field {field!r} must be an https:// URL string or null.")
    cleaned = enforce_length(field, value.strip(), max_len=500)
    if not cleaned:
        return None
    if any(ch.isspace() for ch in cleaned):
        raise PolicyViolation(f"Field {field!r} must not contain whitespace.")
    parts = urlsplit(cleaned)
    if parts.scheme != "https" or not parts.hostname or parts.username or parts.password:
        raise PolicyViolation(f"Field {field!r} must be a valid https:// URL.")
    return cleaned


def _check_optional_str(field: str, value: Any) -> Optional[str]:
    if value is None:
        return None
    cleaned = enforce_length(field, value).strip()
    return cleaned if cleaned else None


def _resolve_member(
    team_members: list[dict[str, Any]],
    member_id: Optional[str],
    member_name: Optional[str],
) -> dict[str, Any]:
    if member_id:
        matches = [m for m in team_members if m.get("id") == member_id]
        if len(matches) != 1:
            raise PolicyViolation(f"No team member found with id {member_id!r}.")
        return matches[0]
    if member_name:
        target = member_name.strip().lower()
        matches = [m for m in team_members if str(m.get("name", "")).strip().lower() == target]
        if len(matches) == 0:
            raise PolicyViolation(f"No team member found matching name {member_name!r}.")
        if len(matches) > 1:
            raise PolicyViolation(f"Ambiguous team member name {member_name!r}; specify member_id.")
        return matches[0]
    raise PolicyViolation("update_profile requires either member_id or member_name.")


def _resolve_member_ids(
    team_members: list[dict[str, Any]],
    ids: Any = None,
    names: Any = None,
) -> list[str]:
    resolved: list[str] = []
    if ids is not None:
        if not isinstance(ids, list):
            raise PolicyViolation("author_ids/presenter_ids must be a list of team member UUIDs.")
        valid_ids = {m["id"] for m in team_members}
        for mid in ids:
            if not isinstance(mid, str) or not UUID_RE.match(mid) or mid not in valid_ids:
                raise PolicyViolation(f"Unknown team member id: {mid!r}")
            if mid not in resolved:
                resolved.append(mid)
    if names is not None:
        if not isinstance(names, list):
            raise PolicyViolation("author_names/presenter_names must be a list of strings.")
        for raw_name in names:
            if not isinstance(raw_name, str) or not raw_name.strip():
                raise PolicyViolation(f"Invalid member name: {raw_name!r}")
            member = _resolve_member(team_members, None, raw_name)
            mid = member["id"]
            if mid not in resolved:
                resolved.append(mid)
    return resolved


def is_member_linked(
    discord_links: list[dict[str, Any]],
    discord_id: str,
    team_member_id: str,
) -> bool:
    """Return True iff *discord_id* is linked to *team_member_id* in discord_links.json."""
    return any(
        entry.get("discord_id") == discord_id and entry.get("team_member_id") == team_member_id
        for entry in discord_links
        if isinstance(entry, dict)
    )


def labels_for_proposal(kind: str, *, identity_linked: bool) -> list[str]:
    """Compute required GitHub PR labels (Hard rules 4 & 8)."""
    labels = ["from-discord"]
    if kind == "update_profile" and not identity_linked:
        labels.append("needs-identity-check")
    return labels


@dataclass(frozen=True)
class PreparedProposal:
    """Validated, ready-to-push PR proposal produced from a tool call."""

    kind: str
    branch: str
    title: str
    body: str
    commit_message: str
    labels: list[str]
    modified_json_files: dict[str, bytes]
    added_binary_files: dict[str, bytes]
    identity_linked: bool
    summary_changes: list[tuple[str, Any, Any]]

    def all_files(self) -> dict[str, bytes]:
        merged: dict[str, bytes] = {}
        merged.update(self.modified_json_files)
        merged.update(self.added_binary_files)
        return merged


def _serialize_json(data: Any) -> bytes:
    return (json.dumps(data, indent=2, ensure_ascii=False) + "\n").encode("utf-8")


def _title_prefix_from_env() -> str:
    raw = os.getenv("ECONLLM_PR_TITLE_PREFIX", "")
    if raw not in ALLOWED_TITLE_PREFIXES:
        raise PolicyViolation(f"Unsupported ECONLLM_PR_TITLE_PREFIX: {raw!r}")
    return raw


def build_pr_body(
    *,
    kind: str,
    requester: RequesterIdentity,
    changes: list[tuple[str, Any, Any]],
    labels: list[str],
    is_edit: bool,
    target_label: str,
    photo_path: Optional[str] = None,
) -> str:
    """Render an escaped Markdown PR body with no requester numeric Discord ID."""
    safe_display = escape_markdown(requester.display_name, max_len=80)
    safe_target = escape_markdown(target_label, max_len=240)
    msg_link = (
        requester.message_link
        if requester.message_link
        else "unavailable (no message anchor in session context)"
    )

    lines = [
        "## Discord content proposal",
        "",
        f"- **Kind:** `{kind}`",
        f"- **Target:** {safe_target}",
        f"- **Requested by:** {safe_display}",
        f"- **Discord message:** {msg_link}",
        f"- **Labels:** {', '.join(f'`{lbl}`' for lbl in labels)}",
    ]
    if "needs-identity-check" in labels:
        lines.append(
            "- **Identity check:** Requester is not yet linked to this profile in "
            "`src/content/discord_links.json`. Verify before merging."
        )
    lines.append("")

    if is_edit:
        lines.extend(
            [
                "### Changed fields",
                "",
                "| Field | Before | After |",
                "|---|---|---|",
            ]
        )
        for field_name, before, after in changes:
            lines.append(
                f"| `{escape_markdown(field_name, max_len=64)}` | "
                f"{escape_markdown(before, max_len=500)} | "
                f"{escape_markdown(after, max_len=500)} |"
            )
    else:
        lines.extend(
            [
                "### Proposed row",
                "",
                "| Field | Value |",
                "|---|---|",
            ]
        )
        for field_name, _before, after in changes:
            lines.append(
                f"| `{escape_markdown(field_name, max_len=64)}` | "
                f"{escape_markdown(after, max_len=500)} |"
            )

    if photo_path:
        lines.extend(
            [
                "",
                f"Photo re-encoded (metadata stripped, max 800 px long side) and added at `{escape_markdown(photo_path, max_len=200)}`.",
            ]
        )

    lines.extend(
        [
            "",
            "---",
            "_Opened automatically by `econllm-lab-site-bot`. All fields above are escaped untrusted input. "
            "Reviewers: merge only after checking CI and Vercel preview._",
        ]
    )
    body = "\n".join(lines) + "\n"
    assert_no_requester_id(requester.discord_id, body)
    return body


def prepare_proposal(
    *,
    kind: str,
    fields: Mapping[str, Any],
    requester: RequesterIdentity,
    base_tables: Mapping[str, list[dict[str, Any]]],
    existing_public_paths: frozenset[str] = frozenset(),
    photo: Optional[ProcessedPhoto] = None,
    short_id: Optional[str] = None,
    title_prefix: Optional[str] = None,
    now_ts: Optional[str] = None,
) -> PreparedProposal:
    """Apply a proposal in memory, validate strictly, and construct a PreparedProposal."""
    if kind not in ALLOWED_KINDS:
        raise PolicyViolation(f"Unsupported kind {kind!r}; allowed: {sorted(ALLOWED_KINDS)}")
    if not isinstance(fields, Mapping):
        raise PolicyViolation("fields must be an object.")
    if photo is not None and kind != "update_profile":
        raise PolicyViolation(f"photo_url is only supported for update_profile, not {kind!r}.")

    prefix = _title_prefix_from_env() if title_prefix is None else title_prefix
    if prefix not in ALLOWED_TITLE_PREFIXES:
        raise PolicyViolation(f"Unsupported PR title prefix: {prefix!r}")

    sid = (short_id or uuid.uuid4().hex[:8]).lower()
    ts = now_ts or _now_timestamp()
    tables = copy.deepcopy(dict(base_tables))

    modified_json_files: dict[str, bytes] = {}
    added_binary_files: dict[str, bytes] = {}
    changes: list[tuple[str, Any, Any]] = []
    photo_path: Optional[str] = None
    identity_linked = True

    if kind == "update_profile":
        allowed_keys = PROFILE_LOOKUP_FIELDS | PROFILE_EDITABLE_FIELDS
        unknown = sorted(set(fields.keys()) - allowed_keys)
        if unknown:
            locked = [k for k in unknown if k in PROFILE_LOCKED_FIELDS]
            if locked:
                raise PolicyViolation(
                    f"Field(s) not editable in update_profile: {', '.join(locked)}"
                )
            raise PolicyViolation(f"Unknown field(s) for update_profile: {', '.join(unknown)}")

        member_id = fields.get("member_id")
        member_name = fields.get("member_name")
        if member_id is not None:
            member_id = enforce_length("member_id", str(member_id)).strip()
        if member_name is not None:
            member_name = enforce_length("member_name", str(member_name)).strip()

        member = _resolve_member(tables["team_members.json"], member_id, member_name)
        identity_linked = is_member_linked(
            tables.get("discord_links.json", []), requester.discord_id, member["id"]
        )

        for field_name in sorted(PROFILE_EDITABLE_FIELDS):
            if field_name not in fields:
                continue
            raw_val = fields[field_name]
            if field_name in PROFILE_URL_FIELDS:
                new_val = _check_https_url(field_name, raw_val)
            elif field_name == "position":
                if raw_val is None or not isinstance(raw_val, str) or not raw_val.strip():
                    raise PolicyViolation("position must be a non-empty string.")
                new_val = enforce_length("position", raw_val.strip())
            else:
                new_val = _check_optional_str(field_name, raw_val)
            old_val = member.get(field_name)
            if new_val != old_val:
                member[field_name] = new_val
                changes.append((field_name, old_val, new_val))

        if photo is not None:
            member_slug = slugify(member["name"], max_len=28)
            photo_path = photo.repo_path(member_slug, sid)
            if photo_path in existing_public_paths:
                raise PolicyViolation(f"Refusing to overwrite existing photo: {photo_path}")
            old_img = member.get("profile_image_url")
            public_url = "/" + photo_path.removeprefix("public/")
            member["profile_image_url"] = public_url
            added_binary_files[photo_path] = photo.data
            changes.append(("profile_image_url", old_img, public_url))

        if not changes:
            raise PolicyViolation("No changes proposed for update_profile.")

        member["updated_at"] = ts
        modified_json_files["src/content/team_members.json"] = _serialize_json(
            tables["team_members.json"]
        )

        target_label = member["name"]
        branch = build_branch_name(kind, member["name"], sid)
        pr_title = f"{prefix}chore(content): update profile for {sanitize_single_line(member['name'], max_len=60)}"
        commit_message = pr_title
        is_edit = True

    elif kind == "add_paper":
        allowed_keys = PAPER_REQUIRED_FIELDS | PAPER_OPTIONAL_FIELDS
        unknown = sorted(set(fields.keys()) - allowed_keys)
        if unknown:
            raise PolicyViolation(f"Unknown field(s) for add_paper: {', '.join(unknown)}")
        for req in PAPER_REQUIRED_FIELDS:
            if req not in fields:
                raise PolicyViolation(f"Missing required field {req!r} for add_paper.")

        title = enforce_length("title", fields["title"]).strip()
        if not title:
            raise PolicyViolation("Paper title must not be empty.")
        ptype = enforce_length("type", fields["type"]).strip()
        if ptype not in VALID_PAPER_TYPES:
            raise PolicyViolation(
                f"Invalid paper type {ptype!r}; must be one of {list(VALID_PAPER_TYPES)}."
            )

        published_year = fields.get("published_year")
        if published_year is not None:
            if isinstance(published_year, bool) or not isinstance(published_year, int):
                raise PolicyViolation("published_year must be an integer or null.")
            if not (1900 <= published_year <= 2100):
                raise PolicyViolation("published_year must be between 1900 and 2100.")

        new_id = str(uuid.uuid4())
        row: dict[str, Any] = {
            "id": new_id,
            "title": title,
            "description": _check_optional_str("description", fields.get("description")),
            "type": ptype,
            "paper_url": _check_https_url("paper_url", fields.get("paper_url")),
            "journal_url": _check_https_url("journal_url", fields.get("journal_url")),
            "published_year": published_year,
            "doi": _check_optional_str("doi", fields.get("doi")),
            "arxiv_id": _check_optional_str("arxiv_id", fields.get("arxiv_id")),
            "venue": _check_optional_str("venue", fields.get("venue")),
            "created_at": ts,
            "updated_at": ts,
        }
        tables["research_projects.json"].append(row)
        modified_json_files["src/content/research_projects.json"] = _serialize_json(
            tables["research_projects.json"]
        )

        author_ids = _resolve_member_ids(
            tables["team_members.json"],
            ids=fields.get("author_ids"),
            names=fields.get("author_names"),
        )
        for aid in author_ids:
            tables["research_project_authors.json"].append(
                {"research_project_id": new_id, "team_member_id": aid}
            )
        if author_ids:
            modified_json_files["src/content/research_project_authors.json"] = _serialize_json(
                tables["research_project_authors.json"]
            )

        member_by_id = {m["id"]: m["name"] for m in tables["team_members.json"]}
        changes = [(k, None, v) for k, v in row.items() if k not in ("created_at", "updated_at")]
        if author_ids:
            changes.append(("authors", None, ", ".join(member_by_id[a] for a in author_ids)))

        target_label = title
        branch = build_branch_name(kind, title, sid)
        pr_title = f"{prefix}chore(content): add {ptype} {sanitize_single_line(title, max_len=60)}"
        commit_message = pr_title
        is_edit = False

    else:  # add_workshop
        allowed_keys = WORKSHOP_REQUIRED_FIELDS | WORKSHOP_OPTIONAL_FIELDS
        unknown = sorted(set(fields.keys()) - allowed_keys)
        if unknown:
            raise PolicyViolation(f"Unknown field(s) for add_workshop: {', '.join(unknown)}")
        for req in WORKSHOP_REQUIRED_FIELDS:
            if req not in fields:
                raise PolicyViolation(f"Missing required field {req!r} for add_workshop.")

        title = enforce_length("title", fields["title"]).strip()
        if not title:
            raise PolicyViolation("Workshop title must not be empty.")
        wdate = enforce_length("date", fields["date"]).strip()
        if not ISO_DATE_RE.match(wdate):
            raise PolicyViolation(f"Workshop date must be YYYY-MM-DD (got {wdate!r}).")

        new_id = str(uuid.uuid4())
        row = {
            "id": new_id,
            "title": title,
            "description": _check_optional_str("description", fields.get("description")),
            "date": wdate,
            "youtube_url": _check_https_url("youtube_url", fields.get("youtube_url")),
            "created_at": ts,
            "updated_at": ts,
        }
        tables["workshops.json"].append(row)
        modified_json_files["src/content/workshops.json"] = _serialize_json(
            tables["workshops.json"]
        )

        presenter_ids = _resolve_member_ids(
            tables["team_members.json"],
            ids=fields.get("presenter_ids"),
            names=fields.get("presenter_names"),
        )
        for pid in presenter_ids:
            tables["workshop_presenters.json"].append(
                {"workshop_id": new_id, "team_member_id": pid}
            )
        if presenter_ids:
            modified_json_files["src/content/workshop_presenters.json"] = _serialize_json(
                tables["workshop_presenters.json"]
            )

        member_by_id = {m["id"]: m["name"] for m in tables["team_members.json"]}
        changes = [(k, None, v) for k, v in row.items() if k not in ("created_at", "updated_at")]
        if presenter_ids:
            changes.append(("presenters", None, ", ".join(member_by_id[p] for p in presenter_ids)))

        target_label = title
        branch = build_branch_name(kind, title, sid)
        pr_title = f"{prefix}chore(content): add workshop {sanitize_single_line(title, max_len=60)}"
        commit_message = pr_title
        is_edit = False

    # Hard rule 1: Verify every path against both global and kind-specific allowlists.
    validate_paths_for_kind(
        kind,
        modified_json_files.keys(),
        added_binary_files.keys(),
    )

    # Hard rule 5: Validate resulting tables with the exact CI validator.
    new_photo_set = frozenset(added_binary_files.keys())
    validation_errors = validate_content_tables(
        tables,
        existing_public_paths=existing_public_paths,
        new_photo_paths=new_photo_set,
    )
    if validation_errors:
        raise PolicyViolation(
            "Content schema validation failed: " + "; ".join(validation_errors[:5])
        )

    labels = labels_for_proposal(kind, identity_linked=identity_linked)
    body = build_pr_body(
        kind=kind,
        requester=requester,
        changes=changes,
        labels=labels,
        is_edit=is_edit,
        target_label=target_label,
        photo_path=photo_path,
    )
    assert_no_requester_id(requester.discord_id, pr_title, branch, commit_message, body)

    return PreparedProposal(
        kind=kind,
        branch=branch,
        title=pr_title,
        body=body,
        commit_message=commit_message,
        labels=labels,
        modified_json_files=modified_json_files,
        added_binary_files=added_binary_files,
        identity_linked=identity_linked,
        summary_changes=changes,
    )
