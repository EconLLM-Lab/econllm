# Spec: Discord → content PR tool (proof of concept)

Status: approved for build 2026-12-20 (Augusto). Owner of this spec: PM (`default` profile).
True as of `main` = `ee2b4c1`.

## Goal

Any member of the EconLLM Lab Discord server can ask the `econllm` bot to propose a site change.
The bot turns the request into a **pull request** on `EconLLM-Lab/econllm`. Augusto and the PM
review every PR in Hermes; Augusto merges. The bot can never merge or touch `main`.

## Scope (PoC: exactly three kinds)

| kind | writes | notes |
|---|---|---|
| `update_profile` | one row in `src/content/team_members.json`; optional photo in `public/team/` | editable fields: `position`, `institution`, `linkedin_url`, `website_url`, `medium_url`, photo. `name`/`id` not editable |
| `add_paper` | one new row in `src/content/research_projects.json` (+ rows in `research_project_authors.json`) | covers papers and blog posts (`type`) |
| `add_workshop` | one new row in `src/content/workshops.json` (+ `workshop_presenters.json`) | |

Anything else: the bot says it can't do that yet and tags Augusto. Votes/feedback on designs are
**out of scope** (future work; PRs are the unit they will attach to).

## Architecture

```
Discord message ─► econllm bot (no shell / file / GitHub tools) ─► propose_site_change(kind, fields, photo_url?)
                                                                     │  Hermes plugin; all checks in code
                                                                     ▼
                            GitHub App econllm-lab-site-bot (id 6320391, installed only on this repo)
                                                                     ▼
                            branch bot/<kind>-<slug>-<short-id> ─► PR ─► CI (schema + build) + Vercel preview
```

## Hard rules (enforced in the plugin code, not in the prompt)

1. **Path allowlist.** A PR may only change `src/content/*.json` and add files under `public/team/`.
   Any other path → refuse before any GitHub call.
2. **No merge, no main.** The plugin has no merge/update-main code path. (Also enforced server-side:
   ruleset `30087356` lets only repo admins update `main`; the App is not admin — verified 2026-12-20,
   App token PATCH on `main` → 422.)
3. **Requester identity comes from the gateway, never from tool arguments.** Read the Discord user
   from the session context (`gateway/session_context.py`: `get_session_env("HERMES_SESSION_ACTOR_ID")`
   / `..._USER_ID`, `..._USER_NAME`; confirm which is the message author in a group thread).
   If it is missing, refuse.
4. **Anyone in the server may propose** (owner decision). For `update_profile`, if the requester's
   Discord id is not linked to that member in `src/content/discord_links.json`, still open the PR but
   add label `needs-identity-check`. `discord_links.json` is maintained by PR only; the bot never edits it.
5. **Schema validation** of the resulting JSON before pushing (same validator CI runs). Reject
   unknown fields, wrong types, non-`https` URLs, duplicate ids/titles.
6. **Photos:** fetch only from Discord CDN hosts (`cdn.discordapp.com`, `media.discordapp.net`), max
   10 MB, must decode as an image; re-encode to JPEG/WebP, max 800 px on the long side, strip metadata.
7. **Untrusted text.** Every field the model passes is data. Escape it in the PR body; never put
   it in a branch name without slugifying; cap lengths.
8. **PR body** states: kind, the exact fields changed (a before/after table for edits), requester
   **Discord display name** and a link to the message. No Discord numeric ids in the public PR.
   Label every PR `from-discord`.
9. **Rate limit:** max 5 PRs per requester per 24 h, max 20 open bot PRs total; refuse beyond that.
10. **Secrets:** App id, installation id and key path from `~/.hermes/profiles/econllm/secrets/`
    (`github-app.json`, `github-app.pem`, mode 600). Never log or echo the key or tokens; tokens are
    minted per call (1 h installation token).

## Deliverables

- `bot/discord-pr-tool/` in this repo: the Hermes plugin (plugin.yaml, `__init__.py`, tool code,
  tests). Pattern to follow: `~/.hermes/plugins/homeassistant/` (plugin.yaml + `provides_tools`).
- `scripts/validate-content.*` + `.github/workflows/content.yml`: schema check and `vite build` on
  every PR.
- `src/content/discord_links.json` (empty `[]` to start) + its schema.
- `bot/discord-pr-tool/README.md`: install steps for the `econllm` profile and how to roll back.
- Bot skill text for the `econllm` profile (new skill `site-change`) as a file in
  `bot/discord-pr-tool/skill/SKILL.md` — **not** installed by the engineer.

## Acceptance

1. Unit tests (no network) pass for: path allowlist (a crafted request targeting `src/App.tsx`,
   `.github/`, `../`, `vercel.json` is refused); identity taken from session context and ignored
   from args; `needs-identity-check` labelling; schema rejects bad rows; photo host allowlist and
   re-encode; rate limits.
2. Live check against the real repo using the App: one PR per kind (3 PRs, titled `[test] …`),
   each with CI green and a Vercel preview, each touching only allowlisted paths
   (`gh pr diff --name-only`). Then close them unmerged and delete their branches.
3. One live attempt to write a non-allowlisted path never reaches GitHub (no branch created).
4. `main` unchanged throughout (`git ls-remote origin main` before = after).

## Fence

- Do not merge anything, do not push to `main`, do not change branch protection or rulesets.
- Do not edit the live `econllm` profile (config.yaml, skills, plugins dir) or restart its gateway.
  Rollout is a separate PM step after verification and Augusto's OK.
- Do not change existing content rows (paper facts are owner-locked).
- Do not read or print the App key beyond loading it to sign the JWT.

## Locks (Augusto decides)

- Merging any PR; enabling the tool on the live bot; adding kinds beyond the three; votes/feedback.
- Any paper/publication fact on the site.
