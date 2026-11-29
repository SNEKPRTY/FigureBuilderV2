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

The start page is the look test: a heading "Look test", the plate (a box named "Body. Drag or use the arrow keys to turn." that shows a pixel-art body on a ground disc), and beside it (computer) or under it (phone) the switches: View (Front, Angle, Above), Pose (Stand, Arms, Crouch), a "Light from" slider with the light's place written beside it, Size (Small, Medium, Big), and ticks for Lines, Shadow, Smooth shading and Show speed, then the "Combination 321" swatch card. The plate says "Loading" first, then shows the body; `window.__look.state` turns `ready`. Headless Chromium needs `--enable-unsafe-swiftshader` for WebGL2. `?pose=guard` opens it in the tests' guard pose, which has no button.

## The journeys

One line each, from a person's side: where it starts, the steps, and what they see at the end.

- Turn the body: open the page, drag across the plate; the body turns. Click the plate, press the left and right arrows: it turns 15 degrees a press; up and down tilt the camera.
- Change the look: pick Angle, then Above; pick Arms, then Crouch; slide Light from end to end; pick Small, Medium, Big. The picture changes each time and every pixel stays a flat colour from the ramps.
- Switch the layers: untick Lines, Shadow and Smooth shading one at a time; the outlines, the cast shadows and the lone pixels come and go.
- Check the speed: tick Show speed; the plate comes into view and shows, one per line, the smoothness in pictures a second, how long the page took to open and how long it takes to react, in seconds.
- When it fails: block `/look/body.splats` (Playwright `page.route`) and the plate says "The body didn't load." with Try again; launch Chromium with `--disable-webgl2` and it says "This browser can't draw the body."

## Stop it

Stop every server it started and clear what it wrote, so the next run starts clean.

```sh
pkill -f "vite preview"; rm -rf dist
```

## When it breaks

A step that breaks or flakes is fixed in this skill first. Each known way a start or a step fails, what it looks like, and the fix:

- `Port 4173 is in use`: an earlier preview is still running; run the stop commands first.
