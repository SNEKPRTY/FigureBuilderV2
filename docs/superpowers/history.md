# History

## Setup

- Kit: mcthaydt/claude-md-kit `apps/` at tag `v2` (commit `860c55f`), written 2026-11-28 19:07 UTC.
- Superpowers: the plugin's skills are loaded in sessions; the version is not readable from this container (recorded as unknown). Where its skills disagree with CLAUDE.md, CLAUDE.md wins.
- Carried forward: nothing. The repo was new; SNEKPRTY/FigureBuilderV1 (retired spike, CPU rasteriser) has no `this-repo` skill or carry-forward file.

### Choices against the Default stack (the owner's brief, sections 3 and 11, is the OK)

- React with Vite in place of SvelteKit; PixiJS v8 viewport.
- Cloudflare Pages with Pages Functions in place of one Worker with static assets, as the brief names.
- D1 in place of Postgres on Neon through Hyperdrive; R2 for character and prop files.
- Sign-in: Cloudflare Access with an emailed one-time code, in place of better-auth (brief section 15 leaves the login method open).
- Cloudflare free plan in place of Workers Paid (owner, 2026-11-28 19:07 UTC); a limit that blocks work is reported once.
- Public repo: CI on GitHub's runners, screenshots in GitHub's artifact storage; nothing runs on the owner's computer.

### Brief choices (section 15), one line each as they are made

- Login method: Cloudflare Access, emailed one-time code.

## Standing permissions

- 2026-11-28 19:07 UTC, owner: sessions may merge CI workflow changes (`.github/workflows/**`) and D1 migrations (`migrations/**`) after their plan audit, one review and green CI. Rules and hooks changes still need the owner's yes each time.
- 2026-11-28 19:07 UTC, owner: development keys for Claude (workspace `figurebuilder`, $50 a month limit; key expires 2026-12-28) and fal.ai (prepaid, auto top-up off), read from the cloud environment as `ANTHROPIC_API_KEY` and `FAL_KEY`.
- 2026-11-28 19:07 UTC, owner: Cloudflare token `figurebuilder-deploy` (Pages, D1, R2, Workers, Workers Scripts edit; Access apps and policies edit; Account Settings read), in GitHub secret and cloud environment `CLOUDFLARE_API_TOKEN`.
