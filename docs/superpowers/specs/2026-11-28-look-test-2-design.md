# Look test 2, the stylized pair: design and plan

Still milestone 1 of the brief (`docs/superpowers/brief.md`, section 13). Staged path. This document
is the brief for the build: the outcome, the acceptance criteria, the boundaries and the plan.

- Written 2026-11-28 against `main` at `a3ae52b`, with the first look test's build (pull request 6,
  branch `claude/project-thread-mg3nx2`) read at `1888d29`. "Look test 1" below means that build and
  its spec, `docs/superpowers/specs/2026-11-28-look-test-design.md`. Revised the same day after
  plan audit cycle 1 (`docs/superpowers/audits/2026-11-28-look-test-2-1-plan-audit.md`), which
  passed on recheck at `fc77c0f`, and once more after the owner's word of 22:35 UTC that Claude's
  part is done by the building session with no Claude API key (2.7, choice 5, A1 to A4, unit 6).
- Lane of this document: 1. Lane of the build it plans: 2 (`src/render/**`, `src/model/**`,
  `package.json`). No CI workflow change, no migration, nothing in `src/format/**`.
- Duration estimate for the build: 4 working days of sessions. Overrun point (Settings): 8 days.
- Spend: at most 10 US dollars on fal.ai, from the development key the owner capped at 50 a month
  (`owner-rules.md`, 2026-11-28 18:58 UTC). The sheet script prints what its run cost; the pull
  requests report the total. Nothing is spent on the Claude API: the session that builds unit 6
  writes the characters itself (owner, 2026-11-28 22:35 UTC; choice 5).

## 1. Outcome

The look test screen shows two characters of our own, a man and a woman, side by side. Each was
made the way the brief says a character is made (sections 5.3 and 5.4): a reference sheet from
fal.ai that the owner approved, then the MakeHuman base body reshaped from that sheet, with hair,
clothes and accessories as separate parts and a painted face. They are drawn by the same splat
renderer, with the stylized shading the owner chose. The owner looks at them, whole and close up,
beside their sheets and says yes or no to the look. That yes is the milestone 1 gate.

Look test 1 stays what the owner called it: proof that the pipeline works. Its look is not signed
off, and this test replaces its body on the same screen.

## 2. What the owner said, and what was read

Every fact here was read from source at the named commit, or measured, on 2026-11-28.

### 2.1 The owner's direction (project chat, 2026-11-28, 22:05 to 22:19 UTC)

- "We're gonna need a female version too", and the look "much more stylized than this".
- "anime, but realistic", with two pictures of one modern 3D fighting-game character, a portrait
  and a full body, as the style target.
- "We should do the image reference process for our custom character though."
- Four input pictures: for the man, a head turnaround (front, three-quarter, profile; dark wavy
  hair to the jaw) and an outfit on a mannequin (navy quilted vest, light grey button-down shirt,
  charcoal trousers with turned-up hems, brown loafers, a steel watch); for the woman, a head
  turnaround (short dark curly hair) and an outfit on a mannequin (short brown double-breasted
  jacket with full sleeves, a large pink pointed collar with a thin tie and a brooch, black gloves,
  brown ribbed over-knee socks, black heels).
- Three answers on cards, in section 7.

The six pictures are in the project's files, not in this public repo (section 7). The hashes are
of these copies, measured with `sha256sum` at 22:34 UTC; three differ in bytes, not in pixels,
from the first uploads:

| File in `look-test-2/inputs/` | Size | sha256 |
|---|---|---|
| `male-head.png` | 1774 x 887 | `fa3e0e38521d597a665e70fa6b1a47a5ec60aeb5e493cd96921b37cff82e3e42` |
| `male-outfit.png` | 1024 x 1536 | `c9fa4ceac70818281f2992e9b4cbaf542a96d4dd1307455ad6c1a34c9640742d` |
| `female-head.png` | 1920 x 819 | `9fc2dde49dda39709a475bd642989b0b19483ac88c925d3359696279a2201d2d` |
| `female-outfit.jpg` | 1280 x 1920 | `fab81dc0ce8420cdf7a982a910aa46a334aff9fcb1180c5bda8d52ed4b1dd6aa` |
| `style-target-portrait.png` | 212 x 305 | `aee41e1cec21963ba4f378534348134f6a6a0900a0a77154968ceedd33c88527` |
| `style-target-full-body.png` | 1068 x 1514 | `d5e49fae18c0a37aef83dc00dddc170a868d9289052bc446b9eea3bb2aadb59a` |

### 2.2 What the style target shows

Read by eye from the two pictures. A realistic build about 7.5 heads tall, slim, with long legs
and realistic hands. The head is not enlarged. The face is where the anime is: larger eyes with a
dark upper lid line, a small nose and mouth, a narrow chin. Hair is a few large sharp clumps, each
shaded as a flat plane. Shading is clean: one light tone and one shadow tone on each colour, a
hard edge between them, and almost no drawn line on the lit side. The character wears a full
outfit in layers.

So "much more stylized" is mostly things look test 1 does not have at all (a face, hair, clothes,
a designed character), plus flatter shading. It is not a bigger head.

The brief's anti-goal stands: the tool does not produce fighting-game characters by default. The
two characters are the owner's own, in everyday clothes. The style target gives shading, face and
proportion only, and is never sent to a model or copied (section 3, choice 2).

### 2.3 Look test 1 as built (`1888d29`)

- `src/convert/`: `makehuman.ts` reads the base mesh, rig and weights; `targets.ts` adds shape
  targets with weights; `proportions/kof.ts` is one fixed list of seven targets, all male;
  `sampler.ts` and `weights.ts` scatter splats and transfer weights; `body.ts` labels parts from a
  splat's strongest bone and paints the shorts by height.
- `src/model/ramps.ts`: three materials (skin 5 steps, shorts 4, ground 4) and a fixed `PARTS`
  list of twelve names. Neither can hold a second character or a garment yet.
- `src/render/passes/shade.ts` picks a step as `floor(light * steps)`; `outline.ts` draws the
  selective outline the owner chose.
- `src/look/`: one screen, one body file (`public/look/body.splats`), poses `stand`, `arms`,
  `crouch` and the test pose `guard` in `src/model/poses.ts`.
- 12 approved pictures in `tests/golden/look/`; 9 journeys in `tests/journeys/`; the feature map
  `docs/superpowers/features.md` has 9 lines.
- Pull request 6 is still being fixed for holes and a slow first picture. This plan does not
  touch it, and every code unit here waits for it to merge.

### 2.4 MakeHuman for a female body and a stylized face (makehumancommunity/mpfb2 at `d9648f3`)

Fetched from `raw.githubusercontent.com` (the repo's GitHub API is closed to this session).

- `src/mpfb/data/targets/target.json` lists the targets by section. `macrodetails/` has male and
  female sets by age, muscle, weight, height and proportion; `breast/` has the female chest sets.
  `head/`, `eyes/`, `chin/`, `nose/`, `mouth/`, `neck/` hold the face shapes a stylized face needs:
  `head-scale-vert|horiz|depth`, `l-eye-scale` and `r-eye-scale`, `eye-height2`, `chin-triangle`,
  `chin-width`, `nose-scale-horiz|depth|vert`, `nose-volume`, `mouth-scale-horiz`, `head-age`.
- 50 targets were fetched and applied in a throwaway script: 1,677,506 bytes gzipped in all, the
  largest 127,369. All are CC0 under the same `LICENSE.md` section C look test 1 vendors.
- Measured, body group only: with a male list (young male, ideal proportions, longer legs) the
  body is 18.32 dm tall and the head, neck joint to crown, 2.44 dm, which is 7.5 heads. With the
  female list it is 16.99 dm and 2.52 dm, 6.7 heads, so the woman's legs need lengthening to
  reach the target's 7.5.
- Two target files are empty: `macrodetails/universal-female-young-averagemuscle-averageweight`
  and the male one. The base mesh already is that shape. A reader must accept a file with no rows.
- `base.obj` has helper groups. `helper-l-eye` and `helper-r-eye` are eyeball spheres.
  `helper-hair` is a long-hair shell that hangs over the face and back; it is not a skull cap and
  is no use as a hair base. The body group's scalp faces are.
- At 220 art pixels tall, a 7.5-head body has a head 29 pixels tall and an eye about 4 wide. A
  face cannot be judged at that size. The owner's own reference is a portrait. So the test needs
  a close-up view (section 5.6).

### 2.5 The rough pictures behind two of the owner's answers

`docs/reference/look-test-2/shading-options.png` and `outline-options.png`. A throwaway numpy
rasteriser over the MakeHuman mesh, imitating look test 1's vote, shade and outline rules per art
pixel, with stand-in hair and faces. They show three shadings and three outline weights, labelled
A, B and C. The script is not kept. They are sketches, not renderer output.

### 2.6 fal.ai

- From this cloud session `fal.run`, `queue.fal.run` and `rest.alpha.fal.ai` answer, and `FAL_KEY`
  is set. When this plan was first written `fal.ai` itself (the catalogue and the model pages) did
  not resolve; the owner then allowed all domains (2026-11-28 22:35 UTC), and at 22:36 UTC
  `https://fal.ai/models/fal-ai/kling-image/o1` answered 200.
- No model page was read for this plan. A web search (2026-11-28) names these as taking several
  reference pictures: Kling O1 Image (up to 10 references, about 0.03 dollars a picture), Bria
  FIBO Edit 1.5 (1 to 4, 0.04), Gemini Flash Edit Multi (a list, 0.04), Vidu Q2
  reference-to-image (up to 3, about 0.10), Ideogram V3 Character, Seedream 4, and FLUX.2 through
  Black Forest Labs (up to 8). None is verified against fal's own pages. Unit 1 verifies and
  tests them (brief 5.4: "Test fal's current image models ... choose one, and record which").

### 2.7 Claude, without the Claude API

The owner, 2026-11-28 22:35 UTC: "we don't really need to use ANTHROPIC_API_KEY because we're
using claude here, that's mostly for the editor once that's here". So in this test Claude is the
session that builds unit 6: it reads the approved sheet as a picture, writes the character file,
looks at its own renders and revises. No script calls the Claude API and no key is needed. The
call from inside the product (brief 5.3) arrives with the editor, in a later milestone.

## 3. Choices

Each is a choice the brief leaves to the builder (section 15), or one this plan had to make. The
coordinator records them in `docs/superpowers/history.md`.

1. **Two characters, ids `man` and `woman`.** They share the base mesh, the rig and the renderer.
   Nothing else is shared: each has its own sheet, proportions, parts, ramps and face.
2. **The sheet comes from the uploaded-image path** (brief 5.4, "One path must accept an uploaded
   image"). Inputs to fal.ai for one character: its head turnaround, its outfit picture, and a
   prompt in words. The style is described in words, from section 2.2. The style target pictures
   are not sent, so nothing of that character can be copied. Easy to change if the sheets miss
   the style: the owner sees three candidates before anything is built from one.
3. **The sheet model is chosen by test, in unit 1,** from at least three fal models that take
   several reference pictures, on the man's inputs. The winner is the one whose seven views agree
   best with each other and with the inputs, judged on a written checklist (same hair shape, same
   garments and colours in every view, arms in an A-pose, flat light, plain ground).
4. **Models are used once, at authoring time, and what they made is committed.** A session runs
   the sheet script, which calls fal.ai, and then writes the character file itself (choice 5);
   the approved sheet and the character file (choice 6) are committed. Every build after that, on any machine and in CI, is
   plain code over committed files. CI never calls a model and needs no key.
5. **Claude writes the characters as the session that builds unit 6, not through the Claude API**
   (owner, 2026-11-28 22:35 UTC). That session is on the builder's model from `CLAUDE.md`
   Settings, on high effort because the unit is marked hard. It follows one committed instruction
   file, `src/author/prompts/author.md`, so the editor can later send the same words through the
   API. The repo's part is plain code with no model call: unit 3's checker and a renderer behind
   `bun run author:character <id>`. Review rounds are capped at 3 (brief 15 leaves the cap open).
   No package is added: fal.ai is called with plain `fetch` against its queue address.
6. **The character file** `assets/characters/<id>/character.json` is what Claude writes and what
   the converter reads: proportion settings, parts as simple shapes, materials as DUEL ramps
   (section 5.2). It is an authoring file for this test. It is not the saved character format,
   and `src/format/**` is not touched.
7. **Reshaping is shape targets with weights plus a scale on named bones,** both from the
   character file, over a vendored set of about 60 MakeHuman targets (section 5.1). Linear blend
   skinning allows bone scale, which is why look test 1 chose it.
8. **Parts are meshes made from the shapes, then sampled like the body.** A shape becomes a small
   triangle mesh in code; the same sampler scatters splats on it; weights come from the nearest
   body surface. One sampler, one weight transfer, one hole check for everything.
9. **Hair is swept tapered clumps with flat facets.** Each clump's normals are per facet, so the
   two-tone shading falls in planes the way the style target's hair does. Wavy and curly hair in
   the inputs becomes a few large clumps. That translation is the stylizing.
10. **The face is painted, and for this test the painting is baked.** Brief 4.3 binds an eye
    texture to the face at run time so eyes can move. Here nothing moves, so the converter reads
    the face painting once and gives each face splat the material under it. The picture is the
    same; the run-time binding, gaze, lids and expressions stay in milestone 4. The face region is
    sampled more finely so one texel can be one art pixel in the close-up.
11. **The body under the clothes is whole, and is not drawn where a garment covers it.** Each
    body splat under a garment shell is flagged with that garment's part. It is skipped while the
    garment shows and drawn when the garment is hidden.
12. **Shading is a band map, as data.** A material's ramp names its steps (line, shadow, middle,
    base, shine); a style names which light levels fall on which step. The owner's choice is one
    style; look test 1's five tones is another. Changing the answer later is a data change.
13. **Only the last unit moves a picture.** Units 2 to 7 add their work behind address switches
    (`?style=`, `?body=`, `?hide=`) and leave the screen and its 12 approved pictures alone. Unit
    8 switches the screen over and records the new pictures, so the owner approves pictures once.
14. **Each unit is its own thread and its own pull request,** as the owner ruled on 2026-11-28
    21:12 UTC, so one writer still owns each branch. Section 8 gives the order.

## 4. Acceptance criteria

The build is done when every line holds. Each names what checks it. "Journey" is a browser test
that drives the built app in Chromium with WebGL2 and reads the canvas pixels. The three sizes
are the device matrix: small phone 360 x 640, tablet 768 x 1024, computer 1440 x 900.

Every one of look test 1's 23 criteria is kept or replaced. Kept, on the changed screen with both
characters drawn: AC5 to AC9, AC11 (the cast shadow on the torso and on the ground), AC12, AC13,
AC17 (through Sc1), AC18, AC19, AC21 and AC22. Replaced: AC1 by A5, AC2 and AC3 by B3, AC4 and
AC14 by B6, AC10 by L1, AC15 by Sc2, AC16 by L5, AC20 by B7, AC23 by L6.

**The sheets**

- S1. The sheet model was chosen by test. *The unit 1 pull request lists each model tried (at
  least 3), its id, its price, its picture and its checklist score, and names the winner.*
- S2. Each character has a sheet the owner approved, with the seven views of brief 5.4 (front,
  back, left, right, three-quarter front, head front, head side), arms in an A-pose, flat light, a
  plain ground, clean flat colour and no pixel art. It is committed as
  `docs/reference/look-test-2/<id>-sheet.png` beside `<id>-sheet.json`, which holds the model id,
  the prompt, the seed and the sha256 of each input and of the sheet. *Unit test: the files exist
  and the sheet's hash matches. The approval is one dated line in `history.md`.*
- S3. Spend stays inside this document's caps. For fal.ai the cost of a run is the pictures it
  made times the model's listed price for one, and the price, where it was read and the date go
  in `<id>-sheet.json` and in the model test's table. Claude's part costs nothing here (choice 5).
  *The sheet script prints its run's cost and
  adds it to `docs/reference/look-test-2/spend.json`; a unit test fails when the file's total
  passes the cap; the pull requests show the total.*

**Authoring**

- A1. The unit 6 session reads the approved sheet and the character's written brief, follows
  `src/author/prompts/author.md` and writes `assets/characters/<id>/character.json`.
  `bun run author:character <id>` checks that file against the schema before anything is built: every ramp colour is a DUEL colour, every ramp has 3 to 6
  steps, every part names bones that exist, every proportion target is in the vendored set with a
  weight inside its range, and there are at most 200 shapes. *Unit tests on the checker, with
  good and bad files made from a fixed seed.*
- A2. After the check, `bun run author:character <id>` builds the character and renders it from
  the sheet's five body angles and two head angles into the next numbered folder under
  `docs/reference/look-test-2/rounds/<id>/`, with a copy of the character file as it stood. The
  session looks at those renders beside the sheet and revises the file. It stops when it finds no
  further change to make or after 3 rounds; a fourth run is refused. Each round's folder also
  holds `notes.md`: what the session saw and what it changed. *Unit test: the round count and
  the refusal.* *The pull request shows the rounds.*
- A3. A character file that fails the check ends the script with a plain message naming each
  failure and a failing exit code, and builds and renders nothing. The script reads no key and
  calls no address outside this machine. *Unit tests: a bad file from A1's set gives each
  message, and no round folder appears.*
- A4. No build calls a model. *`tests/architecture.test.ts`: in `src/`, only `src/author` may
  name a fal.ai address, nothing in `src/` or `scripts/` imports `@anthropic-ai/sdk` or names
  `api.anthropic.com`, and nothing imports `src/author` but
  `scripts/sheet.ts`, `scripts/author-character.ts` and the tests in `tests/author/`.*
- A5. `bun run build:body` writes each character's splat file and skeleton from the committed
  character files with a fixed seed. Two runs give identical bytes. *Unit test (AC1, for both).*

**The bodies and their parts**

- B1. Both bodies come from the one base mesh and rig. Every vendored target is listed in
  `assets/makehuman/SOURCE.md` with its path and hash. *`tests/convert/assets.test.ts`, extended.*
- B2. Each standing body is between 7.2 and 7.8 heads tall, crown to sole over crown to neck
  joint, measured on the reshaped mesh. The woman is shorter than the man by the ratio her
  character file gives, and both are drawn at one scale. *Unit test.*
- B3. Every splat of both characters has a unit normal, a unit rotation, at most 4 bone weights
  that sum to 255, and a material and a part that exist in its character. Weight transfer holds
  for parts as for skin: for 2,000 seeded splats and 3 poses, the splat centre skinned on the CPU
  lies within 0.5% of body height of its source mesh skinned the same way. *Unit tests (AC2, AC3).*
- B4. Segmented: each character's parts include its body regions, its hair, each garment and
  each accessory as separate parts. For the man: hair, shirt, vest, trousers, shoes, watch. For
  the woman: hair, jacket, collar with tie, brooch, gloves, socks, shoes. *Unit test on the part
  table.*
- B5. The body under the clothes is whole. With a garment hidden (`?hide=<part>`) the body or the
  garment beneath shows in its place. *Journey: for each garment, hidden, criterion B6 still
  holds, and the pixels the garment covered now carry another part of the same character.*
- B6. No holes, and nothing outside (AC4, for the whole character): for each character, in each
  screen pose, from 6 fixed camera angles, at the 3 body sizes, with the ground hidden and
  outlines off, the solid art pixels are compared with a mask the test rasterises from the
  reshaped body mesh and the part meshes together. (a) At least 99.5% of the mask shrunk by one
  art pixel is solid. (b) Every pixel on the mask's edge has a solid pixel within one art pixel.
  (c) No solid pixel lies more than one art pixel outside the mask. Hair tips narrower than 2 art
  pixels are left out of (a) and (b). *Journey.*
- B7. Total splats drawn for both characters and the ground are at most 150,000; each character's
  file is at most 3,500,000 bytes. *Journey counter (replaces AC20's 68,000) and a unit test.*

**The face**

- F1. Each character has a face painting, `assets/characters/<id>/face.png`, in that character's
  ramp colours only: eye whites, irises, pupils, the upper lid line, brows and the mouth line.
  *Unit test: every opaque texel is a ramp colour of that character.*
- F2. In the Face view of one character from the front, each eye is at least 10 art pixels wide
  and shows its white, iris, pupil and lid line colours. Turned 35 degrees, the Angle shot's
  turn, the far eye is narrower than the near eye, so the eyes sit on the head and turn with it. *Journey: fixed windows.*
- F3. The face is lit like everything else: every face pixel is a ramp step (AC7). *Journey.*

**The look**

- L1. Two tones and a thin middle (the owner's answer D2): under the screen's style every
  material shows at most its shadow, middle and base steps, plus its line step in outlines. In
  the standing front shot the middle step covers between 1% and 15% of a material's pixels, for
  each material that has a middle step of its own (5.5), at least 200 pixels in the shot and
  smooth normals (so not flat-faceted hair, the watch or the brooch). Cast shadows drop base and middle to shadow, never below. *Journey:
  histogram by material (replaces AC10's wording; its two-direction check stays).*
- L2. Outlines are thin and selective exactly as look test 1 draws them (the owner's answer D3):
  AC12 and AC13 hold unchanged. *Journeys.*
- L3. The cast shadow reaches across parts and still falls on the ground: in the test pose
  `guard`, for each character, the raised arm shades the torso garment, the hair shades the face
  or neck, and there is a shadow region on the ground (AC11's ground window). *Journey: windows,
  shadow on and off.*
- L4. Hair reads as clumps: each character's hair has between 12 and 60 clumps, and in the Face
  view from the front at least 8 separate tips cross the hair's outline. *Unit test on the part;
  journey counts the outline's turning points in a fixed window. Whether it reads as that
  character's hair is the owner's eye (L6).*
- L5. Approved pictures, 13 in all, in `tests/golden/look/`, compared exactly by CI and recorded
  by a CI run as AC16 says: the plate with both characters in the Front, Angle and Above views at
  body sizes 220 and 110 (6); the Face view of the man and of the woman, Front and Angle (4); the
  whole screen at the 3 device sizes (3). Look test 1's 12 pictures are replaced, each named in
  the pull request with its before and after. *Journey; the pictures wait for the owner on the
  screens page.*
- L6. The comparison sheet: for each character, this renderer's five body angles and two head
  angles beside the approved sheet; then the pair in the Above view beside
  `docs/reference/owner-reference-frame0.png`, with links to the brief's KOF XIII references, as
  brief 13 asks of milestone 1 (AC23). KOF pictures and the style target are linked, never
  committed. *In the unit 8 pull request. The owner's yes to the look is given here.*

**The screen**

- Sc1. The screen matches the sketch in section 6 at 360 and 1440 wide. New controls: "Who" (Both,
  Man, Woman) and a fourth view, "Face". The poses are Stand, Walk and Crouch. Everything else is
  as look test 1 built it, and AC17's rules hold: no overlap at the 3 sizes, keyboard alone,
  focus shown for keyboard only, plain words, the four colours of combination 321, contrast.
  *Journey; the design round for the words.*
- Sc2. Both characters fit: with "Both" chosen, in every pose, view and size at the 3 device
  sizes, both are whole inside the plate with at least 2 art pixels to spare, and they do not
  overlap in the Front view. The standing man is 110, 165 or 220 art pixels tall, within 4. In the
  Face view of one character the head is between 80 and 120 art pixels tall; with "Both" the two
  heads are each between 40 and 60 tall, so both fit a plate as narrow as 240. *Journey (replaces AC15's sizes).*
- Sc3. Every journey on the feature map still has its test, and the map gains: choose who is
  shown; see a face close up; see clothes, hair and skin as separate parts. *`tests/features.test.ts`.*

## 5. Design

### 5.1 Layout in the repo (added to look test 1's)

```
assets/makehuman/targets/     about 60 more CC0 targets: the female sets, face, neck, torso, legs, arms
assets/characters/<id>/       character.json (written by Claude, checked), face.png, brief.md (the written brief)
src/model/character.ts        what a character file is: proportions, parts, shapes, materials, the checker
src/model/bands.ts            ramp step names and the shading styles
src/convert/shapes/           a shape to a triangle mesh: ellipsoid, swept tube, shell over a body region
src/convert/parts.ts          parts from shapes: sample, transfer weights, flag the body they cover
src/convert/face.ts           the face painting onto face splats; the finer face sampling
src/author/                   authoring only, runs in bun: sheet.ts (fal.ai), render.ts, prompts/author.md
scripts/sheet.ts              candidate sheets for one character (whole in unit 1, a thin wrapper from unit 6)
tests/fixtures/characters/    test-only characters (parts-test, face-test), never built into the app
scripts/author-character.ts   thin wrapper: check, build and render one round for one character
docs/reference/look-test-2/   the option pictures, the approved sheets, the rounds, the comparison sheet
```

Layer order, lowest first: lib, model, convert, render, look, author. `src/author` may import
`src/convert`, which the app may not; the architecture test's "the app never imports convert"
rule is narrowed to leave `src/author` out. `src/author` is imported only by the two scripts and
its own tests (A4). The authoring scripts are not the app: they run in a session, in bun, with the
development keys, and never in a browser, so `REVIEW.md`'s rule that the app's model calls go
through the server does not reach them. Unit 1 runs before look test 1's `src/` layers are on
`main`, so its sheet code sits whole in `scripts/sheet.ts` and touches no `src/` folder; unit 6
moves it into `src/author/sheet.ts` once unit 3 has added the layer. The owner's input pictures are read from a folder outside the repo,
named by `LOOK_TEST_2_INPUTS` (in sessions, `/mnt/project-files/look-test-2/inputs/`).

### 5.2 The character file

```
id, name
proportions:  targets [{ file, weight }]        from the vendored set, each weight in its range
              boneScale { bone: [x, y, z] }      head, neck, hands, feet only, each 0.8 to 1.25
              height                             relative to the man, 0.85 to 1.0
materials:    [{ id, name, ramp: [DUEL hex x 3..6], steps: { line, shadow, middle, base, shine } }]
parts:        [{ id, kind: hair | garment | accessory, material, shapes: [...], covers: [body regions] }]
shapes:       ellipsoid { bone, centre, radii, turn }
              tube      { bones, points: [{ at, radius }], taper, facets, flat }
              shell     { region, offset, from, to, cut: [planes] }   a layer lifted off a body region
face:         { painting: "face.png", eyeHeight, eyeGap }             where the painting sits on the face
springs:      hints only, kept and unused in this milestone
```

Positions are in the bone's own frame, in units of head height, so a shape follows the reshaped
body. `shell` is how clothes are made: take the body faces of a region between two heights, lift
them along their normals, and cut them with planes for hems, openings and collars. `tube` is hair
clumps, sleeves that stand off the arm, ties and straps. `ellipsoid` is buttons, the brooch, the
watch.

### 5.3 From sheet to character

1. **Sheet (unit 1).** `bun run sheet <id>` sends the character's two input pictures and the style
   prompt to the chosen fal model and saves three candidates, each with its request beside it.
   The owner picks one for each character on one page. The pick is committed (S2).
2. **Brief.** `assets/characters/<id>/brief.md`: a few plain lines naming the character's parts and
   colours, written from the owner's inputs (section 2.1).
3. **Author (unit 6).** The session reads `src/author/prompts/author.md`, which points it to the
   sheet, the brief, the schema, the vendored target list with ranges, the DUEL palette and the
   body region names, and writes the character file. `bun run author:character <id>` checks it,
   builds it, and renders the seven angles in
   headless Chromium through the built app: `?body=<id>&pose=apose` (unit 3), then the test hook
   the journeys use (`tests/journeys/support/app.ts`) to set each view's turn, and unit 5's
   `?zoom=` for the two head views. The session compares renders and sheet and revises, up to 3
   rounds (A2).
4. **Face (unit 7).** The build session pixels each `face.png` by hand from the sheet's head
   views, in the character's ramps. These two are the start of the brief's eye-style library.
5. **Build.** `bun run build:body` reads every `assets/characters/*/character.json` and writes
   `public/look/<id>.splats` and `<id>.skeleton.json`, as look test 1 does for one body. Until
   unit 8 it also keeps writing look test 1's `body.splats` and `body.skeleton.json` unchanged, so
   the default screen and its 12 pictures do not move. Test characters in
   `tests/fixtures/characters/` are never read by it: a journey builds its fixture itself and
   serves the files to the page by answering the request (`page.route`), under `?body=<id>`.

### 5.4 Conversion, changed

- **Reshape.** `body.ts` takes a character's proportions: add the targets, recompute the bones
  from the joint cubes, apply bone scales in the rest pose, scale by `height`. Look test 1's
  `proportions/kof.ts` goes when unit 8 switches the screen.
- **Parts.** For each part: shapes to meshes, sample at the body's spacing, normals from the mesh
  (per facet where the shape says `flat`), weights from the nearest body surface point, the
  part's id and material. Body splats lying under a shell within its offset are flagged with that
  part (choice 11): one more byte a splat, the covering part, which makes the splat file version
  2 in `src/model/splats.ts`.
- **Face.** Face-region splats are sampled at a third of the body's spacing. Each takes its
  material from the face painting at its mesh UV; outside the painting it stays skin.
- **Part table.** `PARTS` becomes a table built per character: the fixed body regions, then the
  character's parts. Part ids stay under 256, which the ids buffer already holds.

### 5.5 The renderer, changed

- **Band map (unit 2).** `shade.ts` reads a small table instead of `floor(light * steps)`: for the
  style "anime", light at or above 0.55 is base, 0.45 to 0.55 is middle, below is shadow, and a
  cast shadow drops base and middle to shadow. The thresholds are data in `bands.ts`; the style
  "five" reproduces look test 1 exactly, and stays the default until unit 8. A ramp's step names
  default from its length, computed in `bands.ts`: 3 steps are line, shadow, base, with no middle
  of its own (middle is base); 4 are line, shadow, middle, base; 5 and 6 are line, shadow, middle,
  base, and shine as the last step (a 6-step ramp's fifth step is unused by this style). A
  character file may name its steps itself. *Unit test over lengths 3 to 6.*
- **Ramp table (unit 2).** `passes/ramps.ts` today builds its uniforms from the fixed `MATERIALS`
  with 4 rows. It becomes `rampTable(materials)`: a texture, one row per material and one texel
  per step, 64 rows by 6, read at texel centres, so two characters' materials and the ground
  (about 30 rows) fit with no uniform limit in the way. Look test 1's screen passes `MATERIALS`;
  from unit 3 a loaded character passes its own. *Unit test: 64 rows hold; a 65th is refused.*
- **Hidden parts.** A 256-entry visibility table, one texel per part. The splat bit drops a splat
  whose part is hidden, or whose covering part is visible. One extra vertex attribute byte.
- **Two characters.** Two skinned meshes in one scene, the woman's part ids offset past the
  man's, one shadow map, the same passes. The overlap outline already works across parts.
- **Outline.** Unchanged (L2).

### 5.6 Views, poses and the pair

- "Who": Both, Man or Woman. With Both, the two stand 0.9 of a shoulder width apart, the man on
  the left, each turned by the same drag.
- Views: Front, Angle, Above as before, and Face: a perspective shot, 20 degrees. With Man or
  Woman it aims at the one head, sized so the head is about 100 art pixels tall. With Both it aims
  between the heads and pulls back until both fit, about 50 art pixels a head: at 100 the two
  heads would sit about 380 apart, wider than the plate's 352. The close look at a face is the
  one-character Face view.
- Poses: Stand, Walk (one held step, arms swung) and Crouch. Look test 1's arms-out pose leaves
  the screen, because two bodies with arms out do not fit a 240 wide plate; a new A-pose,
  `?pose=apose`, is added by unit 3 for the sheet renders and kept off the screen, and `guard`
  stays for tests.
- In the Face view the body splats are as coarse as at full size and only the face is fine
  (choice 10). A splat disc is a fixed size on the surface, so the close-up has no holes, but
  hair and collar edges are rounder there than at body size (risk, 5.8).

### 5.7 Budgets

- Splats: per character about 9,000 for visible skin, 4,000 for the fine face, 12,000 for hair
  and 45,000 for clothes, about 70,000 drawn; both and the ground under 150,000 (B7). Covered
  body splats are in the file but not drawn.
- Download: at most 3.5 MB a character before compression.
- Time: look test 1's budgets (AC21, AC22), now for two characters. The phone ladder is the same:
  one sample per art pixel, then every second splat at 1.41 times the radius.

### 5.8 Risks

| Risk | What shows it | What then |
|---|---|---|
| No fal model gives seven consistent views in one picture | Unit 1's test | Make the views as separate pictures from one first view and join them; the sheet's file form stays |
| The sheet copies the style target's character, or a real face too closely | The owner's eye at approval | New candidates with the prompt changed; nothing is built from an unapproved sheet |
| Claude's shapes do not match the sheet in 3 rounds | Unit 6's rounds | The build session edits `character.json` by hand, says so in the pull request, and the gap is reported as what the loop cannot yet do |
| Shell clothes poke through each other in a pose | B6 fails at a joint | Larger offsets per layer; the outer layer's cover flag also hides the layer under it |
| Two characters are too slow on a phone | AC22 | The ladder (5.7); then "Who" defaults to one character on a small screen |
| Hair and collar look blobby in the Face view | The owner's eye; L4 | Sample hair at the face's finer spacing |
| Free-splat facets shimmer when turning | The owner's eye | The tidy pass; facet normals snapped to a few directions |
| Pull request 6 changes the files this plan names | Each unit's Reaches step | The unit follows `main` as merged; a moved file is noted in its pull request |

## 6. The screen

One main thing: the plate. One main action: turn the pair, by dragging or with the arrow keys.

```
Small phone, 360 wide                 Computer, 1440 wide

+----------------------------+        +--------------------------------------+-----------+
| Look test                  |        | Look test                            | Who       |
+----------------------------+        +--------------------------------------+ (o) Both  |
|                            |        |                                      | ( ) Man   |
|                            |        |                                      | ( ) Woman |
|          the plate         |        |                                      |           |
|     man       woman        |        |              the plate               | View      |
|      (drag to turn)        |        |          man        woman            | (o) Front |
|                            |        |           (drag to turn)             | ( ) Angle |
+----------------------------+        |                                      | ( ) Above |
| Who   [Both][Man][Woman]   |        |                                      | ( ) Face  |
| View  [Front][Angle][Above]|        |                                      |           |
|       [Face]               |        |                                      | Pose      |
| Pose  [Stand][Walk][Crouch]|        |                                      | (o) Stand |
| Light [ <------o------> ]  |        |                                      | ( ) Walk  |
| Size  [Small][Medium][Big] |        |                                      | ( ) Crouch|
| [x] Lines  [x] Shadow      |        |                                      | Light  <> |
| [x] Tidy   [ ] Show speed  |        |                                      | Size   <> |
+----------------------------+        |                                      | [x] Lines |
                                      |                                      | [x] Shadow|
                                      |                                      | [x] Tidy  |
                                      +--------------------------------------+ [ ] Speed |
                                                                             +-----------+
```

The plate's name for a screen reader becomes "Man and woman. Drag or use the arrow keys to turn."
The colours stay Wada combination 321 from Volume 1, the owner's exception for this one screen.
On the phone the controls scroll under the plate; the plate stays whole on the first screen.

## 7. Boundaries

In: everything in sections 4 to 6.

Out, each for its own milestone: the wizard's screens, including a sheet screen; generating a
sheet from text or pickers; eyes that move, lids, blinks and expressions, and the run-time face
texture; the eye-style library and its editor beyond these two faces; springs for hair and
clothes; highlight marks; sculpting; clip playback; IK; props (the watch is an accessory part);
extra lights and stage tints; the saved character format; accounts; WebGPU; any third character.

Not changed: `CLAUDE.md`, `REVIEW.md`, the shared skills, the hooks, the CI workflow, the brief.
The repo's own `verify` skill gains the new controls in unit 8.

Dependencies added: none. fal.ai is called with `fetch`, and Claude is the building session
(choice 5), so the Claude API package waits for the editor. The authoring scripts are not part of
the shipped app (5.1).

Not in this public repo: the owner's six input pictures. The head pictures look like photographs
of people, and the style target is another company's character. They stay in the project's files.
What is committed is our own: the approved sheets, the character files, the face paintings, the
renders. The two input pictures of a character are sent to fal.ai, which is what the owner asked
for in asking for the reference process on these inputs.

Product decisions. All four are answered; none is open. One approval is still to come.

- **D1. How much of the reference process to build now.** Answered by the owner, 2026-11-28 22:11
  UTC: "Scripts now, screens later": fal makes the sheets, the owner approves them, Claude builds
  body, hair and clothes from them by script.
- **D2. Shading.** Answered by the owner, 2026-11-28 22:19 UTC: "B: Two tones and a thin middle".
- **D3. Outline weight.** Answered by the owner, 2026-11-28 22:19 UTC: "A: Thin, shadow side
  only", the brief's rule as look test 1 draws it.
- **D4. Who the characters are.** Answered by the owner, 2026-11-28 22:18 UTC, with the four
  input pictures.
- **To come, in unit 1: the owner's pick of one sheet for each character** (brief 5.4: approved
  "before any 3D work"). Units 6, 7 and 8 wait for it. Units 2 to 5 do not.

## 8. Plan

Eight units. Each is one thread and one pull request from `main`, with one writer. A unit starts
when everything it waits on has merged, and up to three write at once (Settings). A unit's thread
is resolved as soon as its work is complete (owner, 2026-11-28). Each unit: what
it waits on, the files it owns, its output, its check. Test first in every unit. No unit but 8
changes what the screen shows or moves a picture.

| # | Unit | Lane | Waits on | Owns | Output | Check |
|---|---|---|---|---|---|---|
| 1 | Sheets | 2 | this spec's audit | `scripts/sheet.ts`, `scripts/sheet.prompt.md`, `tests/scripts/sheet.test.ts`, `docs/reference/look-test-2/*-sheet.*`, `docs/reference/look-test-2/spend.json`, `tests/scripts/spend.test.ts`, the `sheet` line in `package.json` | The model test; three candidate sheets for each character on one page for the owner; the picked sheets committed. No `src/` folder is touched (5.1) | S1, S2, S3; a unit test builds the fal request from a stand-in and never calls out |
| 2 | Band map and ramp table | 2 | pull request 6 | `src/model/bands.ts`, `src/render/passes/shade.ts`, `src/render/passes/ramps.ts`, `src/render/lookPass.ts`, `src/look/LookScreen.tsx` (reading `?style=` only), `tests/model/bands.test.ts`, `tests/render/ramps.test.ts`, `tests/journeys/shade.test.ts` | Shading by style, `?style=anime` beside the default "five"; `rampTable(materials)` as a 64-row texture | L1 under `?style=anime` on look test 1's body; step names for lengths 3 to 6; the ramp table's test; the 12 pictures do not move |
| 3 | Character file and two bodies | 2 | 2 | `src/model/character.ts`, `src/model/ramps.ts`, `src/model/poses.ts` (the `apose` entry only, not on the screen), `src/convert/body.ts`, `src/convert/targets.ts`, `src/convert/proportions/`, `scripts/build-body.ts`, `assets/makehuman/`, `assets/characters/*/character.json` (a hand-written starting file each, body and skin only), `src/look/load.ts` (`?body=`), `src/render/renderer.ts` (a loaded character's materials into the ramp table), empty `src/convert/parts.ts` and `src/convert/face.ts` with their agreed signatures, `tests/architecture.test.ts` (the `author` layer, its leave to import `convert`, A4's rule), `tests/journeys/support/mask.ts` (the mask takes a character), `tests/journeys/bodies.test.ts`, their unit tests | The checker; the vendored targets; both bare bodies built and loadable with `?body=man` and `?body=woman` in their own ramps; `build:body` still writes look test 1's body unchanged | A1's checker tests, A4, A5, B1, B2, B3 for skin; B6 on the bare bodies in `stand`; the 12 pictures do not move |
| 4 | Parts from shapes | 2, hard | 3 | `src/convert/shapes/`, `src/convert/parts.ts`, `src/model/splats.ts` (version 2: the covering part byte), `tests/model/splats.test.ts`, `src/render/splatBit.ts`, `src/render/geometry.ts` (the visibility table), `src/look/load.ts` (reading `?hide=`), `tests/journeys/support/mask.ts` (part meshes in the mask), `tests/fixtures/characters/parts-test/`, `tests/journeys/parts.test.ts`, their unit tests | The three shape kinds as splats with weights; covered-body flags; hiding a part. Proved on the fixture character `parts-test`: one garment and one clump on each body | B3 for parts, B5, B6 with the fixture |
| 5 | Painted face | 2 | 3 | `src/convert/face.ts`, `src/convert/sampler.ts` (finer face spacing), `src/render/camera.ts` (a `?zoom=` for tests), `tests/fixtures/characters/face-test/`, `tests/journeys/face.test.ts`, their unit tests | A face painting baked onto face splats, proved on the fixture character `face-test` with a close camera | F1, F2, F3 with the fixture |
| 6 | Authoring loop | 2, hard | 1 (the owner's pick), 3, 4, 5 | `src/author/` (`render.ts`, `prompts/author.md`, and `sheet.ts` moved in from unit 1's script), `scripts/author-character.ts`, `scripts/sheet.ts` (now a thin wrapper), `tests/author/`, `assets/characters/*/brief.md`, `assets/characters/*/character.json` (now Claude's), `docs/reference/look-test-2/rounds/`, the `author:character` line in `package.json` | Both character files written by the unit's own Claude session from the approved sheets, with their rounds; no Claude API call and no key | A1, A2, A3, A4; B4; B6 for both characters in `stand` |
| 7 | The two faces | 2 | 1 (the owner's pick), 5 | `assets/characters/man/face.png`, `assets/characters/woman/face.png`, the `face` entry of each character file | Both faces painted from the sheets' head views | F1 to F3 on the real faces |
| 8 | The screen and the pictures | 2 | 2, 4, 6, 7 | `src/look/`, `src/model/poses.ts`, `src/render/renderer.ts`, `src/render/camera.ts`, `src/render/klippCamera.ts`, `src/convert/proportions/kof.ts` and look test 1's body in `scripts/build-body.ts` (removed), `tests/journeys/` (screen, camera, golden, look, speed, outline), `tests/golden/look/`, `docs/superpowers/features.md`, `.claude/skills/verify/SKILL.md`, the comparison sheet | The screen of section 6 with both characters, the "anime" style as its default, 13 pictures recorded by CI, the comparison sheet, the phone steps | L1 to L6, Sc1 to Sc3, B6 in every pose, B7, look test 1's kept criteria |

What can run side by side:

```
this spec's audit ──> 1 ──(owner picks sheets)───────────────┬──> 6 ──┐
                                                             │        │
pull request 6 ──> 2 ──> 3 ─┬──> 4 ─────────────────────────>┤        ├──> 8 ──> slice end
                            └──> 5 ─────────────────────────>┴──> 7 ──┘
```

- 1 starts at once and needs nothing from pull request 6. It is the only unit that waits on the
  owner, so it goes first. It runs beside 2, then beside 3.
- 2 starts when pull request 6 merges. 3 follows 2, because a character's own ramps need unit 2's
  ramp table before a journey can draw them.
- 4 and 5 start together when 3 merges. They share no file: 3 leaves `parts.ts` and `face.ts`
  empty with their signatures, `body.ts` already calls both, and each has its own fixture
  character and its own journey. 4 edits `load.ts` and `mask.ts` after 3 has merged; 5 touches
  neither.
- 6 needs the picked sheets, 3, 4 and 5 (5 for the close camera its head renders use). 7 needs
  the picked sheets and 5. 6 and 7 share the character files: 6 owns everything in them but the
  `face` entry, which is 7's, so 7 merges after 6, or brings its one entry over by merging `main`.
- 8 is last and alone.

Every unit follows the loop in `CLAUDE.md`: Reaches, test first, check before pushing, a draft,
one fresh reviewer, fixes, merge with a merge commit. Units 4 and 6 are marked hard (builder on
high effort). After unit 8: `verify` drives the screen at the 3 sizes, the pictures go to the
owner on the screens page, and the slice end runs as `staged-path` says. The owner's yes on the
comparison sheet (L6) closes milestone 1.

### Tracking

Each unit's thread ticks its own line in its pull request; the coordinator ticks these.

Progress: 0%

- [x] D1 to D4 answered by the owner
- [ ] This spec's plan audit passed, merged (cycle 1 failed with 10 findings, fixed)
- [ ] 1. Sheets: model chosen, candidates shown
- [ ] The owner picked a sheet for each character
- [ ] 2. Band map and ramp table
- [ ] 3. Character file and two bodies
- [ ] 4. Parts from shapes
- [ ] 5. Painted face
- [ ] 6. Authoring loop: both character files
- [ ] 7. The two faces
- [ ] 8. The screen, 13 pictures, comparison sheet, phone steps
- [ ] Slice end; the owner accepts the look

### Lessons carried

`REVIEW.md` holds no lessons yet. From `history.md` and look test 1's build: pictures are recorded
by the CI run that compares them, never on another machine; the golden journey runs Chromium with
one raster thread; `gh api` adds a footer to a pull request body, so set the body with the GitHub
MCP update call and read its last line again; review cannot be requested from the owner on a pull
request opened as the owner, so assign instead.

## 9. Reported, not fixed

- Settled by the owner, 2026-11-28 22:35 UTC: `ANTHROPIC_API_KEY` is not needed for this test
  (choice 5), and all domains are allowed, so unit 1 reads fal's own model pages.
- Whether the two head pictures are photographs of real people is not known here. They are kept
  out of the repo either way (section 7).
- The brief (section 3) still says the base body is "reshaped to KOF-like proportions". The
  owner's direction of 2026-11-28 puts proportions in each character's sheet instead. The brief
  is the owner's file and is not edited here.
- The Face view shows the body's splats larger than their design size (5.6). A general answer,
  finer splats as a character grows on screen, belongs with the product's own viewport.
- The Walk pose is one held frame. Stepped clip playback is milestone 6.
