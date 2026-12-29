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

---

## Round 2 — Verifier BLOCK B1–B7 fixes (`t_e678c52f`)

Date: 2026-12-20
Branch: `feat/discord-pr-tool` (base commit: `581f1b9`)
Review addressed: `bot/discord-pr-tool/REVIEW.md` (not edited)
New modules / dependencies: none
Net line delta (code + tests + `.gitignore`, excluding this report): `+326 / -44` (net `+282` lines; production code net `+52` across `github_app.py`, `identity.py`, `security.py`; `.gitignore` `+3` for `scripts/__pycache__/`; tests net `+227`).

### Summary of fixes

- **B1 (`security.py`):** Added `neutralize_mentions_and_refs` inserting U+200B (`\u200b`) after `@` and `#` (idempotently). Applied in both `escape_markdown` (replacing `&#64;`/`&#35;`, which GitHub decoded and linked) and `sanitize_single_line` (covering PR titles, commit messages, and display names). Tests assert `re.search(r"[@#]\w", html.unescape(...)) is None` across body, title, and commit message.
- **B2 (`tests/test_plugin.py`):** Added `test_update_profile_linked_to_different_member_adds_needs_identity_check` (requester linked to Sujing Luo editing Joey Lim → `needs-identity-check` requested and applied).
- **B3 (`tests/test_plugin.py`):** Added `test_add_paper_duplicate_title_refused_by_validator_before_push` (`GPT4O IS WEIRD!` refused with `Content schema validation failed`, zero write POSTs).
- **B4 (`tests/test_photos.py`):** Pinned literal `10 * 1024 * 1024` (removed `MAX_PHOTO_BYTES` import) for header, stream, and `reencode_photo` size checks.
- **B5 (`github_app.py`, `tests/test_plugin.py`):** Asserted `labels_applied`, `- **Kind:** \`update_profile\``, and exact Before/After table row. Per PM decision, if applying labels fails or any requested label is missing, `create_content_pr` closes the PR (`PATCH /pulls/<n>` `state=closed`), deletes its `bot/*` ref (guarded by `validate_bot_branch`), and raises `GitHubAppError` so `handle_propose_site_change` returns `ok: false` without recording rate-limit usage. Tested via `test_label_apply_403_closes_pr_deletes_branch_and_returns_error`.
- **B6 (`tests/test_rate_limit.py`, `tests/test_plugin.py`):** Pinned literals `5`, `24 * 60 * 60`, `20` (no imported constants); verified still blocked at 23 h; added tool-level tests for 6th-call refusal (0 new GitHub calls) and 20 open `bot/*` PRs refusal (0 write POSTs).
- **B7 (`tests/test_plugin.py`):** Added tests for `default_secrets_dir()` (`~/.hermes/profiles/econllm/secrets`), fresh `POST /access_tokens` per `mint_installation_token()` call, and invalid PEM error containing no PEM bytes/markers.
- **Non-blocking safety fixes:**
  - `identity.py`: when `HERMES_SESSION_ACTOR_ID` is set and `HERMES_SESSION_ACTOR_NAME` is empty, use `"unknown Discord user"` (never `HERMES_SESSION_USER_NAME`). Tested in `tests/test_identity.py`.
  - `github_app.py`: if `POST /pulls` fails after ref creation, delete the newly created `bot/*` ref via private `_delete_bot_ref` (keeping public API free of merge/delete/update-ref methods). Tested in `tests/test_plugin.py`.
- **Hygiene (PM note):** added `scripts/__pycache__/` to `.gitignore`.

### Verification commands & exit codes

| Command | Exit | Result |
|---|---|---|
| `env -u PYTHONPATH uv run --group dev pytest -q -p no:cacheprovider` (`bot/discord-pr-tool/`) | `0` | `86 passed in 1.29s` |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` (repo root) | `0` | `Content validation passed (7 files checked ...).` |
| `npm run build` (repo root) | `0` | `✓ built in 1.59s` |
| `mutate.py R4c R5a R6b R7a R8d R8e R8f R9a R9b R9c R9d R9e R9f R10c R10d R10f` | `0` | `16/16 KILLED` |

### Mutation results

| Mutant | Rule | Status | Failing test(s) |
|---|---|---|---|
| `R4c` | 4 | **KILLED** | `test_update_profile_linked_to_different_member_adds_needs_identity_check` |
| `R5a` | 5 | **KILLED** | `test_add_paper_duplicate_title_refused_by_validator_before_push` |
| `R6b` (10→100 MB) | 6 | **KILLED** | `test_download_photo_enforces_10mb_cap_via_header_and_stream` |
| `R6b2` (10→11 MB)* | 6 | **KILLED** | `1 failed, 85 passed` |
| `R7a` | 7 | **KILLED** | `test_update_profile_unlinked...`, `test_adversarial_markdown...`, `test_escape_markdown...` |
| `R7b_at` / `R7b_hash` / `R7b_single`* | 7 | **KILLED** | `3 failed` / `2 failed` / `2 failed` |
| `R8d` | 8 | **KILLED** | `test_update_profile_unlinked_adds_needs_identity_check_and_photo` |
| `R8e` | 8 | **KILLED** | `test_update_profile_unlinked_adds_needs_identity_check_and_photo` |
| `R8f` | 8 | **KILLED** | `test_update_profile_unlinked...`, `..._linked...`, `..._different_member...`, `test_label_apply_403...` |
| `R9a` (5→50) | 9 | **KILLED** | `test_tool_enforces_5_prs_per_24h_per_requester`, `test_per_requester_limit_5_per_24h_and_hashed_keys` |
| `R9a2` (5→6)* | 9 | **KILLED** | `2 failed, 84 passed` |
| `R9b` (20→200) | 9 | **KILLED** | `test_tool_enforces_20_open_bot_prs_before_writes`, `test_open_bot_pr_limit_20` |
| `R9c` | 9 | **KILLED** | `test_tool_enforces_5_prs_per_24h_per_requester` |
| `R9d` | 9 | **KILLED** | `test_tool_enforces_20_open_bot_prs_before_writes` |
| `R9e` | 9 | **KILLED** | `test_tool_enforces_5_prs_per_24h_per_requester` |
| `R9f` (24h→1h) | 9 | **KILLED** | `test_per_requester_limit_5_per_24h_and_hashed_keys` |
| `R10c` | 10 | **KILLED** | `test_default_secrets_dir_points_to_econllm_profile` |
| `R10d` | 10 | **KILLED** | `test_mint_installation_token_mints_fresh_token_per_call` |
| `R10f` | 10 | **KILLED** | `test_mint_app_jwt_error_does_not_leak_pem_bytes` |
| `B5_close` / `B5_del`* | 8 | **KILLED** | `1 failed` / `1 failed` |
| `NB_actor` / `NB_orphan`* | 3 / 8 | **KILLED** | `1 failed` / `1 failed` |

\* Extra inline mutants run via the same isolated copy-and-pytest harness because `R6b2`/`R9a2` are not in the verifier's `mutate.py` array and `R7b` in `mutate.py` matches the replaced `"@": "&#64;"` string.

### Live B1 check (PR #8)

- Base branch: `feat/discord-pr-tool`; title prefix: `[test] `; kind: `add_paper`.
- Inputs: `@Bonorinoa @everyone #1 org/repo#1` in `title`, `description`, and `venue`.
- PR: `#8` (`https://github.com/EconLLM-Lab/econllm/pull/8`), head `bot/add-paper-b1-live-escaping-check-bonorinoa-229bf268`, commit `66aba0f77762cae03f5d754676f065bb349749bc`, labels applied `["from-discord"]`.
- `gh api repos/EconLLM-Lab/econllm/issues/8 -H 'Accept: application/vnd.github.html+json' --jq .body_html`:
  - `user-mention` present: `False`
  - `issue-link` present: `False`
  - `re.search(r"[@#]\w", html.unescape(body_html))`: `False`
- `gh api repos/EconLLM-Lab/econllm/issues/1/timeline --jq '[.[] | select(.event=="cross-referenced")] | length'`: `1` before → `1` after (0 new cross-references).
- `gh api 'notifications?all=true&participating=true' --jq '[.[] | select(.subject.url | endswith("/pulls/8"))] | length'`: `0`.
- Commit message (`repr`): `'[test] chore(content): add blog B1 Live Escaping Check @\u200bBonorinoa @\u200beveryone #\u200b1 org/repo#\u200b1\n'`.
- Closed unmerged via `gh pr close 8 --delete-branch` (`state: CLOSED`, `mergedAt: null`); `git ls-remote origin 'refs/heads/bot/*'` empty (0 lines).

### `main` unchanged

`git ls-remote origin main`:
- Before: `5b5728a629801843d19f88469093a4142a1b8006	refs/heads/main`
- After:  `5b5728a629801843d19f88469093a4142a1b8006	refs/heads/main`

### Round 2 fence check

- No merge, no push to `main`, no settings/ruleset/App changes, no edits to `~/.hermes/profiles/econllm/`, no gateway restart, no edits to `REVIEW.md` or existing `src/content/*.json` rows, no secrets or tokens printed.

---

## Round 3 — Verifier BLOCK R2-1, R2-2 and non-blocking notes (`t_4e3747b6`)

Date: 2026-12-20
Branch: `feat/discord-pr-tool` (base commit: `e69617c`)
Review addressed: `bot/discord-pr-tool/REVIEW.md` §Round 2 (not edited)
New modules / dependencies: none
Net line delta (code + tests, excluding this report): `+205 / -16` (production code: `security.py` `+24 / -3`, `github_app.py` `+3 / -2`; tests: `tests/test_plugin.py` `+143 / -6`, `tests/test_security.py` `+35 / -5`).

### Summary of fixes

- **R2-1 (`security.py`, `tests/test_security.py`, `tests/test_plugin.py`):** Added `_neutralize_gh_and_github_urls` (called from both `neutralize_mentions_and_refs` and `escape_markdown`, so stored JSON stays raw):
  - Breaks `GH-<n>` case-insensitively with `(?<![a-z0-9])(gh)(?=-\d)` → `\1\u200b` (avoids mangling words like `high-5`).
  - Breaks GitHub issue/PR/discussion URLs (any owner/repo, optional `http(s)://`, optional `www.`, case-insensitive) across `scheme`, `github.com`, and `issues|pull|discussions` (`https:\u200b//github\u200b.com/<owner>/<repo>/issues\u200b/<n>`), verified via `gh api markdown` (mode=`gfm`, context=`EconLLM-Lab/econllm`) because breaking `github.com` alone leaves scheme-less URLs linked as `issue-link` by GitHub.
  - Extended test regex `UNSAFE_REF_RE` to `(?:[@#]\w|(?<![a-z0-9])GH-\d|github\.com/[^/\s]+/[^/\s]+/(?:issues|pull|discussions)/\d)` (`re.IGNORECASE`), applied to `html.unescape(body)`, title, and commit message. Added raw-JSON assertion confirming no `\u200b` in stored content blobs.
- **R2-2 (`github_app.py`, `tests/test_plugin.py`):** Widened label-rollback `except GitHubAppError` to `except Exception` (keeping `from None`); non-`GitHubAppError` failures report `type(exc).__name__` only (never arbitrary exception text). Added `test_label_apply_timeout_closes_pr_deletes_branch_and_returns_type_name` (transport raises `TimeoutError("read timed out secret-detail")` on `POST .../labels` → `ok: false`, `TimeoutError` in error, `secret-detail` absent, PR closed, `bot/*` branch deleted, rate-limit ledger untouched).
- **Non-blocking notes completed (`tests/test_plugin.py`):**
  - `test_label_apply_200_missing_from_discord_closes_pr_and_deletes_branch` (200 response returning only `needs-identity-check` → closes PR, deletes branch, returns `ok: false`; kills `N8_missing`).
  - `test_adversarial_escaping_in_workshop_title_commit_and_body` (parametrized across `@Bonorinoa #5 GH-5 gh-5`, `issues/5`, `pull/5`, `discussions/5`; asserts `UNSAFE_REF_RE` is `None` on body/title/commit message and raw title stored without `\u200b`; kills `N7_workshop_title_raw` and `N7_workshop_commit_raw`).

### Verification commands & exit codes

| Command | Exit | Result |
|---|---|---|
| `env -u PYTHONPATH uv run --group dev pytest -q -p no:cacheprovider` (`bot/discord-pr-tool/`) | `0` | `92 passed in 1.39s` |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` (repo root) | `0` | `Content validation passed (7 files checked in /Users/bonorinoa/Code/.worktrees/econllm-discord-pr-tool/src/content).` |
| `npm run build` (repo root) | `0` | `✓ built in 1.51s` |
| `gh api markdown` probe (16 vectors × body/title, `mode=gfm`) | `0` | `body: bad=[]`, `title: bad=[]` (no `user-mention`, `team-mention`, `issue-link`, or `<a `) |
| `mutate2.py` (verifier tarball `~/.hermes/profiles/verifier/reviews/t_b5b354c9/t_b5b354c9_scripts.tgz`, 73 runs) | `0` | `65 KILLED`, `7 SURVIVED`, `1 BADPATCH(count=0)` (`N8_swallow` only, due to `{exc}` → `{detail}`) |
| Inline R3 mutants (`N8_swallow_r3`, `R2_1_gh_off`, `R2_1_url_off`, `R2_1_body_off`, `R2_1_title_off`, `R2_2_narrow_except`, `R2_2_leak_detail`) | `0` | `7/7 KILLED` |

### Mutation results delta vs Round 2

- **Newly KILLED in `mutate2.py`:** `N8_missing`, `N7_workshop_title_raw`, `N7_workshop_commit_raw`.
- **Previously KILLED mutants:** every one remains **KILLED** (`N8_swallow` returned `BADPATCH(count=0)` because `{exc}` changed to `{detail}` in `github_app.py:489`; re-targeted `N8_swallow_r3` is **KILLED**, `3 failed, 89 passed`).
- **Unchanged survivors in `mutate2.py` (7):** `R1c`, `R6e`, `R10e` (equivalent at rule level), `N7_profile_title_raw` (member name from repo content), `N2_delref_guard` (equivalent), `N3_name_user_first` (no-ACTOR branch), `CTRL` (no-op control).
- **New R2-1 / R2-2 mutants (all KILLED):**
  - `R2_1_gh_off` (`4 failed, 88 passed`)
  - `R2_1_url_off` (`6 failed, 86 passed`)
  - `R2_1_body_off` (`7 failed, 85 passed`)
  - `R2_1_title_off` (`6 failed, 86 passed`)
  - `R2_2_narrow_except` (`1 failed, 91 passed`)
  - `R2_2_leak_detail` (`1 failed, 91 passed`)

### Live R2-1 check (PR #10)

- Base branch: `feat/discord-pr-tool`; title prefix: `[test] `; kind: `add_paper`.
- Inputs: `title` = `R3 GH-5 https://github.com/EconLLM-Lab/econllm/issues/5 https://github.com/EconLLM-Lab/econllm/pull/5`; `description` also includes `gh-5` and `https://github.com/EconLLM-Lab/econllm/discussions/5`; `venue` includes `GH-5`, `issues/5`, and `pull/5`.
- PR: `#10` (`https://github.com/EconLLM-Lab/econllm/pull/10`), head `bot/add-paper-r3-gh-5-https-github-com-econllm-84e28839`, commit `4d059d1bd8e6adb98f1efc047f46ec19228e124a`, author `app/econllm-lab-site-bot`, labels applied `["from-discord"]`.
- `gh api repos/EconLLM-Lab/econllm/issues/10 -H 'Accept: application/vnd.github.full+json'` + GraphQL `pullRequest(number:10) { titleHTML bodyHTML }`:
  - `body_html` / `bodyHTML`: `issue-link` `False`, `user-mention` `False`, `team-mention` `False`; only `<a href="...">` is the Discord message link (`https://discord.com/channels/333333333333333333/111111111111111111/555555555555555555`).
  - `titleHTML`: `'[test] chore(content): add blog R3 GH\u200b-5 https:\u200b//github\u200b.com/EconLLM-Lab/econllm/issues\u200b/5 http'` (`issue-link` `False`, `user-mention` `False`, `team-mention` `False`).
  - `UNSAFE_REF_RE.findall(html.unescape(body_html))`: `[]`.
  - Note: `pull/5` in `title` is truncated by the existing `sanitize_single_line(title, max_len=60)` cap; it is present and neutralized in `body_html` and covered untruncated in `test_adversarial_escaping_in_workshop_title_commit_and_body` and the `gh api markdown` probe.
- Commit message (`repr`): `'[test] chore(content): add blog R3 GH\u200b-5 https:\u200b//github\u200b.com/EconLLM-Lab/econllm/issues\u200b/5 http'`.
- Stored JSON (`gh api repos/EconLLM-Lab/econllm/compare/e69617c...4d059d1bd8e6adb98f1efc047f46ec19228e124a`): `\u200b` present `False`; raw `GH-5`, `https://github.com/EconLLM-Lab/econllm/issues/5`, and `https://github.com/EconLLM-Lab/econllm/pull/5` all present `True`.
- `issues/5/timeline` `cross-referenced`/`referenced` count: `0` before → `0` after.
- `notifications?all=true&participating=true` (`reason=mention`): `1` before → `1` after (`0` for `/pulls/10`).
- Closed unmerged via `gh pr close 10 --delete-branch` (`state: CLOSED`, `mergedAt: null`); `git ls-remote origin 'refs/heads/bot/*'` empty (0 lines).

### `main` unchanged

`git ls-remote origin main`:
- Before: `5b5728a629801843d19f88469093a4142a1b8006	refs/heads/main`
- After:  `5b5728a629801843d19f88469093a4142a1b8006	refs/heads/main`

### Round 3 fence check

- No merge, no push to `main`, no settings/ruleset/App/profile/gateway changes, no edits to `REVIEW.md` or existing `src/content/*.json` rows, no new modules or dependencies, no secrets or tokens printed.
