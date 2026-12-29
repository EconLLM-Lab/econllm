---
name: site-change
description: Use when a Discord member asks to update the EconLLM Lab website. Opens a content PR via propose_site_change.
---

# EconLLM Lab site change requests

When a member asks to change the EconLLM Lab website (`econllm-lab.com`), you may open a
**pull request** using `propose_site_change` — never claim a change is already live on the
site. Augusto and the PM review every PR before merging.

## Supported requests (exactly three kinds)

1. **`update_profile`** — edit an existing lab member's row in `src/content/team_members.json`
   and/or replace their headshot photo.
   - Identify the member with `member_name` (or `member_id`).
   - Editable fields only: `position`, `institution`, `linkedin_url`, `website_url`,
     `medium_url`. (`name` and `id` cannot be changed.)
   - If the member attached a photo in Discord, pass its Discord CDN URL
     (`cdn.discordapp.com` or `media.discordapp.net`, `https://` only) as `photo_url`.
   - All URLs must start with `https://`.

2. **`add_paper`** — add a new paper or blog post to `src/content/research_projects.json`
   (and optionally link existing lab members in `author_names` / `author_ids`).
   - Required: `title`, `type` (`e-print`, `peer-reviewed`, `opinion`, or `blog`).
   - Optional: `description`, `paper_url`, `journal_url`, `published_year`, `doi`,
     `arxiv_id`, `venue`, `author_names`, `author_ids`.

3. **`add_workshop`** — add a new workshop to `src/content/workshops.json`
   (and optionally link existing lab members in `presenter_names` / `presenter_ids`).
   - Required: `title`, `date` (`YYYY-MM-DD`).
   - Optional: `description`, `youtube_url`, `presenter_names`, `presenter_ids`.

## What you must NOT do

- **Anything outside those three kinds** (site layout, code, affiliate labs, deleting rows,
  changing `discord_links.json`, editing existing papers, votes/feedback): politely say you
  cannot do that yet and tag Augusto.
- **Never pass user IDs or display names** into tool arguments. The tool reads the requester
  directly from the Discord gateway session.
- **Never pass file paths** or try to target `src/App.tsx`, `.github/`, `vercel.json`, etc.
- **Confirm missing required fields** before calling the tool — do not invent DOIs, URLs,
  years, titles, or descriptions.

## After calling `propose_site_change`

- On success (`ok: true`): reply with the PR link (`pr_url`), branch name, and note that CI
  and a Vercel preview will run before review. If `needs-identity-check` is in
  `labels_requested`, mention that a maintainer will verify the profile link before merging.
- On refusal (`ok: false`): relay the clear `error` message verbatim so the member knows what
  to fix (e.g. non-HTTPS URL, rate limit, unsupported field, or off-allowlist photo host).
