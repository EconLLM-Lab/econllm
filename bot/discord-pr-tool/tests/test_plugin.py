"""End-to-end plugin tests with mocked GitHub HTTP transport (no network)."""

from __future__ import annotations

import base64
import html
import io
import json
import os
import re
from pathlib import Path
from typing import Any, Optional

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from PIL import Image

from github_app import GitHubAppClient, GitHubAppError, default_secrets_dir, load_app_credentials, mint_app_jwt
import pr_tool
from pr_tool import handle_propose_site_change, propose_site_change_impl, register_tools
from security import PolicyViolation

REPO_ROOT = Path(__file__).resolve().parents[3]
UNSAFE_REF_RE = re.compile(
    r"(?:[@#]\w|(?<![a-z0-9])GH-\d|github\.com/[^/\s]+/[^/\s]+/(?:issues|pull|discussions)/\d)",
    re.IGNORECASE,
)


def _load_real_tables() -> dict[str, list[dict]]:
    content_dir = REPO_ROOT / "src" / "content"
    return {p.name: json.loads(p.read_text(encoding="utf-8")) for p in sorted(content_dir.glob("*.json"))}


def _existing_public_paths() -> list[str]:
    pub = REPO_ROOT / "public"
    return [str(p.relative_to(REPO_ROOT)).replace("\\", "/") for p in pub.rglob("*") if p.is_file()]


def _make_secrets_dir(tmp_path: Path, mode: int = 0o600) -> Path:
    sdir = tmp_path / "secrets"
    sdir.mkdir(parents=True, exist_ok=True)
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(
        encoding=serialization.Encoding.PEM,
        format=serialization.PrivateFormat.PKCS8,
        encryption_algorithm=serialization.NoEncryption(),
    )
    pem_path = sdir / "github-app.pem"
    pem_path.write_bytes(pem)
    os.chmod(pem_path, mode)
    (sdir / "github-app.json").write_text(
        json.dumps({"id": 6320391, "installation_id": 195457147}),
        encoding="utf-8",
    )
    return sdir


class _MockGitHubTransport:
    """In-memory mock of the GitHub REST endpoints used by GitHubAppClient."""

    def __init__(self, *, tables=None, open_prs=None, labels_status: int = 200, pulls_status: int = 201):
        self.tables = tables if tables is not None else _load_real_tables()
        self.open_prs = open_prs if open_prs is not None else []
        self.labels_status = labels_status
        self.pulls_status = pulls_status
        self.requests: list[tuple[str, str, Optional[dict[str, Any]]]] = []
        self.created_commits: list[dict[str, Any]] = []
        self.created_refs: list[dict[str, Any]] = []
        self.created_prs: list[dict[str, Any]] = []
        self.created_labels: list[dict[str, Any]] = []
        self.patched_prs: list[tuple[str, dict[str, Any]]] = []
        self.deleted_refs: list[str] = []
        self.created_blobs: list[dict[str, Any]] = []
        self.created_tree: Optional[dict[str, Any]] = None

    def __call__(self, method: str, url: str, headers: dict[str, str], body: Optional[bytes]):
        payload = json.loads(body.decode("utf-8")) if body else None
        path = url.removeprefix("https://api.github.com")
        self.requests.append((method, path, payload))

        if method == "POST" and "/access_tokens" in path:
            return 201, json.dumps({"token": "ghs_mock_token_1234567890"}).encode()
        if method == "GET" and "/pulls?state=open" in path:
            return 200, json.dumps(self.open_prs).encode()
        if method == "GET" and "/git/ref/heads/" in path:
            return 200, json.dumps({"object": {"sha": "a" * 40}}).encode()
        if method == "GET" and "/git/commits/" in path:
            return 200, json.dumps({"tree": {"sha": "b" * 40}}).encode()
        if method == "GET" and "/git/trees/" in path:
            tree = [{"path": p, "type": "blob"} for p in _existing_public_paths()]
            return 200, json.dumps({"tree": tree}).encode()
        if method == "GET" and "/contents/src/content/" in path:
            fname = path.split("/contents/src/content/")[1].split("?")[0]
            raw = json.dumps(self.tables[fname]).encode("utf-8")
            return 200, json.dumps({"content": base64.b64encode(raw).decode()}).encode()
        if method == "POST" and path.endswith("/git/blobs"):
            self.created_blobs.append(payload)
            return 201, json.dumps({"sha": f"{len(self.created_blobs):040d}"}).encode()
        if method == "POST" and path.endswith("/git/trees"):
            self.created_tree = payload
            return 201, json.dumps({"sha": "c" * 40}).encode()
        if method == "POST" and path.endswith("/git/commits"):
            assert payload is not None
            self.created_commits.append(payload)
            return 201, json.dumps({"sha": "d" * 40}).encode()
        if method == "POST" and path.endswith("/git/refs"):
            self.created_refs.append(payload)
            return 201, json.dumps({"ref": payload["ref"]}).encode()
        if method == "DELETE" and "/git/refs/heads/" in path:
            self.deleted_refs.append(path)
            return 204, b""
        if method == "POST" and path.endswith("/pulls"):
            if self.pulls_status != 201:
                return self.pulls_status, json.dumps({"message": "pull creation failed"}).encode()
            self.created_prs.append(payload)
            return 201, json.dumps({"number": 42, "html_url": "https://github.com/EconLLM-Lab/econllm/pull/42"}).encode()
        if method == "PATCH" and "/pulls/" in path:
            assert payload is not None
            self.patched_prs.append((path, payload))
            return 200, json.dumps({"number": 42, "state": payload.get("state")}).encode()
        if method == "POST" and path.endswith("/labels"):
            if self.labels_status != 200:
                return self.labels_status, json.dumps({"message": "Resource not accessible by integration"}).encode()
            self.created_labels.append(payload)
            return 200, json.dumps([{"name": n} for n in payload["labels"]]).encode()
        return 404, json.dumps({"message": f"unmocked {method} {path}"}).encode()


def _session_getter(
    actor_id="222222222222222222",
    actor_name="Alice Tester",
    guild_id="333333333333333333",
    chat_id="444444444444444444",
    message_id="555555555555555555",
):
    data = {
        "HERMES_SESSION_ACTOR_ID": actor_id,
        "HERMES_SESSION_ACTOR_NAME": actor_name,
        "HERMES_SESSION_SCOPE_ID": guild_id,
        "HERMES_SESSION_CHAT_ID": chat_id,
        "HERMES_SESSION_MESSAGE_ID": message_id,
    }
    return lambda k, default="": data.get(k, default)


def _jpeg_bytes() -> bytes:
    buf = io.BytesIO()
    Image.new("RGB", (1200, 900), color=(90, 140, 200)).save(buf, format="JPEG")
    return buf.getvalue()


def test_update_profile_unlinked_adds_needs_identity_check_and_photo(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    res = propose_site_change_impl(
        {
            "kind": "update_profile",
            "fields": {
                "member_name": "Joey Lim",
                "position": "Senior Undergraduate Researcher @everyone [click](https://evil.test)",
            },
            "photo_url": "https://cdn.discordapp.com/attachments/1/2/headshot.jpg",
            # Spoofed identity args MUST be ignored (Hard rule 3).
            "user_id": "999999999999999999",
            "actor_id": "999999999999999999",
            "user_name": "Impostor",
        },
        github_client=client,
        env_getter=_session_getter(),
        photo_fetcher=lambda _url: _jpeg_bytes(),
        rate_limit_path=tmp_path / "rate.json",
    )

    assert res["pr_number"] == 42
    assert "from-discord" in res["labels_requested"]
    assert "needs-identity-check" in res["labels_requested"]
    assert res["labels_applied"] == ["from-discord", "needs-identity-check"]
    assert mock.created_labels == [{"labels": ["from-discord", "needs-identity-check"]}]
    assert res["files_changed"][0].startswith("public/team/joey-lim-")
    assert "src/content/team_members.json" in res["files_changed"]

    pr = mock.created_prs[0]
    assert "- **Kind:** `update_profile`" in pr["body"]
    assert "| `position` | Undergraduate Researcher | Senior Undergraduate Researcher " in pr["body"]
    assert "Alice Tester" in pr["body"]
    assert "Impostor" not in pr["body"]
    assert "222222222222222222" not in pr["body"]
    assert "999999999999999999" not in pr["body"]
    assert "@everyone" not in pr["body"]
    assert UNSAFE_REF_RE.search(html.unescape(pr["body"])) is None
    assert "[click]" not in pr["body"]
    assert "https://discord.com/channels/333333333333333333/444444444444444444/555555555555555555" in pr["body"]
    assert mock.created_refs[0]["ref"].startswith("refs/heads/bot/update-profile-joey-lim-")


def test_update_profile_linked_omits_needs_identity_check(tmp_path: Path) -> None:
    tables = _load_real_tables()
    tables["discord_links.json"] = [
        {"discord_id": "222222222222222222", "team_member_id": "dad22645-451e-44c7-83f6-39ea7b1feab5"}
    ]
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport(tables=tables)
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    res = propose_site_change_impl(
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "institution": "Pomona College, CA"}},
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert res["labels_requested"] == ["from-discord"]
    assert res["labels_applied"] == ["from-discord"]


def test_update_profile_linked_to_different_member_adds_needs_identity_check(tmp_path: Path) -> None:
    tables = _load_real_tables()
    # Linked to Sujing Luo, but editing Joey Lim -> must still require identity check (R4c).
    tables["discord_links.json"] = [
        {"discord_id": "222222222222222222", "team_member_id": "675feac6-72c9-46ac-af24-4eebab0c547a"}
    ]
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport(tables=tables)
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    res = propose_site_change_impl(
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "institution": "Pomona College, CA"}},
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert res["labels_requested"] == ["from-discord", "needs-identity-check"]
    assert res["labels_applied"] == ["from-discord", "needs-identity-check"]


def test_add_paper_duplicate_title_refused_by_validator_before_push(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    with pytest.raises(PolicyViolation, match="Content schema validation failed"):
        propose_site_change_impl(
            {"kind": "add_paper", "fields": {"title": "GPT4O IS WEIRD!", "type": "blog"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )
    assert not [r for r in mock.requests if r[0] == "POST" and "/access_tokens" not in r[1]]


def test_label_apply_403_closes_pr_deletes_branch_and_returns_error(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport(labels_status=403)
    rate_path = tmp_path / "rate.json"
    monkeypatch.setenv("ECONLLM_SECRETS_DIR", str(sdir))
    monkeypatch.setenv("ECONLLM_RATE_LIMIT_PATH", str(rate_path))
    monkeypatch.setenv("HERMES_SESSION_ACTOR_ID", "222222222222222222")
    monkeypatch.setenv("HERMES_SESSION_ACTOR_NAME", "Alice Tester")
    monkeypatch.setattr(
        pr_tool,
        "GitHubAppClient",
        lambda: GitHubAppClient(secrets_dir=sdir, transport=mock),
    )

    envelope = json.loads(
        handle_propose_site_change(
            {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "institution": "Pomona College, CA"}}
        )
    )
    assert envelope["ok"] is False
    assert "label" in envelope["error"].lower()
    assert len(mock.created_prs) == 1
    assert mock.patched_prs == [("/repos/EconLLM-Lab/econllm/pulls/42", {"state": "closed"})]
    assert len(mock.deleted_refs) == 1
    assert mock.deleted_refs[0].startswith("/repos/EconLLM-Lab/econllm/git/refs/heads/bot/update-profile-joey-lim-")
    assert not rate_path.exists()


def test_label_apply_timeout_closes_pr_deletes_branch_and_returns_type_name(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    class _TimeoutTransport(_MockGitHubTransport):
        def __call__(self, method: str, url: str, headers: dict[str, str], body: Optional[bytes]):
            if method == "POST" and url.endswith("/labels"):
                raise TimeoutError("read timed out secret-detail")
            return super().__call__(method, url, headers, body)

    sdir = _make_secrets_dir(tmp_path)
    mock = _TimeoutTransport()
    rate_path = tmp_path / "rate.json"
    monkeypatch.setenv("ECONLLM_SECRETS_DIR", str(sdir))
    monkeypatch.setenv("ECONLLM_RATE_LIMIT_PATH", str(rate_path))
    monkeypatch.setenv("HERMES_SESSION_ACTOR_ID", "222222222222222222")
    monkeypatch.setenv("HERMES_SESSION_ACTOR_NAME", "Alice Tester")
    monkeypatch.setattr(
        pr_tool,
        "GitHubAppClient",
        lambda: GitHubAppClient(secrets_dir=sdir, transport=mock),
    )

    envelope = json.loads(
        handle_propose_site_change(
            {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "institution": "Pomona College, CA"}}
        )
    )
    assert envelope["ok"] is False
    assert "TimeoutError" in envelope["error"]
    assert "secret-detail" not in envelope["error"]
    assert len(mock.created_prs) == 1
    assert mock.patched_prs == [("/repos/EconLLM-Lab/econllm/pulls/42", {"state": "closed"})]
    assert len(mock.deleted_refs) == 1
    assert mock.deleted_refs[0].startswith("/repos/EconLLM-Lab/econllm/git/refs/heads/bot/update-profile-joey-lim-")
    assert not rate_path.exists()


def test_label_apply_200_missing_from_discord_closes_pr_and_deletes_branch(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    class _MissingLabelTransport(_MockGitHubTransport):
        def __call__(self, method: str, url: str, headers: dict[str, str], body: Optional[bytes]):
            if method == "POST" and url.endswith("/labels"):
                self.requests.append((method, url.removeprefix("https://api.github.com"), json.loads(body.decode("utf-8")) if body else None))
                return 200, json.dumps([{"name": "needs-identity-check"}]).encode()
            return super().__call__(method, url, headers, body)

    sdir = _make_secrets_dir(tmp_path)
    mock = _MissingLabelTransport()
    rate_path = tmp_path / "rate.json"
    monkeypatch.setenv("ECONLLM_SECRETS_DIR", str(sdir))
    monkeypatch.setenv("ECONLLM_RATE_LIMIT_PATH", str(rate_path))
    monkeypatch.setenv("HERMES_SESSION_ACTOR_ID", "222222222222222222")
    monkeypatch.setenv("HERMES_SESSION_ACTOR_NAME", "Alice Tester")
    monkeypatch.setattr(
        pr_tool,
        "GitHubAppClient",
        lambda: GitHubAppClient(secrets_dir=sdir, transport=mock),
    )

    envelope = json.loads(
        handle_propose_site_change(
            {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "institution": "Pomona College, CA"}}
        )
    )
    assert envelope["ok"] is False
    assert "from-discord" in envelope["error"]
    assert len(mock.created_prs) == 1
    assert mock.patched_prs == [("/repos/EconLLM-Lab/econllm/pulls/42", {"state": "closed"})]
    assert len(mock.deleted_refs) == 1
    assert mock.deleted_refs[0].startswith("/repos/EconLLM-Lab/econllm/git/refs/heads/bot/update-profile-joey-lim-")
    assert not rate_path.exists()


def test_post_pulls_failure_deletes_created_branch(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport(pulls_status=500)
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)
    rate_path = tmp_path / "rate.json"

    with pytest.raises(GitHubAppError, match="500"):
        propose_site_change_impl(
            {"kind": "add_workshop", "fields": {"title": "W", "date": "2026-12-20"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=rate_path,
        )
    assert len(mock.created_refs) == 1
    assert len(mock.deleted_refs) == 1
    created_branch = mock.created_refs[0]["ref"].removeprefix("refs/heads/")
    assert mock.deleted_refs[0] == f"/repos/EconLLM-Lab/econllm/git/refs/heads/{created_branch}"
    assert not rate_path.exists()


def test_update_profile_refuses_editing_name_or_id(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    with pytest.raises(PolicyViolation, match="not editable"):
        propose_site_change_impl(
            {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "name": "Other Name"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )


def test_add_paper_and_add_workshop_end_to_end(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    paper_res = propose_site_change_impl(
        {
            "kind": "add_paper",
            "fields": {
                "title": "Test Paper on Synthetic Markets",
                "type": "e-print",
                "paper_url": "https://arxiv.org/abs/2601.00001",
                "published_year": 2026,
                "author_names": ["Joey Lim"],
            },
        },
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
        title_prefix="[test] ",
    )
    assert sorted(paper_res["files_changed"]) == [
        "src/content/research_project_authors.json",
        "src/content/research_projects.json",
    ]
    assert mock.created_prs[-1]["title"].startswith("[test] ")

    ws_res = propose_site_change_impl(
        {
            "kind": "add_workshop",
            "fields": {
                "title": "Test Workshop on Agent Economies",
                "date": "2026-12-20",
                "youtube_url": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
                "presenter_names": ["Joey Lim"],
            },
        },
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert sorted(ws_res["files_changed"]) == [
        "src/content/workshop_presenters.json",
        "src/content/workshops.json",
    ]


@pytest.mark.parametrize(
    "bad_args",
    [
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "position": "X"}, "path": "src/App.tsx"},
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "position": "X"}, "file_path": ".github/workflows/content.yml"},
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "position": "X"}, "target_path": "../vercel.json"},
        {"kind": "add_paper", "fields": {"title": "T", "type": "blog"}, "photo_url": "https://cdn.discordapp.com/a.jpg"},
        {"kind": "update_profile", "fields": {"member_name": "Joey Lim", "position": "X"}, "photo_url": "https://evil.test/a.jpg"},
        {"kind": "edit_code", "fields": {"target": "src/App.tsx"}},
    ],
)
def test_non_allowlisted_requests_make_zero_github_calls(tmp_path: Path, bad_args: dict) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    with pytest.raises(PolicyViolation):
        propose_site_change_impl(
            bad_args,
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )
    assert mock.requests == []


def test_secrets_mode_check_and_jwt_signing_and_no_merge_methods(tmp_path: Path) -> None:
    insecure_dir = _make_secrets_dir(tmp_path, mode=0o644)
    with pytest.raises(PolicyViolation, match="0600"):
        load_app_credentials(insecure_dir)

    secure_dir = _make_secrets_dir(tmp_path / "ok", mode=0o600)
    creds = load_app_credentials(secure_dir)
    token_jwt = mint_app_jwt(creds)
    assert token_jwt.count(".") == 2

    # Ensure GitHubAppClient exposes no merge / update-main methods (Hard rule 2).
    method_names = [m for m in dir(GitHubAppClient) if not m.startswith("_")]
    assert not any("merge" in m.lower() or "delete" in m.lower() or "update_ref" in m.lower() for m in method_names)


def test_register_tools_registers_expected_tool() -> None:
    calls = []

    class _FakeCtx:
        def register_tool(self, **kwargs):
            calls.append(kwargs)

    register_tools(_FakeCtx())
    assert len(calls) == 1
    assert calls[0]["name"] == "propose_site_change"
    assert calls[0]["toolset"] == "econllm_site"
    assert calls[0]["default_platforms"] == ("discord",)


def test_github_error_redacts_bearer_token(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)

    def _leak_transport(method, url, headers, body):
        if "/access_tokens" in url:
            return 201, json.dumps({"token": "ghs_SUPER_SECRET_TOKEN_ABC"}).encode()
        return 500, b"boom ghs_SUPER_SECRET_TOKEN_ABC"

    client = GitHubAppClient(secrets_dir=sdir, transport=_leak_transport)
    with pytest.raises(GitHubAppError) as exc_info:
        propose_site_change_impl(
            {"kind": "add_workshop", "fields": {"title": "W", "date": "2026-12-20"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )
    assert "ghs_SUPER_SECRET_TOKEN_ABC" not in str(exc_info.value)


def test_sujing_luo_legacy_url_preserved_but_new_http_rejected(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    # Editing position without touching legacy linkedin_url passes CI validator.
    res = propose_site_change_impl(
        {"kind": "update_profile", "fields": {"member_name": "Sujing Luo", "position": "Graduate Researcher (PhD)"}},
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert res["pr_number"] == 42

    # Supplying any non-https URL is still refused.
    with pytest.raises(PolicyViolation, match="https://"):
        propose_site_change_impl(
            {"kind": "update_profile", "fields": {"member_name": "Sujing Luo", "linkedin_url": "http://evil.example/x"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )


def test_adversarial_markdown_and_traversal_in_paper_title_and_description(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    raw_title = "../../etc/passwd @Bonorinoa @everyone #1 org/repo#1 GH-5 [bait](https://evil.test)"
    raw_desc = (
        "See @here and #1 org/repo#1 GH-5 gh-6 "
        "https://github.com/EconLLM-Lab/econllm/issues/5 "
        "https://github.com/EconLLM-Lab/econllm/pull/5 "
        "https://github.com/octocat/Hello-World/discussions/7 "
        "github.com/EconLLM-Lab/econllm/issues/8 "
        "and <img src=x onerror=alert(1)> | `rm -rf /`"
    )
    res = propose_site_change_impl(
        {
            "kind": "add_paper",
            "fields": {
                "title": raw_title,
                "type": "blog",
                "description": raw_desc,
            },
        },
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert res["branch"].startswith("bot/add-paper-etc-passwd-bonorinoa-everyone-1-")
    pr = mock.created_prs[0]
    body = pr["body"]
    title = pr["title"]
    commit_msg = mock.created_commits[0]["message"]
    assert "@everyone" not in body
    assert "@here" not in body
    assert "@Bonorinoa" not in body
    assert "#1" not in html.unescape(body)
    assert UNSAFE_REF_RE.search(html.unescape(body)) is None
    assert UNSAFE_REF_RE.search(html.unescape(title)) is None
    assert UNSAFE_REF_RE.search(html.unescape(commit_msg)) is None
    assert "[bait]" not in body
    assert "<img" not in body
    assert "`rm -rf /`" not in body

    # Stored JSON stays raw (no U+200B injected into site content).
    stored_blob = base64.b64decode(mock.created_blobs[0]["content"]).decode("utf-8")
    stored_rows = json.loads(stored_blob)
    added = stored_rows[-1]
    assert added["title"] == raw_title
    assert added["description"] == raw_desc
    assert "\u200b" not in added["title"]
    assert "\u200b" not in added["description"]


@pytest.mark.parametrize(
    "ref_token",
    [
        "@Bonorinoa #5 GH-5 gh-5",
        "https://github.com/EconLLM-Lab/econllm/issues/5",
        "https://github.com/EconLLM-Lab/econllm/pull/5",
        "https://github.com/octocat/Hello-World/discussions/5",
    ],
)
def test_adversarial_escaping_in_workshop_title_commit_and_body(tmp_path: Path, ref_token: str) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    raw_title = f"W {ref_token}"
    propose_site_change_impl(
        {
            "kind": "add_workshop",
            "fields": {
                "title": raw_title,
                "date": "2026-12-20",
                "description": f"Talk refs {ref_token}",
            },
        },
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    pr = mock.created_prs[0]
    commit_msg = mock.created_commits[0]["message"]
    assert UNSAFE_REF_RE.search(html.unescape(pr["body"])) is None
    assert UNSAFE_REF_RE.search(html.unescape(pr["title"])) is None
    assert UNSAFE_REF_RE.search(html.unescape(commit_msg)) is None
    assert "\u200b" in pr["title"]
    assert "\u200b" in commit_msg

    stored_rows = json.loads(base64.b64decode(mock.created_blobs[0]["content"]).decode("utf-8"))
    assert stored_rows[-1]["title"] == raw_title
    assert "\u200b" not in stored_rows[-1]["title"]


def test_tool_enforces_5_prs_per_24h_per_requester(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)
    rate_path = tmp_path / "rate.json"
    t0 = 1_700_000_000.0

    for i in range(5):
        propose_site_change_impl(
            {"kind": "add_workshop", "fields": {"title": f"Workshop {i}", "date": "2026-12-20"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=rate_path,
            now=t0 + i,
        )

    before_count = len(mock.requests)
    with pytest.raises(PolicyViolation, match="Rate limit exceeded"):
        propose_site_change_impl(
            {"kind": "add_workshop", "fields": {"title": "Workshop 5", "date": "2026-12-20"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=rate_path,
            now=t0 + 60,
        )
    assert len(mock.requests) == before_count


def test_tool_enforces_20_open_bot_prs_before_writes(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    open_prs = [{"head": {"ref": f"bot/add-paper-x-{i:08x}"}, "labels": []} for i in range(20)]
    mock = _MockGitHubTransport(open_prs=open_prs)
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    with pytest.raises(PolicyViolation, match="open bot PRs"):
        propose_site_change_impl(
            {"kind": "add_workshop", "fields": {"title": "Blocked Workshop", "date": "2026-12-20"}},
            github_client=client,
            env_getter=_session_getter(),
            rate_limit_path=tmp_path / "rate.json",
        )
    assert not [r for r in mock.requests if r[0] == "POST" and "/access_tokens" not in r[1]]


def test_default_secrets_dir_points_to_econllm_profile(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("ECONLLM_SECRETS_DIR", raising=False)
    assert default_secrets_dir() == Path.home() / ".hermes" / "profiles" / "econllm" / "secrets"


def test_mint_installation_token_mints_fresh_token_per_call(tmp_path: Path) -> None:
    sdir = _make_secrets_dir(tmp_path)
    mock = _MockGitHubTransport()
    client = GitHubAppClient(secrets_dir=sdir, transport=mock)

    tok1 = client.mint_installation_token()
    tok2 = client.mint_installation_token()
    assert tok1 and tok2
    token_posts = [r for r in mock.requests if r[0] == "POST" and "/access_tokens" in r[1]]
    assert len(token_posts) == 2


def test_mint_app_jwt_error_does_not_leak_pem_bytes(tmp_path: Path) -> None:
    sdir = tmp_path / "bad_secrets"
    sdir.mkdir(parents=True, exist_ok=True)
    pem_path = sdir / "github-app.pem"
    pem_path.write_bytes(b"-----BEGIN PRIVATE KEY-----\nSECRET_PEM_MARKER_XYZ\n-----END PRIVATE KEY-----\n")
    os.chmod(pem_path, 0o600)
    (sdir / "github-app.json").write_text(
        json.dumps({"id": 6320391, "installation_id": 195457147}),
        encoding="utf-8",
    )
    creds = load_app_credentials(sdir)
    with pytest.raises(GitHubAppError) as exc_info:
        mint_app_jwt(creds)
    msg = str(exc_info.value)
    assert "SECRET_PEM_MARKER_XYZ" not in msg
    assert "BEGIN PRIVATE KEY" not in msg
