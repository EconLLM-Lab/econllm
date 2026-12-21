"""GitHub App authentication and PR-only Git Data API client.

Covers Hard rules:
  1. Re-validates every file path against the allowlist before pushing any blob/tree/ref
  2. NO merge method, NO update-main method, ONLY creates new bot/* refs and PRs
  8. Re-checks requester numeric Discord id is absent from title, body, branch, commit message
  9. Counts open bot PRs for global cap
  10. Loads App credentials from ~/.hermes/profiles/econllm/secrets/ (github-app.json,
      github-app.pem), mints fresh RS256 JWT and 1h installation token per call, never
      logs/prints/caches keys or tokens
"""

from __future__ import annotations

import base64
import json
import os
import re
import stat
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Optional

from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa

if __package__:
    from .security import (
        PolicyViolation,
        assert_no_requester_id,
        redact_secrets,
        validate_bot_branch,
        validate_paths_for_kind,
    )
else:
    from security import (
        PolicyViolation,
        assert_no_requester_id,
        redact_secrets,
        validate_bot_branch,
        validate_paths_for_kind,
    )

GITHUB_API_BASE = "https://api.github.com"
REPO_FULL_NAME = "EconLLM-Lab/econllm"
DEFAULT_BASE_BRANCH = "main"
SAFE_BRANCH_REF_RE = re.compile(r"^[A-Za-z0-9._/-]+$")

CONTENT_FILES = (
    "team_members.json",
    "research_projects.json",
    "research_project_authors.json",
    "workshops.json",
    "workshop_presenters.json",
    "affiliate_labs.json",
    "discord_links.json",
)


class GitHubAppError(RuntimeError):
    """Sanitized GitHub App or API error (never contains keys, JWTs, or tokens)."""


@dataclass(frozen=True)
class AppCredentials:
    """App metadata + private key path (key bytes are loaded only inside JWT signing)."""

    app_id: str
    installation_id: str
    private_key_path: Path


@dataclass(frozen=True)
class BaseRepoSnapshot:
    """Read-only snapshot of content tables and existing public paths from base branch."""

    base_branch: str
    base_sha: str
    base_tree_sha: str
    tables: dict[str, list[dict[str, Any]]]
    existing_public_paths: frozenset[str]


def default_secrets_dir() -> Path:
    explicit = os.getenv("ECONLLM_SECRETS_DIR", "").strip()
    if explicit:
        return Path(explicit).expanduser()
    return Path.home() / ".hermes" / "profiles" / "econllm" / "secrets"


def resolve_base_branch() -> str:
    """Return target base branch (defaults to 'main')."""
    raw = os.getenv("ECONLLM_BASE_BRANCH", "").strip()
    if not raw:
        return DEFAULT_BASE_BRANCH
    if ".." in raw or raw.startswith("/") or not SAFE_BRANCH_REF_RE.match(raw):
        raise PolicyViolation(f"Invalid ECONLLM_BASE_BRANCH value: {raw!r}")
    return raw


def load_app_credentials(secrets_dir: Optional[Path] = None) -> AppCredentials:
    """Load App id, installation id, and PEM path from *secrets_dir*."""
    sdir = secrets_dir or default_secrets_dir()
    meta_path = sdir / "github-app.json"
    pem_path = sdir / "github-app.pem"
    if not meta_path.is_file():
        raise GitHubAppError(f"GitHub App metadata not found: {meta_path}")
    if not pem_path.is_file():
        raise GitHubAppError(f"GitHub App private key not found: {pem_path}")

    mode = stat.S_IMODE(pem_path.stat().st_mode)
    if mode & 0o077:
        raise PolicyViolation(
            f"GitHub App private key {pem_path} has overly permissive mode {oct(mode)}; "
            "expected 0600."
        )

    try:
        meta = json.loads(meta_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        raise GitHubAppError(f"Failed to read {meta_path}: {exc}") from exc

    app_id = str(meta.get("id") or "").strip()
    installation_id = str(meta.get("installation_id") or "").strip()
    if not app_id.isdigit() or not installation_id.isdigit():
        raise GitHubAppError("github-app.json must contain numeric 'id' and 'installation_id'.")

    return AppCredentials(
        app_id=app_id,
        installation_id=installation_id,
        private_key_path=pem_path,
    )


def _b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def mint_app_jwt(creds: AppCredentials, *, now: Optional[int] = None) -> str:
    """Sign a short-lived RS256 JWT (9 min expiry) loading the PEM strictly to sign."""
    ts = int(time.time()) if now is None else int(now)
    header = _b64url(json.dumps({"alg": "RS256", "typ": "JWT"}, separators=(",", ":")).encode())
    payload = _b64url(
        json.dumps(
            {"iat": ts - 60, "exp": ts + 540, "iss": creds.app_id},
            separators=(",", ":"),
        ).encode()
    )
    signing_input = f"{header}.{payload}".encode("ascii")

    try:
        pem_bytes = creds.private_key_path.read_bytes()
        private_key = serialization.load_pem_private_key(pem_bytes, password=None)
        if not isinstance(private_key, rsa.RSAPrivateKey):
            raise GitHubAppError("GitHub App private key must be an RSA private key.")
        signature = private_key.sign(signing_input, padding.PKCS1v15(), hashes.SHA256())
    except Exception as exc:
        raise GitHubAppError(f"Failed to sign GitHub App JWT: {type(exc).__name__}") from None

    return f"{header}.{payload}.{_b64url(signature)}"


HttpTransport = Callable[[str, str, dict[str, str], Optional[bytes]], tuple[int, bytes]]


def _urllib_transport(
    method: str,
    url: str,
    headers: dict[str, str],
    body: Optional[bytes],
) -> tuple[int, bytes]:
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return getattr(resp, "status", 200), resp.read()
    except urllib.error.HTTPError as exc:
        return exc.code, exc.read()
    except urllib.error.URLError as exc:
        raise GitHubAppError(f"GitHub request failed: {exc.reason}") from None


class GitHubAppClient:
    """Minimal, PR-only GitHub App client with defense-in-depth safety checks.

    Intentionally exposes NO merge, NO update-ref, and NO push-to-main methods.
    """

    def __init__(
        self,
        *,
        repo: str = REPO_FULL_NAME,
        secrets_dir: Optional[Path] = None,
        transport: HttpTransport = _urllib_transport,
    ) -> None:
        self.repo = repo
        self._secrets_dir = secrets_dir
        self._transport = transport

    def _request_json(
        self,
        method: str,
        path: str,
        *,
        bearer: str,
        payload: Optional[dict[str, Any]] = None,
        expected: tuple[int, ...] = (200,),
        redact: tuple[str, ...] = (),
    ) -> Any:
        url = f"{GITHUB_API_BASE}{path}"
        headers = {
            "Authorization": f"Bearer {bearer}",
            "Accept": "application/vnd.github+json",
            "X-GitHub-Api-Version": "2022-11-28",
            "User-Agent": "econllm-lab-site-bot/0.1",
        }
        body: Optional[bytes] = None
        if payload is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(payload).encode("utf-8")

        status, raw = self._transport(method, url, headers, body)
        if status not in expected:
            detail = raw.decode("utf-8", errors="replace")[:300]
            detail = redact_secrets(detail, (*redact, bearer))
            raise GitHubAppError(f"GitHub API {method} {path} returned HTTP {status}: {detail}")
        if not raw:
            return None
        try:
            return json.loads(raw.decode("utf-8"))
        except json.JSONDecodeError as exc:
            raise GitHubAppError(f"Invalid JSON from GitHub API {method} {path}") from exc

    def mint_installation_token(self) -> str:
        """Mint a fresh 1-hour installation access token (never cached to disk)."""
        creds = load_app_credentials(self._secrets_dir)
        app_jwt = mint_app_jwt(creds)
        resp = self._request_json(
            "POST",
            f"/app/installations/{creds.installation_id}/access_tokens",
            bearer=app_jwt,
            expected=(201,),
            redact=(app_jwt,),
        )
        token = resp.get("token") if isinstance(resp, dict) else None
        if not isinstance(token, str) or not token:
            raise GitHubAppError("GitHub installation token response did not include a token.")
        return token

    def count_open_bot_prs(self, *, token: str) -> int:
        """Count open PRs created by the bot (head branch starts with bot/ or label from-discord)."""
        count = 0
        page = 1
        while True:
            prs = self._request_json(
                "GET",
                f"/repos/{self.repo}/pulls?state=open&per_page=100&page={page}",
                bearer=token,
                expected=(200,),
            )
            if not isinstance(prs, list) or not prs:
                break
            for pr in prs:
                head_ref = str((pr.get("head") or {}).get("ref") or "")
                labels = {
                    str(lbl.get("name") or "")
                    for lbl in (pr.get("labels") or [])
                    if isinstance(lbl, dict)
                }
                if head_ref.startswith("bot/") or "from-discord" in labels:
                    count += 1
            if len(prs) < 100:
                break
            page += 1
        return count

    def get_base_snapshot(self, *, token: str, base_branch: str) -> BaseRepoSnapshot:
        """Read content JSON files and existing public/ paths from *base_branch*."""
        ref_data = self._request_json(
            "GET",
            f"/repos/{self.repo}/git/ref/heads/{base_branch}",
            bearer=token,
            expected=(200,),
        )
        base_sha = ref_data["object"]["sha"]
        commit_data = self._request_json(
            "GET",
            f"/repos/{self.repo}/git/commits/{base_sha}",
            bearer=token,
            expected=(200,),
        )
        base_tree_sha = commit_data["tree"]["sha"]

        tree_data = self._request_json(
            "GET",
            f"/repos/{self.repo}/git/trees/{base_tree_sha}?recursive=1",
            bearer=token,
            expected=(200,),
        )
        existing_public = frozenset(
            entry["path"]
            for entry in tree_data.get("tree", [])
            if isinstance(entry, dict)
            and entry.get("type") == "blob"
            and str(entry.get("path", "")).startswith("public/")
        )

        tables: dict[str, list[dict[str, Any]]] = {}
        for fname in CONTENT_FILES:
            path = f"src/content/{fname}"
            try:
                content_resp = self._request_json(
                    "GET",
                    f"/repos/{self.repo}/contents/{path}?ref={base_sha}",
                    bearer=token,
                    expected=(200,),
                )
            except GitHubAppError as exc:
                # Before feat/discord-pr-tool merges, main won't have discord_links.json.
                # Fail closed: treat as empty list so update_profile adds needs-identity-check.
                if fname == "discord_links.json" and "HTTP 404" in str(exc):
                    tables[fname] = []
                    continue
                raise
            raw_b64 = content_resp.get("content", "")
            decoded = base64.b64decode(raw_b64).decode("utf-8")
            tables[fname] = json.loads(decoded)

        return BaseRepoSnapshot(
            base_branch=base_branch,
            base_sha=base_sha,
            base_tree_sha=base_tree_sha,
            tables=tables,
            existing_public_paths=existing_public,
        )

    def _delete_bot_ref(self, *, token: str, branch: str) -> None:
        validate_bot_branch(branch)
        self._request_json(
            "DELETE",
            f"/repos/{self.repo}/git/refs/heads/{branch}",
            bearer=token,
            expected=(200, 204),
        )

    def _close_pr(self, *, token: str, pr_number: int) -> None:
        self._request_json(
            "PATCH",
            f"/repos/{self.repo}/pulls/{pr_number}",
            bearer=token,
            payload={"state": "closed"},
            expected=(200,),
        )

    def create_content_pr(
        self,
        *,
        token: str,
        snapshot: BaseRepoSnapshot,
        kind: str,
        branch: str,
        title: str,
        body: str,
        commit_message: str,
        labels: list[str],
        modified_json_files: dict[str, bytes],
        added_binary_files: dict[str, bytes],
        requester_id: str,
    ) -> dict[str, Any]:
        """Create a new bot/* branch with a single atomic commit and open a PR.

        Defense-in-depth re-checks every hard rule before sending write requests.
        """
        validate_bot_branch(branch)
        validate_paths_for_kind(kind, modified_json_files.keys(), added_binary_files.keys())
        for photo_path in added_binary_files:
            if photo_path in snapshot.existing_public_paths:
                raise PolicyViolation(f"Refusing to overwrite existing photo: {photo_path}")
        assert_no_requester_id(requester_id, branch, title, body, commit_message)

        all_files: dict[str, bytes] = {}
        all_files.update(modified_json_files)
        all_files.update(added_binary_files)
        if not all_files:
            raise PolicyViolation("Refusing to create an empty commit.")

        tree_entries: list[dict[str, str]] = []
        for repo_path, data in sorted(all_files.items()):
            blob = self._request_json(
                "POST",
                f"/repos/{self.repo}/git/blobs",
                bearer=token,
                payload={
                    "content": base64.b64encode(data).decode("ascii"),
                    "encoding": "base64",
                },
                expected=(201,),
            )
            tree_entries.append(
                {
                    "path": repo_path,
                    "mode": "100644",
                    "type": "blob",
                    "sha": blob["sha"],
                }
            )

        tree = self._request_json(
            "POST",
            f"/repos/{self.repo}/git/trees",
            bearer=token,
            payload={"base_tree": snapshot.base_tree_sha, "tree": tree_entries},
            expected=(201,),
        )
        commit = self._request_json(
            "POST",
            f"/repos/{self.repo}/git/commits",
            bearer=token,
            payload={
                "message": commit_message,
                "tree": tree["sha"],
                "parents": [snapshot.base_sha],
            },
            expected=(201,),
        )
        # POST /git/refs ONLY creates a brand-new ref under refs/heads/bot/.
        # It cannot overwrite main or any existing branch.
        self._request_json(
            "POST",
            f"/repos/{self.repo}/git/refs",
            bearer=token,
            payload={"ref": f"refs/heads/{branch}", "sha": commit["sha"]},
            expected=(201,),
        )
        try:
            pr = self._request_json(
                "POST",
                f"/repos/{self.repo}/pulls",
                bearer=token,
                payload={
                    "title": title,
                    "body": body,
                    "head": branch,
                    "base": snapshot.base_branch,
                },
                expected=(201,),
            )
        except Exception:
            try:
                self._delete_bot_ref(token=token, branch=branch)
            except Exception:
                pass
            raise
        pr_number = pr["number"]
        applied_labels: list[str] = []
        if labels:
            try:
                resp = self._request_json(
                    "POST",
                    f"/repos/{self.repo}/issues/{pr_number}/labels",
                    bearer=token,
                    payload={"labels": labels},
                    expected=(200,),
                )
                if isinstance(resp, list):
                    applied_labels = [str(lbl.get("name") or "") for lbl in resp]
                missing = [lbl for lbl in labels if lbl not in applied_labels]
                if missing:
                    raise GitHubAppError(
                        f"Failed to apply required PR label(s): {', '.join(missing)}"
                    )
            except Exception as exc:
                rollback_notes: list[str] = []
                try:
                    self._close_pr(token=token, pr_number=pr_number)
                    rollback_notes.append(f"closed PR #{pr_number}")
                except Exception as close_exc:
                    rollback_notes.append(f"failed to close PR #{pr_number}: {type(close_exc).__name__}")
                try:
                    self._delete_bot_ref(token=token, branch=branch)
                    rollback_notes.append(f"deleted branch {branch}")
                except Exception as del_exc:
                    rollback_notes.append(f"failed to delete branch {branch}: {type(del_exc).__name__}")
                detail = str(exc) if isinstance(exc, GitHubAppError) else type(exc).__name__
                raise GitHubAppError(
                    f"Failed to apply required labels {labels} to PR #{pr_number}; "
                    f"rolled back ({', '.join(rollback_notes)}): {detail}"
                ) from None

        return {
            "pr_number": pr_number,
            "pr_url": pr.get("html_url"),
            "branch": branch,
            "base": snapshot.base_branch,
            "commit_sha": commit["sha"],
            "labels_requested": labels,
            "labels_applied": applied_labels,
            "files_changed": sorted(all_files.keys()),
        }
