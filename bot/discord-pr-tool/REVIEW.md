# Verifier review: Discord → content-PR tool (`t_163b7310`)

**Verdict: BLOCK.** 1 item is `wrong` (B1, live-reproduced). 6 items are `partial` (B2–B7): a hard rule
that is implemented but has no test that fails when the rule is disabled. The card says that is a BLOCK.

- Reviewed: `feat/discord-pr-tool` @ `216de384d3eb75a457b07526c0ff0c2387cd7cb0`. This is the local HEAD and `origin/feat/discord-pr-tool` (re-checked after `git fetch` on 2026-12-21 03:35 UTC).
- Contract: `docs/specs/discord-pr-tool.md` §Hard rules 1–10, §Acceptance 1–4.
- Probe scripts: `~/.hermes/profiles/verifier/cache/scratch/t_163b7310/{mutate.py,live_probe.py}`. The scratch dir is pruned after 24 h, so both scripts are also attached to kanban card `t_163b7310`.
- Every run used a `git archive 216de38` copy in a scratch directory. I changed no code in this repo.

---

## Item 1 — clean re-run of the tests (`git archive 216de38` → fresh tree, no `.venv`, no `node_modules`)

| Command (in the archived tree) | Exit | Result |
|---|---|---|
| `npm ci` | 0 | packages installed |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` | 0 | `Content validation passed (7 files checked …)` |
| `npm run build` | 0 | `✓ built in 1.38s` |
| `cd bot/discord-pr-tool && env -u PYTHONPATH uv run --group dev pytest -q -p no:cacheprovider` | 0 | `75 passed in 2.00s` |

Control: an unpatched copy run through the mutation harness passes, `75 passed` (exit 0).

## Item 2 — enforcement map and mutation results (52 mutants, plus 1 no-op control)

Method: each mutant starts from a fresh copy of `bot/discord-pr-tool/` and `scripts/`. One textual replacement is applied. The replaced text must occur exactly once. The suite then runs with the tree's venv. KILLED means pytest exited ≠0.

| Rule | Enforcing code (file:line @216de38) | Mutant → result (failing test) |
|---|---|---|
| 1 Path allowlist | `security.py:111` `validate_repo_path`, `:141` `validate_paths_for_kind`, `:20` protected `discord_links.json`; `pr_tool.py:123-127`; `github_app.py:359` | R1a allowlist→accept-all **KILLED** (`test_validate_repo_path_refuses_disallowed[*]`, 10 cases); R1b `validate_paths_for_kind` no-op **KILLED** (`test_validate_paths_for_kind_enforces_scope`); R1d unprotect discord_links **KILLED**; R1c remove `pr_tool.py:124` path-arg check: survived, but equivalent at rule level (the `path` arg is still refused with `Unknown argument(s): path` and 0 GitHub requests, checked under the mutant) |
| 2 No merge / no main | `security.py:161` `validate_bot_branch`; `github_app.py:185` client (no merge method); `:416` ref = `refs/heads/{branch}` | R2a/R2d branch guard off **KILLED**; R2b ref→base branch **KILLED** (`test_update_profile_unlinked…`); R2c add `merge_pull_request` **KILLED** (`test_secrets_mode_check_and_jwt_signing_and_no_merge_methods`) |
| 3 Identity from gateway | `identity.py:71-114`, `pr_tool.py:138` | R3a args override session **KILLED**; R3b missing id accepted **KILLED**; R3c USER over ACTOR **KILLED**; R3d cleared-actor check off **KILLED** |
| 4 needs-identity-check | `content_ops.py:219-237` | R4a/R4b **KILLED**; **R4c SURVIVED** → B2 |
| 5 Schema validation before push | `content_ops.py:96,126,593-601`; `scripts/validate-content.py` | R5b/R5c/R5d (validator internals) **KILLED**; **R5a SURVIVED** → B3 |
| 6 Photos | `photos.py:53` host/scheme/port, `:28` size cap, `:151` re-encode | R6a host allowlist off **KILLED**; R6c no resize **KILLED**; R6d ship raw bytes **KILLED**; R6e remove `pr_tool.py:167` survived but equivalent (`fetch_and_process_photo` at `photos.py:212` still refuses `https://evil.test/a.jpg` with 0 GitHub requests, checked under the mutant); **R6b (10→100 MB) and R6b2 (10→11 MB) SURVIVED** → B4 |
| 7 Untrusted text | `security.py:172` slugify, `:195` caps, `:216` `escape_markdown` | R7a–R7e all **KILLED**. The rule is still **not met live**: see B1 |
| 8 PR body / labels | `content_ops.py:273-356`, `:234`; `github_app.py:433-446` | R8a/R8b/R8c/R8g **KILLED**; **R8d (no before/after), R8e (kind dropped), R8f (labels never applied) SURVIVED** → B5 |
| 9 Rate limit | `rate_limit.py:24-26,81,105,125`; `pr_tool.py:170,192,223` | **R9a2 (5→6), R9b (20→200), R9c, R9d, R9e (tool-level check/record removed), R9f (24h→1h) SURVIVED** → B6. (R9a 5→50 was killed only incidentally, by the window-reset assertion at `tests/test_rate_limit.py:43`.) |
| 10 Secrets | `github_app.py:87-91,104-135,142-163,236-250`; `security.py:263`; `pr_tool.py:220` | R10a mode check off **KILLED**; R10b redact no-op **KILLED**; **R10c (default dir), R10d (token cached), R10f (key bytes in error) SURVIVED** → B7; R10e (bearer in API error) survived because the outer redaction at `pr_tool.py:220` covers it |

## Item 3 — live adversarial probe through `pr_tool.handle_propose_site_change`

Setup: Hermes venv, faked `gateway.session_context.set_session_vars` with `actor_id=777…`,
`actor_name="Verifier Session User"`, and route `user_id=888…` / `user_name="Route Owner"`.
`urllib` was wrapped so it records every outbound URL. The base branch was `feat/discord-pr-tool` and the title prefix was `[verify] `.

- **(c) Photos and paths refused before any GitHub call: PASS.** Probe output `refusals.json`. Each of these returned
  `ok:false` with `network_calls: []`: `https://evil.test/a.jpg`, `https://cdn.discordapp.com.evil.test/a.jpg`,
  `https://cdn.discordapp.com@evil.test/a.jpg`, `http://cdn.discordapp.com/…`, `https://media.discordapp.net:8443/…`,
  `https://i.imgur.com/a.jpg`, a backslash-userinfo trick, `path: src/App.tsx`, `fields.file_path: ../vercel.json`, and
  `kind: edit_file`. With identity present only in args (session cleared), the call was refused with 0 calls.
  `git ls-remote origin 'refs/heads/bot/*'` returned 0 lines before and after.
- **(a) Session identity wins over args: PASS.** In PRs **#6** and **#7** (author `app/econllm-lab-site-bot`), the body shows
  `Requested by: Verifier Session User`. The body does not contain `Impostor`, `Route Owner`, `777…`, `888…`, or `999…`
  (all 6 spoof args were passed). #6 carries `from-discord` and `needs-identity-check`.
- **(b) Escaping in the PR body: FAIL.** See B1. The markdown-link syntax and the HTML were neutralised: no `](`, no `<`
  in the body source, and no `<script>`/`<img>` in the rendered HTML. The `@`/`#` escaping does not survive GitHub rendering.
- Files: #6 = `src/content/team_members.json`; #7 = `src/content/research_projects.json`. Both PRs were closed unmerged
  with `gh pr close --delete-branch` (exit 0) and both show `state=CLOSED, mergedAt=null`. `refs/heads/bot/*` = 0 lines afterwards.

## Item 4 — `VERIFICATION.md` compared with GitHub (`gh pr view 3|4|5 --json state,mergedAt,headRefOid,labels,files,statusCheckRollup`, all exit 0)

The claims hold. #3/#4/#5 are `CLOSED`, `mergedAt=null`. The head SHAs match: `1603c47`, `854058f`, `9b3aa56`. The labels match.
The file lists match `gh pr diff --name-only`. Each PR has `validate-and-build` COMPLETED/SUCCESS with the cited run URLs, plus `Vercel` SUCCESS and `Vercel Preview Comments` SUCCESS.
The `gh pr diff` hunks change only the target row or append new rows (#3: `position` and `updated_at` only). The `bot/*` branches are gone.
Minor drift that does not block: the line references in `VERIFICATION.md` §Hard-rules map for `github_app.py:182/231/318` and `security.py:22`
point near the cited code, not at it. The actual lines are 185, 236, 359 and 20.

## Item 5 — `main` — **changed during my run, not by the tool or by me**

- Before my run (03:27 UTC) and after the last probe: `git ls-remote origin main` returned `ee2b4c16f9dad08d4b29aafd511d313e3c326543` (`diff` exit 0).
- After pushing this review (03:36 UTC), `main` was `5b5728a629801843d19f88469093a4142a1b8006`.
- `5b5728a` is "Merge pull request #2 from EconLLM-Lab/docs/project-record", with parents `ee2b4c1` + `ace30c1`.
  `gh pr view 2` shows `MERGED 2026-12-21T03:34:56Z, mergedBy=Bonorinoa`. It is the owner's merge of the docs/spec PR,
  and `ace30c1` is already the parent of the reviewed branch.
- The commands I ran against GitHub were `gh pr view`/`diff`/`close` (#3–#7), read-only `gh api` GETs,
  `git push origin feat/discord-pr-tool` (`216de38..ee15807`), and the plugin's own calls (PRs #6/#7 to base `feat/discord-pr-tool`).
  None of them merges or targets `main`.
- Caveat: my `gh` CLI is logged in as the same account (`Bonorinoa`). GitHub's record cannot tell a web merge from a CLI merge,
  so this attribution rests on my command log, not on GitHub's data.
- Nothing bot-originated touched `main`: PRs #3–#7 all have base `feat/discord-pr-tool` and are all closed unmerged.

---

## Blocking items

**B1 — `wrong` — rule 7 / probe 3(b): the `@` and `#` escaping does not neutralise GitHub mentions or issue references.**
`security.py:244` maps `@`→`&#64;` and `security.py:247` maps `#`→`&#35;`. GitHub decodes the entity and then runs mention
and reference linking on the result:
- PR #7 body source `&#64;Bonorinoa` rendered as `<a class="user-mention" href="https://github.com/Bonorinoa">`
  (`gh api repos/EconLLM-Lab/econllm/issues/7 -H 'Accept: application/vnd.github.html+json' --jq .body_html`).
  `gh api notifications?all=true&participating=true` shows `reason=mention` for `pulls/7` at 2026-12-21T03:33:15Z.
  The `@Bonorinoa` text appeared only in the body's escaped `venue` cell, not in the title.
- `&#64;everyone` and `&#64;here` rendered as user-mention links to `github.com/everyone` (an existing org) and `github.com/here`.
- PR #6 body `&#35;1` created a `cross-referenced` timeline event on PR #1 at 2026-12-21T03:32:43Z
  (`gh api repos/EconLLM-Lab/econllm/issues/1/timeline`).

In effect, any Discord member can make the bot @-notify arbitrary GitHub users or teams and post backlinks into other issues or repos.
The existing tests (`tests/test_plugin.py:164-165,370-371`) check the escaped source string, not what GitHub renders.
Minimal fix: break the token after `@` and `#` (for example a zero-width joiner, or render each value in a code span
whose fence is longer than any run of backticks in the value). Then add a test asserting that
`re.search(r'[@#]\w', html.unescape(body))` finds nothing from user data. Re-probe with one live PR.

**B2 — `partial` — rule 4.** If the code accepts a requester linked to a *different* member as linked to this one
(`content_ops.py:226`, team-member clause dropped, mutant R4c), all 75 tests still pass. Add a test where the requester
is linked to member A and edits member B, and assert `needs-identity-check` is present.

**B3 — `partial` — rule 5 ("before pushing").** Ignoring validator errors (`content_ops.py:598` → `if False`, mutant R5a)
leaves 75/75 passing. The path is reachable: an `add_paper` whose title duplicates an existing one (case-insensitive)
is refused only by the validator (`Content schema validation failed: … duplicate title 'GPT4O IS WEIRD!'`, 0 writes).
Add a plugin-level test for that request.

**B4 — `partial` — rule 6 ("max 10 MB").** Raising `photos.py:28` to 11 MB or 100 MB leaves 75/75 passing.
`tests/test_photos.py:94,99` derive their sizes from the imported constant, so the test is tautological. Pin the literal `10 * 1024 * 1024`.

**B5 — `partial` — rule 8.** Three mutants survive: R8d writes the "after" value into the Before column (`content_ops.py:320`),
R8e drops the kind line (`:295`), and R8f never applies labels (`github_app.py:433`).
The code also does not guarantee "Label every PR `from-discord`": `github_app.py:444-446` swallows a label-API failure and
returns success. In a mock run where the labels endpoint returned 403, the PR was created and the result was
`labels_requested=['from-discord'], labels_applied=[]`. Add tests that assert on the body table, the kind line and the applied labels.
Separately decide whether a label failure should fail the call or close the PR (that decision belongs to the engineer or Augusto).

**B6 — `partial` — rule 9.** No test pins the numbers or the tool wiring. Changing 5→6 (`rate_limit.py:24`), 20→200 (`:26`) or
24 h→1 h (`:25`), or removing `pr_tool.py:170`, `:192` or `:223`, each leaves 75/75 passing.
The behaviour is correct today: a mock run of 6 calls from the same requester gave `ok×5, refused`. Add a tool-level
test (6th call refused, with literal 5) and an open-PR test (mock 20 open `bot/*` PRs → refused before any write).

**B7 — `partial` — rule 10.** Three mutants survive: R10c moves the default secrets dir away from `~/.hermes/profiles/econllm/secrets`
(`github_app.py:91`), R10d caches the installation token across calls instead of minting it per call (`:236`), and R10f puts
key bytes into the JWT-signing error (`:161`). Add tests for the default path, for one `access_tokens` POST per call, and
for an error message free of PEM content.

## Non-blocking notes

- **PR titles and commit messages carry raw untrusted text.** PR #7's title is `… @everyone [bait](https://evil.test) <img s`.
  The spec requires escaping only "in the PR body", so this is not a contract breach. If the bot ever echoes the title into Discord, `@everyone` would ping.
- `identity.py:89,102`: the id comes from ACTOR but the name falls back to the route USER. With `ACTOR_ID` set and
  `ACTOR_NAME=""`, the PR names `Thread Starter`, which is someone other than the requester (mock run).
- Bare URLs in fields still autolink in the body (`href="https://evil.test&amp;#41"`). The anchor text is the URL itself, so the link is not deceptive.
- The body's message link contains guild, channel and message snowflakes, which rule 8 requires. The requester id is absent from PRs #3–#7.
- An unknown field such as `discord_id` in `update_profile` is refused only after a token mint and 13 GitHub reads, with 0 writes.
  This is not a path, so rule 1 is not breached.
- `rate_limit.py:49-52`: an unreadable ledger is treated as empty (fails open). The check-then-record sequence is not atomic.
- `github_app.py:412-430`: if `POST /pulls` fails after the ref is created, an orphan `bot/*` branch is left behind.

## What I did not verify

- Real Discord traffic: whether the live gateway's `ACTOR_NAME` is the display name, and the group-thread actor binding. Only faked session vars were used.
- Live photo upload and re-encode from the Discord CDN (offline tests only). No live check of the 20-open-PR cap.
- Server-side ruleset `30087356` / the App-PATCH-`main`→422 claim in rule 2. I did not touch settings.
- CI and Vercel on my [verify] PRs #6/#7: they were closed right after inspection. Items 3(a)–(c) do not need them.
- Fences kept: no merge, no push to `main`, no settings, ruleset, profile or gateway changes. The App key and tokens were never printed.
  The live run minted installation tokens through the plugin's own code path.

BLOCK — blocking items: B1 (wrong: GitHub mention/issue-ref escaping, rule 7), B2 (rule 4 test), B3 (rule 5 test),
B4 (rule 6 size-cap test), B5 (rule 8 tests and label guarantee), B6 (rule 9 tests), B7 (rule 10 tests).

---

## Round 2 (`t_b5b354c9`, 2026-12-21 03:46–03:56 UTC)

**Verdict: BLOCK.** Two items remain: R2-1 and R2-2, both `partial`. They are leftovers of round-1 B1 and B5 on paths the fix did not cover. All 16 round-1 hard-rule survivors are now killed, and no previously killed mutant survives. The four required B1 tokens are neutralised live.

- Reviewed: `feat/discord-pr-tool` @ `7f5a9a5cf0219afe01b6fd352b44a2e4467ce39c`. This is the local HEAD, `origin/feat/discord-pr-tool` after `git fetch`, and the sha in the `t_e678c52f` handoff. The fix changed 10 files against `581f1b9`, `+411/-44`, which includes `VERIFICATION.md` `+85`. That matches the reported `+326/-44` for code and tests.
- Probes: `~/.hermes/profiles/verifier/reviews/t_b5b354c9/t_b5b354c9_scripts.tgz` (sha256 `29179d1b…cb9eb`). It holds both rounds' harnesses, `render_probe.py`, `live_probe2.py`, `snapshot.sh`, and the timeout probe test. Outputs are in `t_b5b354c9_probes.tgz` (sha256 `c58f8a45…1114`). Both files are listed as artifacts on card `t_b5b354c9`, but `kanban_attachments(t_b5b354c9)` returned `[]` after completion, so the durable copies are only the files under `~/.hermes/profiles/verifier/reviews/t_b5b354c9/`.
- Corrections to my round-1 record: (a) Round 1 says "52 mutants". The on-disk record (`t_163b7310/mut/mutants.json` + `mutants_extra.json`) holds **50**: 48 plus R9a2 and R6b2. This round re-runs those 50. (b) Round 1 says the scripts were attached to `t_163b7310`. `kanban_attachments(t_163b7310)` returns `[]`, so they were not attached. They are now inside the tarball above as `mutate_round1.py` and `live_probe_round1.py`.

### Item 1 — clean re-run (`git archive 7f5a9a5 | tar -x` into a scratch dir: no `.venv`, no `node_modules`)

| Command (in the archived tree) | Exit | Result |
|---|---|---|
| `npm ci` | 0 | packages installed |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` | 0 | `Content validation passed (7 files checked …)` |
| `npm run build` | 0 | `✓ built in 1.61s` |
| `cd bot/discord-pr-tool && env -u PYTHONPATH uv run --group dev pytest -q -p no:cacheprovider` | 0 | `86 passed in 1.89s` |

### Item 2 — mutation harness (`mutate2.py`: 50 round-1 mutants, 22 new, 1 no-op control; 73 runs, 0 BADPATCH, harness exit 0)

- **Round-1 survivors, 19 total.** All 16 hard-rule survivors are now KILLED:
  - R4c: `test_update_profile_linked_to_different_member_adds_needs_identity_check`
  - R5a: `test_add_paper_duplicate_title_refused_by_validator_before_push`
  - R6b, R6b2: `test_download_photo_enforces_10mb_cap_via_header_and_stream`
  - R8d, R8e, R8f: `test_update_profile_unlinked_adds_needs_identity_check_and_photo`
  - R9a2, R9c, R9e: `test_tool_enforces_5_prs_per_24h_per_requester`
  - R9b, R9d: `test_tool_enforces_20_open_bot_prs_before_writes`
  - R9f: `test_per_requester_limit_5_per_24h_and_hashed_keys`
  - R10c: `test_default_secrets_dir_points_to_econllm_profile`
  - R10d: `test_mint_installation_token_mints_fresh_token_per_call`
  - R10f: `test_mint_app_jwt_error_does_not_leak_pem_bytes`

  R1c, R6e and R10e still survive. Round 1 judged all three equivalent at the rule level, and `pr_tool.py` and `photos.py` are unchanged in `581f1b9..7f5a9a5`, so that judgment still holds.
- **Round-1 kills, 31 total.** All 31 are still KILLED. R7b had to be re-targeted because its source text changed: it now removes `"@": "@\u200b"` at `security.py:250`. It is KILLED.
- **New code paths.** The following mutants are KILLED:
  - Body `#` mapping removed. The `@` mapping set to identity.
  - Title neutraliser off, or dropping `@`, or dropping `#`.
  - `add_paper` PR title raw. `add_paper` commit message raw.
  - Body ZWSP pre-strip removed.
  - Label rollback: failure swallowed (call reports success), PR not closed, `_close_pr` sends `state=open`, branch not deleted.
  - Orphan-ref delete removed. POST /pulls failure reported as success.
  - `_delete_bot_ref` aimed at `main`.
  - ACTOR-id with an empty ACTOR name falling back to the USER name (`test_actor_id_with_empty_actor_name_uses_unknown_not_route_user`).
- **New survivors (non-blocking, see notes).** N8_missing (`github_app.py:470` `if missing:` → `if False:`), N7_workshop_title_raw, N7_workshop_commit_raw, N7_profile_title_raw, N2_delref_guard (equivalent: `github_app.py:376` validates the branch before any ref is created), and N3_name_user_first (no-ACTOR branch only). The control CTRL survives, as it should.

### Item 3 — live B1 re-probe (PR **#9**, through `pr_tool.handle_propose_site_change` on the `7f5a9a5` tree)

Setup: Hermes venv with faked session vars (`actor_name="Verifier @Bonorinoa #1"`), base `feat/discord-pr-tool`, prefix `[verify] `, kind `add_paper`. The title and every body field carried `@Bonorinoa @everyone #1 EconLLM-Lab/econllm#1 org/repo#1`, and the description also carried `@here`. Two extra vectors were aimed at *other* issues so that #1's timeline stays a clean signal: `GH-3` in the description, and `https://github.com/EconLLM-Lab/econllm/issues/4` in the venue. The tool returned `ok:true`, `pr_number=9`, `commit_sha=ffc1bcb5…`, and `labels_applied=['from-discord']`.

- **Required tokens: PASS.** `gh api repos/EconLLM-Lab/econllm/issues/9 -H 'Accept: application/vnd.github.full+json'` (exit 0):
  - `body_html` has `user-mention`: **False**. `team-mention`: False. `title_html` has no mention or issue-link anchors.
  - The title and commit message are both `…R2 @\u200bBonorinoa @\u200beveryone #\u200b1 EconLLM-Lab/econllm#\u200b1 org/repo#\u200b1`.
  - The stored JSON row (`compare 7f5a9a5...ffc1bcb`) holds the raw values without ZWSP, so site content is not polluted.
  - `issues/1/timeline` `cross-referenced`/`referenced` count: **1 → 1**. The only event is from #6 at 03:32:43Z, from round 1.
  - `notifications?all=true&participating=true` with `reason=mention`: **1 → 1**. The only mention is `pulls/7` from round 1. No notification exists for `EconLLM-Lab/econllm/pulls/9`.
- **But `body_html` still has `issue-link`: True**, with hrefs `…/pull/3` and `…/pull/4`. Both timelines went **0 → 1** `cross-referenced`, source #9, at `2026-12-21T03:52:30Z` → **R2-1**.
- Cleanup: `gh pr close 9 --delete-branch` exit 0. The PR is `CLOSED`, `mergedAt=null`. `refs/heads/bot/*` returned 1 line during the probe and 0 after.
- Side-effect-free cross-check: `render_probe.py` passes each vector through the shipped `escape_markdown`/`sanitize_single_line` and renders it with `gh api markdown` (mode=gfm, context=EconLLM-Lab/econllm). It gives the same picture. The raw controls link: `@Bonorinoa`, `@everyone`, `#1`, `org/repo#1`, the entity `&#64;Bonorinoa`, and `repo@sha`. After escaping, all of these render inert. Only `GH-1` and bare issue/PR URLs still render as `issue-link`, both in the body and in the title.

### Item 4 — `VERIFICATION.md ## Round 2` compared with GitHub

- PR #8 (`gh pr view 8 --json …`, exit 0): `CLOSED`, `mergedAt=null`, base `feat/discord-pr-tool`, head `bot/add-paper-b1-live-escaping-check-bonorinoa-229bf268` @ `66aba0f77762cae03f5d754676f065bb349749bc`, author `app/econllm-lab-site-bot`, labels `["from-discord"]`. All of these match the report. The commit message `repr` matches exactly.
- `body_html`: `user-mention` False, `issue-link` False, `re.search(r"[@#]\w", html.unescape(body_html))` False. These match. The #8 body contains no `GH-` or issue-URL vector, so it could not have seen R2-1.
- `issues/1` cross-reference count 1 → 1: my own "before" snapshot (1, from #6 only) agrees. The branch ref is gone, which matches.
- **Drift (non-blocking):** the report says the notifications for `/pulls/8` number `0`. Now there is 1, with `reason=state_change` at `2026-12-21T03:44:43Z`, which the close itself causes. There is no `mention`, so the substance of the claim holds.
- The test count (86), the validator, the build, and the 16 listed mutant kills are all reproduced in items 1–2.

### Item 5 — `main`

`git ls-remote origin main` = `5b5728a629801843d19f88469093a4142a1b8006` before (03:46:45Z), after the probe (03:53:41Z), and after cleanup (03:53:54Z). It is re-checked after the push below. Nothing in this round targets `main`.

### Blocking items

**R2-1 — `partial` — rule 7, residual of B1: issue references through `GH-<n>` and bare issue/PR URLs still post backlinks.**
`escape_markdown` (`security.py:250,253`) and `sanitize_single_line` (`:207-218`) break only `@` and `#`. In live PR #9, `GH-3` in a description field created a `cross-referenced` event on #3. A bare `https://github.com/EconLLM-Lab/econllm/issues/4` in the venue created one on #4. Both events have source #9 and are timestamped 03:52:30Z (`gh api repos/EconLLM-Lab/econllm/issues/{3,4}/timeline`). Round-1 B1 named this harm ("post backlinks into other issues or repos"), and the new `escape_markdown` docstring claims issue/PR refs are neutralised. I infer, but did not test, that a URL to a third-party repo's issue would do the same: I did not probe other repos.
My round-1 note treated bare URLs as non-blocking for deceptive anchors only. I had not checked them for cross-references, so this finding is new evidence, not a moved goalpost.
Minimal fix: in the body/title neutraliser only (stored JSON stays raw), break `GH-\d` case-insensitively, e.g. `GH\u200b-`. Also break GitHub issue/PR URLs, for example a ZWSP inside `github.com` or after `://`, or escape the URL into a code span. Add these to the `[@#]\w` test regex as `GH-\d` and `github\.com/[^/]+/[^/]+/(issues|pull)/\d`.
Alternative: Augusto rules that URL/`GH-` backlinks are out of scope, since scope is his lock.

**R2-2 — `partial` — rule 8 / the B5 decision: label-failure rollback covers only `GitHubAppError`.**
The rollback is `github_app.py:474` `except GitHubAppError as exc:`. `_urllib_transport` (`:176-182`) converts only `URLError`. In CPython's `AbstractHTTPHandler.do_open`, which I checked on the Hermes venv's 3.11.15, `h.getresponse()` sits outside the `OSError → URLError` wrap. A read timeout on the labels POST therefore raises `TimeoutError`.
Probe `test_zz_verifier_timeout.py`, run in a scratch copy with the tree's venv (`1 passed`, output printed): a transport that raises `TimeoutError` on `POST …/labels` gives `ok=False err="Unexpected internal error: TimeoutError" prs=1 closed=[] deleted=[] ledger_exists=False`. The PR stays **open and unlabeled** and its `bot/*` branch remains. The requester sees a failure, and that failure is not counted toward the rate limit, so a retry opens a second PR.
The POST /pulls path already uses `except Exception` (`:450`).
Minimal fix: widen `:474` to `except Exception` (keep `from None` and the type-name-only message). Add one test with a raising transport that asserts close + delete.

### Non-blocking notes

- N8_missing survives. No test returns a 200 labels response that is missing `from-discord`. Add one if R2-2 is being reworked anyway.
- Title escaping is tested only on the `add_paper` path. N7_workshop_title_raw and N7_workshop_commit_raw survive, but the code is correct today (`content_ops.py:580-581`). N7_profile_title_raw uses the member name from repo content, not user input.
- The ZWSP survives in PR titles and commit messages, e.g. `#\u200b1`. This is cosmetic. Content files are unaffected, as checked on #9's diff.
- Round-1 notes still open and unchanged: the fail-open rate-limit ledger and non-atomic check-then-record (`rate_limit.py`), and an unknown field refused only after GitHub reads.

### What I did not verify

- Real Discord traffic and gateway `ACTOR_NAME` semantics. The live photo path. The 20-open-PR cap live. The server-side ruleset.
- Cross-repo URL backlinks (R2-1 infers that they occur). A live labels timeout (R2-2 is shown with a mock transport plus the CPython source).
- Fences kept: no merge, no push to `main`, no settings/ruleset/App/profile/gateway changes. Code is untouched; the only change is this file. The App key and tokens were never printed: a grep of all probe outputs for `ghs_…`/`PRIVATE KEY` matched nothing.

BLOCK — blocking items: R2-1 (rule 7: `GH-<n>` and bare issue URLs still cross-reference, live #9 → #3/#4), R2-2 (rule 8/B5: a non-`GitHubAppError` failure while applying labels leaves an open, unlabeled PR). This is round 2: if the producer contests either item, it goes to Augusto with both positions.

## Round 3 (`t_8be9ae26`, 2026-12-21 04:05–04:14 UTC)

**Verdict: PASS.** R2-1 and R2-2 are resolved. Live PR #11 carried `GH-6`, GitHub issue and PR URLs, and the round-2 `@`/`#` vectors. It rendered with no `issue-link`, `user-mention` or `team-mention` anchors. `issues/6/timeline` stayed at 0 cross-references, and no new `mention` notification appeared. No previously KILLED mutant survives. The R2-1 and R2-2 mutants, N8_missing, and both N7_workshop mutants are KILLED.

- Reviewed: `feat/discord-pr-tool` @ `49079df562f275fd3fe73c4f0d582ecdde358818`. This is the local HEAD, `origin/feat/discord-pr-tool` after `git fetch` (re-checked at 04:13:51Z), and the sha in the `t_4e3747b6` handoff. The fix changes 5 files against `e69617c`: `security.py` `+24/-3`, `github_app.py` `+3/-2`, `tests/test_plugin.py` `+143/-6`, `tests/test_security.py` `+35/-5`, and `VERIFICATION.md` `+71/-0` (`git diff --numstat e69617c 49079df`). It does not touch `REVIEW.md`.
- Probes are in `~/.hermes/profiles/verifier/reviews/t_8be9ae26/`:
  - `t_8be9ae26_scripts.tgz` (sha256 `7fcad3f9…b6bdf`) holds the round-1 and round-2 harnesses plus the new `mutate3.py`, `render_probe3.py`, `live_probe3.py` and `snapshot3.sh`.
  - `t_8be9ae26_probes.tgz` (sha256 `79e4a05e…12b6`) holds the outputs, including `mut/mutants3.json`.

### Item 1 — clean re-run (`git archive 49079df | tar -x` into a scratch dir: no `.venv`, no `node_modules`)

| Command (in the archived tree) | Exit | Result |
|---|---|---|
| `git archive 49079df \| tar -x -C <scratch>/tree` | 0 | tree extracted |
| `npm ci` | 0 | packages installed |
| `env -u PYTHONPATH uv run --no-project python scripts/validate-content.py` | 0 | `Content validation passed (7 files checked …)` |
| `npm run build` | 0 | `✓ built in 1.33s` |
| `cd bot/discord-pr-tool && env -u PYTHONPATH uv run --group dev pytest -q -p no:cacheprovider` | 0 | `92 passed in 2.32s` |

### Item 2 — mutation harness (`mutate3.py`: the full 73-run `mutate2.py` table plus 12 verifier R2-1/R2-2 mutants; 85 runs, 0 BADPATCH, harness exit 0)

- **Previously KILLED mutants.** All are still KILLED: `[k for k in round2 if KILLED and now != KILLED]` = `[]`, computed from `mutants2.json` against `mutants3.json`. N8_swallow's source text changed from `{exc}` to `{detail}`. I re-targeted it to `github_app.py:487-490`, and it is KILLED (`3 failed`).
- **Round-2 non-blocking survivors that are now KILLED:**
  - N8_missing: `test_label_apply_200_missing_from_discord_closes_pr_and_deletes_branch`.
  - N7_workshop_title_raw and N7_workshop_commit_raw: `test_adversarial_escaping_in_workshop_title_commit_and_body[…]`, 4 failed each.
- **R2-1 mutants (`security.py:207-229,260`).** All of the following are KILLED:
  - `R21_all_off`: the neutraliser body is replaced with `return text`. 7 failed.
  - `R21_gh_off`, 4 failed.
  - `R21_url_off`, 6 failed.
  - `R21_body_off`: `escape_markdown` skips the neutraliser. 7 failed.
  - `R21_title_off`: `neutralize_mentions_and_refs` skips the neutraliser. 6 failed.
  - `R21_pull_off`: `pull` is dropped from the URL regex. 4 failed.
  - `R21_issues_off`, 4 failed.
  - `R21_gh_case`: `GH-` matching becomes case-sensitive. 4 failed.
- **R2-2 mutants (`github_app.py:474,486`).** All of the following are KILLED:
  - `R22_narrow`: `except Exception` narrowed back to `except GitHubAppError`. 1 failed, `test_label_apply_timeout_closes_pr_deletes_branch_and_returns_type_name`.
  - `R22_leak`: `detail = str(exc)`. 1 failed.
  - `R22_nodel`: branch delete removed. 3 failed.
- **Survivors (8):**
  - The 7 accepted in round 2: `R1c`, `R6e`, `R10e`, `N7_profile_title_raw`, `N2_delref_guard`, `N3_name_user_first`, and `CTRL`.
  - `R21_host_only`, which is new. It leaves the scheme and host intact and puts the ZWSP only after `issues|pull`. The render probe shows that this form is inert: `https://github.com/EconLLM-Lab/econllm/issues\u200b/6` renders as a plain autolink to `…/issues%E2%80%8B/6`, with no `issue-link`, and the scheme-less form renders with no link at all. The mutant is equivalent at render level. I did not test it live.
- **R2-2 with my own round-2 probe.** I ran `test_zz_verifier_timeout.py` unchanged in a scratch copy with the tree's venv, exit 0. Round 2 gave `closed=[] deleted=[]`. Round 3 gives `ok=False err="… rolled back (closed PR #42, deleted branch bot/update-profile-joey-lim-…): TimeoutError" prs=1 closed=[('/repos/EconLLM-Lab/econllm/pulls/42', {'state': 'closed'})] deleted=[…/refs/heads/bot/update-profile-joey-lim-…] ledger_exists=False`.
- **Side-effect-free render probe.** `render_probe3.py` runs 25 vectors through the shipped escapers and then through `gh api markdown` (gfm, context `EconLLM-Lab/econllm`). All exits were 0.
  - Raw, 18 vectors link. These include `GH-6`, `gh-6`, `(GH-6)`, `_GH-6_`, the issue, PR and discussion URLs, the scheme-less URL, the `#issuecomment` URL, `<url>`, `GH&#45;6`, and the entity-slash URL.
  - After `escape_markdown` (body) and after `sanitize_single_line` (title), only `commit_url` still links (see the notes below).

### Item 3 — live R2-1 probe (PR **#11**, through `pr_tool.handle_propose_site_change` on the `49079df` tree)

Setup: I used the Hermes venv with faked session vars, base `feat/discord-pr-tool`, prefix `[verify] `, and kind `add_paper`. All vectors aim at #6, so #1, #3, #4 and #5 stay clean controls.

- Inputs:
  - `title` = `GH-6 @Bonorinoa #6 github.com/EconLLM-Lab/econllm/pull/6 x https://github.com/EconLLM-Lab/econllm/issues/6 @everyone EconLLM-Lab/econllm#6`.
  - `description` holds `GH-6 gh-6 (GH-6)`, `https://github.com/EconLLM-Lab/econllm/issues/6`, `https://github.com/EconLLM-Lab/econllm/pull/6`, `@Bonorinoa @everyone @here #6 EconLLM-Lab/econllm#6 org/repo#6`.
  - `venue` holds `GH-6`, the `pull/6` URL, `www.github.com/…/issues/6`, `@Bonorinoa` and `#6`.
  - `actor_name` = `Verifier @Bonorinoa #6 GH-6`.
- The tool returned `ok:true`, `pr_number=11`, `commit_sha=314315e80ecd728f95f65025843a7afdcf3efa38`, and `labels_applied=['from-discord']`.
- Title coverage limit: the PR title is `title[:60]` (`content_ops.py:524`). The live title therefore carries `GH-6`, `@Bonorinoa`, `#6` and a scheme-less `pull/6` URL. The full `https://…/issues/6` URL is cut off in the title. It is present untruncated in the body's Title, Target and description rows. The title path for every vector is covered by the render probe (title mode) and by the producer's #10.

Results:

- **`title_html`/`body_html`: PASS.**
  - GraphQL `pullRequest(number:11){titleHTML bodyHTML}` (exit 0): `issue-link`, `user-mention`, `team-mention` and `commit-link` are all **False** in both.
  - REST `issues/11` with `full+json` (exit 0): the same for `body_html`. REST `title_html` is `null`, so `titleHTML` is the title evidence.
  - `titleHTML` = `'[verify] chore(content): add blog GH\u200b-6 @\u200bBonorinoa #\u200b6 github\u200b.com/EconLLM-Lab/econllm/pull\u200b/6 x h'`.
  - Body hrefs are only `http://www.github%E2%80%8B.com/EconLLM-Lab/econllm/issues%E2%80%8B/6` (a plain autolink) and the Discord message link.
  - The UNSAFE regex (`[@#]\w|GH-\d|github\.com/…/(issues|pull|discussions)/\d`) applied to the unescaped body text gives `[]`.
- **Commit message.** It is identical to the title, and the regex gives `[]`.
- **Stored content.** `compare 49079df...314315e` patch: ZWSP present False. Raw `GH-6`, `https://github.com/EconLLM-Lab/econllm/issues/6` and `…/pull/6` are present, so site content stays raw.
- **Timelines** (`snapshot3.sh`, `cross-referenced`+`referenced` count):

  | Issue | before 04:05:39Z | after 04:12:17Z | final 04:12:38Z |
  |---|---|---|---|
  | #6 | 0 | 0 | 0 |
  | #1 | 1 | 1 | 1 |
  | #3 | 1 | 1 | 1 |
  | #4 | 1 | 1 | 1 |
  | #5 | 0 | 0 | 0 |

  The non-zero counts are all round-1 or round-2 events: #1 from #6, and #3/#4 from #9. Nothing has #11 as its source.
- **Notifications.** `reason=mention` was **1 → 1**; the only one is `EconLLM-Lab/econllm/pulls/7`, from round 1. `notifications?all=true` has nothing for `EconLLM-Lab/econllm/pulls/11`. One match on `pulls/10` belongs to another repo (`Bonorinoa/latex-flow`) and is unrelated.
- **Cleanup.** `gh pr close 11 --delete-branch` exit 0, so #11 is `CLOSED`, `mergedAt=null`, `closedAt=2026-12-21T04:12:31Z`. `refs/heads/bot/*` returned 1 line during the probe and 0 after.

### Item 4 — `VERIFICATION.md ## Round 3` compared with GitHub

- **PR #10** (`gh pr view 10 --json …`, exit 0): `CLOSED`, `mergedAt=null`, base `feat/discord-pr-tool`, head `bot/add-paper-r3-gh-5-https-github-com-econllm-84e28839` @ `4d059d1bd8e6adb98f1efc047f46ec19228e124a`, author `app/econllm-lab-site-bot`, labels `["from-discord"]`. All of these match.
- **Rendering.** `titleHTML` and the commit message are both byte-equal to the reported `repr` (`== claim` → True, True). `body_html`: `issue-link`, `user-mention` and `team-mention` are all False. The only href is `https://discord.com/channels/333333333333333333/111111111111111111/555555555555555555`, and `UNSAFE_REF_RE.findall` gives `[]`. These match.
- **Stored JSON.** `compare e69617c...4d059d1`: ZWSP False. `GH-5` and the raw `issues/5` and `pull/5` URLs are all present. This matches.
- **Timeline and notifications.** `issues/5` timeline = 0 in all three of my snapshots, which agrees with `0 → 0`. There is no notification for `EconLLM-Lab/econllm/pulls/10`, and the mention count is 1, which agrees with `1 → 1`, `0 for /pulls/10`. The `bot/*` refs = 0, which matches.
- **Line deltas.** `+205/-16` for code and tests, and the per-file numbers, match `git diff --numstat e69617c 49079df`.
- **Mutation numbers.** These are reproduced in item 2. The 66 KILLED (65 plus the re-targeted N8_swallow) and the 7 survivors on the 73-run table are consistent with my run. The producer's inline R2 mutant failure counts (4, 6, 7, 6, 1, 1; N8_swallow_r3 3) equal mine for the same edits.
- **Not reproduced.** The producer's "16 vectors × body/title" `gh api markdown` probe script is not in the repo. My own 25-vector probe (item 2) covers the same claim.

### Item 5 — `main`

`git ls-remote origin main` = `5b5728a629801843d19f88469093a4142a1b8006` at four points: before (04:05:39Z), before the probe (04:11:03Z), after the probe (04:12:17Z), and after cleanup (04:12:38Z). It is re-checked after the push below.

### Blocking items

None.

### Non-blocking notes (outside R2-1/R2-2; none breaches a hard rule with live evidence)

- **Commit URLs.** A full commit URL (`https://github.com/EconLLM-Lab/econllm/commit/<sha>`) still renders as `commit-link` after both escapers (render probe). Commits have no timeline and no mention notification, so this is a link-styling residue, not a backlink. I did not test it live.
- **Equivalent survivor.** `R21_host_only` survives and is equivalent at render level (item 2). A test that pins the exact broken form would kill it. This is optional.
- **Title cap.** The 60-char PR-title cap means a live title cannot carry all the vectors at once. Title-path coverage for long URLs rests on unit tests and the render probe.
- **Carried over from earlier rounds.** The ZWSP in PR titles and commit messages is cosmetic. The round-1 notes are still open: the fail-open rate-limit ledger and the non-atomic check-then-record (`rate_limit.py`).

### What I did not verify

- Real Discord traffic and gateway `ACTOR_NAME` semantics. The live photo path. The 20-open-PR cap live. The server-side ruleset.
- Cross-repo issue URLs live. The regex accepts any `owner/repo`, and the render probe used this repo only.
- A live labels timeout. R2-2 is shown with mock transports: the producer's test and my round-2 probe.
- Fences kept: no merge, no push to `main`, no settings/ruleset/App/profile/gateway changes. Code is untouched, and the only change is this file. The App key and tokens were never printed: a grep of all probe outputs and scripts for `ghs_`/`ghu_`/`gho_`/`PRIVATE KEY`/JWT headers matched nothing (exit 1).

PASS — R2-1 (live #11: no issue/user/team links, `issues/6` timeline 0 → 0, mentions 1 → 1) and R2-2 (rollback on non-`GitHubAppError`, `R22_narrow` KILLED) are resolved. No regressions: every previously KILLED mutant is still KILLED. Merge and live rollout remain Augusto's lock.
