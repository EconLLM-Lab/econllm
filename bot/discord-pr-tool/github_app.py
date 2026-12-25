"""Open a content pull request with the site GitHub App. No merge, no main."""

from __future__ import annotations

import json
import time
import urllib.error
import urllib.request

try:
    from .propose import MEMBERS_PATH, Refusal, assert_paths_allowed
except ImportError:
    from propose import MEMBERS_PATH, Refusal, assert_paths_allowed

REPO = "EconLLM-Lab/econllm"
API = "https://api.github.com"


def _request(method: str, url: str, token: str, payload=None, accept="application/vnd.github+json"):
    data = None if payload is None else json.dumps(payload).encode()
    req = urllib.request.Request(
        url,
        data=data,
        method=method,
        headers={
            "Authorization": f"Bearer {token}",
            "Accept": accept,
            "User-Agent": "econllm-lab-site-bot",
            "X-GitHub-Api-Version": "2022-11-28",
        },
    )
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            raw = resp.read()
            return resp.status, json.loads(raw) if raw else {}
    except urllib.error.HTTPError as exc:
        body = exc.read().decode("utf-8", "replace")
        raise Refusal(f"GitHub refused the profile request ({exc.code}).") from exc


def installation_token(app_id: str, pem: str, installation_id: str) -> str:
    import jwt
    now = int(time.time())
    assertion = jwt.encode(
        {"iat": now - 60, "exp": now + 540, "iss": str(app_id)},
        pem,
        algorithm="RS256",
    )
    status, body = _request(
        "POST",
        f"{API}/app/installations/{installation_id}/access_tokens",
        assertion,
        accept="application/vnd.github+json",
    )
    token = body.get("token") if isinstance(body, dict) else None
    if status != 201 or not token:
        raise Refusal("The site GitHub App could not sign in.")
    return token


def count_open_profile_prs(token: str) -> int:
    status, body = _request(
        "GET",
        f"{API}/search/issues?q=repo:{REPO}+is:pr+is:open+label:from-discord",
        token,
    )
    if status != 200 or not isinstance(body, dict):
        raise Refusal("Could not check how many profile requests are already open.")
    return int(body.get("total_count") or 0)


def read_json(token: str, path: str):
    status, body = _request("GET", f"{API}/repos/{REPO}/contents/{path}", token)
    if status != 200 or not isinstance(body, dict):
        raise Refusal(f"Could not read {path}.")
    import base64
    text = base64.b64decode(body["content"]).decode()
    return json.loads(text)


def open_content_pr(token: str, *, branch: str, files: dict, title: str, body: str, labels: list[str]) -> str:
    assert_paths_allowed(files)
    if not branch.startswith("bot/update-profile-") or ".." in branch or not branch.replace("/", "").replace("-", "").isalnum():
        raise Refusal("The branch name was rejected.")
    status, ref = _request("GET", f"{API}/repos/{REPO}/git/ref/heads/main", token)
    if status != 200:
        raise Refusal("Could not read main.")
    main_sha = ref["object"]["sha"]
    _status, commit = _request("GET", f"{API}/repos/{REPO}/git/commits/{main_sha}", token)
    base_tree = commit["tree"]["sha"]
    tree = []
    for path, content in files.items():
        if isinstance(content, str):
            blob_body = {"content": content, "encoding": "utf-8"}
        else:
            import base64
            blob_body = {"content": base64.b64encode(content).decode(), "encoding": "base64"}
        _status, blob = _request("POST", f"{API}/repos/{REPO}/git/blobs", token, blob_body)
        tree.append({"path": path, "mode": "100644", "type": "blob", "sha": blob["sha"]})
    status, made = _request(
        "POST", f"{API}/repos/{REPO}/git/trees", token, {"base_tree": base_tree, "tree": tree},
    )
    status, new_commit = _request(
        "POST",
        f"{API}/repos/{REPO}/git/commits",
        token,
        {"message": title, "tree": made["sha"], "parents": [main_sha]},
    )
    _request(
        "POST",
        f"{API}/repos/{REPO}/git/refs",
        token,
        {"ref": f"refs/heads/{branch}", "sha": new_commit["sha"]},
    )
    status, pr = _request(
        "POST",
        f"{API}/repos/{REPO}/pulls",
        token,
        {"title": title, "head": branch, "base": "main", "body": body},
    )
    number = pr["number"]
    _request("POST", f"{API}/repos/{REPO}/issues/{number}/labels", token, {"labels": labels})
    return pr["html_url"]
