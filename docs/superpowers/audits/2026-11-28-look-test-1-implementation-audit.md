# Look test build: implementation audit, cycle 1

- Current task: review of SNEKPRTY/FigureBuilderV2#6 at 1888d29, lane 2, against `docs/superpowers/specs/2026-11-28-look-test-design.md`.
- Last commit examined: 1888d29 (measured with `git rev-parse --short HEAD`, 2026-11-28T22:06Z).
- Next step: the builder fixes the 4 Important findings; this reviewer rechecks only the fix diff.
- Open decisions: whether the owner accepts 3.6 s to the first picture on the phone, if the builder cannot bring it under 3 s.

**1888d29 FAIL: 4 important**

## What ran

On 1888d29 in a cloud container (software WebGL2, SwiftShader):

- `bun lint`, `bun check`: clean. `pnpm build`: built. Unit tests: 80 pass, 0 fail.
- All journeys: 53 pass, 1 fail. The fail is the golden journey's 3 whole-screen pictures, which differ on this machine as expected (fonts and raster outside the pinned CI image). The 9 plate pictures match the committed ones here. CI run 46194488238 on 1888d29 is green, first attempt; no run on the branch was rerun.
- Reviewer probes (Playwright, the built app): the WebGL calls one frame makes; 120 random views for off-ramp colours, part alpha and the body leaving the plate (none found); 390 random views against the source mesh mask for holes; the screen driven by mouse, touch and keyboard at the 3 device sizes (every control changed the picture, no page errors); control colours counted from screenshot pixels.
- Graphify: the repo is not indexed, so `## Reaches` was checked by reading imports. Nothing outside `src/look`, `src/render`, `src/model`, `src/convert`, `src/lib` and `src/App.tsx` imports the changed symbols.

## Important

### 1. Holes in the body at angles the test never tries

- UNIT: `src/render/splatBit.ts`, `src/render/splatMaterial.ts`, `src/convert/body.ts`, `tests/journeys/look.test.ts`.
- TAG: Important.
- REQUIREMENT: AC4 ("No holes"), AC14; the owner's phone report of 2026-11-28 22:01 UTC: "There's holes in the body sometimes though".
- REASON: AC4 is checked at 6 fixed angles and AC14 at 2. Turned or tilted any other way, background pixels show through the body.
- EVIDENCE: 240 random views at 220 tall with Tidy on (the default), free turn and tilt, lines off, ground off, against `tests/journeys/support/mask.ts`: mean 0.6 hole pixels a view in Arms (worst 6), 0.5 in Crouch (worst 5), 0.2 in Stand (worst 2). Examples: crouch, angle, turn 276, lift -29.2: 4 holes; arms, front, turn 7.7, lift -22.1: 3. With Tidy off, 38 of 150 views had a hole, worst 15 (crouch, front, turn 180, lift -40). Every view stayed above 99.5%, so the journey cannot see it, but a drag passes through these views and the eye does.
- EXPECTED: no hole pixel inside the shrunk mask at any turn and tilt the screen can reach, in the 3 poses and 3 sizes, with Tidy on and off.
- FIX: close the gaps in the splat drawing or the sampling (for instance the minimum radius, the cut, the back-face margin or the spacing), and add a seeded sweep of turns and tilts to the AC4 and AC14 journeys that fails on any interior hole. Files: `src/render/**`, `src/convert/**`, `tests/journeys/look.test.ts`, `tests/journeys/camera.test.ts`. Splat count stays inside AC2 and AC20.

### 2. The phone takes 3.6 s to the first picture; the budget is 3 s

- UNIT: load path (`src/look/load.ts`, `src/render/geometry.ts`, the bundle).
- TAG: Important.
- REQUIREMENT: AC21 (first picture within 3 seconds), AC22 (measured on the owner's phone).
- REASON: the owner measured it and it is over.
- EVIDENCE: owner's reading on the preview: "60 frames a second · ready in 3.6 s · answers in 17 ms". Frames and answer time meet their targets; load does not. The pull request body still says AC22 is not measured.
- EXPECTED: 3 s or less on that phone, or the owner's word that 3.6 s is accepted for the look test.
- FIX: record the owner's three numbers under AC22 in the body. Then either cut the load (the 867 kB script carries renderers the look test never uses; `body.splats` is 1.88 MB; 188,364 vertices are built in script before the first frame) and ask the owner to read it again, or the coordinator asks the owner one card. No criterion is edited.

### 3. AC20's counters are constants, and the real scene target is 1024 x 1024

- UNIT: `src/render/renderer.ts` (`counters`), `tests/journeys/speed.test.ts`.
- TAG: Important.
- REQUIREMENT: AC20 ("reads the counters the screen exposes": at most 3 colour attachments, no float render target, a scene target of at most 704 x 528, a shadow map of at most 1024); CLAUDE.md "A check is a test that fails by itself"; spec 5.7 (targets about 6 MB).
- REASON: `colourAttachments` is `1 + SCENE_OUTPUTS.length`, `floatTargets` filters the same constant list, `shadowMap` is a name looked up in a table and `sceneTarget` multiplies the view's settings. None reads what the engine made, so the journey cannot fail if the engine does something else. On one count it does.
- EVIDENCE: WebGL calls recorded on the computer profile: the scene draws with `viewport 704x528` into 3 draw buffers (good), the shadow map is `1024x1024` on the computer and `512x512` on the phone (good), no float colour target (good), but the scene's textures are allocated at `1024x1024` (3 colour plus depth-stencil, about 16 MB), and the first `512x1024` set from the 240-wide start is also made.
- EXPECTED: the counters come from the GPU objects (attachment count, formats and texture sizes of the framebuffer the scene draws into, the shadow texture's size), and the allocation is at most 704 x 528, or the pull request names the larger allocation as a deviation with its measured memory.
- FIX: `src/render/renderer.ts` and `tests/journeys/speed.test.ts` only; a line under "Deviations from the spec" if the engine's pool cannot give an exact size.

### 4. Three journeys wait on a sleep

- UNIT: `tests/journeys/golden.test.ts:103`, `tests/journeys/screen.test.ts:169`, `tests/journeys/speed.test.ts:39`.
- TAG: Important.
- REQUIREMENT: `build`: "Browser tests wait on readiness, never on a sleep."
- REASON: `waitForTimeout(300)`, `(300)` and `(200)` stand in for a condition.
- EVIDENCE: the three lines above. The golden journey already had one timing flake today.
- EXPECTED: each waits on what it needs: fonts ready and a shown frame; the view's turn having changed; the shadow counter reading 512.
- FIX: those three test files only.

## Nits

- AC17's "from the pixels" check reads computed styles, and the knob check reads `--knob-edge`, a variable the screen sets inline, so it would pass if the knob ignored it. Measured here from screenshot pixels at the 3 sizes: the knob, tick, control edges and focus rings are Deep Slate Olive on their neighbours, so the criterion holds. `tests/journeys/screen.test.ts`.
- AC6's journey reads the CSS box times the pixel ratio, not `devicePixelContentBoxSize`. Confirmed here that headless Chromium reports that box at ratio 1 under emulation, so the reason is sound; name it under "Deviations from the spec".
- Spec 5.7 says the two speed rungs (1 sample per art pixel; every second splat) are switches "the screen already has under Show speed". There are none. Name it as a deviation or queue it.
- `src/model/ramps.ts:1` names `tests/model/ramps.test.ts`; the test is `tests/model/duel.test.ts`.
- `src/look/LookScreen.tsx:105`: any failure that is not missing WebGL2 says "The body didn't load. Check the internet connection", including a renderer that fails to start.
- "Show speed" counts frames drawn in the last second, so a still plate reads "0 to 2 frames a second", which reads as slow. Show it only while the body is moving, or say "while turning".
- On the 360-wide phone the page is 860 tall on a 640 screen and the Pose buttons wrap to two rows; the sketch has every switch in view. For the design round.
- `docs/superpowers/queue.md` adds "Pin bun's version in every CI job … waiting" beside the line that says #7 merged with that pin.
- `src/convert/weights.ts` fits weights on the same screen poses AC3 then tests (0.440%). Held-out poses measured here: punch 0.469%, kick 0.465%, arms overhead 0.546% (3 of 2,000 over 0.5%). Fine for this milestone; worth a held-out pose in the test when clips arrive.

## Checked and clean

Identity on all 15 commits and the body's last line; every commit has a `Checked:` line; no live-state file left; no Three.js or Spark in the manifest or lockfile; Spark's MIT notice on `splatBit.ts`; MakeHuman licence and hashes; DUEL ramps; ramp-only colours, hard alpha and the body inside the plate over 120 random views; drag, touch drag, arrow keys and every switch on the 3 device sizes; both error states and Try again; the changed and deleted tests are named in the body with reasons; the flake record is closed against a first-attempt green run.

## Not judged here

The 12 pictures still need the owner's approval on the screens page before merge (`visual-check`). The words wait for the design round.
