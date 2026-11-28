# Look test: design and plan

Milestone 1 of the brief (`docs/superpowers/brief.md`, section 13). Staged path. This document is the
brief for the build: the outcome, the acceptance criteria, the boundaries and the plan.

- Written 2026-11-28 against `main` at `d2ffaed`. Revised the same day after plan audit cycle 1
  (`docs/superpowers/audits/2026-11-28-look-test-1-plan-audit.md`).
- Lane of this document: 1. Lane of the build it plans: 2 (`src/render/**`, shared code,
  `package.json`), with one lane 3 pull request first for the CI workflow.
- Duration estimate for the build: 3 working days of sessions. Overrun point (Settings): 6 days.
- Spend: none. No model call, no fal.ai call, no paid service.

## 1. Outcome

One screen in the deployed app shows the base body as pixel-art gaussian splats, drawn by PixiJS
with `@pixi/3d`, skinned to a pose, coloured from DUEL ramps, with selective ramp-coloured
outlines, one key light and a banded cast shadow on the body and the ground. It works in a desktop
browser and on a phone. The owner looks at it beside the reference GIF and the KOF XIII references
and says yes or no to the look. Nothing past this is built until the owner says yes.

It is not a product screen. It is the proof that the renderer the whole product depends on can
make a splat character read as hand-made pixel art, and the first working version of that
renderer.

## 2. What was read, and what it established

Every fact here was read from source at the named commit, or measured, on 2026-11-28.

### 2.1 The owner's reference

- `reference/owner-reference.gif` in the project's files: 800 x 800, 1500 frames at 20 ms,
  30,592,550 bytes. Measured sha256 `81842cc5bc2155676250e9cf56deaeb9a31de3b64057f0a6ff49ac6f4774b7b9`,
  the same as `docs/reference/README.md` records.
- The GIF encoder dithered it to a 256-colour table, so its pixels are not the renderer's pixels
  (86 colours in frame 0, runs of 1 pixel almost everywhere). It can be compared by eye, not by a
  program. What a program can check is the list of properties in section 4.
- What it shows: an isometric (orthographic) room, a crouching figure, a monitor, foliage and, later,
  two robots with light beams, on a fixed screen pixel grid with a small palette and hard edges.

### 2.2 Its Three.js source: cobanov/pixelart-gaussiansplat at `6766296`, MIT

The look comes from five steps, all in `src/render/post.js` and `src/render/shade.js`:

1. Every splat is a surfel: a flat disc on the surface, 0.66 of the sample spacing wide, whose
   thin axis is the normal.
2. The gaussian falloff is switched off, so a splat is a solid disc (`falloff 0`, cut at 1.5
   standard deviations).
3. The scene is drawn at twice the art resolution. An art pixel is solid when at least 2 of its 4
   samples are covered.
4. The art pixel's colour is chosen by vote among its samples, never by averaging, so no pixel is a
   blend of two materials.
5. A solid pixel next to the background takes a darker shade of its own colour.

Its converter (`tools/convert-model.mjs`) scatters points over triangles with a fixed-seed
generator, keeps the strongest four joint weights per surfel, and notes that more splats than the
art resolution can show "only add noise". Its `rig.js` notes that Spark's `setBoneQuatPos` assumes
bones rest at the origin.

It differs from this project in three ways that matter: it sorts and blends through Spark and
Three.js; it lights per splat and snaps to the nearest palette colour afterwards; and its outline
is one rule for the whole silhouette. This project draws opaque with the depth buffer, lights per
art pixel onto a material's ramp, and draws selective outlines.

### 2.3 Spark at `f94964a` (version 2.4.0), MIT

- `src/SplatSkinning.ts`: four bones per splat, 8-bit weights, at most 256 bones, bone data in a
  float texture. Two modes: dual quaternion (the default) and linear blend. Linear blend moves the
  centre by the blended matrix and turns the covariance with it; dual quaternion cannot scale.
- `src/shaders/splatVertex.glsl`: projects the 3D covariance through the camera's Jacobian to a
  2D covariance, takes its eigenvectors as the ellipse's axes, and gives the whole quad the
  centre's depth. It has an orthographic branch.
- `src/shaders/splatFragment.glsl`: discards outside the cut-off radius; alpha blending otherwise.
  `SparkRenderer` defaults to `depthWrite: false` and a sort on the CPU. There is no opaque mode.

### 2.4 `@pixi/3d`, MIT. Pinned: npm `@pixi/3d@0.1.0` (needs `pixi.js` 8.23.0 or later)

Two builds were read, and they are not the same. The source was read at commit `27e4847`, which
npm carries as the pre-release `0.1.0-dev.27e4847` (2026-11-27). The build pins the release,
`0.1.0` (2026-11-12, npm's `latest`). The file paths in the table are the source's, at `27e4847`.
Every row was then checked again in the `0.1.0` tarball: its type files export `Geometry3D`,
`ShaderBit`, `SceneOutput`, `PostEffect`, `FullscreenPass`, `View3D`, `Camera3D` with
`orthographicSize`, and `alphaMode`; its bundled guide (`skills/pixijs-3d/references/`) states the
slot names, that `afterTransform` may rebuild `gl_Position`, the two-language rule for bits, and
that a `'mask'` cut-out or a bit that moves vertices "still casts the whole undisplaced shadow".
What the tarball's minified code cannot show by reading (the order of slots around skinning, the
filtering of post-pass inputs) is what the spike in unit 2 settles on `0.1.0` itself.

The brief (section 4.5) left five things to establish:

| Question | Answer | Where |
|---|---|---|
| Custom geometry with our own vertex data | Yes: `Geometry3D` takes custom `attributes`; a `ShaderBit` declares the ones it reads | `src/geometry/Geometry3D.ts`, `examples/geometry_vertex-data` |
| Custom shader code in the engine's material | Yes: a `ShaderBit` fills named slots. The vertex template has `input`, `beforeTransform`, `afterTransform`, `end`; `gl_Position` is set before `afterTransform`, so a bit can replace it | `src/core/gl/shader/MaterialSystemGl.ts` |
| Several render targets in one draw | Yes: a `SceneOutput` is an extra texture the scene draw writes. WebGL2 guarantees 4 attachments. Unfilterable formats make the scene draw single-sample | `docs/architecture.md`, `examples/post_scene-outputs` |
| Depth in a post pass | Yes: an effect fragment calls `sampleDepth(uv)`. `linearDepth` and `viewPos` assume a perspective camera | `src/post-processing/effects/PostEffect.ts` |
| Fixed low resolution | Yes: `View3D.resolution` sets the texels the scene draws at; a camera can also draw into a `RenderTexture` | `src/__docs__/concepts/view3d.md` |
| View and projection from outside | Position, rotation, `mode`, `fov`, `zoom`, `orthographicSize`, `near`, `far` are settable; a raw matrix is not | `src/scene/cameras/Camera3D.ts` |
| Skinning | Linear blend, four joints, bone matrices in a texture, applied in the `input` slot to `position`, `normal` and `tangent` | `src/core/gl/bits/skinningBitGl.ts` |

Three limits found there, each with a plan in section 5:

- A shader bit holds its code twice, GLSL and WGSL. A bit that lacks one "runs none of its code
  on that renderer, and you get no error".
- Post-pass inputs are sampled with linear filtering (`FullscreenPass`).
- `examples/implementation-status.md` (dev build; the `0.1.0` guide says the same) lists open engine bugs: shadows ignore `alphaMode: 'mask'`
  (cut-outs cast solid quads), and a custom shadow shader cannot read the material's fields.

### 2.5 `@pmndrs/klipp`, MIT. Pinned: npm `@pmndrs/klipp@0.19.0`

The source was read at commit `c55d9c6`, which npm carries only as the canary
`0.20.0-canary-c55d9c68-20261125`. The build pins the release, `0.19.0` (npm's `latest`), and the
facts here were checked again in its tarball. The core entry (`.`) has no renderer in it and never
imports `three`: `three`, `react` and `vue` are optional peers used only by the `./three`,
`./react` and `./tres` entries. Its `CameraState` carries `position`, `quaternion`, `fov`,
`orthographicSize`, `near` and `far` (`dist/core/cameraState.d.ts`), which answers the brief's open
question. Pointer orbit, `KlippControls`, is in the core (`dist/core/controls/`), wired to the page
by the `./dom` entry, which also imports no `three`. There is no PixiJS adapter, so a small one is
written here.

### 2.6 Base mesh: MakeHuman, read from makehumancommunity/mpfb2 at `d9648f3`

- Licence, `LICENSE.md` section C: the base mesh, targets, rigs, poses, expressions and mesh JSON
  "have been released under CC0 1.0 Universal". Section D: the team "makes no claim whatsoever over
  output". The program code is GPLv3 and none of it is used.
- `src/mpfb/data/3dobjs/base.obj`: 19,158 vertices and 18,486 faces, with UVs. The `body` group is
  13,380 vertices and 13,378 faces; the rest is helper geometry and the joint cubes that place
  the bones.
- `rigs/standard/rig.default.json`: 163 bones, with `jaw`, `eye.L`, `eye.R`, face muscles, fingers
  and toes. Each bone's head and tail are placed from named joint cubes or vertices, so the
  skeleton follows the mesh when the mesh is reshaped. `rig.game_engine.json` has 53 bones and no
  face bones. Weights are CC0, with up to 8 influences on a vertex.
- `targets/`: 1,259 CC0 shape targets (sparse vertex offsets), including muscle, weight, height
  and proportion sets.

These are plain files. A script can read them with no Blender and no person.

### 2.7 This container

`bun` 1.4.4 runs the container's Playwright Chromium and gets WebGL2 with 8 draw buffers and
`EXT_color_buffer_float` (measured). So the look test can be driven and its pixels read in a cloud
container and in CI.

### 2.8 The KOF XIII references (brief, section 4.1)

All five were fetched on 2026-11-28. The pictures in them could not be read by a program, only
their text and captions; what only a picture shows is left to the owner's eye (AC23).

- **Sato, "Notes on Observing Pixel Art in KOF XIII"** (machine translation of the Japanese).
  Outlines "are mainly used on the shadow side and tend to be omitted on the light source side.
  However, overlapping objects may be emphasized with outlines even on the light source side."
  Colours: "For each color, 6 colors + 1 color for outlines", about 64 in all, and the count may
  go down but not up. "Base colors and shadow colors are clearly separated, like in anime-style
  art", with "basically no" second shadow; a thin in-between colour sits between base and shadow,
  mostly on skin. Shadows cast by arms "do not seem to have anti-aliasing". The standing height is
  "approximately 220px", head top to back foot. It does not say which side of an edge an outline's
  colour comes from, only that each colour family has one outline colour.
- **4Gamer interview.** Each character has a posing-only 3D model; it is posed, lit and output as
  a 2D frame, then drawn over. The 3D light is diffuse toon shading only; highlights are placed by
  hand. At run time the sprites are not lit: colour changes are "programmatic colour operations".
- **PlayStation Blog, Kei Yamamoto.** "We posed them, added lighting, and then outputted them as
  2D frames", then added "hand-drawn (dot-pixel) illustration-like expressions and shadows".
- **SNK gallery.** "Subtle color variation to reflect background tones": the sprite's colours
  shift with the stage. No technical detail.
- **Kikuchi 2013, page 4.** A KOF XIII standing sprite is 128 x 227 pixels, shown at twice its
  size on screen; a KOF 2002 one is 59 x 103.

What the passes take from them: outlines on the shadow side, thinned or dropped on the lit side,
kept where parts overlap (5.5 step 4); one hard base and shadow split with no blending and no
anti-aliasing, cast shadows included (5.5 steps 1 and 2, AC9); a diffuse-only key light (5.5 step
2); at most 6 steps on a ramp, with the outline colour belonging to the ramp (5.2 step 5, AC12);
220 art pixels standing (5.6). Hand-placed highlights and stage tints are later milestones
(section 7).

## 3. Choices

Each is a choice the brief leaves to the builder (section 15) or asks to be stated (section 4.2.1).
The coordinator records them in `docs/superpowers/history.md`.

1. **Base mesh:** the MakeHuman base mesh `hm08` with its `default` rig (163 bones), CC0, read
   from MPFB's data files at `d9648f3` and vendored with its licence text. Why: it is the only
   candidate read that is CC0, rigged with face and finger bones, carries UVs for the painted eyes,
   brings CC0 shape targets for the reshaping system, and can be fetched and converted by a script.
   Quaternius Universal Base Characters (CC0) was the runner-up: its download goes through a
   store page and its pages name no face bones. Mixamo and SMPL are not open licences.
2. **Skinning:** linear blend, the engine's own. Why: it is what glTF tools apply to
   `JOINTS_0` and `WEIGHTS_0`, so an export looks the same elsewhere, and it allows bone scale,
   which reshaping needs. Dual quaternion is not ported.
3. **Draw method:** one skinned `Mesh3D` whose geometry has four vertices per splat. No sort, no
   blending: alpha test and the depth buffer.
4. **Lighting:** per art pixel, after the vote, from the normal buffer. The result is an index
   into the material's ramp, so a colour off a ramp cannot be produced.
5. **Renderer backend for the look test:** WebGL2 only, asked for by name. Why: every phone has it,
   CI's browser has it, and the engine silently skips a bit with no WGSL. The WGSL twins are a
   queued item (section 8), not part of this milestone. Easy to change: the passes are the same.
6. **Splat budget:** 48,000 splats for the body at the default size, which is also the largest,
   a cap of 64,000, plus at most 4,000 for the ground. Section 5.7 has the sum.
7. **The look test's splat file** is a private build output, not the saved character format.
   `src/format/**` is not touched.

### What is ported from Spark, and what is written fresh

| Piece | Source | Why |
|---|---|---|
| Covariance projection to a screen ellipse, perspective and orthographic | Ported from `splatVertex.glsl`, with Spark's MIT notice | It is the part that makes a splat a gaussian and it is exact |
| Hard cut-off disc | Written fresh, a few lines | Spark blends; this project is opaque |
| Skinning | Not ported: the engine's linear blend, extended to turn the covariance | Choice 2 |
| Sorting, packed splat storage, Dyno, editing, procedural splats | Not ported in this milestone | The depth buffer sorts; the rest belongs to later milestones |
| Surface sampling and weight transfer | Written fresh, after the method in cobanov's MIT converter | It reads glTF and textures; ours reads MakeHuman files, regions and ramps |
| Vote, outline, shading passes | Written fresh, after the method in cobanov's `post.js` | Ours work on ids and ramps, not on colours |

## 4. Acceptance criteria

The build is done when every line holds. Each names what checks it. "Journey" is a browser test
that drives the built app in Chromium with WebGL2 and reads the canvas pixels. The three sizes are
the device matrix: small phone 360 x 640, tablet 768 x 1024, computer 1440 x 900.

**The conversion**

- AC1. `bun run build:body` writes the splat file and the skeleton from the vendored MakeHuman
  files with a fixed seed. Two runs give identical bytes. *Unit test: hash of two runs.*
- AC2. The body has between 40,000 and 64,000 splats. Every splat has a unit normal, a unit
  rotation, at most 4 bone weights that sum to 255, a material id and a part id that exist.
  *Property test over every splat (plain loops, no new library).*
- AC3. Weight transfer is right: for 2,000 seeded splats and 3 poses, the splat centre skinned on
  the CPU lies within 0.5% of body height of the source mesh surface skinned the same way.
  *Unit test.*
- AC4. No holes, and nothing outside: in the bind pose, from 6 fixed camera angles, at each of the
  3 body sizes, with the ground hidden and outlines off, the solid art pixels are compared with a
  mask the test rasterises from the reshaped source mesh. (a) At least 99.5% of the pixels of the
  mask shrunk by one art pixel are solid. (b) Every pixel on the mask's edge has a solid pixel
  within one art pixel of it, so no edge gap is wider than one pixel. (c) No solid pixel lies
  more than one art pixel outside the mask. *Journey.* The edge is checked apart from the inside
  because splats there are edge-on and the 2-of-4 vote drops part-covered pixels: a missing edge
  pixel is not a hole.
- AC5. The vendored files carry MakeHuman's licence text, and the file ported from Spark carries
  Spark's MIT notice. *Unit test reads the headers.*

**The picture**

- AC6. One art-pixel grid: the canvas is drawn at art resolution and scaled up by a whole number
  `m` of device pixels with nearest-neighbour. Every art pixel is one flat colour. *Journey, at
  the 3 device sizes and at device pixel ratios 1, 2 and 2.625: the canvas backing store is 264
  tall and at most 352 wide; the canvas's `devicePixelContentBoxSize` equals the backing size
  times `m` exactly, both ways; `m` is a whole number, 1 or more.*
- AC7. Only ramp colours: every opaque pixel of the canvas is exactly one of the ramp colours in
  use, in every pose and view the screen offers and at each of the light's 8 stops (5.5), with
  outlines on and off.
  *Journey: set of canvas colours is a subset of the ramp table.*
- AC8. Only DUEL: every ramp colour is one of the 256 DUEL colours. *Unit test against the
  vendored palette.*
- AC9. Hard edges: no pixel is partly transparent. Alpha is 0 or 255. *Journey.*
- AC10. Banded light: turning the key light changes which ramp step pixels take. With the light
  in front, lit steps cover more pixels than with the light behind. *Journey: step histogram at
  two light directions.*
- AC11. Cast shadow: in the test pose `guard` (5.8), front view, light at the upper-left stop, the
  raised arm is between the light and the torso. Torso pixels in the arm's shadow are at least one
  ramp step darker than with the shadow off, and there is a shadow region on the ground.
  *Journey: compare two fixed windows of pixels, one on the torso and one on the ground, with
  shadow on and off. The windows' places are constants in the test, set from the pose.*
- AC12. Outlines are ramp-coloured: every outline pixel is the darkest step, or one step darker
  than the pixel's shaded step, of the ramp of the material the pixel belongs to (the owner's
  answer to D1, section 7). No outline pixel is black unless black is on that
  ramp. *Journey: the outline mask comes from a debug view; colours checked against the ramp
  table.*
- AC13. Outlines are selective: in the `guard` pose, front view, light at the upper-left stop, the
  silhouette's side facing the key light has fewer outline pixels than the side facing away, and
  where the forearm crosses the torso there are outline pixels along the overlap. *Journey:
  counts in three fixed windows (lit side, shadowed side, forearm over torso).*
- AC14. Skinned to a pose: the screen offers 3 poses (arms out, standing, crouching). Each changes
  the silhouette, and each passes AC4's three checks, with (a) at 99%, from the front and
  three-quarter views at the largest size, where a splat covers the most pixels and holes are
  most likely. *Journey.*
- AC15. Any angle, any size: dragging turns the body, and so do the arrow keys when the plate has
  focus. A size control changes how many art pixels tall the standing body is: 110, 165 or 220,
  each within 4 pixels. The default is 220. The art pixel is the same size on screen at all three.
  The whole body is inside the plate, with at least 2 art pixels to spare on every side, in every
  pose, view and size, at the 3 device sizes. *Journey.*
- AC16. Approved pictures, 12 in all, in `tests/golden/look/`, compared exactly by CI: the plate
  alone in the front, three-quarter and isometric views of the standing pose at the 3 body sizes
  (9), and the whole screen at the 3 device sizes (3). The camera, pose and light are fixed for
  these shots. Every picture is recorded by a CI run, in the same pinned image that compares it,
  and committed from that run's artifact, never from another machine. *Journey; the pictures wait
  for the owner on the screens page, as `visual-check` says.*

**The screen**

- AC17. The screen matches the sketch in section 6, at 360 and 1440 wide. No two controls overlap
  at the 3 sizes. Every control, the plate included, works with the keyboard alone and shows focus
  for keyboard focus only. Every word passes the
  drunk-grandma test. All text is English. *Journey for overlap and keyboard; the design round for
  the words.* Outside the plate, every colour on the screen is one of combination 321's four
  (section 6), and text on the ground measures at least 7 to 1. *Journey reads the computed
  colours and the contrast.* Control edges, the knob, the ticked state and the focus ring measure
  at least 3 to 1 against their neighbours. *Journey, from the pixels.*
- AC18. States: while the body loads the plate says "Loading"; if the browser has no WebGL2 or the
  file fails to load, the plate says what happened and what to do next, and a "Try again" button
  reloads it. *Journey with WebGL2 turned off and with the file blocked.*
- AC19. No Three.js: neither `three` nor `@sparkjsdev/spark` is in `package.json` or the lockfile.
  *Unit test.*

**Speed and phones**

- AC20. Budgets hold. *Journey on the computer profile reads the counters the screen exposes for
  tests:* at most 68,000 splats drawn, a shadow map of at most 1024 x 1024, at most 3 colour
  attachments, no float render target, a scene target of at most 704 x 528. *Unit test:*
  `body.splats` is at most 2,500,000 bytes.
- AC21. Load and response. The budgets (brief section 15 leaves them to the builder): the first
  picture within 3 seconds of opening the screen, and the new picture within 100 milliseconds of
  a key press or a drag step. *Journey at the computer size measures both, and the median frame
  time, and writes them to the pull request.* On the cloud container's software renderer these
  numbers are evidence only, never a pass. They count as met on a device only when measured on
  that device (AC22); "Show speed" shows all three.
- AC22. A phone is measured by the owner by hand, on the preview link, with the "Show speed"
  switch: frames per second over 10 seconds while turning the body (target 30 or more), the load time and
  the response time (AC21's budgets), and whether the picture looks the same as on the computer. Until
  the owner has done it, the phone is reported as not measured, never as met. The steps are
  written in the pull request.

**The comparison**

- AC23. The pull request carries one comparison sheet: this renderer's 3 views beside
  `docs/reference/owner-reference-frame0.png`, with links to the brief's KOF XIII references. KOF
  images are linked, never copied into this public repo.

## 5. Design

### 5.1 Layout in the repo

```
assets/makehuman/            vendored CC0 inputs: base.obj, rig.default.json, weights.default.json,
                             the targets used, LICENSE.md, LICENSE.ASSETS.md, SOURCE.md (commit, paths)
src/lib/                     maths, seeded random, binary read and write. No feature logic
src/model/                   what a splat set and a skeleton are, in memory; ramps; the DUEL palette
src/convert/                 authoring only, runs in bun: MakeHuman reader, shape targets, sampler,
                             weight transfer, region labels, the look test's splat file writer
src/render/                  the splat renderer: geometry builder, splat material and its bits,
                             scene outputs, the vote, shade, outline passes, the pixel-grid sizing,
                             the Klipp camera adapter
src/look/                    the look test screen (React) and its poses
scripts/build-body.ts        thin wrapper over src/convert
tests/                       mirrors src/; tests/journeys/ drives the built app; tests/golden/look/
tests/architecture.test.ts   layer order, lowest first: lib, model, convert, render, look
docs/superpowers/features.md the feature map: one line per journey with its test
tests/features.test.ts       fails when a line of the feature map names no test that exists
```

`src/render` never imports `src/convert` or `src/look`. `src/convert` is never imported by the
app: the app loads the file it wrote.

### 5.2 Conversion

1. **Read.** `base.obj` (the `body` group only), the default rig, its weights. Bone heads and tails
   come from the joint cubes, as MakeHuman places them.
2. **Reshape.** Apply a fixed list of shape targets with weights to move the mesh toward the
   KOF-like set (tall, long legs, broad shoulders, defined muscle), then recompute the bones from
   the moved joint cubes. The list lives in one data file, `src/convert/proportions/kof.ts`. This
   is the first, fixed use of the reshaping system; sliders come in a later milestone.
3. **Sample.** Triangulate, then scatter points with a seeded generator at spacing `h`: a jittered
   lattice on large triangles, probabilistic on small ones, as cobanov's converter does. `h` is
   chosen so one splat covers 0.8 of an art pixel of surface at 220 art pixels tall, the largest
   size the screen offers. Smaller sizes only pack splats closer.
4. **Per splat:** position; normal, interpolated from the mesh; rotation, the normal as the thin
   axis; scale `(0.66h, 0.66h, 0.3h)`; the four strongest bone weights blended from the triangle's
   corners and renormalised to sum to 255; the mesh UV, kept for the painted eyes later; a part id
   from the strongest bone (head, torso, each arm, hand, leg and foot); a material id.
5. **Materials for the look test:** skin (5 steps), shorts (4 steps), ground (4 steps), inside
   Sato's limit of 6 (2.8). The shorts
   are a region of the body painted as a second material, so the test shows two materials
   meeting. They are not a garment part.
6. **Ground:** a disc of surfels made in code, in the same file format, as its own part.
7. **Write** `public/look/body.splats` and `public/look/body.skeleton.json`. They are build
   outputs, ignored by git, built before `dev`, `build` and the journeys. The converter runs in
   bun, so every CI job that runs `pnpm build` needs bun: pull request A adds it (section 8).

### 5.3 Drawing a splat

One `Mesh3D` with a skeleton. Its geometry has four vertices per splat:

- `aPosition`: the real corner of a small square lying on the surface, whose half-side is the
  disc's radius (`0.33h`). The square is what the shadow pass casts: it is 1.27 times the disc's
  area, and its corners reach 0.14h past the disc, under a fifth of an art pixel. The engine's own passes that
  know nothing about splats (shadow casting, picking) therefore still see solid geometry.
- `aJoints`, `aWeights`: the same on all four corners, so the engine skins them natively.
- `aCentre`, `aAxisU`, `aAxisV` (the disc's two half-axes, from scale and rotation), `aCorner`,
  `aIds` (material, part): what the splat bit reads.

The splat bit, in the main pass only:

- Vertex, `afterTransform`: skin `aCentre` and the two axes with the same blended bone rows the
  engine just used, form the 3D covariance, project it to the screen ellipse (the port from
  Spark), and replace `gl_Position` with the ellipse's corner at the centre's depth. A splat
  facing away from the camera by more than a small margin is dropped. A minimum radius of 0.7 of a
  sample stops single splats flickering.
- Fragment: discard outside the unit disc. No blending. Depth test and depth write on.

If the spike (step 2 of the plan) finds the engine will not let a bit do this, the fallback is the
quad as it stands: `aPosition` already draws a surface-aligned hard quad with no custom vertex
code. The look is then judged with that, and the difference is reported.

### 5.4 Buffers

The scene draws at 2 samples per art pixel each way. It writes, single-sample:

| Buffer | Format | Holds |
|---|---|---|
| ids | `rgba8unorm` | material id, part id, key-light shadow (0 or 1), coverage |
| normal | `rgba8unorm` | world normal, packed |
| depth | the engine's depth | read with `sampleDepth` |

That is 3 colour attachments with the engine's own colour, inside WebGL2's guaranteed 4, and no
float target, so no phone is ruled out. Ids are read at texel centres and rounded, so linear
filtering cannot mix two ids.

The shadow bit comes from the engine's own directional light and shadow map, sampled where the
material is drawn, so the engine's lights and shadows are reused. Fallback if the engine's shadow
lookup cannot be reached from a bit: a second orthographic `Camera3D` at the light draws depth
into a `RenderTexture`, and the shade pass compares against it.

### 5.5 The passes after the scene

All run per art pixel: the cell is `floor(pixel / 2)`, and every sample in a cell writes the same
value, so the last copy onto the canvas is exact.

1. **Vote.** Solid when at least 2 of 4 samples are covered. The winning (material, part) pair is
   the one most samples hold; ties go to the nearest. Normal: the mean over the winning samples.
   Depth: the nearest winning sample. Shadow: the majority. Depth is turned into distance from
   the camera in world units before it is compared, from the camera's `near`, `far` and `mode`:
   the perspective formula for the front and three-quarter shots, a straight line for the
   orthographic one. The engine's `linearDepth` assumes perspective, so it is not used.
2. **Shade.** `light = ambient + key * max(dot(normal, toLight), 0)`, diffuse only as in KOF
   XIII's own 3D stage (2.8), then a drop of one step in shadow. The key light turns around the
   body in 8 stops, 45 degrees apart; the slider has those 8 positions. The step is `floor(light * steps)`, clamped. The colour is read from the ramp texture:
   one row per material, one texel per step.
3. **Clean.** A pixel whose step differs from all four neighbours of the same material and part
   takes their majority step. One switch on the screen turns it off, so the owner can judge it.
4. **Outline.** Selective, after Sato's study of KOF XIII (2.8):
   - *Silhouette:* a solid pixel with background on one to three sides. On the shadowed side (its
     step is in the lower half of its ramp) it takes the darkest step of its own material's ramp.
     On the lit side it takes one step darker than its shade, or no line at the top step.
   - *Overlap:* a pixel whose neighbour has another part id and is nearer by more than 2% of the
     body's height takes the darkest step of its own ramp. The line is drawn on the part behind.
   - *Material edge:* a pixel whose neighbour is another material at about the same depth takes
     one step darker.
   The brief says the colour comes from "the dark end of the neighbouring material's ramp". That
   can be read two ways. The owner chose (D1, section 7): a line takes its colour from the ramp of
   the material it is drawn on, which is what Sato's "6 colors + 1 color for outlines" for each
   colour describes.
5. **Present.** Transparent where nothing is solid, so the paper plate shows behind.

A debug switch for tests shows the step index, the outline mask or the ids instead of the colour.

### 5.6 The pixel grid

The plate is always 264 art pixels tall, and between 240 and 352 wide.

1. The page lays out a box for the plate. Its size in device pixels is read from
   `devicePixelContentBoxSize` (where a browser lacks it, CSS size times the pixel ratio, rounded).
2. `m = max(1, floor(box height in device pixels / 264))`. `W = min(352, floor(box width in
   device pixels / m))`.
3. The canvas backing store is `W x 264`. Its CSS size is set to exactly `W * m` by `264 * m`
   device pixels (that many divided by the pixel ratio, in CSS pixels), centred in the box with
   the offset rounded to whole device pixels, so the browser cannot snap it a pixel off, with
   `image-rendering: pixelated`. So backing times `m` is the canvas's device size exactly, at any
   pixel ratio, and the paper shows in what is left of the box.
4. The layout keeps the box at least 264 CSS pixels tall and 240 wide at every size in the device
   matrix, so `m` is never forced below 1 and `W` is never under 240.
5. The 3D view draws at twice the canvas resolution for the 4 samples: at most 704 x 528.

The body is sized by the camera: the standing pose is 110, 165 or 220 art pixels tall. The
setting moves the camera, never the grid. 220 is the default and the largest, because a 264-tall
plate is what a small phone has room for at a whole-number scale; arms out at 220 spans about 220
art pixels, inside the 240 minimum width. A body taller than the plate needs a bigger viewport,
which the product's own screens bring later.

### 5.7 Budgets

- Surface: a 220 pixel tall adult has about 30,000 square art pixels of skin. At one splat per
  0.64 square pixel that is about 47,000 splats; the target is 48,000, the cap 64,000.
- Vertices: at most 272,000. Geometry memory: about 15 MB at 56 bytes a vertex.
- Download: the splat file is at most 2.5 MB before compression.
- Targets: the plate is 264 art pixels tall and 240 to 352 wide on every device (5.6), so the
  scene is drawn at 704 x 528 samples at most, with three 8-bit colour attachments and depth:
  about 6 MB.
- Time: first picture within 3 seconds; a new picture within 100 milliseconds of a key or a drag
  step; 30 frames a second on the owner's phone (AC21, AC22).
- Shadow map: 1024 x 1024 on a computer, 512 x 512 when the plate is under 400 CSS pixels wide.
  One light, no cascades.
- If the owner's phone is under 30 frames a second, the ladder is, in order: 1 sample per art
  pixel; then draw every second splat at 1.41 times the radius. Each rung is a switch the screen
  already has under "Show speed".

### 5.8 Camera

Klipp's core drives the camera. `src/render/klippCamera.ts` copies `klipp.shot.position`,
`quaternion`, `fov` and `orthographicSize` onto `Camera3D` each frame. Three shots: front
(perspective, 20 degrees), three-quarter (perspective, 20 degrees), isometric (orthographic, as in
the GIF). Dragging orbits, through Klipp's own `KlippControls` and its `./dom` entry, neither of which
imports Three.js (2.5). With the plate focused, the left and right arrow keys turn the body 15
degrees and the up and down keys tilt the camera 10 degrees, through the same controls.

Poses: standing, arms out and crouching are on the screen. A fourth, `guard` (the right arm
raised toward the upper left, the left forearm across the torso), is for tests only, reached with
`?pose=guard`, so AC11 and AC13 have an arm between the light and the torso and a forearm over
the torso for certain.

### 5.9 Risks

| Risk | What shows it | What then |
|---|---|---|
| A bit cannot replace `gl_Position`, or cannot see the skinning rows | Spike, step 2 | The surface quad fallback (5.3) |
| The engine tone-maps or gamma-encodes the output, so ramp colours arrive changed | AC7 fails | Present through a pass that writes the ramp texel untouched; view tone mapping off |
| Linear filtering mixes ids | AC7 or AC12 fails at part edges | Read with `texelFetch` in a custom pass |
| The engine's shadow lookup is not reachable, or casters ignore the splat bit | AC11 fails | The light-camera fallback (5.4) |
| 163 bones or 272,000 skinned vertices are slow on a phone | AC22 | The ladder (5.7); then the 53-bone rig for the body with face bones kept |
| Free splats give noisy outlines (brief, section 14) | AC13, the owner's eye | The clean pass; outline from part ids and depth, never from colour |
| `@pixi/3d` 0.1.0 differs from the dev build that was read | The spike, run on 0.1.0 | The fallbacks above; the pre-release is not used |
| A dependency changes under us | A version bump breaks a test | Exact versions pinned in `package.json` |
| A browser lacks `devicePixelContentBoxSize` | The owner's phone shows uneven pixels (AC22) | Reported once; the rounded size is used there |

## 6. The screen

One main thing: the plate. One main action: turn the body, by dragging or, with the plate
focused, with the arrow keys. The plate takes focus in tab order, shows a focus ring for keyboard
focus, and is named "Body. Drag or use the arrow keys to turn." Everything else is a labelled
switch.

```
Small phone, 360 wide                 Computer, 1440 wide

+----------------------------+        +--------------------------------------+-----------+
| Look test                  |        | Look test                            | View      |
+----------------------------+        +--------------------------------------+ (o) Front |
|                            |        |                                      | ( ) Angle |
|                            |        |                                      | ( ) Above |
|          the plate         |        |                                      |           |
|      (drag to turn)        |        |              the plate               | Pose      |
|                            |        |           (drag to turn)             | (o) Stand |
|                            |        |                                      | ( ) Arms  |
+----------------------------+        |                                      | ( ) Crouch|
| View  [Front][Angle][Above]|        |                                      |           |
| Pose  [Stand][Arms][Crouch]|        |                                      | Light  <> |
| Light [ <------o------> ]  |        |                                      | Size   <> |
| Size  [Small][Medium][Big] |        |                                      | [x] Lines |
| [x] Lines  [x] Shadow      |        |                                      | [x] Shadow|
| [x] Tidy   [ ] Show speed  |        |                                      | [x] Tidy  |
+----------------------------+        +--------------------------------------+ [ ] Speed |
                                                                             +-----------+
```

Colours (the owner's answer to D2, section 7): Wada combination 321 from Volume 1, read from the
digitised dataset mattdesl/dictionary-of-colour-combinations at `c142bd0` (MIT), which is a
digitisation and not the book. `REVIEW.md` and the brief name Volume 2; Volume 2's combinations
are not published where a session can read them, so the owner allowed Volume 1 for this one test
screen. The rules are not changed. The build's pull request names the exception for its reviewer.

| Colour | Hex | Used for |
|---|---|---|
| Sulpher Yellow (the dataset's spelling) | `#f5ecc2` | The paper ground and the plate |
| Deep Slate Olive | `#253122` | All text; every control's border; the slider's knob outline; the tick mark; the focus ring; the chosen button. 11.5 to 1 on the ground (measured) |
| Salvia Blue | `#97acc8` | Accent, a fill only, always inside an olive outline: the knob's inside, a ticked box's inside |
| Light Brown Drab | `#b59392` | Accent, a fill only, always inside an olive outline: the slider's track |

Text is only ever Deep Slate Olive on Sulpher Yellow, or the reverse. The two accents never carry
text and never mark a state or an edge alone: against each other they measure 1.2 to 1, and
against the ground about 2 to 1, too faint to see by. So a ticked box shows an olive tick, the
knob and the track have olive outlines, and the focus ring is olive. Every colour lives in one file, `src/look/colours.ts`, with the combination number in it.
The screen shows the swatch card "Combination 321" with the four names, as the brief's section 12
asks of every screen. No other colour is used outside the plate.

## 7. Boundaries

In: everything in sections 4 to 6.

Out, each for a later milestone: the saved character format; hair, clothes and accessories as
parts; painted eyes; highlight marks; springs; clip playback and stepped frames; IK; extra lights
and stage tints; sculpting; any call to Claude or fal.ai; accounts and sign-in; WebGPU; the game
runtime package; the Wada interface.

Not changed: `CLAUDE.md`, `REVIEW.md`, the shared skills, the hooks. The repo's own `verify` skill
is filled in for the first time in the build pull request, since the first screen exists then.

Dependencies added, all named by the brief or the stack: `pixi.js`, `@pixi/3d`, `@pmndrs/klipp`
(app), `playwright` (tests). Exact versions, pinned: `pixi.js@8.23.0`, `@pixi/3d@0.1.0`,
`@pmndrs/klipp@0.19.0`, and the `playwright` version that matches the CI image. Nothing else.

Product decisions, each asked of the owner as a card on 2026-11-28. Both are answered; none is
open.

- **D1. Which ramp an outline takes.** Answered by the owner, 2026-11-28 19:35 UTC: the ramp of
  the material the line is drawn on. AC12 and 5.5 step 4 are written that way and stand.
- **D2. The test screen's colours.** Answered by the owner, 2026-11-28 19:40 UTC, replacing the
  answer of 19:35 (plain cream and ink): Wada combination 321 from Volume 1, as an exception for
  this one test screen, because Volume 2 cannot be read online. Section 6 has the colours.

## 8. Plan

Two pull requests. The first is small and lane 3, because a code change that needs a CI change
lands the CI change first. The second is the build.

### Pull request A: CI can run the browser tests (lane 3; standing permission of 2026-11-28 covers it)

Workflow changes, plus the one test that proves them:

- A new `journeys` job, in the Playwright image pinned by digest, with bun added. It builds the
  app, then runs `tests/journeys/` in 6 pieces (Settings), as a matrix. A small script deals the
  files into pieces by the times `main` records, evenly when there are none. Each piece uploads
  the list of files it ran, and its screenshots and any new or changed pictures as an artifact.
- A `journeys-ran` step fails unless the 6 lists together are exactly the files in
  `tests/journeys/`.
- The `build` job gets `oven-sh/setup-bun`, as `lint`, `typecheck` and `test` already have, so
  `pnpm build` can run `build:body`.
- The gate requires `journeys` wherever it requires `test`.
- The `test` job leaves `tests/journeys/` out: `bunfig.toml` sets the tests' root to `./tests`,
  so `bun test --bail` would otherwise run the journeys with no built app and no pinned browser.
  The job's command becomes `bun test --bail --path-ignore-patterns 'tests/journeys/**'`, and
  the `journeys` job names its files outright. If bun's flag does not behave so, the journeys
  move to a root of their own, `journeys/`, outside `./tests`, and every path here follows.
- One journey, `tests/journeys/browser.test.ts`: it opens the built start page, reads its heading
  and asks Chromium for a WebGL2 context. It fails when no browser starts or WebGL2 is missing.

Check: that journey passes in CI, in the `journeys` job only: the `test` job's log lists no
`tests/journeys/` path, shown in the pull request; the `journeys-ran` step is shown failing on a run where one
piece is made to skip a file, then passing; the `build` job prints bun's version. Pull request B
then needs no workflow change.

### Pull request B: the look test (lane 2), one implementer, in this order

Each unit: what it waits on, the files it owns, its output, its check. Test first in every unit.

| # | Unit | Waits on | Owns | Output | Check |
|---|---|---|---|---|---|
| 1 | Skeleton of the feature | A | `tests/architecture.test.ts`, `docs/superpowers/features.md`, `tests/features.test.ts`, `tests/journeys/look.test.ts` (failing), `package.json` | The hardest-to-fool test exists and fails for the right reason: the plate has no solid pixels. The feature map has its own test: each line names a test file that exists | AC19; `tests/features.test.ts` passes and fails when a line's test is removed; the journey fails on AC4 |
| 2 | Engine spike | 1 | `src/render/spike/` (deleted in unit 10), a table in the pull request body | One quad drawn by a bit that replaces `gl_Position`, skinned, writing 2 scene outputs, read back by a post pass, with a shadow bit; each of 5 questions answered yes or fallback, on `@pixi/3d@0.1.0`: can a bit replace `gl_Position` after skinning and read the bone rows; do ramp colours arrive unchanged; can ids be read unmixed; can a bit reach the engine's shadow lookup; do the squares cast the shadow | A journey reads the expected pixel values for each question |
| 3 | Model types and palette | 1 | `src/lib/`, `src/model/` | Splat set, skeleton, ramps, DUEL | AC8, unit tests |
| 4 | Conversion | 3 | `assets/makehuman/`, `src/convert/`, `scripts/build-body.ts` | The splat file and skeleton | AC1, AC2, AC3, AC5 |
| 5 | Splat drawing | 2, 4 | `src/render/geometry.ts`, `splatBit.ts`, `splatMaterial.ts`, `outputs.ts`, `pixelGrid.ts` | The body on the plate as flat ids | AC4, AC6, AC9 |
| 6 | Vote and shade | 5 | `src/render/passes/vote.ts`, `shade.ts`, `ramps.ts` | Banded light and shadow | AC7, AC10, AC11 |
| 7 | Clean and outline | 6 | `src/render/passes/clean.ts`, `outline.ts` | Selective outlines | AC12, AC13 |
| 8 | Poses and camera | 5 | `src/look/poses.ts`, `src/render/klippCamera.ts` | 3 poses and the test pose, 3 shots, orbit by drag and by keys, size | AC14, AC15 |
| 9 | The screen | 6, 7, 8 | `src/look/`, `src/App.tsx`, `.claude/skills/verify/SKILL.md` | The screen in section 6, its states, the speed readout | AC17, AC18, AC20, AC21 |
| 10 | Pictures and comparison | 9 | `tests/golden/look/`, the comparison sheet, the pull request body | 12 pictures recorded by CI, the sheet, the phone steps | AC16, AC22, AC23; spike folder gone |

Units 3 and 4 need nothing from unit 2 and can be done while the spike's journeys run. There is
one writer on the branch, so the order above is the order of work.

Then, as `CLAUDE.md` and `release` say: `verify` drives the screen at the 3 sizes; the draft opens
with `## Lane`, `## Acceptance criteria`, `## Reaches`; one fresh reviewer; fixes; the design round;
the pictures go to the owner on the screens page; merge with a merge commit.

### Tracking

The implementer ticks these and keeps the percentage current.

Progress: 0%

- [ ] A. CI runs a browser, merged
- [ ] 1. Feature skeleton and the failing journey
- [ ] 2. Engine spike: 5 answers recorded
- [ ] 3. Model types and DUEL
- [ ] 4. Conversion: AC1, AC2, AC3, AC5
- [ ] 5. Splat drawing: AC4, AC6, AC9
- [ ] 6. Vote and shade: AC7, AC10, AC11
- [ ] 7. Clean and outline: AC12, AC13
- [ ] 8. Poses and camera: AC14, AC15
- [ ] 9. The screen: AC17, AC18, AC20, AC21
- [ ] 10. Pictures, comparison sheet, phone steps: AC16, AC22, AC23
- [x] D1 answered by the owner: the ramp the line is drawn on
- [x] D2 answered by the owner: Wada combination 321 (Volume 1) on this screen
- [ ] Review passed, design round done, pictures approved, merged

### Lessons carried

`REVIEW.md` and `history.md` hold no lessons yet. From the sources read: record with an even art
pixel size for video (cobanov); do not use Spark's `setBoneQuatPos` rest-pose assumption (not
ported, so it cannot bite); check colours arrive unchanged through a render target (cobanov's
"colours came out dark", risk row 2).

## 9. Reported, not fixed

- A body taller than 220 art pixels does not fit a small phone's plate at a whole-number scale
  (5.6). The look test stops at 220; larger sizes belong to the product's own viewport.
- Safari may lack `devicePixelContentBoxSize`; the grid then rests on a rounded size (5.9).
- After this milestone: WGSL twins of every bit, so the renderer also runs on WebGPU. A queue line
  for the coordinator, before the runtime package.
