- Current task: plan audit recheck, cycle 2, of the fixes to the look test spec (PR #2).
- Last commit examined: `13ca275` (branch `claude/project-thread-eeasju`), against cycle 1 at `0927d7b`.
- Next step: the planning thread fixes finding R1; this auditor rechecks only that.
- Open decisions: D1 and D2 are with the owner as cards (spec section 7); the spec may merge with them open.

# Look test: plan audit, cycle 2 (recheck)

**13ca275 FAIL: 1 important**

Scope: only what changed from `0927d7b` to `13ca275` (`git diff 0927d7b 13ca275`), against the 13 Important findings
and 8 Nits of `2026-11-28-look-test-1-plan-audit.md`.

## Cycle 1 findings

| # | Finding | Result | Evidence at `13ca275` |
|---|---|---|---|
| 1 | Pins are not the versions read | Fixed | 2.4, 2.5 and 7 pin `@pixi/3d@0.1.0`, `@pmndrs/klipp@0.19.0`, `pixi.js@8.23.0`. Rechecked: the 0.1.0 tarball's `skills/pixijs-3d/SKILL.md` line 132 and `references/custom-shaders.md` line 95 say a bit that moves vertices "still casts the whole undisplaced shadow", as 2.4 now quotes. 5.8's Three.js fallback is gone. |
| 2 | CI's build job has no bun | Fixed | PR A adds `oven-sh/setup-bun` to `build`; 5.2.7 says why. |
| 3 | No 6 browser-test pieces | Fixed, with R1 below | PR A: a `journeys` job, 6 pieces, a `journeys-ran` step that fails on a missing file. |
| 4 | Outline ramp reread without the owner | Fixed | D1 in section 7, recommended option, AC12 written for both answers, the build does not merge without it. |
| 5 | Screen colours not from Wada | Fixed | D2 in section 7; colours kept in one file; no merge without the answer. |
| 6 | KOF references not shown read | Fixed | New 2.8, each of the five, and what the passes take from them. |
| 7 | Body does not fit the plate | Fixed | Sizes 110, 165, 220; plate 264 tall, 240 to 352 wide; AC15 "whole body inside the plate, 2 art pixels to spare". |
| 8 | AC6 cannot hold | Fixed | 5.6 snaps the canvas to `W*m` by `264*m` device pixels from `devicePixelContentBoxSize`; AC6 checks that; 5.7 and AC20 cap the scene at 704 x 528. |
| 9 | Hole check edge and size | Fixed | AC4 (a) shrunk mask, (b) edge gap, (c) nothing outside, at the 3 sizes, reshaped mesh, ground hidden; AC14 at the largest size. |
| 10 | No keyboard turn | Fixed | Section 6, 5.8 (arrows 15 and 10 degrees), AC15, AC17. |
| 11 | Budgets unchecked | Fixed | AC20 file-size unit test; AC21 load 3 s and response 100 ms, measured, evidence only off-device. |
| 12 | Pictures miss the screen, place unnamed | Fixed | AC16: 12 pictures, 3 of them the screen at the device sizes, recorded by CI in the pinned image. |
| 13 | Feature map test | Fixed | Unit 1 adds `tests/features.test.ts`, shown failing when a line's test is removed. |

Nits N1 to N8: all taken (`guard` test pose, 8 light stops, the 5 spike questions listed, depth made linear for both
camera modes, the square's size, AC22's look check, PR A's browser journey, live-state file deleted).

## New finding

### R1. The `test` job will pick up the journeys

- UNIT: section 8, pull request A.
- TAG: Important.
- REQUIREMENT: PR A's own check ("that journey passes in CI"); `release` "no test ... is rerun"; the gate needs `test`
  green.
- REASON: `bunfig.toml` on `main` sets `[test] root = "./tests"`, and the `test` job runs `bun test --bail`, so it
  also runs every `tests/journeys/*.test.ts`. That job has no built app and no pinned browser image, so
  `tests/journeys/browser.test.ts` fails there (or, where it passes, runs twice). PR A does not say how the journeys
  are kept out of `test`.
- EVIDENCE: `bunfig.toml`: `root = "./tests"`; `ci.yml` job `test`: `bun test --bail`; spec section 8: "One journey,
  `tests/journeys/browser.test.ts`".
- EXPECTED: the `test` job runs every test except `tests/journeys/`, the `journeys` job runs exactly those, and the
  `journeys-ran` step's count proves the second half; a check proves the first (for example, the `test` job's file
  list holds no `tests/journeys/` path).
- FIX: one line in PR A's list: how `test` leaves out `tests/journeys/` (a path filter or a separate root), and the
  check that shows it. Files: the spec only.

## Nit

- R2. 5.6 step 3 centres the canvas in the box. At pixel ratio 2.625 a centred offset can fall between device pixels,
  and the browser may then snap the canvas a pixel bigger or smaller, which AC6 would catch late. Say the offset is
  rounded to whole device pixels.
