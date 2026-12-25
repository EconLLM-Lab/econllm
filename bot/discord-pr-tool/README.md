# Profile pull requests

Discord members ask the EconLLM bot to update their own row in `src/content/team_members.json`. The bot opens a pull request. It cannot merge, and it cannot write any other path.

A row with no entry in `src/content/discord_links.json` can still be proposed. Those pull requests get the label `needs-identity-check`. After you merge a link, that Discord account can update only its own row. Add links by pull request, as `{"discord_id": "...", "member_id": "..."}`. Do not ask the bot to edit the link file.

The GitHub App key stays in the `econllm` profile secrets directory. It is not in this repo.
