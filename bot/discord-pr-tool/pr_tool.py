"""Tool schema, handler, and Hermes registration for ``propose_site_change``."""

from __future__ import annotations

import json
import logging
from pathlib import Path
from typing import Any, Callable, Mapping, Optional

if __package__:
    from .content_ops import prepare_proposal
    from .github_app import GitHubAppClient, GitHubAppError, resolve_base_branch
    from .identity import resolve_requester_identity
    from .photos import fetch_and_process_photo, validate_photo_url
    from .rate_limit import (
        check_open_bot_pr_limit,
        check_requester_rate_limit,
        record_requester_pr,
    )
    from .security import (
        ALLOWED_KINDS,
        FORBIDDEN_PATH_ARGS,
        IGNORED_IDENTITY_ARGS,
        PolicyViolation,
        redact_secrets,
    )
else:
    from content_ops import prepare_proposal
    from github_app import GitHubAppClient, GitHubAppError, resolve_base_branch
    from identity import resolve_requester_identity
    from photos import fetch_and_process_photo, validate_photo_url
    from rate_limit import (
        check_open_bot_pr_limit,
        check_requester_rate_limit,
        record_requester_pr,
    )
    from security import (
        ALLOWED_KINDS,
        FORBIDDEN_PATH_ARGS,
        IGNORED_IDENTITY_ARGS,
        PolicyViolation,
        redact_secrets,
    )

logger = logging.getLogger(__name__)

TOOLSET = "econllm_site"
TOOL_NAME = "propose_site_change"

PROPOSE_SITE_CHANGE_SCHEMA: dict[str, Any] = {
    "name": TOOL_NAME,
    "description": (
        "Open a pull request on EconLLM-Lab/econllm proposing a site content change. "
        "Supported kinds ONLY: 'update_profile' (edit an existing team member's position, "
        "institution, linkedin_url, website_url, medium_url, and/or attach a Discord CDN photo), "
        "'add_paper' (add a paper or blog post row with optional lab authors), and "
        "'add_workshop' (add a workshop row with optional lab presenters). "
        "Anything else is refused. Requester identity is read strictly from the gateway "
        "session context — do not pass user IDs."
    ),
    "parameters": {
        "type": "object",
        "properties": {
            "kind": {
                "type": "string",
                "enum": ["update_profile", "add_paper", "add_workshop"],
                "description": "Type of content change to propose.",
            },
            "fields": {
                "type": "object",
                "description": (
                    "Fields for the chosen kind. "
                    "update_profile: member_id or member_name (required to identify row), "
                    "plus any of position, institution, linkedin_url, website_url, medium_url. "
                    "add_paper: title, type (e-print|peer-reviewed|opinion|blog), optional "
                    "description, paper_url, journal_url, published_year, doi, arxiv_id, venue, "
                    "author_ids, author_names. "
                    "add_workshop: title, date (YYYY-MM-DD), optional description, youtube_url, "
                    "presenter_ids, presenter_names."
                ),
            },
            "photo_url": {
                "type": "string",
                "description": (
                    "Optional Discord CDN photo URL (cdn.discordapp.com or media.discordapp.net, "
                    "https:// only, max 10 MB). Valid only for kind='update_profile'."
                ),
            },
        },
        "required": ["kind", "fields"],
        "additionalProperties": False,
    },
}


def _json_error(message: str) -> str:
    return json.dumps({"ok": False, "error": str(message)}, ensure_ascii=False)


def _json_ok(payload: dict[str, Any]) -> str:
    return json.dumps({"ok": True, **payload}, ensure_ascii=False)


def propose_site_change_impl(
    args: Mapping[str, Any],
    *,
    github_client: Optional[GitHubAppClient] = None,
    env_getter: Optional[Callable[[str, str], str]] = None,
    photo_fetcher: Optional[Callable[[str], bytes]] = None,
    rate_limit_path: Optional[Path] = None,
    now: Optional[float] = None,
    title_prefix: Optional[str] = None,
    base_branch: Optional[str] = None,
) -> dict[str, Any]:
    """Execute a ``propose_site_change`` request with all 10 hard rules enforced in code.

    Raises PolicyViolation / GitHubAppError on refusal or API failure.
    """
    if not isinstance(args, Mapping):
        raise PolicyViolation("Tool arguments must be an object.")

    # Hard rule 1: Refuse any explicit path-override attempt before any network call.
    bad_path_args = sorted(k for k in args.keys() if k in FORBIDDEN_PATH_ARGS)
    if bad_path_args:
        raise PolicyViolation(
            f"Refused: callers may not specify repository file path(s) ({', '.join(bad_path_args)})."
        )

    # Hard rule 3: Ignore any spoofed identity args; read identity ONLY from session context.
    unknown_args = sorted(
        k
        for k in args.keys()
        if k not in {"kind", "fields", "photo_url"} and k not in IGNORED_IDENTITY_ARGS
    )
    if unknown_args:
        raise PolicyViolation(f"Unknown argument(s): {', '.join(unknown_args)}")

    requester = resolve_requester_identity(env_getter=env_getter)

    kind = args.get("kind")
    if not isinstance(kind, str) or kind not in ALLOWED_KINDS:
        raise PolicyViolation(
            f"Unsupported kind {kind!r}. Only {sorted(ALLOWED_KINDS)} are supported in the PoC."
        )

    fields = args.get("fields")
    if isinstance(fields, str):
        try:
            fields = json.loads(fields)
        except json.JSONDecodeError as exc:
            raise PolicyViolation("fields must be a JSON object.") from exc
    if not isinstance(fields, Mapping):
        raise PolicyViolation("fields must be an object.")

    # Check if caller attempted path traversal or protected file targeting inside fields.
    bad_field_path_keys = sorted(k for k in fields.keys() if k in FORBIDDEN_PATH_ARGS)
    if bad_field_path_keys:
        raise PolicyViolation(
            f"Refused: path override field(s) not allowed ({', '.join(bad_field_path_keys)})."
        )

    # Hard rule 6: Validate photo URL BEFORE any GitHub call.
    photo_url = args.get("photo_url")
    if photo_url is not None:
        if kind != "update_profile":
            raise PolicyViolation(f"photo_url is only allowed for update_profile, not {kind!r}.")
        validate_photo_url(photo_url)

    # Hard rule 9 (local per-requester cap): check BEFORE any GitHub call.
    check_requester_rate_limit(
        requester.discord_id,
        ledger_path=rate_limit_path,
        now=now,
    )

    # Fetch and re-encode photo (if provided) before opening any GitHub writes.
    processed_photo = None
    if photo_url is not None:
        if photo_fetcher is not None:
            processed_photo = fetch_and_process_photo(photo_url, fetcher=photo_fetcher)
        else:
            processed_photo = fetch_and_process_photo(photo_url)

    # Mint fresh per-call installation token (Hard rule 10) and read base repo state.
    client = github_client or GitHubAppClient()
    token = client.mint_installation_token()
    target_base = base_branch if base_branch is not None else resolve_base_branch()

    try:
        # Hard rule 9 (global open bot PR cap).
        open_count = client.count_open_bot_prs(token=token)
        check_open_bot_pr_limit(open_count)

        snapshot = client.get_base_snapshot(token=token, base_branch=target_base)

        proposal = prepare_proposal(
            kind=kind,
            fields=fields,
            requester=requester,
            base_tables=snapshot.tables,
            existing_public_paths=snapshot.existing_public_paths,
            photo=processed_photo,
            title_prefix=title_prefix,
        )

        result = client.create_content_pr(
            token=token,
            snapshot=snapshot,
            kind=proposal.kind,
            branch=proposal.branch,
            title=proposal.title,
            body=proposal.body,
            commit_message=proposal.commit_message,
            labels=proposal.labels,
            modified_json_files=proposal.modified_json_files,
            added_binary_files=proposal.added_binary_files,
            requester_id=requester.discord_id,
        )
    except (PolicyViolation, GitHubAppError) as exc:
        raise type(exc)(redact_secrets(str(exc), (token,))) from None

    # Only count against requester's 24h quota once PR creation actually succeeded.
    record_requester_pr(requester.discord_id, ledger_path=rate_limit_path, now=now)
    return result


def handle_propose_site_change(args: dict, **kwargs: Any) -> str:
    """Hermes tool handler returning a JSON envelope string."""
    try:
        result = propose_site_change_impl(args)
        return _json_ok(result)
    except PolicyViolation as exc:
        return _json_error(str(exc))
    except GitHubAppError as exc:
        logger.warning("econllm_site GitHubAppError: %s", exc)
        return _json_error(str(exc))
    except Exception as exc:
        logger.exception("Unexpected error in propose_site_change")
        return _json_error(f"Unexpected internal error: {type(exc).__name__}")


def register_tools(ctx) -> None:
    """Register ``propose_site_change`` via the Hermes plugin API."""
    ctx.register_tool(
        name=TOOL_NAME,
        toolset=TOOLSET,
        schema=PROPOSE_SITE_CHANGE_SCHEMA,
        handler=handle_propose_site_change,
        default_platforms=("discord",),
    )
