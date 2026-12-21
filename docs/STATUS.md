# EconLLM Lab website — status

Updated 2026-12-20 by the PM (`default` profile). Git remote outranks this file.

## Where things are

| What | Where |
|---|---|
| Repo | `EconLLM-Lab/econllm` (public; moved from `Bonorinoa/econllm` 2026-12-20) |
| Local clone | `~/Code/econllm` |
| Hosting | Vercel project "EconLLM lab - website" (slug `econlab-portal`), builds every push; `main` → production |
| `www.econllm-lab.com` | Vercel, serves `main` |
| `econllm-lab.com` (apex) | **still Lovable** (A `185.158.133.1`, old build) until the domain move |
| DNS | Wix nameservers (`ns10/ns11.wixdns.net`) |
| Content | `src/content/*.json` + photos in `public/team/` (no database since 2026-12-20) |
| Search Console | owned by `econllmlabcgu@gmail.com`; verification meta tag in `index.html` |
| Bot GitHub App | `econllm-lab-site-bot` (id 6320391), installed only on this repo; key in `~/.hermes/profiles/econllm/secrets/` |
| Private backup | `~/Documents/EconLLM-lab-backup-2026-12-20/` (contact submission; not in git) |

## Guards on `main`

- Branch protection: PR required (0 approvals), `enforce_admins`, no force-push.
- Ruleset `30087356`: only repo admins can update/delete `main`.

## Open

1. Domain move: apex → Vercel, `www` redirects to apex; then close Lovable.
2. Discord PR tool (spec `docs/specs/discord-pr-tool.md`): building.
3. Paper data flagged for Augusto (see DECISIONS.md, 2026-12-20).
4. A3 Sugarscape redesign (mockups in local `.sketches/`, not in git).
