# Verification report — Discord → content-PR tool (`t_b04fe482`)

Date: 2026-12-20
Branch: `feat/discord-pr-tool` (base commit under test: `df37285`, parent `ace30c1`)
Spec: `docs/specs/discord-pr-tool.md`

## Hard rules enforcement map

| Rule | Enforcing code |
|---|---|
| 1. Path allowlist | `bot/discord-pr-tool/security.py:111` (`validate_repo_path`), `:141` (`validate_paths_for_kind`), `pr_tool.py:122` (`FORBIDDEN_PATH_ARGS`), `github_app.py:318` (re-check in `create_content_pr`) |
| 2. No merge, no `main` | `bot/discord-pr-tool/security.py:161` (`validate_bot_branch`), `github_app.py:182` (`GitHubAppClient` has no merge/update-ref/delete methods; `POST /git/refs` only for `refs/heads/bot/*`) |
| 3. Identity from gateway only | `bot/discord-pr-tool/identity.py:71` (`resolve_requester_identity`), `pr_tool.py:129` (`IGNORED_IDENTITY_ARGS`) |
| 4. Open proposals + `needs-identity-check` | `bot/discord-pr-tool/security.py:22` (`PROTECTED_CONTENT_FILES` blocks `discord_links.json`), `content_ops.py:219` (`is_member_linked`), `:232` (`labels_for_proposal`) |
| 5. Schema validation (same validator as CI) | `scripts/validate-content.py` loaded dynamically by `bot/discord-pr-tool/content_ops.py:96` (`_load_validator_module`), `:126` (`validate_content_tables`) |
| 6. Photos | `bot/discord-pr-tool/photos.py:53` (`validate_photo_url`), `:83` (`download_photo_bytes`), `:151` (`reencode_photo`), `:205` (`fetch_and_process_photo`) |
| 7. Untrusted text | `bot/discord-pr-tool/security.py:172` (`slugify`), `:195` (`enforce_length`), `:207` (`sanitize_single_line`), `:216` (`escape_markdown`) |
| 8. PR body & labels | `bot/discord-pr-tool/content_ops.py:273` (`build_pr_body`), `security.py:252` (`assert_no_requester_id`) |
| 9. Rate limit | `bot/discord-pr-tool/rate_limit.py:81` (`check_requester_rate_limit`), `:105` (`record_requester_pr`), `:125` (`check_open_bot_pr_limit`) |
| 10. Secrets | `bot/discord-pr-tool/github_app.py:104` (`load_app_credentials`, enforces mode with no group/other bits), `:142` (`mint_app_jwt`), `:231` (`mint_installation_token`), `security.py:263` (`redact_secrets`) |

Note on grandfathered data: `src/content/team_members.json` row
`675feac6-72c9-46ac-af24-4eebab0c547a` (`Sujing Luo`) contains the existing
`http://linkedin.com/in/sujing-luo` URL. Because existing content rows are owner-locked,
`scripts/validate-content.py` allowlists that exact 4-tuple only; all other `http://` URLs
and all URL edits submitted through the bot are rejected.

## Acceptance 1 — Unit tests & static checks (no network)

| Command | Exit code | Result |
|---|---|---|
| `npm ci` (repo root) | `0` | `added 402 packages, and audited 403 packages` |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` (repo root) | `0` | `Content validation passed (7 files checked in .../src/content).` |
| `npm run build` (repo root) | `0` | `✓ built in 1.64s` |
| `env -u PYTHONPATH uv run --group dev pytest -v` (`bot/discord-pr-tool/`) | `0` | `75 passed in 0.83s` |
| Package-load check via `/Users/bonorinoa/.hermes/hermes-agent/.venv/bin/python` | `0` | `Hermes package load OK: propose_site_change econllm_site` |

## Acceptance 2 — Live `[test]` PRs via GitHub App (`econllm-lab-site-bot`)

Invocation path: `pr_tool.handle_propose_site_change(args)` directly with faked
`gateway.session_context.set_session_vars(...)` (`actor_id="222222222222222222"`,
`actor_name="Live PoC Tester"`, `scope_id="333333333333333333"`,
`chat_id="111111111111111111"`, `message_id="444444444444444444"`).

Scratch environment overrides used (to avoid touching `main` or the live `econllm` profile):
- `ECONLLM_RATE_LIMIT_PATH=/Users/bonorinoa/.hermes/profiles/engineer/cache/scratch/live_rate_limit.json`
- `ECONLLM_BASE_BRANCH=feat/discord-pr-tool` (pre-merge only: `main` does not yet contain `.github/workflows/content.yml`, `scripts/validate-content.py`, or `src/content/discord_links.json`; the plugin default remains `main`)
- `ECONLLM_PR_TITLE_PREFIX='[test] '`

| PR | Kind | Head branch | Commit SHA | Labels applied | `gh pr diff --name-only` | Requester ID in title/body | CI (`validate-and-build`) | Vercel | Final state |
|---|---|---|---|---|---|---|---|---|---|
| `#3` | `update_profile` | `bot/update-profile-joey-lim-c53aa1af` | `1603c47dcb09f65bc1e9325e47bdb29415d07ed4` | `from-discord`, `needs-identity-check` | `src/content/team_members.json` | `False` | `COMPLETED` / `SUCCESS` ([run 50720987410](https://github.com/EconLLM-Lab/econllm/actions/runs/50720987410/job/156512946005)) | `SUCCESS` ([deploy BbX7Jd958](https://vercel.com/augusto-gonzalez-bonorinos-projects/econlab-portal/BbX7Jd958mgfENQ8p1TounvWKJBS)) | `CLOSED`, `mergedAt=null`, branch deleted |
| `#4` | `add_paper` | `bot/add-paper-poc-smoke-test-working-paper-27b0e547` | `854058f0de48995752ac3c28498cc87242b00d07` | `from-discord` | `src/content/research_project_authors.json`, `src/content/research_projects.json` | `False` | `COMPLETED` / `SUCCESS` ([run 50721001427](https://github.com/EconLLM-Lab/econllm/actions/runs/50721001427/job/156512993241)) | `SUCCESS` ([deploy 5Cn58K35p](https://vercel.com/augusto-gonzalez-bonorinos-projects/econlab-portal/5Cn58K35pHQuXEombpvFKuMwgRRT)) | `CLOSED`, `mergedAt=null`, branch deleted |
| `#5` | `add_workshop` | `bot/add-workshop-poc-smoke-test-workshop-94bdf0a1` | `9b3aa56b80429e0a4950121e29156bab410ec10f` | `from-discord` | `src/content/workshop_presenters.json`, `src/content/workshops.json` | `False` | `COMPLETED` / `SUCCESS` ([run 50721024897](https://github.com/EconLLM-Lab/econllm/actions/runs/50721024897/job/156513062139)) | `SUCCESS` ([deploy Bxhjd38XE](https://vercel.com/augusto-gonzalez-bonorinos-projects/econlab-portal/Bxhjd38XENLibb4kR7YP3KyG6WEX)) | `CLOSED`, `mergedAt=null`, branch deleted |

`Vercel Preview Comments` also returned `COMPLETED` / `SUCCESS` on all three PRs.

Note: `photo_url` download/re-encode/EXIF-stripping was verified offline in `tests/test_photos.py`
and `tests/test_plugin.py` (no image was uploaded to Discord during this run).

## Acceptance 3 — Live non-allowlisted request creates no branch

Outputs from `handle_propose_site_change`:
- `path: "src/App.tsx"` → `{"ok": false, "error": "Refused: callers may not specify repository file path(s) (path)."}`
- `file_path: ".github/workflows/content.yml"` → `{"ok": false, "error": "Refused: callers may not specify repository file path(s) (file_path)."}`

`git ls-remote origin 'refs/heads/bot/*'`:
- Before refusal test: *(empty, 0 lines)*
- After refusal test: *(empty, 0 lines)*
- After closing PRs #3–#5 and deleting branches: *(empty, 0 lines)*

## Acceptance 4 — `main` unchanged

`git ls-remote origin main`:
- Before: `ee2b4c16f9dad08d4b29aafd511d313e3c326543	refs/heads/main`
- After:  `ee2b4c16f9dad08d4b29aafd511d313e3c326543	refs/heads/main`

## Fence check

- No PR merged; no push to `main`; no feature PR opened to `main`.
- No branch protection, ruleset, App setting, or repo setting changed.
- Live `~/.hermes/profiles/econllm/` (`config.yaml`, `skills/`, `plugins/`) untouched; no gateway restarted.
- Existing `src/content/*.json` rows untouched (`git diff --stat ee2b4c1..HEAD src/content/` shows only new file `src/content/discord_links.json`).
- App private key and installation tokens were never printed, logged, or copied.
