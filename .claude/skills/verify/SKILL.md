---
name: verify
description: Use when a change alters what the product does, before calling it done and before each commit that changes behavior: starts this repo's app or game from a clean checkout and drives it the way a person would.
---

# Verify

FigureBuilder: a web app that builds pixel-art gaussian splat characters for PixiJS games.

## Start it

From a clean checkout in a cloud container, in order. First pick the Node version (or other runtime) that `engines` in `package.json` asks for. Then install, build, and start every stand-in for an outside service (a database, payments, mail, sign-in), never the real one.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm preview --port 4173 --strictPort &   # the built app; `pnpm dev` for the dev server
```

Node 24 is what `engines` asks; the cloud container's Node 22 works with a warning. There are no outside services yet: no stand-ins to start. Pages Functions (`functions/`) run only on Cloudflare previews; call them there or through their tests.

It is ready when `curl -sf http://localhost:4173/` answers 200. Last clean start, timed with `date` before and after: 2 s (install from a warm store, build and preview), on commit `d1162fe`.

## Drive it

Open it in a real browser: the Chromium and Playwright the container already has (`require('playwright')`, then `chromium.launch()`), at the sizes the change affects (see "Shoot what the change touches" in `visual-check`). Tap, click, type and press keys the way a person would, and find things by their label or role. Take a screenshot at deviceScaleFactor 1 for your own check, and save it in the scratchpad, never in the repo. The main screen, what it shows and how to use it:

The start page: a heading "FigureBuilder" and one line of text. There is nothing to press yet; the look test adds the viewport.

## The journeys

One line each, from a person's side: where it starts, the steps, and what they see at the end.

- None yet. The first journey comes with the wizard mockups (queue).

## Stop it

Stop every server it started and clear what it wrote, so the next run starts clean.

```sh
pkill -f "vite preview"; rm -rf dist
```

## When it breaks

A step that breaks or flakes is fixed in this skill first. Each known way a start or a step fails, what it looks like, and the fix:

- `Port 4173 is in use`: an earlier preview is still running; run the stop commands first.
