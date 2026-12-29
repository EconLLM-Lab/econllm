# EconLLM Discord → Content PR Tool (`econllm-discord-pr-tool`)

Hermes plugin that exposes a single tool — `propose_site_change(kind, fields, photo_url?)` —
turning EconLLM Lab Discord requests into validated, path-allowlisted pull requests on
`EconLLM-Lab/econllm` via the `econllm-lab-site-bot` GitHub App (id `6320391`).

Contract: `docs/specs/discord-pr-tool.md`.

## Supported kinds (PoC)

| `kind` | Writes | Notes |
|---|---|---|
| `update_profile` | `src/content/team_members.json` + optional new photo in `public/team/` | Editable: `position`, `institution`, `linkedin_url`, `website_url`, `medium_url`, `photo_url`. `id` and `name` are locked. Adds `needs-identity-check` if requester is not linked in `src/content/discord_links.json`. |
| `add_paper` | `src/content/research_projects.json` (+ `research_project_authors.json`) | Covers `e-print`, `peer-reviewed`, `opinion`, `blog`. |
| `add_workshop` | `src/content/workshops.json` (+ `workshop_presenters.json`) | ISO `YYYY-MM-DD` dates. |

Everything else is refused in code before any GitHub call.

## Hard rules enforced in code

1. **Path allowlist** (`security.py:validate_repo_path`, `validate_paths_for_kind`): only `src/content/*.json` (excluding `src/content/discord_links.json`) and new files under `public/team/`. Re-checked inside `github_app.py:create_content_pr`. Any path-override argument (`path`, `file_path`, `target_path`, `files`, etc.) is refused before any network call.
2. **No merge, no `main`** (`security.py:validate_bot_branch`, `github_app.py`): client exposes no merge or update-ref method; only creates brand-new refs matching `bot/<kind>-<slug>-<8hex>` via `POST /git/refs`.
3. **Identity from gateway only** (`identity.py:resolve_requester_identity`): reads `HERMES_SESSION_ACTOR_ID` / `HERMES_SESSION_USER_ID` and `..._NAME` via `gateway.session_context.get_session_env`. Refuses if missing or cleared (multi-sender steered turn). Spoofed identity arguments are ignored.
4. **Open proposals + `needs-identity-check`** (`content_ops.py:is_member_linked`, `labels_for_proposal`): `discord_links.json` is read-only to the bot.
5. **Schema validation** (`content_ops.py:validate_content_tables`): imports and executes `scripts/validate-content.py` — the exact validator CI runs (`.github/workflows/content.yml`).
6. **Photos** (`photos.py`): `https://` only on `cdn.discordapp.com` or `media.discordapp.net`, max 10 MB, redirect hops re-validated (max 3), Pillow decode + bomb guard, resized to ≤ 800 px long side, re-encoded to JPEG/WebP from fresh pixels with all metadata stripped.
7. **Untrusted text** (`security.py:escape_markdown`, `slugify`, `enforce_length`): length caps, control-char rejection, Markdown/HTML/mention escaping (`@` → `&#64;`), strict ASCII slugification for branch names.
8. **PR body & labels** (`content_ops.py:build_pr_body`, `security.py:assert_no_requester_id`): before/after table for edits, escaped Discord display name, Discord message link, zero requester numeric Discord IDs, `from-discord` label on every PR.
9. **Rate limit** (`rate_limit.py`): max 5 PRs per requester per 24 h (local JSON ledger keyed by SHA-256 hash) and max 20 open bot PRs total (live GitHub API check).
10. **Secrets** (`github_app.py:load_app_credentials`, `mint_app_jwt`, `mint_installation_token`): loads `github-app.json` and `github-app.pem` (must have no group/other permissions, e.g. `0600`) from `~/.hermes/profiles/econllm/secrets/`. Mints a fresh 9-minute RS256 JWT and 1-hour installation token per call; never caches or logs secrets.

## Known grandfathered legacy URL

`src/content/team_members.json` row `675feac6-72c9-46ac-af24-4eebab0c547a` (`Sujing Luo`)
currently contains `http://linkedin.com/in/sujing-luo`. Because existing content rows are
owner-locked, `scripts/validate-content.py` allowlists that exact `(file, id, field, value)`
tuple only. All other `http://` URLs — and any new/edited URL submitted via the bot — are
rejected.

## Install into the `econllm` profile (PM step, after review + Augusto's OK)

Do **not** install until `feat/discord-pr-tool` is merged to `main` and Augusto approves rollout.

1. Keep the repo checked out at `~/Code/econllm` on `main`.
2. Symlink the plugin into the `econllm` profile plugins directory (symlink preserves
   relative resolution to `scripts/validate-content.py`):
   ```bash
   mkdir -p ~/.hermes/profiles/econllm/plugins
   ln -sfn ~/Code/econllm/bot/discord-pr-tool ~/.hermes/profiles/econllm/plugins/econllm-discord-pr-tool
   ```
3. Copy the skill (do not symlink if you want profile-local edits):
   ```bash
   mkdir -p ~/.hermes/profiles/econllm/skills/site-change
   cp ~/Code/econllm/bot/discord-pr-tool/skill/SKILL.md ~/.hermes/profiles/econllm/skills/site-change/SKILL.md
   ```
4. Verify secrets are present and mode `0600`:
   ```bash
   ls -la ~/.hermes/profiles/econllm/secrets/github-app.json ~/.hermes/profiles/econllm/secrets/github-app.pem
   ```
5. Enable the `econllm-discord-pr-tool` plugin / `econllm_site` toolset in
   `~/.hermes/profiles/econllm/config.yaml` (keeping shell, file, and GitHub tools disabled
   on the Discord bot).
6. Restart the `econllm` gateway and confirm `propose_site_change` registers.

### Optional environment variables

- `ECONLLM_SECRETS_DIR`: override secrets directory (default `~/.hermes/profiles/econllm/secrets`).
- `ECONLLM_RATE_LIMIT_PATH`: override rate-limit JSON ledger path (default `$HERMES_HOME/state/discord-pr-tool-rate-limit.json`).
- `ECONLLM_VALIDATOR_PATH`: override path to `scripts/validate-content.py`.
- `ECONLLM_BASE_BRANCH`: override base branch for PRs (default `main`; used for pre-merge testing only).
- `ECONLLM_PR_TITLE_PREFIX`: optional test-only prefix (`""`, `"[test] "`, or `"[verify] "`).

## Rollback

1. Disable `econllm-discord-pr-tool` / `econllm_site` in `~/.hermes/profiles/econllm/config.yaml`.
2. Remove the symlink and skill:
   ```bash
   rm -f ~/.hermes/profiles/econllm/plugins/econllm-discord-pr-tool
   rm -rf ~/.hermes/profiles/econllm/skills/site-change
   ```
3. Restart the `econllm` gateway.
4. Close any unwanted open `bot/*` PRs and delete their branches via GitHub.
   (`main` is unaffected — the bot has no merge or `main`-update code path.)

## Running unit tests (no network)

```bash
cd bot/discord-pr-tool
env -u PYTHONPATH uv run --group dev pytest -v
```
