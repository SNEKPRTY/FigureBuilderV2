# History

## Setup

- Kit: mcthaydt/claude-md-kit `apps/` at tag `v2` (commit `860c55f`), written 2026-11-28 19:07 UTC. Moved to tag `v5` (commit `f2df7c2`) on 2026-11-29: the v3 scheduled-task model rule, the v4 hooks (REST fallback, trusted reviewers, the launcher runs a repo's hooks after a cd into it) and v5's hook test that passes with the reviewer login filled in.
- Superpowers: the plugin's skills are loaded in sessions; the version is not readable from this container (recorded as unknown). Where its skills disagree with CLAUDE.md, CLAUDE.md wins.
- Carried forward: nothing. The repo was new; SNEKPRTY/FigureBuilderV1 (retired spike, CPU rasteriser) has no `this-repo` skill or carry-forward file.

### Setup check results

- `verify`: added. A clean checkout of `d1162fe` installs, builds and serves the start page in 2 s; Playwright reads its heading.
- Pulse: every hour, not every 30 minutes. The platform refused a 30-minute schedule (its minimum is one hour), so Settings' number is not met.
- Recap: 6:40 PM America/Chicago, moved from 7 PM off the busy hour mark.
- Merge queue: not available for this repo; the session that merges merges `main` in by hand (`release`).
- Graphify: missing; the repo is not indexed yet.
- Rules length: `tests/rules-length.test.ts` measures every rules file against Settings.

### Choices against the Default stack (the owner's brief, sections 3 and 11, is the OK)

- React with Vite in place of SvelteKit; PixiJS v8 viewport.
- Cloudflare Pages with Pages Functions in place of one Worker with static assets, as the brief names.
- D1 in place of Postgres on Neon through Hyperdrive; R2 for character and prop files.
- Sign-in: Cloudflare Access with an emailed one-time code, in place of better-auth (brief section 15 leaves the login method open).
- Cloudflare free plan in place of Workers Paid (owner, 2026-11-28 19:07 UTC); a limit that blocks work is reported once.
- Public repo: CI on GitHub's runners, screenshots in GitHub's artifact storage; nothing runs on the owner's computer.

### Brief choices (section 15), one line each as they are made

- Login method: Cloudflare Access, emailed one-time code.
- Look test (2026-11-28, spec `docs/superpowers/specs/2026-11-28-look-test-design.md` section 3):
  - Base mesh: the MakeHuman body and default rig, CC0, from makehumancommunity/mpfb2.
  - Skinning: linear blend, through `@pixi/3d`.
  - Draw method: one skinned mesh with 4 vertices per splat, alpha test and the depth buffer.
  - Lighting: per art pixel, onto colour ramps.
  - Backend: WebGL2 only for the look test.
  - Splat budget: 48,000 target, 64,000 cap.
  - Outline colour (owner, 2026-11-28 19:35 UTC): a line takes the dark end of the ramp of the material it is drawn on.
  - Test screen colours (owner, 2026-11-28 19:40 UTC, replacing plain cream and ink chosen at 19:35): Wada combination 321 from Volume 1 (Sulpher Yellow, Salvia Blue, Light Brown Drab, Deep Slate Olive), from mattdesl/dictionary-of-colour-combinations at `c142bd0`, on the look test screen only. Volume 2 is not readable online; the Volume 2 rule stands everywhere else.
  - Ported: only Spark's covariance projection, with its MIT notice; the rest is written fresh.
- Look test 2 (2026-11-28, spec `docs/superpowers/specs/2026-11-28-look-test-2-design.md`, unit 1):
  - Sheet model, chosen by test of four: `blackforestlabs/flux-3/edit-image` (`docs/reference/look-test-2/model-test/README.md`).
  - Sheets approved by the owner on decision cards: the man, sheet C of 3 (2026-11-28 22:58 UTC); the woman, sheet B of 3 (2026-11-28 22:59 UTC). Committed as `docs/reference/look-test-2/man-sheet.png` and `woman-sheet.png` with their records.

## Approved screens

- 2026-11-29, #6 at bd0e8d7: look test plate (front, angle, above at 110, 165, 220) and the look test screen (phone, tablet, computer), approved by the owner on the pictures page
- 2026-11-29, #6 at a6804c3: same 12 pictures as bd0e8d7 (goldens unchanged by the tilt fix), approved by the owner on the pictures page

## Standing permissions

- 2026-11-28 19:07 UTC, owner: sessions may merge CI workflow changes (`.github/workflows/**`) and D1 migrations (`migrations/**`) after their plan audit, one review and green CI. Rules and hooks changes still need the owner's yes each time.
- 2026-11-28 19:07 UTC, owner: development keys for Claude (workspace `figurebuilder`, $50 a month limit; key expires 2026-12-28) and fal.ai (prepaid, auto top-up off), read from the cloud environment as `ANTHROPIC_API_KEY` and `FAL_KEY`.
- 2026-11-28 19:07 UTC, owner: Cloudflare token `figurebuilder-deploy` (Pages, D1, R2, Workers, Workers Scripts edit; Access apps and policies edit; Account Settings read), in GitHub secret and cloud environment `CLOUDFLARE_API_TOKEN`.
