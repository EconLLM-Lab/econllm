"""Unit tests for security.py (Hard rules 1, 2, 7, 8)."""

from __future__ import annotations

import html
import re

import pytest

from security import (
    PolicyViolation,
    assert_no_requester_id,
    build_branch_name,
    enforce_length,
    escape_markdown,
    redact_secrets,
    sanitize_single_line,
    slugify,
    validate_bot_branch,
    validate_paths_for_kind,
    validate_repo_path,
)


@pytest.mark.parametrize(
    "path",
    [
        "src/App.tsx",
        ".github/workflows/content.yml",
        ".github/CODEOWNERS",
        "../secret.txt",
        "src/content/../../vercel.json",
        "vercel.json",
        "package.json",
        "src/content/discord_links.json",
        "/etc/passwd",
        "src/content/team_members.json%00.txt",
        "src/content/%2e%2e/App.tsx",
        "src\\content\\team_members.json",
        "src/content/index.ts",
        "public/og-image.png",
        "public/team/../favicon.png",
        "public/team/evil.svg",
        "public/team/evil.html",
        "",
    ],
)
def test_validate_repo_path_refuses_disallowed(path: str) -> None:
    with pytest.raises(PolicyViolation):
        validate_repo_path(path, allow_new_photo=True)


def test_validate_repo_path_allows_content_json_and_new_photos() -> None:
    assert validate_repo_path("src/content/team_members.json") == "src/content/team_members.json"
    assert validate_repo_path("src/content/research_projects.json") == "src/content/research_projects.json"
    assert validate_repo_path("src/content/workshops.json") == "src/content/workshops.json"
    assert (
        validate_repo_path("public/team/ada-lovelace-a1b2c3d4.jpg", allow_new_photo=True)
        == "public/team/ada-lovelace-a1b2c3d4.jpg"
    )
    assert (
        validate_repo_path("public/team/ada-lovelace-a1b2c3d4.webp", allow_new_photo=True)
        == "public/team/ada-lovelace-a1b2c3d4.webp"
    )


def test_validate_repo_path_refuses_photo_when_flag_false() -> None:
    with pytest.raises(PolicyViolation):
        validate_repo_path("public/team/ada-a1b2c3d4.jpg", allow_new_photo=False)


def test_validate_paths_for_kind_enforces_scope() -> None:
    validate_paths_for_kind("update_profile", ["src/content/team_members.json"], ["public/team/a-12345678.jpg"])
    validate_paths_for_kind(
        "add_paper",
        ["src/content/research_projects.json", "src/content/research_project_authors.json"],
    )
    validate_paths_for_kind(
        "add_workshop",
        ["src/content/workshops.json", "src/content/workshop_presenters.json"],
    )
    with pytest.raises(PolicyViolation):
        validate_paths_for_kind("update_profile", ["src/content/research_projects.json"])
    with pytest.raises(PolicyViolation):
        validate_paths_for_kind("add_paper", ["src/content/research_projects.json"], ["public/team/a-12345678.jpg"])
    with pytest.raises(PolicyViolation):
        validate_paths_for_kind("add_paper", ["src/content/discord_links.json"])
    with pytest.raises(PolicyViolation):
        validate_paths_for_kind("edit_app", ["src/App.tsx"])


@pytest.mark.parametrize("bad_branch", ["main", "master", "refs/heads/main", "feat/x", "bot/../../main", "bot/update-profile-a-short"])
def test_validate_bot_branch_refuses_non_bot_and_main(bad_branch: str) -> None:
    with pytest.raises(PolicyViolation):
        validate_bot_branch(bad_branch)


def test_build_branch_name_slugifies_untrusted_text() -> None:
    branch = build_branch_name("add_paper", "Café & LLMs: ../evil! @everyone", "deadbeef")
    assert branch == "bot/add-paper-cafe-llms-evil-everyone-deadbeef"


UNSAFE_REF_RE = re.compile(
    r"(?:[@#]\w|(?<![a-z0-9])GH-\d|github\.com/[^/\s]+/[^/\s]+/(?:issues|pull|discussions)/\d)",
    re.IGNORECASE,
)


def test_escape_markdown_neutralizes_links_html_tables_and_mentions() -> None:
    payload = (
        "hi @everyone @here @Bonorinoa #1 org/repo#1 GH-5 gh-12 "
        "https://github.com/EconLLM-Lab/econllm/issues/5 "
        "https://github.com/EconLLM-Lab/econllm/pull/5 "
        "https://github.com/octocat/Hello-World/discussions/7 "
        "github.com/EconLLM-Lab/econllm/issues/9 "
        "<script>alert(1)</script> [click](https://evil.test) | `code`\nnext"
    )
    escaped = escape_markdown(payload)
    assert "@everyone" not in escaped
    assert "@here" not in escaped
    assert "@Bonorinoa" not in escaped
    assert "#1" not in html.unescape(escaped)
    assert UNSAFE_REF_RE.search(html.unescape(escaped)) is None
    assert "<script>" not in escaped
    assert "&lt;script&gt;" in escaped
    assert "[click]" not in escaped
    assert "&#91;click&#93;" in escaped
    assert "(https://evil.test)" not in escaped
    assert "|" not in escaped
    assert "`" not in escaped
    assert "\n" not in escaped
    # Idempotency and non-false-positive check.
    assert UNSAFE_REF_RE.search(html.unescape(escape_markdown(escaped))) is None
    assert "high-5" in escape_markdown("high-5")
    assert "https://arxiv.org/abs/2601.00001" in escape_markdown("https://arxiv.org/abs/2601.00001")


def test_sanitize_single_line_neutralizes_mentions_and_refs() -> None:
    cleaned = sanitize_single_line(
        "Title @Bonorinoa @everyone\n#1 org/repo#1 GH-5 gh-6 "
        "https://github.com/EconLLM-Lab/econllm/issues/5 "
        "https://github.com/org/repo/pull/6 "
        "github.com/org/repo/discussions/7",
        max_len=300,
    )
    assert "\n" not in cleaned
    assert UNSAFE_REF_RE.search(html.unescape(cleaned)) is None
    assert sanitize_single_line(cleaned, max_len=300) == cleaned
    assert "high-5" in sanitize_single_line("high-5")
    assert escape_markdown(cleaned) == escape_markdown(
        "Title @Bonorinoa @everyone #1 org/repo#1 GH-5 gh-6 "
        "https://github.com/EconLLM-Lab/econllm/issues/5 "
        "https://github.com/org/repo/pull/6 "
        "github.com/org/repo/discussions/7"
    )


def test_enforce_length_and_control_chars() -> None:
    with pytest.raises(PolicyViolation):
        enforce_length("position", "x" * 121)
    with pytest.raises(PolicyViolation):
        enforce_length("title", "hello\x00world")
    assert enforce_length("position", "Researcher") == "Researcher"


def test_slugify_handles_empty_and_unicode() -> None:
    assert slugify("!!!") == "item"
    assert slugify("José Núñez") == "jose-nunez"
    assert len(slugify("a" * 100, max_len=20)) == 20


def test_sanitize_single_line_and_redact_and_no_requester_id() -> None:
    assert sanitize_single_line("Alice\n\tSmith") == "Alice Smith"
    assert "supersecret123" not in redact_secrets("err supersecret123!", ("supersecret123",))
    with pytest.raises(PolicyViolation):
        assert_no_requester_id("123456789012345678", "body mentions 123456789012345678 here")
    assert_no_requester_id("123456789012345678", "body mentions Alice only")
