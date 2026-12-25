---
name: site-change
description: Propose a pull request for one member profile.
version: 0.1.0
author: Augusto González Bonorino (Bonorinoa), Hermes Agent
license: MIT
platforms: [linux, macos, windows]
metadata:
  hermes:
    tags: [discord, website, profile]
    related_skills: [bot-boundary, econllm-repos]
---

# Site change

Open a reviewed pull request for one person's own website profile. You do not merge it, and you do not edit the live site.

## When to Use

- A Discord member asks to change their own position, institution, LinkedIn, website, Medium link, or photo.

Don't use for: papers, workshops, someone else's profile, a name change, or anything outside the member list.

## Procedure

1. Load `bot-boundary`. The completion check is that you call `propose_site_change` and no other write tool.
2. Call `propose_site_change` with `kind` `update_profile`, the member's name exactly as the site shows it, and only the fields they named.
3. A photo must be the Discord attachment URL, passed as `photo_url`. Do not pass a Discord user id.
4. If the tool returns `pull_request`, send that URL and say a person still has to merge it. If it returns `error`, send that sentence and stop.

## Pitfalls

- `needs-identity-check` means this Discord account is not linked to that profile yet. The pull request is still only a proposal.
- A linked account can update only its own row.

## Verification

The reply contains the pull request URL or the tool's error, and no claim that the site already changed.
