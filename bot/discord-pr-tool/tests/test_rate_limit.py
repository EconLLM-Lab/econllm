"""Unit tests for rate_limit.py (Hard rule 9)."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from rate_limit import (
    MAX_OPEN_BOT_PRS,
    MAX_PRS_PER_REQUESTER_24H,
    WINDOW_SECONDS,
    check_open_bot_pr_limit,
    check_requester_rate_limit,
    record_requester_pr,
)
from security import PolicyViolation


def test_per_requester_limit_5_per_24h_and_hashed_keys(tmp_path: Path) -> None:
    ledger = tmp_path / "rate.json"
    rid = "123456789012345678"
    other = "987654321098765432"
    t0 = 1_700_000_000.0

    for i in range(MAX_PRS_PER_REQUESTER_24H):
        assert check_requester_rate_limit(rid, ledger_path=ledger, now=t0 + i) == i
        record_requester_pr(rid, ledger_path=ledger, now=t0 + i)

    with pytest.raises(PolicyViolation, match="Rate limit exceeded"):
        check_requester_rate_limit(rid, ledger_path=ledger, now=t0 + 60)

    # Another requester is unaffected.
    assert check_requester_rate_limit(other, ledger_path=ledger, now=t0 + 60) == 0

    # Raw numeric Discord ID is never stored in the ledger file.
    raw_text = ledger.read_text(encoding="utf-8")
    assert rid not in raw_text
    assert isinstance(json.loads(raw_text), dict)

    # After 24h window expires, quota resets.
    assert check_requester_rate_limit(rid, ledger_path=ledger, now=t0 + WINDOW_SECONDS + 10) == 0


def test_open_bot_pr_limit_20() -> None:
    check_open_bot_pr_limit(MAX_OPEN_BOT_PRS - 1)
    with pytest.raises(PolicyViolation, match="open bot PRs"):
        check_open_bot_pr_limit(MAX_OPEN_BOT_PRS)
