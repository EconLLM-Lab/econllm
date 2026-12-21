"""Requester identity resolution strictly from Hermes gateway session context.

Hard rule 3:
  - Read from ``gateway.session_context.get_session_env`` (preferring ``HERMES_SESSION_ACTOR_ID``
    and ``HERMES_SESSION_ACTOR_NAME`` over route-level ``USER_ID``/``USER_NAME`` so group threads
    identify the actual author of the current message).
  - Never accept requester identity from tool arguments.
  - Refuse if requester identity is missing or cleared (e.g. multi-sender steered turn).
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass
from typing import Callable, Optional

if __package__:
    from .security import PolicyViolation, sanitize_single_line
else:
    from security import PolicyViolation, sanitize_single_line

SNOWFLAKE_RE = re.compile(r"^\d{15,22}$")
_UNSET = object()


@dataclass(frozen=True)
class RequesterIdentity:
    """Verified sender metadata from the Hermes gateway session context."""

    discord_id: str
    display_name: str
    message_link: Optional[str]


def _default_env_getter() -> Callable[[str, str], str]:
    try:
        from gateway.session_context import get_session_env

        return get_session_env
    except ModuleNotFoundError:
        return os.getenv


def _actor_was_cleared() -> bool:
    """Return True if Hermes explicitly bound HERMES_SESSION_ACTOR_ID to '' (e.g. multi-sender steer)."""
    try:
        from gateway import session_context

        val = session_context._bound_session_value("HERMES_SESSION_ACTOR_ID")
        return val is not session_context._UNSET and val == ""
    except (ModuleNotFoundError, AttributeError):
        return False


def build_discord_message_link(
    guild_id: str,
    chat_id: str,
    message_id: str,
) -> Optional[str]:
    """Construct a safe https://discord.com/channels/... link when numeric anchors exist."""
    chan = (chat_id or "").strip()
    msg = (message_id or "").strip()
    guild = (guild_id or "").strip()
    if not (SNOWFLAKE_RE.match(chan) and SNOWFLAKE_RE.match(msg)):
        return None
    guild_part = guild if SNOWFLAKE_RE.match(guild) else "@me"
    return f"https://discord.com/channels/{guild_part}/{chan}/{msg}"


def resolve_requester_identity(
    env_getter: Optional[Callable[[str, str], str]] = None,
) -> RequesterIdentity:
    """Resolve the current Discord requester exclusively from session context.

    Raises PolicyViolation if requester ID is missing or ambiguous (cleared by steer/redirect).
    """
    if env_getter is None:
        if _actor_was_cleared():
            raise PolicyViolation(
                "Requester identity is ambiguous (turn actor cleared); cannot open a PR."
            )
        getter = _default_env_getter()
    else:
        getter = env_getter

    actor_id = (getter("HERMES_SESSION_ACTOR_ID", "") or "").strip()
    user_id = (getter("HERMES_SESSION_USER_ID", "") or "").strip()
    discord_id = actor_id or user_id
    if not discord_id:
        raise PolicyViolation(
            "Missing requester identity in gateway session context "
            "(HERMES_SESSION_ACTOR_ID / HERMES_SESSION_USER_ID)."
        )
    if not SNOWFLAKE_RE.match(discord_id):
        raise PolicyViolation(
            "Requester identity in session context is not a valid Discord user ID."
        )

    actor_name = (getter("HERMES_SESSION_ACTOR_NAME", "") or "").strip()
    user_name = (getter("HERMES_SESSION_USER_NAME", "") or "").strip()
    if actor_id:
        raw_name = actor_name or "unknown Discord user"
    else:
        raw_name = actor_name or user_name or "unknown Discord user"
    display_name = sanitize_single_line(raw_name, max_len=80) or "unknown Discord user"

    guild_id = getter("HERMES_SESSION_SCOPE_ID", "") or ""
    chat_id = getter("HERMES_SESSION_CHAT_ID", "") or ""
    message_id = getter("HERMES_SESSION_MESSAGE_ID", "") or ""
    message_link = build_discord_message_link(guild_id, chat_id, message_id)

    return RequesterIdentity(
        discord_id=discord_id,
        display_name=display_name,
        message_link=message_link,
    )
