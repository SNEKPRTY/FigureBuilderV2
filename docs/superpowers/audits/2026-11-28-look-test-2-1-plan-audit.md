- Task: plan audit, cycle 1, of `docs/superpowers/specs/2026-11-28-look-test-2-design.md` (pull request 10), and its recheck.
- Last commit: fc77c0f (the fix commit rechecked; branch head 5aa93f1 adds live state only).
- Next step: none for this auditor; the recheck passed.
- Open decisions: none for the owner.

# Look test 2, plan audit, cycle 1

**059b13e FAIL: 10 important**

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or incomplete integrations. Do your best work.

Read: the spec at 059b13e (unchanged at d9202f8), `docs/superpowers/brief.md`, the look test 1 spec, `owner-rules.md`, `queue.md` and `REVIEW.md` on this branch, and look test 1's build branch `claude/project-thread-mg3nx2` at `1888d29` (still the head of pull request 6, read from GitHub at 22:29 UTC). Owner inputs measured in the project files `look-test-2/inputs/` and `uploads/hearth/`. Claude API claims checked against the `claude-api` skill (cached 2026-11-03). Graphify does not index this repo, so callers and reaches were read from source with `git show` and `git grep` at `1888d29`.

Lane of this audit file: 1.

## What holds

- The owner's rules are kept: each unit is its own thread and pull request, with units 2 and 3, and 4 and 5, side by side; milestone 2 mockups still wait for the owner's yes (queue); scripts now and no sheet screen (section 7); two tones and a thin middle (L1, 5.5); thin, shadow-side outlines unchanged (L2); the style target is described in words and never sent or committed (choice 2, L6).
- Every file section 2.3 and section 8 name as existing is at `1888d29`: `src/convert/{makehuman,targets,sampler,weights,body}.ts`, `proportions/kof.ts`, `src/model/{ramps,poses,splats}.ts`, `src/render/{lookPass,splatBit,geometry,camera,klippCamera,renderer}.ts`, `src/render/passes/{shade,ramps,outline}.ts`, `src/look/{LookScreen.tsx,load.ts}`, `scripts/build-body.ts`, `assets/makehuman/SOURCE.md`, `tests/architecture.test.ts`, `tests/convert/assets.test.ts`, 9 journeys, 12 pictures, `.claude/skills/verify/SKILL.md`. `public/look/*.splats` is built, not committed, so parallel units cannot conflict on it.
- The four sizes in 2.1 match the files. The Claude API choices (model `claude-fable-5-2`, effort `high`, `output_config.format`, no forced `tool_choice`, `stop_reason: "refusal"` checked, `fallbacks: "default"`) match the skill.
- Lanes: the build is lane 2; unit 8's `verify` skill edit takes the lane of the code it describes (CLAUDE.md, Risk), and its picture moves are explained by the owner's approval on the screens page.

## Important

**I1. The input hash table does not match the files it names.**
UNIT: section 2.1, the table. TAG: Important. REQUIREMENT: CLAUDE.md, "Hashes, sizes and times are measured, never typed"; S2 records each input's sha256. REASON: three of the six hashes are of the original uploads, not of the copies in `look-test-2/inputs/` the table names and `LOOK_TEST_2_INPUTS` points at. EVIDENCE: `sha256sum` at 22:29 UTC: `female-outfit.jpg` is `fab81dc0…d6aa` (table `05a8f8da…99ab`), `style-target-full-body.png` is `d5e49fae…a59a` (table `b63f1fd4…b8f`), `style-target-portrait.png` is `aee41e1c…8527` (table `79a668a2…160`). The table's values are those of `uploads/hearth/5015bce2…`, `f60b637d…` and `c3ca93c7…`; the pixels are identical (PIL difference has no bounding box), only the bytes differ. EXPECTED: the table's hashes are those of the files it names. FIX: re-measure the six rows from `look-test-2/inputs/` with `sha256sum` (or name the upload files as the source). Only the spec.

**I2. Unit 1 breaks the architecture test, and the author layer trips an existing rule.**
UNIT: section 8 units 1 and 3; A4; 5.1 layer order. TAG: Important. REQUIREMENT: CLAUDE.md step 5 (unit tests pass before pushing); A4. REASON: `layerOf` in `tests/architecture.test.ts` throws "is in no layer" for any `src/` folder not in `layers`, so unit 1's `src/author/sheet.ts` fails `bun test` until unit 3 adds `author`, and unit 1 starts first. And the existing test "the app never imports convert" fails for any non-convert file importing `src/convert`, which `src/author` must (A2: the script builds the character). A4 also says nothing but the two scripts imports `src/author`, but unit 1's own `tests/author/sheet.test.ts` does. EVIDENCE: `tests/architecture.test.ts` at `1888d29`, lines `layers = ['lib','model','convert','render','look']`, `if (i < 0) throw`, and test `'the app never imports convert'`. EXPECTED: every unit's pull request is green on its own. FIX: unit 1 owns `tests/architecture.test.ts` for adding `author` above `look` and letting `src/author` import `src/convert`; unit 3 then owns only A4's import rule; A4's wording allows `tests/author/`. Only the spec.

**I3. Unit 6 renders through a pose and cameras no unit gives it.**
UNIT: 5.3 step 3, 5.6, section 8 units 5, 6, 8; A2. TAG: Important. REQUIREMENT: A2 (renders from the sheet's five body angles and two head angles). REASON: `?pose=apose` does not exist ("stays" in 5.6 is wrong: `POSES` at `1888d29` holds `stand`, `arms`, `crouch`, `guard`); `poses.ts` is owned only by unit 8, which runs after unit 6. The head close-ups need a close camera, which is unit 5's `?zoom=` on `camera.ts`, but unit 6 does not wait on 5; and no unit gives the side, back and three-quarter yaws by address or hook. EVIDENCE: `src/model/poses.ts` at `1888d29`; `firstPose()` in `LookScreen.tsx` accepts only keys of `POSES`; unit 6 owns neither `poses.ts` nor `camera.ts`. EXPECTED: everything unit 6's renders use has merged before it starts. FIX: unit 3 adds `apose` to `POSES` (not to `SCREEN_POSES`) and owns `src/model/poses.ts` for that line; unit 6 waits on 5 as well and renders through the journeys' `show` hook with an explicit yaw and zoom, or a named unit adds `?yaw=`. Only the spec (section 8 table, graph, 5.6 wording).

**I4. No unit makes the renderer draw a character's own materials.**
UNIT: 5.4 part table, 5.5, section 8 units 2, 3, 8. TAG: Important. REQUIREMENT: B6 and F3 checked by journeys in units 3 and 5, before unit 8; AC7 (only ramp colours). REASON: `src/render/passes/ramps.ts` builds its uniforms from the static `MATERIALS` with `RAMP_ROWS = 4` (material ids 0 to 3, six mat4 uniforms). A character file brings its own materials (skin, hair, each garment, the face colours: about 12 to 15 a character, 25 to 30 for the pair plus the ground). Unit 3's bare bodies and unit 5's test face cannot be drawn in their ramps until that table changes, and the file is owned by unit 2, which runs in parallel with unit 3 and before any character file exists; unit 8 does not own it. EVIDENCE: `src/render/passes/ramps.ts` and `src/model/ramps.ts` at `1888d29`. EXPECTED: one unit owns the ramp table taking a loaded character's materials, sized for both characters within WebGL2's limits, before the first unit whose journey draws a character. FIX: give the change to unit 3 (after unit 2 merges, or with unit 2 leaving a fixed `rampUniforms(materials)` signature), with a unit test that the table holds 2 characters' materials plus the ground and stays under the 224 fragment uniform vectors WebGL2 guarantees (or move it to a texture). Only the spec.

**I5. The splat file and the hole mask are owned by no unit.**
UNIT: choice 11, 5.5 "One extra vertex attribute byte", B6, section 8 units 3 and 4. TAG: Important. REQUIREMENT: B5, B6 in units 3 and 4. REASON: the covering part has to be stored per splat, but the file format is `src/model/splats.ts` (version 1: material and part bytes only), with `tests/model/splats.test.ts`, and neither is owned. B6 needs the mask rasterised from the reshaped body and the part meshes, but `tests/journeys/support/mask.ts` calls `readSource()` with no character and draws the body group only; it is owned by no unit, and unit 3 owns no journey file for its own B6 check. EVIDENCE: `src/model/splats.ts` `VERSION = 1` and `encodeSplats`; `tests/journeys/support/mask.ts` at `1888d29`. EXPECTED: each file a unit must change is in that unit's "Owns". FIX: unit 4 owns `src/model/splats.ts` (version 2, the covering part byte) and its test; unit 3 owns `tests/journeys/support/mask.ts` (takes a character) and a new journey file for B6 on the bare bodies; unit 4 extends the mask with part meshes. Only the spec.

**I6. Units 4 and 5 have nowhere to put their test garment, clump and painting.**
UNIT: section 8 units 4 and 5; 5.3 step 5. TAG: Important. REQUIREMENT: "They share no file" (section 8); the 12 pictures do not move before unit 8. REASON: a test garment, a test clump and a test face are entries in a character file, but `assets/characters/*/character.json` is owned by unit 3 then unit 6, and units 4 and 5 run at the same time. `build:body` reads every `assets/characters/*/character.json`, so a test character there is built into `public/look/` and ships. `assets/characters/test-face.png` sits outside any character folder, and nothing says how `?body=` reaches it. EVIDENCE: section 8 rows 4 and 5; 5.3 step 5. EXPECTED: each unit's test character is its own file, outside the shipped set. FIX: test characters live in `tests/fixtures/characters/<id>/` (one per unit: `parts-test`, `face-test`), built only by the journeys' setup into a test-only folder that `?body=` can name; each unit owns its own fixture. Only the spec.

**I7. With "Both", the Face view cannot fit the plate.**
UNIT: 5.6 Face view; Sc2; F2. TAG: Important. REQUIREMENT: Sc2 ("in every pose, view and size ... both are whole inside the plate"; "In the Face view each head is between 80 and 120 art pixels tall"). REASON: the plate is at most 352 art pixels wide (look test 1 spec 5.6). At 100 art pixels a head, a 7.5-head body is 750 tall and its shoulders about 200 wide; two such bodies 0.9 of a shoulder width apart put the head centres about 380 apart, so the two heads span well over 352. EVIDENCE: look test 1 spec, "between 240 and 352 wide"; the spec's own numbers (5.6, 2.4). EXPECTED: one framing that meets Sc2 for every "Who" choice. FIX: either the Face view with "Both" frames both heads at a size that fits (say 40 to 60 art pixels, with Sc2 and F2's sizes applying to Man and Woman only), or choosing Face with "Both" shows one head; say which, and change Sc2, F2 and 5.6 to match. Only the spec.

**I8. The default step names break for a 3-step ramp.**
UNIT: 5.5 band map; A1. TAG: Important. REQUIREMENT: A1 allows 3 to 6 steps; L1 needs shadow, middle and base on every material. REASON: the defaults are line 0, shadow 1, middle 2, base 3, so a 3-step ramp (indices 0 to 2) has no base, and a 4-step ramp's base is also its shine. EVIDENCE: 5.5, "line is step 0, shadow 1, middle 2, base 3, shine the last"; A1, "every ramp has 3 to 6 steps". EXPECTED: a defined name for every step at every allowed length, tested. FIX: give the defaults per length (for example 3: line, shadow, base, with middle = base; 4: line, shadow, middle, base; 5 and 6 add shine), or raise A1's minimum to 4; add a unit test over lengths 3 to 6 in `tests/model/bands.test.ts`. Only the spec.

**I9. Look test 1's criteria are not all accounted for, and the GIF comparison is gone.**
UNIT: section 4 preamble; L3; L6. TAG: Important. REQUIREMENT: brief 4.2 ("Cast shadows ... On the character and on the ground"); brief 13 milestone 1 ("Compare side by side with the KOF references and the owner's GIF"); brief 1 (the GIF "is the acceptance target for milestone 1"). REASON: the preamble keeps AC5 to AC9, AC12, AC13, AC18, AC19, AC21, AC22, and the lines below replace AC1 to AC4, AC10, AC15, AC16 and AC20, but AC11 (cast shadow, including its ground window), AC14 (each pose passes the hole checks) and AC23 (the comparison sheet beside the owner's GIF frame) are neither kept nor replaced. L3 checks shadow on the character only, and L6 compares with the sheets only. EVIDENCE: look test 1 spec AC11, AC14, AC23; this spec section 4. EXPECTED: every one of look test 1's criteria is named as kept or replaced, the ground shadow is still checked, and the milestone 1 comparison includes the GIF and the KOF links, as the brief says. FIX: name AC11, AC14 and AC23 in the preamble; add the ground window to L3 (or keep AC11); add the owner's GIF frame and the KOF links to L6's sheet. Only the spec.

**I10. S3's cost check has no named source for fal.ai.**
UNIT: S3; choice 5; section 1 Spend. TAG: Important. REQUIREMENT: CLAUDE.md, "A check is a test that fails by itself"; S3, "from the service's own usage figures". REASON: Claude's answer carries token counts, but fal's queue result is not shown here to carry a cost, and `fal.ai` (where billing lives) is outside the allowed hosts (2.6). As written, S3 cannot be judged for fal. EVIDENCE: 2.6; section 9. EXPECTED: each script's printed cost comes from a named figure. FIX: for fal, the cost is pictures made times the model's listed price, recorded in `<id>-sheet.json` with the price's source and date (or a fal usage figure, if unit 1 finds one on an allowed host); for Claude, tokens times the skill's price table. Only the spec.

## Nits

- N1. `queue.md`: the CI cleanup row still says "building (draft #7)", but pull request 7 is merged (GitHub REST at 22:29 UTC: closed, merged, head `1e8cf02`; merge commit on `main` in `a3ae52b`'s history).
- N2. `REVIEW.md` says every model call goes through the server. Say in section 7 that the authoring scripts are not the app: they run in a session with the development keys, never in a browser, so the rule's reviewers do not flag units 1 and 6.
- N3. Choice 5: name the beta header (`server-side-fallback-2026-07-01`), and note that an unset `ANTHROPIC_API_KEY` is not proof of no credentials (`ant auth status` first), per the `claude-api` skill.
- N4. L1's 1% floor for the middle step can fail honestly on flat-faceted hair and on tiny materials (watch, brooch). Limit it to materials with at least 200 pixels in the shot whose normals are not flat.
- N5. F2 "Turned to the Angle direction" in the Face view: name the yaw (35 degrees, the Angle shot's).
- N6. Section 8: add the owner's rule of 2026-11-28 (now in `owner-rules.md` at d9202f8) that each unit's thread is resolved as soon as its work is complete.
- N7. Unit 3: `build:body` must keep writing `body.splats` and `body.skeleton.json` until unit 8, so the default screen and its 12 pictures do not move. Say so in its row.

## Recheck of the fixes

**fc77c0f PASS**

Read only the fix diff, `65e96cc..fc77c0f` (the spec and `queue.md`); `5aa93f1` above it touches the live state file only.

| Finding | Fix checked | Result |
|---|---|---|
| I1 | The six hashes in 2.1 equal this audit's `sha256sum` of `look-test-2/inputs/` | Fixed |
| I2 | Unit 1 keeps its code in `scripts/sheet.ts` and tests in `tests/scripts/`, touching no `src/` folder, so `layerOf` never sees a new folder; unit 3 adds the `author` layer and narrows "the app never imports convert"; A4 allows `tests/author/`; unit 6 moves the code into `src/author/` | Fixed (a different fix from the one suggested, and sound: `tests/architecture.test.ts` scans `src/` only) |
| I3 | Unit 3 owns the `apose` entry in `poses.ts`; unit 6 waits on 5 for `?zoom=` and sets each view's turn through the test hook (`View.turn` exists in `src/render/renderer.ts` at `1888d29`); graph and queue agree | Fixed |
| I4 | Unit 2 makes `rampTable(materials)` a 64-row texture with a unit test; unit 3 waits on 2 and owns `renderer.ts` for a loaded character's materials; queue updated | Fixed |
| I5 | Unit 4 owns `src/model/splats.ts` (version 2) and its test; unit 3 owns `support/mask.ts` and `tests/journeys/bodies.test.ts`; unit 4 adds part meshes after 3 merges | Fixed |
| I6 | Fixtures in `tests/fixtures/characters/{parts-test,face-test}/`, one per unit, served by the journey with `page.route`, never read by `build:body` | Fixed |
| I7 | Face with Both pulls back to 40 to 60 art pixels a head: about 228 wide in all, inside 240; Sc2, F2 and 5.6 agree | Fixed |
| I8 | Step names per length 3 to 6, 3 steps with middle as base, L1's floor only where a material has a middle of its own, unit test named | Fixed |
| I9 | All 23 of look test 1's criteria named (13 kept, 10 replaced); L3 has the ground window; L6 has `docs/reference/owner-reference-frame0.png` (on `main`) and the KOF links | Fixed |
| I10 | fal cost is pictures times the listed price with source and date; Claude cost from token counts; `spend.json` with a cap test, owned by unit 1 then unit 6 | Fixed |
| N1 to N7 | Each applied as written | Fixed |

New Nit, not blocking:

- N8. Sc2 still says that with "Both", in every view, both characters are whole inside the plate, but the Face view shows heads only. Say that in the Face view the two heads, not the bodies, are whole inside the plate. Unit 8 can make this one-line change when it writes the Sc2 journey.

## Recheck of the owner's change (no Claude API)

**db32f67 PASS**

I read only `git diff 9e3a80b db32f67`: the spec, `queue.md` and one `owner-rules.md` line. `9e3a80b` itself only updates the queue row and removes the live state file. This follows the owner's word of 2026-11-28 22:35 UTC: the unit 6 session writes the character files itself, with no Claude API call, no `@anthropic-ai/sdk` package, no Claude spend and no key. A search of the spec at `db32f67` finds no leftover `claude.ts`, stand-in client, key handling, Claude price or dependency. Spend, 2.6, 2.7, choices 4 to 6, S3, A1 to A4, 5.1, 5.3, the risk table, section 7, the unit 6 row, section 9 and the queue row now all say the same thing. A2's round cap is still 3, now enforced by the script refusing a fourth run, with a unit test. The A4 rule also covers `scripts/`, and unit 3 owns `tests/architecture.test.ts`.

Nits, not blocking:

- N9. Brief 5.3 says to "use the most capable current Claude model". Choice 5 now puts the authoring on the builder's model from Settings (Opus 5.5, high), not `claude-fable-5-2`. Section 9 should note this as a gap with the brief for this test, since only the owner can change Settings.
- N10. The 5.8 risk row "the build session edits `character.json` by hand" now describes the normal authoring path. A better fallback is for the session to keep the best round and report the gap.
- N11. A3's "calls no address outside this machine" has no check of its own. The A4 address rule covers most of it.
