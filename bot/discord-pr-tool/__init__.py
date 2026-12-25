"""Hermes tool: propose one profile change as a pull request."""

from __future__ import annotations

import json
import time
import urllib.request
from pathlib import Path

try:
    from .github_app import count_open_profile_prs, installation_token, open_content_pr, read_json
    from .photos import reencode_discord_photo
    from .propose import Refusal, prepare_profile_pr
except ImportError:
    from github_app import count_open_profile_prs, installation_token, open_content_pr, read_json
    from photos import reencode_discord_photo
    from propose import Refusal, prepare_profile_pr

SCHEMA = {
    "name": "propose_site_change",
    "description": (
        "Propose a pull request that updates one lab member's own website profile. "
        "It cannot merge, cannot edit main, and cannot change a name or id."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "kind": {"type": "string", "enum": ["update_profile"]},
            "member_name": {"type": "string"},
            "fields": {"type": "object"},
            "photo_url": {"type": "string"},
            "message_url": {"type": "string"},
        },
        "required": ["kind", "member_name", "fields"],
    },
}


def _home() -> Path:
    from hermes_constants import get_hermes_home
    return Path(get_hermes_home())


def _env() -> dict:
    from gateway.session_context import get_session_env
    keys = (
        "HERMES_SESSION_PLATFORM",
        "HERMES_SESSION_ACTOR_ID",
        "HERMES_SESSION_ACTOR_NAME",
        "HERMES_SESSION_USER_ID",
        "HERMES_SESSION_USER_NAME",
        "HERMES_SESSION_MESSAGE_ID",
        "HERMES_SESSION_CHAT_ID",
    )
    return {key: get_session_env(key, "") for key in keys}


def _message_url(env: dict, given: str) -> str:
    if given and given.startswith("https://discord.com/channels/"):
        return given
    chat = env.get("HERMES_SESSION_CHAT_ID") or ""
    message = env.get("HERMES_SESSION_MESSAGE_ID") or ""
    if chat and message:
        return f"https://discord.com/channels/1179924610221875270/{chat}/{message}"
    return "https://discord.com/channels/1179924610221875270"


def _recent_count(path: Path, actor_id: str, now: float) -> int:
    if not path.exists():
        return 0
    try:
        data = json.loads(path.read_text())
    except (OSError, ValueError):
        return 0
    stamps = [stamp for stamp in data.get(actor_id, []) if now - float(stamp) < 86400]
    return len(stamps)


def _remember(path: Path, actor_id: str, now: float) -> None:
    data = {}
    if path.exists():
        try:
            data = json.loads(path.read_text())
        except (OSError, ValueError):
            data = {}
    stamps = [stamp for stamp in data.get(actor_id, []) if now - float(stamp) < 86400]
    stamps.append(now)
    data[actor_id] = stamps
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data))
    path.chmod(0o600)


def _fetch_photo(url: str) -> bytes:
    class _NoRedirect(urllib.request.HTTPRedirectHandler):
        def redirect_request(self, req, fp, code, msg, headers, newurl):
            raise Refusal("The photo link redirected, so it was not used.")

    opener = urllib.request.build_opener(_NoRedirect)
    try:
        with opener.open(url, timeout=20) as resp:
            data = resp.read(10_000_001)
    except Refusal:
        raise
    except Exception as exc:
        raise Refusal("The Discord photo could not be fetched.") from exc
    return reencode_discord_photo(data)


def _with_photo(prepared, photo_url: str | None):
    if not photo_url:
        return prepared
    jpeg = _fetch_photo(photo_url)
    member_id = prepared.extra["member_id"]
    path = f"public/team/{member_id}.jpg"
    prepared.files[path] = jpeg
    text = json.loads(prepared.files["src/content/team_members.json"])
    for row in text:
        if row["id"] == member_id:
            row["profile_image_url"] = f"/team/{member_id}.jpg"
    prepared.files["src/content/team_members.json"] = json.dumps(text, indent=2) + "\n"
    return prepared


def propose_site_change(args: dict, **_kwargs) -> str:
    try:
        if not isinstance(args, dict) or args.get("kind") != "update_profile":
            raise Refusal("Only a member's own profile can be updated from Discord right now.")
        secrets = _home() / "secrets"
        meta = json.loads((secrets / "github-app.json").read_text())
        pem = (secrets / "github-app.pem").read_text()
        token = installation_token(str(meta["id"]), pem, str(meta["installation_id"]))
        members = read_json(token, "src/content/team_members.json")
        try:
            links = read_json(token, "src/content/discord_links.json")
        except Refusal:
            links = []
        env = _env()
        actor = env.get("HERMES_SESSION_ACTOR_ID") or env.get("HERMES_SESSION_USER_ID") or ""
        now = time.time()
        rate_path = _home() / "state" / "site-pr-rate.json"
        from datetime import datetime, timezone
        prepared = prepare_profile_pr(
            members=members,
            links=links if isinstance(links, list) else [],
            env=env,
            member_name=args.get("member_name") or "",
            fields=args.get("fields") or {},
            now=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            open_bot_prs=count_open_profile_prs(token),
            recent_counts={actor: _recent_count(rate_path, actor, now)} if actor else {},
            message_url=_message_url(env, args.get("message_url") or ""),
            photo_url=args.get("photo_url") or None,
        )
        prepared = _with_photo(prepared, args.get("photo_url") or None)
        url = open_content_pr(
            token,
            branch=prepared.branch,
            files=prepared.files,
            title=prepared.title,
            body=prepared.body,
            labels=prepared.labels,
        )
        if actor:
            _remember(rate_path, actor, now)
        return json.dumps({"pull_request": url, "labels": prepared.labels})
    except Refusal as exc:
        return json.dumps({"error": exc.reason})
    except Exception:
        return json.dumps({"error": "The profile request failed before a pull request was opened."})


def register(ctx) -> None:
    ctx.register_tool(
        name="propose_site_change",
        toolset="site",
        schema=SCHEMA,
        handler=propose_site_change,
        description=SCHEMA["description"],
        emoji="📝",
        default_platforms=("discord",),
    )
