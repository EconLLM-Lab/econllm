"""Decide a profile pull request without talking to GitHub."""

from __future__ import annotations

import json
import secrets
from dataclasses import dataclass, field
from urllib.parse import urlparse

ALLOWED_FIELDS = ("position", "institution", "linkedin_url", "website_url", "medium_url")
MEMBERS_PATH = "src/content/team_members.json"
PHOTO_HOSTS = {"cdn.discordapp.com", "media.discordapp.net"}
FIELD_LIMIT = 200


class Refusal(Exception):
    def __init__(self, reason: str) -> None:
        super().__init__(reason)
        self.reason = reason


@dataclass
class Prepared:
    labels: list[str]
    body: str
    files: dict[str, str]
    title: str
    branch: str
    extra: dict = field(default_factory=dict)


def _actor(env: dict) -> tuple[str, str]:
    if (env.get("HERMES_SESSION_PLATFORM") or "").lower() != "discord":
        raise Refusal("Profile updates only run from a Discord message.")
    actor_id = (env.get("HERMES_SESSION_ACTOR_ID") or "").strip()
    if not actor_id:
        actor_id = (env.get("HERMES_SESSION_USER_ID") or "").strip()
    if not actor_id:
        raise Refusal("The Discord author of this message is missing, so no pull request was opened.")
    name = (env.get("HERMES_SESSION_ACTOR_NAME") or env.get("HERMES_SESSION_USER_NAME") or "").strip()
    return actor_id, name or "a Discord member"


def _check_url(value, label: str) -> None:
    if value is None or value == "":
        return
    if not isinstance(value, str):
        raise Refusal(f"{label} must be a text URL or empty.")
    parsed = urlparse(value)
    if parsed.scheme != "https" or not parsed.netloc:
        raise Refusal(f"{label} must be an https URL.")


def _clean_fields(fields: dict) -> dict:
    if not isinstance(fields, dict) or not fields:
        raise Refusal("Say which profile field to change.")
    unknown = set(fields) - set(ALLOWED_FIELDS)
    if unknown:
        raise Refusal("Only position, institution, and the three profile links can change.")
    cleaned = {}
    for key, value in fields.items():
        if key.endswith("_url"):
            _check_url(value, key)
            cleaned[key] = value or None
            continue
        if not isinstance(value, str) or not value.strip() or len(value) > FIELD_LIMIT:
            raise Refusal(f"{key} must be a short non-empty line.")
        cleaned[key] = value.strip()
    return cleaned


def _photo_host(photo_url: str | None) -> None:
    if not photo_url:
        return
    parsed = urlparse(photo_url)
    if parsed.scheme != "https" or parsed.hostname not in PHOTO_HOSTS:
        raise Refusal("A profile photo must be the image attached in Discord, not a link from somewhere else.")


def assert_paths_allowed(paths) -> None:
    for path in paths:
        normal = path.replace("\\", "/")
        if ".." in normal.split("/"):
            raise Refusal("That file is outside the profile content.")
        if normal == MEMBERS_PATH:
            continue
        name = normal[len("public/team/"):] if normal.startswith("public/team/") else ""
        if name and "/" not in name and name != ".":
            continue
        raise Refusal("That file is outside the profile content.")


def prepare_profile_pr(*, members, links, env, member_name, fields, claimed_discord_id=None,
                       now, open_bot_prs, recent_counts, message_url, photo_url=None) -> Prepared:
    del claimed_discord_id  # the model does not get to name the author
    actor_id, actor_name = _actor(env)
    if int(open_bot_prs) >= 20:
        raise Refusal("Too many profile requests are already open. Wait until one is merged or closed.")
    if int(recent_counts.get(actor_id, 0)) >= 5:
        raise Refusal("You already have five profile requests in the last day.")
    _photo_host(photo_url)
    cleaned = _clean_fields(fields)
    matches = [row for row in members if row.get("name") == member_name]
    if len(matches) != 1:
        raise Refusal("Name that person exactly as the site lists them. No pull request was opened.")
    target = matches[0]
    own = next((item for item in links if str(item.get("discord_id")) == actor_id), None)
    owned_by = next((item for item in links if item.get("member_id") == target["id"]), None)
    labels = ["from-discord"]
    if own is not None and own.get("member_id") != target["id"]:
        raise Refusal("Your Discord account is linked to a different profile. No pull request was opened.")
    if owned_by is not None and str(owned_by.get("discord_id")) != actor_id:
        raise Refusal("That profile is linked to someone else. No pull request was opened.")
    if own is None:
        labels.append("needs-identity-check")
    updated = []
    before = {}
    after = {}
    for row in members:
        if row["id"] != target["id"]:
            updated.append(row)
            continue
        new_row = dict(row)
        for key, value in cleaned.items():
            before[key] = row.get(key)
            after[key] = value
            new_row[key] = value
        new_row["updated_at"] = now
        updated.append(new_row)
    lines = [
        f"{actor_name} asked to update {member_name}.",
        "",
        f"Message: {message_url}",
        "",
        "| Field | Before | After |",
        "| --- | --- | --- |",
    ]
    for key in cleaned:
        lines.append(f"| {key} | {_cell(before[key])} | {_cell(after[key])} |")
    lines.append("")
    lines.append("The bot cannot merge this. A person reviews it.")
    body = "\n".join(lines)
    for secret in (actor_id, str(env.get("HERMES_SESSION_USER_ID") or "")):
        if secret and secret in body:
            raise Refusal("The pull request text included a Discord id, so it was not opened.")
    slug = "".join(ch.lower() if ch.isalnum() else "-" for ch in member_name).strip("-")[:40]
    prepared = Prepared(
        labels=labels,
        body=body,
        files={MEMBERS_PATH: json.dumps(updated, indent=2) + "\n"},
        title=f"Update profile: {member_name}",
        branch=f"bot/update-profile-{slug}-{secrets.token_hex(3)}",
        extra={"member_id": target["id"]},
    )
    assert_paths_allowed(prepared.files)
    return prepared


def _cell(value) -> str:
    if value is None:
        return ""
    return str(value).replace("|", "\\|").replace("\n", " ")


def submit_profile_pr(prepared: Prepared, github):
    assert_paths_allowed(prepared.files)
    return github.open_pr(
        branch=prepared.branch,
        files=prepared.files,
        title=prepared.title,
        body=prepared.body,
        labels=prepared.labels,
    )
