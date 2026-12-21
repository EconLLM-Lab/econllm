"""End-to-end plugin tests with mocked GitHub HTTP transport (no network)."""

from __future__ import annotations

import base64
import io
import json
import os
from pathlib import Path
from typing import Any, Optional

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from PIL import Image

from github_app import GitHubAppClient, GitHubAppError, load_app_credentials, mint_app_jwt
from pr_tool import propose_site_change_impl, register_tools
from security import PolicyViolation

REPO_ROOT = Path(__file__).resolve().parents[3]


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

    def __init__(self, *, tables=None, open_prs=None):
        self.tables = tables if tables is not None else _load_real_tables()
        self.open_prs = open_prs if open_prs is not None else []
        self.requests: list[tuple[str, str, Optional[dict[str, Any]]]] = []
        self.created_refs: list[dict[str, Any]] = []
        self.created_prs: list[dict[str, Any]] = []
        self.created_labels: list[dict[str, Any]] = []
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
            return 201, json.dumps({"sha": "d" * 40}).encode()
        if method == "POST" and path.endswith("/git/refs"):
            self.created_refs.append(payload)
            return 201, json.dumps({"ref": payload["ref"]}).encode()
        if method == "POST" and path.endswith("/pulls"):
            self.created_prs.append(payload)
            return 201, json.dumps({"number": 42, "html_url": "https://github.com/EconLLM-Lab/econllm/pull/42"}).encode()
        if method == "POST" and path.endswith("/labels"):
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
    assert res["files_changed"][0].startswith("public/team/joey-lim-")
    assert "src/content/team_members.json" in res["files_changed"]

    pr = mock.created_prs[0]
    assert "Alice Tester" in pr["body"]
    assert "Impostor" not in pr["body"]
    assert "222222222222222222" not in pr["body"]
    assert "999999999999999999" not in pr["body"]
    assert "@everyone" not in pr["body"]
    assert "&#64;everyone" in pr["body"]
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

    res = propose_site_change_impl(
        {
            "kind": "add_paper",
            "fields": {
                "title": "../../etc/passwd @everyone [bait](https://evil.test)",
                "type": "blog",
                "description": "See @here and <img src=x onerror=alert(1)> | `rm -rf /`",
            },
        },
        github_client=client,
        env_getter=_session_getter(),
        rate_limit_path=tmp_path / "rate.json",
    )
    assert res["branch"].startswith("bot/add-paper-etc-passwd-everyone-bait-https-e")
    body = mock.created_prs[0]["body"]
    assert "@everyone" not in body
    assert "@here" not in body
    assert "&#64;everyone" in body
    assert "&#64;here" in body
    assert "[bait]" not in body
    assert "<img" not in body
    assert "`rm -rf /`" not in body
