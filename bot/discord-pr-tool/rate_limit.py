"""Rate limiting for the Discord -> content PR tool.

Hard rule 9:
  - Max 5 PRs per requester per 24 hours (tracked locally using SHA-256 hash of requester id;
    no raw Discord IDs persisted).
  - Max 20 open bot PRs total (checked live against GitHub API open PR list).
"""

from __future__ import annotations

import hashlib
import json
import os
import tempfile
import time
from pathlib import Path
from typing import Optional

if __package__:
    from .security import PolicyViolation
else:
    from security import PolicyViolation

MAX_PRS_PER_REQUESTER_24H = 5
WINDOW_SECONDS = 24 * 60 * 60
MAX_OPEN_BOT_PRS = 20


def default_rate_limit_path() -> Path:
    """Resolve the rate-limit ledger path from env or active Hermes profile."""
    explicit = os.getenv("ECONLLM_RATE_LIMIT_PATH", "").strip()
    if explicit:
        return Path(explicit).expanduser()
    hermes_home = os.getenv("HERMES_HOME", "").strip()
    base = Path(hermes_home).expanduser() if hermes_home else Path.home() / ".hermes" / "profiles" / "econllm"
    return base / "state" / "discord-pr-tool-rate-limit.json"


def requester_key(requester_id: str) -> str:
    """Hash requester Discord id so the ledger never stores raw numeric ids."""
    return hashlib.sha256(f"econllm-discord-pr:{requester_id}".encode("utf-8")).hexdigest()[:32]


def _load_ledger(path: Path) -> dict[str, list[float]]:
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    if not isinstance(data, dict):
        return {}
    out: dict[str, list[float]] = {}
    for key, val in data.items():
        if isinstance(key, str) and isinstance(val, list):
            out[key] = [float(t) for t in val if isinstance(t, (int, float))]
    return out


def _save_ledger(path: Path, ledger: dict[str, list[float]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".rate-limit-", suffix=".tmp", dir=str(path.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(ledger, fh, indent=2, sort_keys=True)
            fh.write("\n")
        os.replace(tmp_name, path)
    except Exception:
        try:
            os.unlink(tmp_name)
        except OSError:
            pass
        raise


def _prune(timestamps: list[float], now: float, window: float = WINDOW_SECONDS) -> list[float]:
    cutoff = now - window
    return [t for t in timestamps if t > cutoff]


def check_requester_rate_limit(
    requester_id: str,
    *,
    ledger_path: Optional[Path] = None,
    now: Optional[float] = None,
    max_per_window: int = MAX_PRS_PER_REQUESTER_24H,
) -> int:
    """Raise PolicyViolation if requester already has >= max_per_window PRs in the last 24h.

    Returns the requester's current count within the 24h window.
    """
    path = ledger_path or default_rate_limit_path()
    ts = time.time() if now is None else now
    ledger = _load_ledger(path)
    key = requester_key(requester_id)
    recent = _prune(ledger.get(key, []), ts)
    if len(recent) >= max_per_window:
        raise PolicyViolation(
            f"Rate limit exceeded: you have already opened {len(recent)} PRs in the last 24 hours "
            f"(limit: {max_per_window})."
        )
    return len(recent)


def record_requester_pr(
    requester_id: str,
    *,
    ledger_path: Optional[Path] = None,
    now: Optional[float] = None,
) -> None:
    """Record a newly opened PR timestamp for *requester_id* and prune expired entries."""
    path = ledger_path or default_rate_limit_path()
    ts = time.time() if now is None else now
    ledger = _load_ledger(path)
    pruned_ledger: dict[str, list[float]] = {}
    for k, vals in ledger.items():
        kept = _prune(vals, ts)
        if kept:
            pruned_ledger[k] = kept
    key = requester_key(requester_id)
    pruned_ledger.setdefault(key, []).append(ts)
    _save_ledger(path, pruned_ledger)


def check_open_bot_pr_limit(
    open_bot_pr_count: int,
    *,
    max_open: int = MAX_OPEN_BOT_PRS,
) -> None:
    """Raise PolicyViolation if open bot PR count meets or exceeds *max_open*."""
    if open_bot_pr_count >= max_open:
        raise PolicyViolation(
            f"Rate limit exceeded: there are already {open_bot_pr_count} open bot PRs "
            f"(limit: {max_open}). Wait for review before opening another."
        )
