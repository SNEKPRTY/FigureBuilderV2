# Look test: design and plan

Milestone 1 of the brief (`docs/superpowers/brief.md`, section 13). Staged path. This document is the
brief for the build: the outcome, the acceptance criteria, the boundaries and the plan.

- Written 2026-11-28 from `claude/kit-setup` at `d1162fe`.
- Lane of this document: 1. Lane of the build it plans: 2 (`src/render/**`, `src/model/**`,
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
  30,592,550 bytes. Measured sha256 `81842cc5bc2155676250e9cf56deaeb9a31de3b64057f0a6ff49ac6f4774b7b9`.
  `docs/reference/README.md` records a different hash (`747f724b...`); see Reported, section 9.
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

### 2.4 `@pixi/3d` at `27e4847` (version 0.1.0, needs `pixi.js` 8.23.0 or later), MIT

The brief (section 4.5) left five things to establish. Read from source:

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
- `examples/implementation-status.md` lists open engine bugs: shadows ignore `alphaMode: 'mask'`
  (cut-outs cast solid quads), and a custom shadow shader cannot read the material's fields.

### 2.5 `@pmndrs/klipp` at `c55d9c6` (version 0.20.0), MIT

The core has no renderer in it. `klipp.shot` carries `position`, `quaternion`, `fov` and
`orthographicSize` (`src/core/cameraState.ts`), which answers the brief's open question. There is
no PixiJS adapter, so a small one is written here.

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
6. **Splat budget:** 48,000 splats for the body at the default size, a cap of 64,000, plus at
   most 4,000 for the ground. Section 5.7 has the sum.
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
- AC4. No holes: in the bind pose, from 6 fixed camera angles at the default size, at least 99.5%
  of the art pixels inside the source mesh's own silhouette are solid. *Journey, against a mask
  rasterised from the mesh by the test.*
- AC5. The vendored files carry MakeHuman's licence text, and the file ported from Spark carries
  Spark's MIT notice. *Unit test reads the headers.*

**The picture**

- AC6. One art-pixel grid: the canvas is drawn at art resolution and scaled up by a whole number
  of device pixels with nearest-neighbour. Every art pixel is one flat colour. *Journey: the
  canvas backing size times the scale equals the plate's device size, at the 3 sizes and at device
  pixel ratios 1, 2 and 2.625.*
- AC7. Only ramp colours: every opaque pixel of the canvas is exactly one of the ramp colours in
  use, in every pose, view and light direction the screen offers, with outlines on and off.
  *Journey: set of canvas colours is a subset of the ramp table.*
- AC8. Only DUEL: every ramp colour is one of the 256 DUEL colours. *Unit test against the
  vendored palette.*
- AC9. Hard edges: no pixel is partly transparent. Alpha is 0 or 255. *Journey.*
- AC10. Banded light: turning the key light changes which ramp step pixels take. With the light
  in front, lit steps cover more pixels than with the light behind. *Journey: step histogram at
  two light directions.*
- AC11. Cast shadow: with the arm raised between the light and the torso, torso pixels in the
  arm's shadow are at least one ramp step darker than with the shadow off, and there is a shadow
  region on the ground. *Journey: compare a fixed window of pixels with shadow on and off.*
- AC12. Outlines are ramp-coloured: every outline pixel is the darkest step, or one step darker
  than the pixel's shaded step, of its own material's ramp. No outline pixel is black unless black
  is on that ramp. *Journey: the outline mask comes from a debug view; colours checked against the
  ramp table.*
- AC13. Outlines are selective: on the silhouette, the side facing the key light has fewer outline
  pixels than the side facing away, and where the forearm crosses the torso there are outline
  pixels along the overlap. *Journey: counts in fixed windows.*
- AC14. Skinned to a pose: the screen offers 3 poses (arms out, standing, crouching). Each changes
  the silhouette, and each still passes AC4's hole check at 99% from the front and three-quarter
  views. *Journey.*
- AC15. Any angle, any size: dragging turns the body and a size control changes how many art
  pixels tall it is (110, 220, 330). At 330 the art pixel is the same size on screen as at 220.
  The default is 220 art pixels tall, within 4 pixels. *Journey.*
- AC16. Approved pictures: 9 pictures (front, three-quarter and isometric views of the standing
  pose, at the 3 sizes) are in `tests/golden/look/` and CI compares them exactly. The camera, pose
  and light are fixed for these shots. *Journey; the pictures wait for the owner on the screens
  page, as `visual-check` says.*

**The screen**

- AC17. The screen matches the sketch in section 6, at 360 and 1440 wide. No two controls overlap
  at the 3 sizes. Every control works with the keyboard and shows focus. Every word passes the
  drunk-grandma test. All text is English. *Journey for overlap and keyboard; the design round for
  the words.*
- AC18. States: while the body loads the plate says "Loading"; if the browser has no WebGL2 or the
  file fails to load, the plate says what happened and what to do next, and a "Try again" button
  reloads it. *Journey with WebGL2 turned off and with the file blocked.*
- AC19. No Three.js: neither `three` nor `@sparkjsdev/spark` is in `package.json` or the lockfile.
  *Unit test.*

**Speed and phones**

- AC20. Budgets hold in the journey on the computer profile: at most 68,000 splats drawn, a
  shadow map of at most 1024 x 1024, at most 3 colour attachments, no float render target.
  *Journey reads the counters the screen exposes for tests.*
- AC21. On the cloud container's software renderer, the median frame at the computer size is
  recorded in the pull request. It is evidence only.
- AC22. A phone is measured by the owner by hand, on the preview link, with the "Show speed"
  switch: frames per second over 10 seconds while turning the body. The target is 30 or more. Until
  the owner has done it, phone speed is reported as not measured, never as met. The steps are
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
   chosen so one splat covers 0.8 of an art pixel of surface at the default size.
4. **Per splat:** position; normal, interpolated from the mesh; rotation, the normal as the thin
   axis; scale `(0.66h, 0.66h, 0.3h)`; the four strongest bone weights blended from the triangle's
   corners and renormalised to sum to 255; the mesh UV, kept for the painted eyes later; a part id
   from the strongest bone (head, torso, each arm, hand, leg and foot); a material id.
5. **Materials for the look test:** skin (5 steps), shorts (4 steps), ground (4 steps). The shorts
   are a region of the body painted as a second material, so the test shows two materials
   meeting. They are not a garment part.
6. **Ground:** a disc of surfels made in code, in the same file format, as its own part.
7. **Write** `public/look/body.splats` and `public/look/body.skeleton.json`. They are build
   outputs, ignored by git, built before `dev`, `build` and the journeys.

### 5.3 Drawing a splat

One `Mesh3D` with a skeleton. Its geometry has four vertices per splat:

- `aPosition`: the real corner of a small quad lying on the surface. The engine's own passes that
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
   Depth: the nearest winning sample. Shadow: the majority.
2. **Shade.** `light = ambient + key * max(dot(normal, toLight), 0)`, then a drop of one step in
   shadow. The step is `floor(light * steps)`, clamped. The colour is read from the ramp texture:
   one row per material, one texel per step.
3. **Clean.** A pixel whose step differs from all four neighbours of the same material and part
   takes their majority step. One switch on the screen turns it off, so the owner can judge it.
4. **Outline.** Selective, after Sato's study of KOF XIII:
   - *Silhouette:* a solid pixel with background on one to three sides. On the shadowed side (its
     step is in the lower half of its ramp) it takes the darkest step of its own material's ramp.
     On the lit side it takes one step darker than its shade, or no line at the top step.
   - *Overlap:* a pixel whose neighbour has another part id and is nearer by more than a depth
     threshold takes the darkest step of its own ramp. The line is drawn on the part behind.
   - *Material edge:* a pixel whose neighbour is another material at about the same depth takes
     one step darker.
   The brief says the colour comes from "the dark end of the neighbouring material's ramp". It is
   read here as: a line takes its colour from the ramp of the material it borders and is drawn on.
5. **Present.** Transparent where nothing is solid, so the paper plate shows behind.

A debug switch for tests shows the step index, the outline mask or the ids instead of the colour.

### 5.6 The pixel grid

The art pixel is a whole number of device pixels: `m = max(1, floor(plate height in device pixels
/ 264))`. The canvas backing store is the plate's device size divided by `m`, rounded down. CSS
scales it back up with `image-rendering: pixelated`. The 3D view draws at twice the canvas
resolution for the 4 samples. The body is sized by the camera so the standing pose is 220 art
pixels tall; a larger size setting moves the camera, never the grid.

### 5.7 Budgets

- Surface: a 220 pixel tall adult has about 30,000 square art pixels of skin. At one splat per
  0.64 square pixel that is about 47,000 splats; the target is 48,000, the cap 64,000.
- Vertices: at most 272,000. Geometry memory: about 15 MB at 56 bytes a vertex.
- Download: the splat file is at most 2.5 MB before compression.
- Targets: for a 360 x 640 phone the plate is about 180 x 264 art pixels, drawn at 360 x 528
  samples. For 1440 x 900 it is about 350 x 264, drawn at 700 x 528.
- Shadow map: 1024 x 1024 on a computer, 512 x 512 when the plate is under 400 CSS pixels wide.
  One light, no cascades.
- If the owner's phone is under 30 frames a second, the ladder is, in order: 1 sample per art
  pixel; then draw every second splat at 1.41 times the radius. Each rung is a switch the screen
  already has under "Show speed".

### 5.8 Camera

Klipp's core drives the camera. `src/render/klippCamera.ts` copies `klipp.shot.position`,
`quaternion`, `fov` and `orthographicSize` onto `Camera3D` each frame. Three shots: front
(perspective, 20 degrees), three-quarter (perspective, 20 degrees), isometric (orthographic, as in
the GIF). Dragging orbits. If Klipp's DOM controls need Three.js, a 40-line pointer orbit feeds the
shot instead, and that is reported.

### 5.9 Risks

| Risk | What shows it | What then |
|---|---|---|
| A bit cannot replace `gl_Position`, or cannot see the skinning rows | Spike, step 2 | The surface quad fallback (5.3) |
| The engine tone-maps or gamma-encodes the output, so ramp colours arrive changed | AC7 fails | Present through a pass that writes the ramp texel untouched; view tone mapping off |
| Linear filtering mixes ids | AC7 or AC12 fails at part edges | Read with `texelFetch` in a custom pass |
| The engine's shadow lookup is not reachable, or casters ignore the splat bit | AC11 fails | The light-camera fallback (5.4) |
| 163 bones or 272,000 skinned vertices are slow on a phone | AC22 | The ladder (5.7); then the 53-bone rig for the body with face bones kept |
| Free splats give noisy outlines (brief, section 14) | AC13, the owner's eye | The clean pass; outline from part ids and depth, never from colour |
| `@pixi/3d` 0.1.0 changes under us | A version bump breaks a test | Exact versions pinned in `package.json` |

## 6. The screen

One main thing: the plate. One main action: drag to turn. Everything else is a labelled switch.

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
| Size  [Small][Normal][Big] |        |                                      | [x] Lines |
| [x] Lines  [x] Shadow      |        |                                      | [x] Shadow|
| [x] Tidy   [ ] Show speed  |        |                                      | [x] Tidy  |
+----------------------------+        +--------------------------------------+ [ ] Speed |
                                                                             +-----------+
```

The paper colours of the Wada style come with the mockups (milestone 2). This screen uses plain
cream and ink and claims no Wada combination.

## 7. Boundaries

In: everything in sections 4 to 6.

Out, each for a later milestone: the saved character format; hair, clothes and accessories as
parts; painted eyes; highlight marks; springs; clip playback and stepped frames; IK; extra lights
and stage tints; sculpting; any call to Claude or fal.ai; accounts and sign-in; WebGPU; the game
runtime package; the Wada interface.

Not changed: `CLAUDE.md`, `REVIEW.md`, the shared skills, the hooks. The repo's own `verify` skill
is filled in for the first time in the build pull request, since the first screen exists then.

Dependencies added, all named by the brief or the stack: `pixi.js`, `@pixi/3d`, `@pmndrs/klipp`
(app), `playwright` (tests). Exact versions, pinned. Nothing else.

Open product decisions the build waits for: none.

## 8. Plan

Two pull requests. The first is small and lane 3, because a code change that needs a CI change
lands the CI change first. The second is the build.

### Pull request A: CI can run a browser (lane 3; standing permission of 2026-11-28 covers it)

The `test` job runs in the Playwright image pinned by digest, builds the app before the tests,
and uploads the journeys' screenshots as an artifact on failure. No product code and no test
changes. Check: the run is green and its log shows Chromium's version.

### Pull request B: the look test (lane 2), one implementer, in this order

Each unit: what it waits on, the files it owns, its output, its check. Test first in every unit.

| # | Unit | Waits on | Owns | Output | Check |
|---|---|---|---|---|---|
| 1 | Skeleton of the feature | A | `tests/architecture.test.ts`, `docs/superpowers/features.md`, `tests/journeys/look.test.ts` (failing), `package.json` | The hardest-to-fool test exists and fails for the right reason: the plate has no solid pixels | AC19; the journey fails on AC4 |
| 2 | Engine spike | 1 | `src/render/spike/` (deleted in unit 10), a table in the pull request body | One quad drawn by a bit that replaces `gl_Position`, skinned, writing 2 scene outputs, read back by a post pass, with a shadow bit; each of the 5 questions in 5.9 answered yes or fallback | A journey reads the expected pixel values for each question |
| 3 | Model types and palette | 1 | `src/lib/`, `src/model/` | Splat set, skeleton, ramps, DUEL | AC8, unit tests |
| 4 | Conversion | 3 | `assets/makehuman/`, `src/convert/`, `scripts/build-body.ts` | The splat file and skeleton | AC1, AC2, AC3, AC5 |
| 5 | Splat drawing | 2, 4 | `src/render/geometry.ts`, `splatBit.ts`, `splatMaterial.ts`, `outputs.ts`, `pixelGrid.ts` | The body on the plate as flat ids | AC4, AC6, AC9 |
| 6 | Vote and shade | 5 | `src/render/passes/vote.ts`, `shade.ts`, `ramps.ts` | Banded light and shadow | AC7, AC10, AC11 |
| 7 | Clean and outline | 6 | `src/render/passes/clean.ts`, `outline.ts` | Selective outlines | AC12, AC13 |
| 8 | Poses and camera | 5 | `src/look/poses.ts`, `src/render/klippCamera.ts` | 3 poses, 3 shots, orbit, size | AC14, AC15 |
| 9 | The screen | 6, 7, 8 | `src/look/`, `src/App.tsx`, `.claude/skills/verify/SKILL.md` | The screen in section 6, its states, the speed readout | AC17, AC18, AC20, AC21 |
| 10 | Pictures and comparison | 9 | `tests/golden/look/`, the comparison sheet, the pull request body | 9 pictures, the sheet, the phone steps | AC16, AC22, AC23; spike folder gone |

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
- [ ] Review passed, design round done, pictures approved, merged

### Lessons carried

`REVIEW.md` and `history.md` hold no lessons yet. From the sources read: record with an even art
pixel size for video (cobanov); do not use Spark's `setBoneQuatPos` rest-pose assumption (not
ported, so it cannot bite); check colours arrive unchanged through a render target (cobanov's
"colours came out dark", risk row 2).

## 9. Reported, not fixed

- `docs/reference/README.md` records the GIF's sha256 as `747f724b...`. The file in the project's
  files measures `81842cc5...` (30,592,550 bytes), twice. One of the two is wrong, or the file
  changed after the note was written. For the coordinator.
- The queue's next line says the build waits on "the owner's reference GIF and its Three.js
  source". Both are in hand.
- After this milestone: WGSL twins of every bit, so the renderer also runs on WebGPU. A queue line
  for the coordinator, before the runtime package.
