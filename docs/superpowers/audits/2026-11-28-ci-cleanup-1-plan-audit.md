- Current task: lane 3 plan audit, cycle 1, of the plan in pull request #7's body (CI cleanup: pin bun, tidy the journeys jobs).
- Last commit examined: `a8c558e` (branch `claude/project-thread-6ngd9l`; code head `288d66f`, gate run 46190417946, green).
- Next step: none for this auditor unless the plan changes. The implementation review is a separate fresh session.
- Open decisions: none.

# CI cleanup: plan audit, cycle 1

**a8c558e PASS** (the plan only; this is not the implementation review, and #7 still needs that review's own verdict line)

Read against `CLAUDE.md`, `REVIEW.md`, the `review`, `release` and `staged-path` skills and spec section 8, all
from `main` at `1915043`, and against the findings the plan answers (P1, N1, N2, N3 in
`2026-11-28-ci-browser-tests-1-implementation-audit.md`). The repo is not indexed in Graphify; callers were
found by reading the files.

## The plan against what it answers

| Plan step | Answers | Sound? | Evidence |
|---|---|---|---|
| 1. One `BUN_VERSION` for every setup-bun step and the npm install | P1 | Yes | The workflow has six `oven-sh/setup-bun` steps and one `npm install -g bun`, and no other workflow file exists. Run 46190417946: `journey-pieces` shows `bun-version: 1.4.5` and `1.4.5+a7733435c`; piece 1 prints `bun test v1.4.5`. `@types/bun` is 1.4.5 too |
| 2. Each piece keeps `times.xml` alone; the dealer fetches only those, with no `\|\|` | N1 | Yes | `journey-times-*` does not match the `journeys-*` pattern `journeys-ran` downloads. The step runs under `bash -e`, so a failed `gh api` or download fails the job. Run 46190417946 printed "Main run 46184418062 kept no journey times." and uploaded `journey-times-1` (541 bytes) |
| 3. Exactly `<piece>/ran.txt` | N2 | Yes | `download-artifact@v4` with a pattern puts each artifact in its own folder even when one matches: the run read `pieces/journeys-1/ran.txt` |
| 4. A job only for a piece dealt a journey; `journeys-ran` expects `min(files, 6)` lists | N3 | Yes | The claim "pieces in use are always `min(files, pieces)`" held in 200,000 random deals at the head (1 to 14 files, 1 to 8 pieces, times missing, zero, equal and mixed). An empty piece is always the lightest with the fewest files, so it is filled first. If the two scripts ever disagreed, `journeys-ran` would fail, not pass. Run 46190417946 started one journeys job and printed "All 1 journeys ran, each once, across 1 of 6 pieces." |

The criteria are observable, each step has a check that failed first, the lane is right (a CI workflow file),
and the standing permission is recorded in `history.md` ("Standing permissions", 2026-11-28 19:07 UTC). The
plan touches no rules or hooks file. At the head, `bun test tests/scripts/` gave 26 pass on bun 1.4.4.

## Findings

None Important.

| # | Tag | Unit | Requirement | Reason | Evidence | Expected | Fix |
|---|---|---|---|---|---|---|---|
| R1 | Nit | Plan step 2, the download branch | "A syntax-only check does not count as checked" (CLAUDE.md) | The branch that downloads the times has never run: `main` has no `journey-times-*` yet, and the test only matches the step's text. After the merge a failed download turns `journey-pieces` red on every pull request | Run 46190417946 took the "kept no journey times" exit | One observed download | Run the step's commands by hand against run 46190417946, which holds `journey-times-1`, then `bun scripts/journey-pieces.ts times`, and expect "Times from main for 1 files."; record it under "Checked" in the body. No file changes. Failing that, read the first pull request run after the merge |
| R2 | Nit | Plan step 4, no journeys at all | none | With no journey files the matrix is now `[]`, which the plan does not mention. Before, six empty jobs ran and `journeys-ran` said "No journeys in tests/journeys/" | `matrixOf([])` is `[]`; not run in CI | The body says what happens (the gate must stay red) | One line in the body when the file is next touched |
| R3 | Nit | The body, and the `this-repo` skill's CI line | none | Step 4 departs from spec section 8 ("the 6 lists together") and from N3's own "Fix: none", and the body does not say so. `this-repo` does not name `BUN_VERSION` as the one place to change bun | Spec lines 604 to 609; `this-repo` line 10 | The departure is said plainly; the skill names the pin | One line in the body; the skill when it is next touched |

## Not checked, and why

- The real `journey-times-1` artifact was not fed to `journey-pieces` here: this container's network refused
  the artifact host. `readTimes` on a real bun report was shown in the cycle 1 audit of #4.
- The diff was read to test the plan's claims, not reviewed: tests, `## Reaches` and the notes edits
  (`queue.md`, `owner-rules.md`) are the implementation review's to judge.

## Process note for the coordinator

The loop audits a plan before the build (step 2). This plan was audited after the build was pushed. Nothing
in the plan had to change, so no work was lost this time.
