# Build prompt: SNEKPRTY Pixel Gaussian Character Creator

You are building an internal SNEKPRTY tool: a hosted web app that creates
pixel-art characters made of gaussian splats, for use in PixiJS 3D projects.
Read this whole brief before planning. Everything in sections 1 to 13 was
decided by the owner; do not change it without asking. Section 15 lists what
is left to you.

## 1. Intent

The owner wants the 3D equivalent of a 2D sprite pipeline. The end product is
a pixel-art gaussian character with a named set of animations, which can be
dropped into a PixiJS game and viewed live from any angle, at any size, under
real-time lighting, while still reading as a hand-made sprite. It should feel
very similar to making 2D sprites.

The guiding rule for the look:

1. Get the splats looking like the 3D model.
2. Use post-processing to add what makes a sprite look hand-made.
3. Anything post-processing cannot do becomes an explicit in-between layer in
   the pipeline (for example painted eyes, placed highlights).

A reference GIF made by the owner in Three.js shows that pixel-art gaussian
splats work: an isometric ruined room with a crouching figure, a glowing CRT
and foliage, rendered on a visible pixel grid with a limited palette. Ask the
owner for the GIF file and its Three.js source before the look test: it is
the acceptance target for milestone 1.

## 2. Goals, non-goals, anti-goals

**Goals**

- A wizard that feels like a video game character creation screen.
- Characters that are fully segmented: body, hair, each garment, each
  accessory and each prop are separate parts.
- Simplified sculpting in the spirit of Nomad Sculpt.
- Real-time lighting with ramped (banded) shading.
- IK bones, pose-based body and face animation, held objects.
- Spring-driven hair and clothing.
- Export to the SNEKPRTY runtime, to glTF for game engines and 3D editors
  that support gaussians with bones, and to 2D sprite sheets.

**Non-goals for version one**

- Non-humanoid creatures.
- Full cloth simulation.
- Adding or erasing splats with brushes.
- A public product. This is an internal tool.

**Anti-goals** (it fails if it does these, even if it works)

- Looks like a blurry low-resolution 3D render instead of pixel art.
- Produces fighting-game characters by default. The King of Fighters XIII
  material is a reference for shading and outlines only.
- Produces a fused, unsegmented model.

## 3. Decisions at a glance

| Area | Decision |
|---|---|
| Rendering engine | PixiJS v8 everywhere. One custom gaussian splat renderer used by both the creator tool and the game runtime. No Three.js in the shipped product. |
| 3D layer and camera | Use the official PixiJS 3D package (`@pixi/3d`) as the 3D layer, and pmndrs Klipp (`@pmndrs/klipp`) for the camera. See 4.5 for what was confirmed about both. |
| Splat structure | Free splats. No carrier mesh at runtime. Every gaussian stores its own bone indices and weights. |
| Splat drawing | Small hard-edged opaque marks with a sharp cut-off. No see-through blending. |
| Base body | An open-licence rigged humanoid mesh with a standard skeleton, reshaped to KOF-like proportions and converted once to gaussians, with its skin weights transferred to the splats. Record the licence. The owner may replace the mesh later. |
| Generation | Claude reads the reference sheet and reshapes the pre-rigged, pre-segmented base body, then authors hair, clothes and accessories as separate bone-attached parts. |
| Character range | Humanoids of any proportions. Build the full reshaping system now; tune and test only the KOF-like proportion set in version one. |
| Colour | Each material owns a ramp of about 3 to 6 colours. Lighting selects a step on the ramp. Ramp colours are picked by default from the 256-colour DUEL palette (lospec.com/palette-list/duel). |
| Face | PSP-era look: sculpted nose and mouth; Vagrant Story-style painted-on eyes that can move. |
| Physics | Spring bone chains with simple body colliders, stepped at the clip's frame rate. |
| Lighting | Key light plus ambient, extra coloured lights, stage tint presets, cast shadows. All in version one. |
| Animation sources | Built-in pose library, imported motion clips, Claude-written poses, in-tool keyframe editor. All four. |
| Playback | Stepped frames, default 12 per second, with held poses. Camera and lighting stay smooth. |
| Held objects | Props use the same generation pipeline, carry grip points, and snap to hand sockets; IK brings hands to grips, including two-handed holds. |
| Views and sizes | Real-time 3D, any camera angle, any size. Default preview: standing character about 220 art pixels tall. |
| Pixel grid | The whole scene shares one art-pixel grid. A larger character gets more pixels of the same size, never chunkier pixels. |
| Devices | Desktop browsers and phones. |
| Export | Own character format plus glTF, plus baked 2D sprite sheets. |
| App | Hosted web app: React, TypeScript, Vite; PixiJS viewport. Hosted on Cloudflare (Pages, Workers, D1, R2). |
| Accounts | Individual logins. Each user stores their own Claude API key and fal.ai key. |
| Interface look | Sanzo Wada, *A Dictionary of Color Combinations* Volume 2 (Japanese edition): cream paper and printed swatch cards. English text only. |
| First milestone | A look test, before anything else. |

## 4. The look

### 4.1 What to take from the KOF XIII references

Use these for shading, outlines and proportion only:

- 4Gamer developer interview (Japanese), images A, B, C showing 3D frame to
  finished sprite; hand-placed highlights; cloth animation:
  https://www.4gamer.net/games/111/G011100/20100820077/index_2.html
- PlayStation Blog interview with Kei Yamamoto: models posed and lit, frames
  exported, expressions and shadows drawn by hand:
  https://blog.playstation.com/2011/11/01/the-king-of-fighters-xiii-interview-fighting-its-way-back-to-the-throne/
- SNK KOF XIII Global Match pixel-art gallery, including how stage lighting
  shifts sprite colours: https://www.snk-corp.co.jp/us/games/kof13gm/2ddot/
- Sato, "Notes on Observing Pixel Art in KOF XIII": selective outlines, skin
  shading, cast shadows, roughly 220 px standing height:
  https://note.com/pixelsato/n/n493c08e1c3ec?hl=en
- Kikuchi 2013, figure 1.3, page 4: a 128 x 227 px KOF XIII standing sprite
  beside a 59 x 103 px KOF 2002 sprite:
  https://gamescience.jp/2013/Paper/Kikuchi_2013.pdf

Read them before designing the shader passes.

### 4.2 Render pipeline

- Render the scene to one shared low-resolution target where one target pixel
  is one art pixel, then scale up with nearest-neighbour filtering.
  Characters are not rendered to their own fixed-size targets.
- Draw splats as small opaque marks with a hard cut-off, so edges stay crisp
  and the depth buffer does the sorting.
- Write per-frame buffers for material and ramp id, part id, surface normal
  and depth. Each splat carries a normal, taken from the source surface at
  conversion time and updated when sculpted.
- Lighting: sum the lights, then quantise to a step of the material's ramp.
  Never output a colour that is not on a ramp, except through stage tints,
  which remap whole ramps.
- Cast shadows: from the key light, applied as a drop of one or more ramp
  steps so shadows are banded. On the character and on the ground.
- Outlines: selective and ramp-coloured, following the Sato study. Colour
  comes from the dark end of the neighbouring material's ramp, not black.
  Lines thin or vanish on lit edges, stay on shadowed and silhouette edges,
  and appear where parts overlap.
- Plan buffers, splat counts and shadows for phones from the start.

### 4.2.1 Spark as a porting source

Spark (https://github.com/sparkjsdev/spark, docs at https://sparkjs.dev) is
an MIT-licensed gaussian splat renderer for Three.js and WebGL2. The shipped
product stays PixiJS-only, but the owner expects that parts of Spark may need
porting into the PixiJS renderer. Confirmed from its docs (version 2.4.0 at
the time of research, November 2026):

- **Skinning**: `SplatMesh.skinning` takes a `SplatSkinning` instance "for
  animating splats with dual-quaternion skeletal animation". The docs do not
  say how bones and weights are specified or how many bones a splat may
  have; read the `SplatSkinning` source. This is the most relevant piece for
  free splats with their own bone weights.
- **Editing**: `SplatEdit` with `SplatEditSdf` shapes (sphere, box,
  ellipsoid, cylinder, capsule, plane, cone) that recolour, displace or
  delete splats on the GPU, with soft edges and smooth blending between
  shapes. A useful model for the sculpt brushes and the colour brush.
- **Procedural splats**: `PackedSplats` with `pushSplat` / `setSplat` /
  `forEachSplat`, and constructor callbacks. A useful model for filling
  Claude's shapes with splats.
- **Storage**: 16 bytes per splat (float16 centre, log-encoded uint8 scales,
  uint8 colour, octahedral quaternion). Loads `.ply`, `.splat`, `.ksplat`,
  `.spz`, `.sog`.
- **Dyno**: a shader graph that compiles typed function blocks to GLSL.
- **Sorting**: distance computed on the GPU, read back and sorted on the
  CPU; the docs note sorting can lag. The docs describe no opaque,
  alpha cut-off or depth-write mode, so the hard-edged opaque drawing this
  project wants is new work, not a port.
- **WebGPU**: not mentioned. Spark targets WebGL2.

Keep MIT attribution for anything ported. Tell the owner what you plan to
port and what you will write fresh.

### 4.5 PixiJS 3D and Klipp: what was confirmed

Researched November 2026 from the projects' own GitHub pages. Both are young;
re-check before relying on any detail.

**`@pixi/3d`** (https://github.com/pixijs/3d), MIT, public release v0.1.0,
needs `pixi.js` 8.23.0 or later.

- Provides WebGL2 and WebGPU renderers; a `View3D` added to the stage like a
  sprite; `Camera3D`; glTF loading; PBR, Phong and Toon materials; lights and
  shadows; skinned and morph-target animation; particles; post-processing
  effects; pointer events on 3D objects.
- Extension points seen in its pages: custom shader bits in GLSL and WGSL,
  custom `PostEffect` classes, a `RenderGraph` with `createColor`, and scene
  depth options.
- Not stated in the pages read, so establish these in the look test: direct
  access to the depth texture, multiple render targets, render-to-texture at
  a fixed low resolution, drawing custom instanced geometry such as splats,
  and whether view and projection can be set from outside.
- It has no gaussian splat support. The splat renderer is custom work that
  plugs into this layer and should reuse its skeleton, lights and shadows
  where it can.

**`@pmndrs/klipp`** (https://github.com/pmndrs/klipp), MIT, marked
"early-stage, experimental - the API may change".

- A camera toolkit inspired by Unity Cinemachine: you describe shots and it
  picks and blends between them.
- The core has no renderer dependency. It outputs `klipp.shot.position` and
  `klipp.shot.quaternion` for the engine camera. There are adapters for
  three.js, React Three Fiber and DOM input, and none for PixiJS, so write a
  small adapter that copies the shot onto `Camera3D` each frame. How field of
  view and orthographic size are output is not stated; check.
- Supports perspective and orthographic cameras, so isometric views like the
  owner's GIF are covered.

### 4.3 In-between layers

These exist because post-processing cannot produce them.

**Painted eyes.** In the manner of Vagrant Story's face textures, the eyes
should almost look painted on. Study Vagrant Story's faces before building.

- The eyes are a small hand-pixelled texture bound to the head surface. Each
  splat in the face region stores a coordinate into that texture (taken from
  the base mesh at conversion time) and takes its colour from it, so the eyes
  turn, foreshorten and sculpt with the head from every angle.
- The eyes can move. Iris and pupil are their own painted layer that slides
  inside the eye opening, masked by the lids, in whole texel steps so it
  never blurs. Gaze is an animatable value per eye and can track a look-at
  target.
- Lids, blinks and expressions are texture swaps, stepped with the animation.
- The painting may carry its own painted-in lid shadow and highlight in DUEL
  colours, and still receives ramp lighting and stage tints.
- Eyes are chosen from a built-in library of eye styles and adjusted in a
  small in-tool pixel editor.
- The face region needs enough splat density for one texel to read as one
  art pixel at close sizes.

**Light-following highlight marks.** Highlights and accent shadows are
separate marks pinned to a part (a hair shine, a fabric crease, a metal
glint). They brighten, shift a ramp step, or fade as the key light moves,
rather than being fixed paint. The user places and shapes them in the tool.

### 4.4 Sprite-like motion

Clips are named, stored with a frame rate (default 12 per second) and played
with held poses. Spring physics is sampled at the clip's frame rate so hair
and cloth step with the body.

## 5. The character

### 5.1 Data model

- **Skeleton**: humanoid body bones, face bones (jaw, brows), hand bones, IK
  targets for hands and feet, hand sockets for props, spring chains.
- **Parts**: each has an id, a kind (body region, hair, garment, accessory,
  prop), its splats, its materials, and optional spring chains.
- **Splat**: position, scale, rotation, normal, material id, bone indices and
  weights, part id; face splats also a face-texture coordinate.
- **Material**: an ordered ramp of DUEL colours, plus outline behaviour.
- **Face textures**: eye paintings per expression, iris layers, gaze limits.
- **Highlight marks**: shape, part, position, light response.
- **Poses and clips**: bone rotations, face settings, gaze, IK targets, frame
  rate.
- **Lighting presets and stage tints** saved with the character for preview.

The body under clothing must exist. Garments are their own parts over a
complete body, so they can be removed or swapped.

### 5.2 Base body

Sample the open-licence mesh surface into splats, copy skin weights and
face-texture coordinates from the nearest mesh surface, and label body
regions. The mesh is used at authoring time only and is not shipped.

### 5.3 How Claude authors geometry

Claude does not emit raw splats.

1. Claude receives the approved reference sheet and the character brief.
2. Claude returns structured data: proportion settings for the base body,
   and for each new part a set of simple shapes (ellipsoids, swept tubes,
   shells offset from a body region), each with part label, parent bones,
   material ramp from DUEL, and spring-chain hints.
3. The tool fills those shapes with splats deterministically and assigns
   weights.
4. The tool renders the result from the same angles as the sheet and sends
   the renders back to Claude with the sheet. Claude compares and corrects
   for a small, capped number of rounds.

Use the most capable current Claude model with image input and structured
output. Check the current Claude API documentation for model ids and
features rather than relying on memory.

### 5.4 Reference sheet

Generated first, through fal.ai, and approved by the user before any 3D
work. It is what Claude builds the gaussian outline from.

- Views: front, back, left, right, three-quarter front, plus a larger front
  and side close-up of the head.
- Arms slightly out (A-pose), flat lighting, plain background.
- Clean flat-colour character art, not pixel art. Claude maps its colours
  onto DUEL ramps; the pixel look comes entirely from the renderer.
- Test fal's current image models for consistent multi-view sheets, choose
  one, and record which. One path must accept an uploaded image and produce
  the sheet from it.
- Props get their own smaller sheet.

## 6. The wizard

The tool should feel like a character creation screen in a game: the
character always on show, choices as browsable cards, immediate feedback.

1. **Start**: text description, uploaded image, game-style pickers (body
   type, hair, outfit, palette) or a randomise button. All four.
2. **Reference sheet**: generate, compare, regenerate, approve.
3. **Body**: Claude sets proportions on the base body; sliders to adjust.
4. **Parts**: hair, garments, accessories as separate parts; each can be
   regenerated, hidden or swapped on its own.
5. **Sculpt**.
6. **Colour**: ramps per material, picked from DUEL.
7. **Face**: sculpted nose and mouth, painted eyes, expression set.
8. **Rig and physics**: check bone fit, tune spring chains.
9. **Animation**: pose library, clip import, Claude-written poses, keyframes.
10. **Props**: generate, set grips, attach to hands.
11. **Light and preview**: lights, stage tints, shadows, highlight marks,
    size and angle.
12. **Export**.

This is the suggested path. Once the sheet is approved, the user can jump to
any step.

## 7. Sculpting

A heavily simplified Nomad Sculpt. Version one tools:

- Grab, inflate, smooth, with left/right mirror symmetry.
- Select a whole part and move, scale, rotate, or re-attach it to another
  bone.
- Colour paint, snapped to the part's ramp.

Splats keep the bone weights they had. After each stroke, weights are gently
evened out with nearby splats in the same part, so reshaping never detaches a
limb from its bones. Adding and erasing splats is for a later version.

## 8. Animation, IK and props

- IK for arms and legs; hands can be driven to prop grip points.
- Face: jaw and brows by bone; lids and blinks by texture swap; gaze by
  sliding the iris layer.
- Imported clips (glTF or FBX) are retargeted to the character skeleton.
- Claude-written poses: the user describes a pose or expression; Claude
  returns bone rotations, face settings and gaze; the user adjusts with IK
  handles.
- Keyframe editor: timeline per clip, stepped by default.
- Props: own mini wizard, one or two grip points, attach to hand sockets.
- Starter library:
  - everyday movement: idle, walk, run, jump, crouch, sit;
  - holding and using objects: one-handed carry, two-handed hold, aim,
    swing, pick up, put down;
  - expressions: neutral, happy, angry, sad, surprised, blink, talk mouth
    shapes;
  - reactions: hit, fall, get up, wave, point, cheer.

## 9. Lighting

Key light and ambient; extra coloured point or rim lights within a budget
that works on phones; stage tint presets that shift every ramp, as SNK
describes for KOF XIII stages; banded cast shadows; light-following
highlight marks.

## 10. Export

- **SNEKPRTY character file**: everything in 5.1, lossless, plus a small
  PixiJS runtime package that loads it, plays clips, runs springs and
  applies lighting.
- **glTF**: skeleton, skin weights and gaussians using
  `KHR_gaussian_splatting`, which its specification lists as "Complete,
  Ratified by the Khronos Group" (checked November 2026). Splats are a POINTS
  primitive with `POSITION` plus `KHR_gaussian_splatting:ROTATION`, `:SCALE`,
  `:OPACITY` and `:SH_DEGREE_0_COEF_0`. The specification says nothing about
  skinning, `JOINTS_0` / `WEIGHTS_0`, morph targets or animation of splat
  primitives. Write standard glTF skin data (`JOINTS_0`, `WEIGHTS_0`, a
  skin, animation clips) on the splat primitive anyway, since that is the
  natural reading, and test which engines and editors honour it. Expect some
  to show a static bind pose only. Data with no standard home (ramps,
  springs, face textures, highlight marks) goes in a SNEKPRTY extension
  object or extras; state clearly what other tools will lose.
- **Sprite sheets**: choose clips and view angles; bake PNG sheets with frame
  data.

## 11. App and accounts

- React, TypeScript and Vite for the interface; PixiJS for the viewport.
- Cloudflare: Pages for the app, Workers for server calls, D1 for data, R2
  for character and prop files.
- Individual logins. Each user enters their own Claude and fal.ai keys.
  Keys are stored encrypted, never sent back to the browser, and all model
  calls go through the server.
- Characters and props are saved per user.

## 12. Interface art direction

Sanzo Wada, *A Dictionary of Color Combinations* Volume 2, Japanese edition.

- Cream paper ground, flat ink colours, no gradients or glows.
- Panels built like the book's swatch pages: blocks of two to four colours
  with a combination number and colour names.
- All interface text in English. No Japanese text.
- Use actual combinations from the book; do not invent palettes and
  attribute them to Wada. Record which combination each screen uses.
- The character viewport sits on the page like a printed plate.
- Interface colours come from Wada. Character colours come from DUEL. Keep
  the two separate.

## 13. Milestones

1. **Look test**: the converted base body in PixiJS as pixel-art gaussians,
   skinned to a pose, with DUEL ramps, selective outlines, one key light and
   a cast shadow, on desktop and on a phone. Compare side by side with the
   KOF references and the owner's GIF. Do not go further until the owner
   accepts the look.
2. **Mockups**: every wizard step as a clickable HTML screen in the Wada
   paper style with a placeholder character. These become the starting point
   for the real interface.
3. Reference sheet step and Claude authoring loop.
4. Parts, colour, face and painted eyes.
5. Sculpt tools.
6. Rig, springs, IK, animation sources, starter library.
7. Props.
8. Full lighting and highlight marks.
9. Exports and runtime package.
10. Accounts and storage (bring forward if hosting needs it).

## 14. Approaches considered

**Splat structure**

- A. Splats pinned to an invisible rigged mesh. Safest weights, easy glTF,
  clean outlines.
- B. Free splats with their own bone weights. Purest and most flexible;
  sculpting can disturb weights, outlines are noisier, other tools read
  less. **Chosen.**
- C. Hybrid: body and clothes on a mesh, hair and accessories free.

**Where the 3D shape comes from**

- Template reshaped by Claude. **Chosen.**
- Claude authors everything from scratch. More varied, less reliable rig.
- fal image-to-3D then split, or per part. Closest to the sheet, but fused
  parts or many calls and a fitting step.

**Renderer**

- Three.js in tool and runtime, with PixiJS for 2D. Least new work.
- Three.js tool with a separate Pixi runtime renderer. Two looks to match.
- PixiJS everywhere with one custom renderer. **Chosen.**

## 15. Left to you

The specific open-licence base mesh, the specific fal model, the character
file's name and layout, splat counts and performance budgets, shader
details, the login method, the cap on Claude review rounds, and the contents
of the eye-style library. State each choice in a line when you make it.
