"""Unit tests for scripts/validate-content.py (Hard rule 5)."""

from __future__ import annotations

import copy
import json
from pathlib import Path

from content_ops import _load_validator_module

REPO_ROOT = Path(__file__).resolve().parents[3]


def _load_real_tables() -> dict[str, list[dict]]:
    content_dir = REPO_ROOT / "src" / "content"
    tables = {}
    for p in sorted(content_dir.glob("*.json")):
        tables[p.name] = json.loads(p.read_text(encoding="utf-8"))
    return tables


def _existing_public_paths() -> frozenset[str]:
    pub = REPO_ROOT / "public"
    return frozenset(
        str(p.relative_to(REPO_ROOT)).replace("\\", "/")
        for p in pub.rglob("*")
        if p.is_file()
    )


def test_real_repo_content_passes_validator() -> None:
    validator = _load_validator_module()
    assert validator.validate_repo_dir(REPO_ROOT) == []


def test_rejects_unknown_field() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    tables["team_members.json"][0]["email"] = "leak@example.com"
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("unknown field" in e for e in errors)


def test_rejects_wrong_type_including_bool_for_int() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    tables["research_projects.json"][0]["published_year"] = True
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("expected integer" in e for e in errors)


def test_rejects_non_https_url_even_when_legacy_row_is_unchanged() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    tables["team_members.json"][0]["website_url"] = "http://example.com"
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("https://" in e for e in errors)


def test_rejects_duplicate_ids_and_titles() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    dup_paper = copy.deepcopy(tables["research_projects.json"][0])
    tables["research_projects.json"].append(dup_paper)
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("duplicate id" in e for e in errors)
    assert any("duplicate title" in e for e in errors)


def test_rejects_invalid_paper_type_and_bad_workshop_date() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    tables["research_projects.json"][0]["type"] = "podcast"
    tables["workshops.json"][0]["date"] = "2026-02-30"
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("type" in e for e in errors)
    assert any("invalid calendar date" in e for e in errors)


def test_rejects_bad_discord_links_entries() -> None:
    validator = _load_validator_module()
    tables = _load_real_tables()
    tables["discord_links.json"] = [
        {"discord_id": "not-a-snowflake", "team_member_id": "00000000-0000-0000-0000-000000000000"}
    ]
    errors = validator.validate_content_data(tables, extra_public_paths=_existing_public_paths())
    assert any("discord_id" in e for e in errors)
    assert any("unknown team_member_id" in e for e in errors)
