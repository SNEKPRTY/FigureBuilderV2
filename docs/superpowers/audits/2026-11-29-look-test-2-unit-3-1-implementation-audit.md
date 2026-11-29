**604a570 PASS**

Review of look test 2 unit 3 (lane 2) at `604a570`, against `REVIEW.md` and the feature map from `main` (`95c99b1`), 2026-11-29 03:29 UTC. No Important findings; 4 nits.

**What ran, at 604a570**
- `bun lint`, `bun check`: clean. Unit tests: 148 pass (the 10 that fail in a bare `bun test` are the journeys, which need a built app).
- `pnpm build`, then `tests/journeys/bodies.test.ts`: 11 pass.
- CI run 46220153089 on this head: every job green, all 6 journey pieces and the gate included, so the 12 approved pictures did not move.
- Old against new, done apart from the pull request's own test: `bun run build:body` on `main` and on this head both give `body.splats` sha256 `96b9c6ac…7628` and the skeleton `b92353b3…3aaf`, the two hashes the new test pins.
- 5 of the 62 new targets fetched again from mpfb2 at `d9648f3` (one per group, one of the two empty files among them): all match the committed bytes.
- The six scalable bones are in the rig. Every "See it" link answers 200; `?body=man`, `?body=woman` and `?body=woman&style=anime` reach `ready` on the preview with no page errors.

**Criteria**: A1 (checker), A4, A5, B1, B2 (7.58 and 7.45 heads; 1.800 m and 1.674 m), B3 for skin (worst 0.380% and 0.422%), B6 standing, own ramps, and the 12 pictures: each holds and each has a test that ran. **Reaches**: every caller of `readSource`, `buildBody`, `loadBody`, `SplatRenderer.create`, `sourceMask`, `POSES` and `Material` found by grep is listed. **Feature map**: no journey on it lost its test; the changed tests (`architecture.test.ts`, `support/mask.ts`) are named in the body with why. **Standing rules**: character colours are DUEL only (checked by the checker and by the journey's stray-colour count), no Three.js, no model address outside `src/author`. The queue and owner-rules lines read as stated. Body ends with the required line; both commits carry `Checked:` and the right author.

**Nits** (never block; fixed when the file is next touched)
1. UNIT: `src/model/character.ts`. REASON: a material whose `steps` leaves out line, shadow or base passes the checker, then `rampTable` throws "A ramp needs a line step." in the browser. EVIDENCE: the man's file with `steps: { middle: 2 }` gives `ok: true`. EXPECTED: the checker says so in a plain message, before anything is built (A3). FIX: one rule in `checkCharacter` and one bad file in `tests/model/character.test.ts`; best done by unit 6, the first to write `steps`.
2. UNIT: `src/model/character.ts`. REASON: a shape's numbers are not checked (an ellipsoid with `centre: "x"`, `radii: null` passes), nor `face`, nor the count of materials against the ramp table's 64 rows. EXPECTED: refused with a plain message. FIX: in `checkCharacter` and its test, by unit 4 (shapes) and unit 5 (face) as they start reading those fields.
3. UNIT: `src/model/character.ts`, `scripts/build-body.ts`. REASON: a character with the id `body` passes the checker and its build would overwrite look test 1's `body.splats`. FIX: refuse the id in the checker; goes away when unit 8 removes look test 1's body.
4. UNIT: `src/look/load.ts`. REASON: `?body=` with nothing after it shows "The body didn't load." where the default body would be kinder. FIX: treat an empty value as no value, in `bodyName` only.

Requested by **McThayDT**
