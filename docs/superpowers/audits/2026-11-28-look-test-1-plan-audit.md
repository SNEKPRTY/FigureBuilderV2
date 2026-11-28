- Current task: plan audit, cycle 1, of `docs/superpowers/specs/2026-11-28-look-test-design.md` (PR #2).
- Last commit examined: `0927d7b` (branch `claude/project-thread-eeasju`), 2026-11-28 19:27 UTC.
- Next step: the planning thread fixes the Important findings; this auditor rechecks only what changed.
- Open decisions: two need the owner (findings 4 and 5), each as a card from the planning thread.

# Look test: plan audit, cycle 1

**0927d7b FAIL: 13 important**

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

Read: the spec at `0927d7b`; from `main` at `d2ffaed`: `CLAUDE.md`, `REVIEW.md`, `docs/superpowers/brief.md`,
the `build`, `review`, `release`, `staged-path`, `visual-check`, `verify` and `this-repo` skills,
`.github/workflows/ci.yml`, `.claude/hooks/rules.json`, `queue.md`, `history.md`, `owner-rules.md`. Graphify: the repo
is not indexed, so not used. The auditor did not write the plan.

## What was checked against source, and held

Measured on 2026-11-28 by this auditor, not taken from the spec:

- MakeHuman at `d9648f3`: `base.obj` has 19,158 vertices and 18,486 faces; group `body` has 13,380 vertices and
  13,378 faces. `rig.default.json` has 163 bones including `jaw`, `eye.L`, `eye.R`. `weights.default.json` says
  `license: CC0`, at most 8 influences on a vertex. `LICENSE.md` has sections A to D as quoted; `LICENSE.ASSETS.md`
  exists. All as the spec says.
- Spark at `f94964a`: `SplatSkinning.ts` has `DUAL_QUATERNION` (default) and `LINEAR_BLEND` modes, 256 bones default.
- cobanov at `6766296`: `src/render/post.js` describes the vote and the background-edge outline as quoted.
- `@pixi/3d`: depends only on `meshoptimizer`, peer `pixi.js ^8.23.0`; `pixi.js` latest is 8.23.0. The engine's own
  billboard bits move the vertex in `afterTransform`, which supports 5.3's plan (the spike still decides it).
  `SceneOutput`, `sampleDepth`, `linearDepth`, `orthographicSize` and `alphaMode` exist in both 0.1.0 and the dev build.
- `@pmndrs/klipp` 0.19.0: `CameraState` has `position`, `quaternion`, `fov`, `orthographicSize`, `near`, `far`. The
  core entry imports only the `math` package, never `three` (`three` is an optional peer, used by `./three`, `./react`,
  `./tres`). `KlippControls` (pointer orbit) is in the core, so 5.8's "if Klipp's DOM controls need Three.js" fallback
  is not needed.

## Findings

### 1. Pinned versions are not the versions read

- UNIT: section 2.4, 2.5, 7 (dependencies), 5.9 last row.
- TAG: Important.
- REQUIREMENT: 7 "Exact versions, pinned"; CLAUDE.md "Hashes, sizes and times are measured, never typed"; 2 "Every
  fact here was read from source at the named commit".
- REASON: the commits read are not the releases the spec names, so the pins cannot match what was read.
- EVIDENCE: npm `@pmndrs/klipp` has `latest: 0.19.0`; "0.20.0" exists only as `0.20.0-canary-c55d9c68-20261125`.
  npm `@pixi/3d`: `0.1.0` was published 2026-11-12; `27e4847` is `0.1.0-dev.27e4847` (2026-11-27), and the two
  tarballs differ in 1,083 files.
- EXPECTED: each dependency names the exact npm version that will go in `package.json`, and the facts in 2.4 and 2.5 are
  true of that version.
- FIX: in 2.4, 2.5 and 7, name the exact versions to pin (either `@pixi/3d@0.1.0` and `@pmndrs/klipp@0.19.0`, with 2.4's
  table rechecked against the 0.1.0 tarball, or the dev and canary builds, said plainly as pre-releases). Drop 5.8's
  Three.js fallback sentence. Files: the spec only.

### 2. CI's build job cannot run the converter

- UNIT: 5.2 step 7, plan PR A.
- TAG: Important.
- REQUIREMENT: 5.2.7 "built before `dev`, `build` and the journeys"; `build` skill: "A code change that needs a CI
  workflow change lands the workflow change first."
- REASON: `build:body` runs in bun (5.1 `src/convert/ ... runs in bun`), but the `build` job has no bun.
- EVIDENCE: `.github/workflows/ci.yml` job `build` steps: `pnpm/action-setup`, `actions/setup-node`, `pnpm install`,
  `pnpm build`. No `oven-sh/setup-bun` (the `lint`, `typecheck` and `test` jobs have it).
- EXPECTED: PR A makes every job that runs `pnpm build` able to run `build:body`, so PR B needs no workflow change.
- FIX: PR A's description adds bun to the `build` job (and to the test job's image), or 5.2 says the converter runs
  under Node. Files: the spec only.

### 3. PR A leaves out the browser-test pieces from Settings

- UNIT: plan PR A.
- TAG: Important.
- REQUIREMENT: CLAUDE.md Settings "Browser test pieces in CI: 6"; `release` "Browser tests run in the pieces set in
  Settings" and "Shards ... together are shown to have run every file".
- REASON: PR A is the one CI change before PR B, and it does not split the journeys into 6 pieces or show they all ran.
- EVIDENCE: PR A's text: "The `test` job runs in the Playwright image pinned by digest, builds the app before the
  tests, and uploads the journeys' screenshots". No pieces.
- EXPECTED: PR A runs the journeys in 6 pieces, each in the pinned image, with a step that fails when the pieces
  together did not run every journey file.
- FIX: add this to PR A's paragraph and its check. Files: the spec only.

### 4. The outline colour rule is read against the brief's words

- UNIT: 5.5 step 4 (the last paragraph), AC12.
- TAG: Important. Needs the owner.
- REQUIREMENT: brief 4.2 (owner-decided, "do not change it without asking"): "Colour comes from the dark end of the
  neighbouring material's ramp"; CLAUDE.md "Product choices ... Ask each as a decision card".
- REASON: AC12 makes every outline pixel a step of "its own material's ramp", which is not the neighbouring material's.
  The spec decides this itself and lists "Open product decisions: none".
- EVIDENCE: 5.5: "It is read here as: a line takes its colour from the ramp of the material it borders and is drawn
  on." AC12: "of its own material's ramp".
- EXPECTED: either the brief's reading (an overlap or material-edge line takes the dark end of the ramp of the material
  on the other side; a silhouette line, which has no neighbour, uses its own), or the owner's yes to the spec's reading.
- FIX: the planning thread asks the owner one card with the two readings and a recommendation, lists it under "Open
  product decisions", and writes AC12 to match the answer. Files: the spec only.

### 5. The screen's colours are not from Wada

- UNIT: section 6, last paragraph.
- TAG: Important. Needs the owner unless a real combination is used.
- REQUIREMENT: `REVIEW.md` standing rule: "interface colours come only from Sanzo Wada's *A Dictionary of Color
  Combinations* Vol. 2, with the combination number recorded"; brief 12.
- REASON: the screen uses "plain cream and ink and claims no Wada combination". The rule has no exception for a test
  screen, so the review would fail it.
- EVIDENCE: section 6: "This screen uses plain cream and ink and claims no Wada combination."
- EXPECTED: the screen's colours are one recorded Vol. 2 combination, or the owner has said yes to an exception for
  this screen.
- FIX: name one Vol. 2 combination with its number, or put the exception to the owner as a card and list it under
  "Open product decisions". Files: the spec only.

### 6. The KOF XIII references are not shown as read

- UNIT: section 2.
- TAG: Important.
- REQUIREMENT: brief 4.1 "Read them before designing the shader passes."
- REASON: section 2 records what every other source established, but none of the five KOF references (4Gamer,
  PlayStation Blog, SNK gallery, Sato, Kikuchi). 5.5 cites Sato only by name.
- EVIDENCE: section 2's subsections are 2.1 to 2.7: reference GIF, cobanov, Spark, `@pixi/3d`, Klipp, MakeHuman,
  container. No KOF entry.
- EXPECTED: one subsection with what each reference established for the passes (selective outline rules, skin
  shading, cast shadows, standing height), or which ones could not be fetched and why.
- FIX: add 2.8 and tie 5.5's rules to it. Files: the spec only.

### 7. The body at "Big", and arms out on a phone, do not fit the plate

- UNIT: 5.6, 5.7, AC15, AC16.
- TAG: Important.
- REQUIREMENT: AC15 and AC16 as written; brief 3 "Views and sizes: ... any size".
- REASON: the plate is sized to be about 264 art pixels tall (5.6 divides by 264, 5.7 gives 180 x 264 on a phone), but
  AC15's largest size is a body 330 art pixels tall, so the standing body is cut off; AC16 then approves cut-off
  pictures. Arms out at 220 tall spans about 220 art pixels, wider than the phone's 180.
- EVIDENCE: 5.6 `m = max(1, floor(plate height in device pixels / 264))`; 5.7 "the plate is about 180 x 264 art
  pixels"; AC15 "(110, 220, 330)".
- EXPECTED: every size and pose the screen offers shows the whole body on the plate at the 3 device sizes, or the spec
  says what is cut off and AC16 frames its shots to fit.
- FIX: choose sizes that fit the plate, or let the plate's art height follow the size setting (same art pixel size,
  more pixels), and add "the whole body is inside the plate" to AC15. Files: the spec only.

### 8. AC6 cannot hold at the sizes it names

- UNIT: AC6, 5.6, 5.7.
- TAG: Important.
- REQUIREMENT: AC6 "the canvas backing size times the scale equals the plate's device size ... at device pixel ratios
  1, 2 and 2.625".
- REASON: 5.6 rounds the backing size down, so backing times `m` is short of the plate whenever the plate's device size
  is not a multiple of `m`; at ratio 2.625 the plate's device size is often not even a whole number. The same formula
  makes the canvas between 264 and 527 art pixels tall, not the 264 that 5.7's budgets assume (up to 4 times the fill).
- EVIDENCE: a plate 370 CSS pixels tall at ratio 2.625 is 971.25 device pixels; `m = 3`, backing 323, `323 x 3 = 969`.
  At ratio 1 the same plate gives `m = 1` and a 370-art-pixel-tall canvas, drawn at 740 samples tall against 5.7's 528.
- EXPECTED: the plate's size is snapped so backing times `m` equals it exactly (measured from
  `devicePixelContentBoxSize`), and 5.7's targets are the largest the formula can give on each device.
- FIX: in 5.6, snap the plate to a whole multiple of `m` device pixels and fix the art height (or cap it); restate
  5.7's sample sizes from that; keep AC6 as the check. Files: the spec only.

### 9. The hole check fails at the edge, and is never run at "Big"

- UNIT: AC4, AC14, 5.3.
- TAG: Important.
- REQUIREMENT: AC4, AC14; brief anti-goal "Looks like a blurry low-resolution 3D render".
- REASON: (a) AC4 compares solid pixels with the mesh's full silhouette, but on the silhouette the surfels are edge-on
  (5.3 drops those facing away) and the 2-of-4 vote drops part-covered edge pixels, so edge pixels miss for reasons
  that are not holes. For a body about 220 x 45 art pixels, the edge is roughly 1,200 of 10,000 pixels: a quarter of
  them missing is 3%, past the 0.5% allowed. (b) `h` is set for 220 tall (5.2.3), so at 330 each splat covers 2.25
  times the pixels and holes are most likely there, but AC4 and AC14 check only the default size.
- EVIDENCE: AC4 "at least 99.5% of the art pixels inside the source mesh's own silhouette"; AC14 "front and
  three-quarter views" only; AC15 adds 330.
- EXPECTED: the check fails on real holes and only on them, at every size the screen offers.
- FIX: AC4 compares against the mask shrunk by one art pixel (and checks the edge separately, for example "no edge gap
  wider than 1 pixel"), runs at all 3 sizes, and names the reshaped mesh with the ground hidden. Files: the spec only.

### 10. No keyboard way to turn the body

- UNIT: section 6, AC17.
- TAG: Important.
- REQUIREMENT: `REVIEW.md` "Everything works with the keyboard alone"; `build` quality bar.
- REASON: the screen's one main action, turning the body, is drag only. AC17 checks "every control", and the plate is
  not listed as one.
- EVIDENCE: section 6 "One main action: drag to turn"; AC15 "dragging turns the body".
- EXPECTED: the plate takes focus and the arrow keys turn the body; the journey checks it.
- FIX: add the keyboard turn to section 6 and to AC15 or AC17. Files: the spec only.

### 11. Budgets with no check, and no load or response budget

- UNIT: 5.7, section 4.
- TAG: Important.
- REQUIREMENT: CLAUDE.md "write what done looks like ... covering at least the quality bar in `build`"; `build`
  quality bar "The performance budgets in the brief (load time, delay after a tap or a key) hold, measured".
- REASON: 5.7's splat file limit (2.5 MB) is checked by nothing, and no criterion sets a load time or the delay after a
  tap or key.
- EVIDENCE: AC20 counts splats, shadow map, attachments and float targets only; no AC names the file size, the load
  time or input delay.
- EXPECTED: one criterion each, checked by a program: file size (unit test), time from open to the first picture and
  from a key or drag to the new picture (journey, recorded on the cloud renderer as evidence, as AC21 does).
- FIX: add to AC20 and AC21. Files: the spec only.

### 12. The approved pictures miss the screen, and their recording place is unnamed

- UNIT: AC16, plan unit 10.
- TAG: Important.
- REQUIREMENT: `visual-check` "There is an approved picture of every screen at the 3 sizes of the device matrix";
  CLAUDE.md "A flaky test is fixed or deleted, never retried".
- REASON: AC16's 9 pictures are the plate at the size setting's 3 sizes, not the screen at small phone, tablet and
  computer. And CI compares exactly on a software renderer, so pictures recorded anywhere but CI's pinned image will
  differ by a few pixels and fail.
- EVIDENCE: AC16 "front, three-quarter and isometric views of the standing pose, at the 3 sizes"; no line says where
  the pictures are made.
- EXPECTED: the screen at the 3 device sizes is among the approved pictures, and all pictures are recorded in the same
  pinned image CI compares in.
- FIX: AC16 adds the 3 screen pictures, says "sizes" means which, and says the pictures are recorded by a CI run (from
  its artifact). Files: the spec only.

### 13. The feature map's own test is not planned

- UNIT: plan unit 1.
- TAG: Important.
- REQUIREMENT: `review` "a test fails when a journey on it has no test".
- REASON: unit 1 creates `docs/superpowers/features.md` but no test that each of its lines names an existing test.
- EVIDENCE: unit 1's check column: "AC19; the journey fails on AC4". `tests/` on `main` has only `health.test.ts` and
  `rules-length.test.ts`.
- EXPECTED: unit 1 adds that test with the map.
- FIX: add it to unit 1's row. Files: the spec only.

Count: 13 Important, 8 Nits.

### Nits

- N1. AC11 and AC13 need a named pose and light direction: none of the 3 poses is sure to put a raised arm between the
  light and the torso, or a forearm across the torso. Name the pose (or add a test-only pose) and the windows' places.
- N2. AC7 says "every ... light direction the screen offers" (a slider): name the fixed directions sampled.
- N3. Unit 2 says "each of the 5 questions in 5.9"; 5.9 has 7 rows. List the 5.
- N4. Section 2.4 says `linearDepth` and `viewPos` assume a perspective camera, but the isometric shot is orthographic:
  5.5's overlap depth threshold should say how depth is made linear for both.
- N5. 5.3 does not say the quad's size against the disc, which sets what the shadow pass casts.
- N6. AC22's phone steps should also ask the owner to say the picture looks the same as on the computer.
- N7. PR A's check ("its log shows Chromium's version") is not a test that fails by itself; name the step that fails if
  no browser starts.
- N8. Delete `docs/superpowers/live/claude-project-thread-eeasju.md` before the merge.
