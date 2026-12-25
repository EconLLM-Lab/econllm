"""Behavior tests for a Discord profile pull request. No network."""

import json
from pathlib import Path

import pytest

from propose import Refusal, prepare_profile_pr, submit_profile_pr

MEMBERS = [
    {
        "id": "member-ada",
        "name": "Ada Lovelace",
        "position": "Researcher",
        "institution": "Analytical Engines",
        "profile_image_url": None,
        "linkedin_url": None,
        "website_url": None,
        "medium_url": None,
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
    },
    {
        "id": "member-grace",
        "name": "Grace Hopper",
        "position": "Researcher",
        "institution": "Navy",
        "profile_image_url": None,
        "linkedin_url": None,
        "website_url": None,
        "medium_url": None,
        "created_at": "2026-01-01T00:00:00Z",
        "updated_at": "2026-01-01T00:00:00Z",
    },
]

ENV = {
    "HERMES_SESSION_PLATFORM": "discord",
    "HERMES_SESSION_ACTOR_ID": "111",
    "HERMES_SESSION_USER_ID": "route-not-the-author",
    "HERMES_SESSION_ACTOR_NAME": "Ada",
    "HERMES_SESSION_MESSAGE_ID": "999",
    "HERMES_SESSION_CHAT_ID": "1580",
}


def _prepare(**overrides):
    kwargs = dict(
        members=MEMBERS,
        links=[],
        env=ENV,
        member_name="Ada Lovelace",
        fields={"position": "Fellow"},
        claimed_discord_id="666",
        now="2026-12-25T18:00:00Z",
        open_bot_prs=0,
        recent_counts={},
        message_url="https://discord.com/channels/1/1580/999",
    )
    kwargs.update(overrides)
    return prepare_profile_pr(**kwargs)


def test_unlinked_member_gets_a_review_label_and_hides_the_discord_id():
    result = _prepare()
    assert result.labels == ["from-discord", "needs-identity-check"]
    assert "111" not in result.body
    assert "666" not in result.body
    assert "route-not-the-author" not in result.body
    text = result.files["src/content/team_members.json"]
    rows = json.loads(text)
    ada = next(row for row in rows if row["id"] == "member-ada")
    assert ada["position"] == "Fellow"
    assert ada["name"] == "Ada Lovelace"
    assert set(result.files) == {"src/content/team_members.json"}


def test_identity_argument_cannot_override_the_session_author():
    result = _prepare(links=[{"discord_id": "111", "member_id": "member-ada"}])
    assert "needs-identity-check" not in result.labels
    with pytest.raises(Refusal):
        _prepare(
            links=[{"discord_id": "666", "member_id": "member-ada"}],
            claimed_discord_id="666",
        )


def test_linked_member_cannot_edit_someone_else():
    with pytest.raises(Refusal):
        _prepare(
            links=[{"discord_id": "111", "member_id": "member-ada"}],
            member_name="Grace Hopper",
            fields={"position": "Admiral"},
        )


def test_unknown_field_and_plain_http_are_refused():
    with pytest.raises(Refusal):
        _prepare(fields={"name": "Someone Else"})
    with pytest.raises(Refusal):
        _prepare(fields={"website_url": "http://example.com"})


def test_bad_path_never_reaches_github():
    result = _prepare()
    result.files["src/App.tsx"] = "nope"

    class Hub:
        def open_pr(self, **kwargs):
            raise AssertionError("github was called")

    with pytest.raises(Refusal):
        submit_profile_pr(result, Hub())


def test_sixth_request_in_a_day_is_refused_before_github():
    with pytest.raises(Refusal):
        _prepare(recent_counts={"111": 5})


def test_photo_from_anywhere_but_discord_is_refused():
    with pytest.raises(Refusal):
        _prepare(photo_url="https://example.com/face.jpg")


def test_too_many_open_bot_requests_are_refused():
    with pytest.raises(Refusal):
        _prepare(open_bot_prs=20)
