---
name: this-repo
description: Use when working in FigureBuilder: its layout, CI, deploys and the rules only this repo has.
---

# This repo

- Layout: `src/` the React app and, later, the splat renderer (`src/render/`), data model (`src/model/`) and file format (`src/format/`); `functions/` Cloudflare Pages Functions (`functions/api/health.ts` is the health address); `tests/` bun tests; `scripts/` repo scripts; `docs/superpowers/` the kit's records; `docs/reference/` the look test's targets.
- CI: `.github/workflows/ci.yml`. Jobs `changes`, `commit-authors`, `lint`, `typecheck`, `test`, `build`, `deploy` run in parallel where they can; `gate` is the one required check.
- Deploys: `deploy` publishes `dist/` to the Cloudflare Pages project `figurebuilder` with wrangler: a pull request's branch gets its own preview link (in the run summary), `main` goes to figurebuilder.pages.dev. Account id `9fe4c161976d9ae8456701bade976b50`; the token is the secret `CLOUDFLARE_API_TOKEN`.
- No Three.js anywhere in shipped code; the owner's Three.js reference is read, never imported (REVIEW.md).
- Model keys: per-user Claude and fal.ai keys are stored encrypted and used only from `functions/`; dev keys come from the cloud environment.
