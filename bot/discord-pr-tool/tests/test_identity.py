"""Unit tests for identity.py (Hard rules 3 & 8)."""

from __future__ import annotations

import pytest

from identity import build_discord_message_link, resolve_requester_identity
from security import PolicyViolation


def _make_getter(values: dict[str, str]):
    return lambda name, default="": values.get(name, default)


def test_prefers_actor_over_route_user_in_group_thread() -> None:
    getter = _make_getter(
        {
            "HERMES_SESSION_ACTOR_ID": "222222222222222222",
            "HERMES_SESSION_ACTOR_NAME": "Real Author",
            "HERMES_SESSION_USER_ID": "111111111111111111",
            "HERMES_SESSION_USER_NAME": "Thread Starter",
            "HERMES_SESSION_SCOPE_ID": "333333333333333333",
            "HERMES_SESSION_CHAT_ID": "444444444444444444",
            "HERMES_SESSION_MESSAGE_ID": "555555555555555555",
        }
    )
    ident = resolve_requester_identity(env_getter=getter)
    assert ident.discord_id == "222222222222222222"
    assert ident.display_name == "Real Author"
    assert (
        ident.message_link
        == "https://discord.com/channels/333333333333333333/444444444444444444/555555555555555555"
    )


def test_falls_back_to_user_id_when_actor_unset() -> None:
    getter = _make_getter(
        {
            "HERMES_SESSION_USER_ID": "111111111111111111",
            "HERMES_SESSION_USER_NAME": "DM Sender",
        }
    )
    ident = resolve_requester_identity(env_getter=getter)
    assert ident.discord_id == "111111111111111111"
    assert ident.display_name == "DM Sender"
    assert ident.message_link is None


def test_actor_id_with_empty_actor_name_uses_unknown_not_route_user() -> None:
    getter = _make_getter(
        {
            "HERMES_SESSION_ACTOR_ID": "222222222222222222",
            "HERMES_SESSION_ACTOR_NAME": "",
            "HERMES_SESSION_USER_ID": "111111111111111111",
            "HERMES_SESSION_USER_NAME": "Thread Starter",
        }
    )
    ident = resolve_requester_identity(env_getter=getter)
    assert ident.discord_id == "222222222222222222"
    assert ident.display_name == "unknown Discord user"


def test_refuses_when_missing_or_invalid_id() -> None:
    with pytest.raises(PolicyViolation):
        resolve_requester_identity(env_getter=_make_getter({}))
    with pytest.raises(PolicyViolation):
        resolve_requester_identity(env_getter=_make_getter({"HERMES_SESSION_ACTOR_ID": "not-a-snowflake"}))


def test_refuses_when_hermes_actor_explicitly_cleared(monkeypatch: pytest.MonkeyPatch) -> None:
    import identity

    monkeypatch.setattr(identity, "_actor_was_cleared", lambda: True)
    with pytest.raises(PolicyViolation, match="ambiguous"):
        resolve_requester_identity(env_getter=None)


def test_message_link_uses_me_for_dm_and_rejects_bad_ids() -> None:
    assert (
        build_discord_message_link("", "444444444444444444", "555555555555555555")
        == "https://discord.com/channels/@me/444444444444444444/555555555555555555"
    )
    assert build_discord_message_link("123", "not-id", "555555555555555555") is None
