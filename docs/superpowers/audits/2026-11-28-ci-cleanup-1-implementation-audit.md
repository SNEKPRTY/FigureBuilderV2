- Current task: lane 3 implementation review, cycle 1, of pull request #7 (pin bun in CI and tidy the journeys jobs).
- Last commit examined: `a8c558e` (branch `claude/project-thread-6ngd9l`, code at `636741d`); gate runs 46191336130 and 46191778360, green.
- Next step: none for this reviewer. Pull request #7 can merge under the standing permission for CI workflow changes.
- Open decisions: none.

# CI cleanup: implementation audit, cycle 1

**a8c558e PASS**

Verdict comment: https://github.com/SNEKPRTY/FigureBuilderV2/pull/7#issuecomment-7246085104. Read against `REVIEW.md`,
`CLAUDE.md` and the skills on `main` at `1915043`. The repo is not indexed in Graphify; callers were found by reading.

## Findings

| # | Tag | Unit | Requirement | Reason | Evidence | Expected | Fix |
|---|---|---|---|---|---|---|---|
| V1 | Nit | `scripts/journeys-ran.ts` | Plan step 5 | With no journeys and no `pieces` folder, `readLists` throws before "No journeys" prints | Run by hand: `ENOENT`, exit 1; with an empty folder the line prints | The line prints; the gate is red either way | Check for journeys before reading the lists. `scripts/journeys-ran.ts` and its test, when next touched |
| V2 | Nit | `tests/scripts/journeys-ran.test.ts` | `build`: a check fails by itself | No case has a piece folder without `ran.txt` | `existsSync(...)` replaced by `true`: 0 fail | A test fails | One case, in that test, when next touched |
| V3 | Nit | spec section 8, `this-repo` | Plan audit R3 | The spec still says "the 6 lists together"; `this-repo` does not name `BUN_VERSION` | Spec line 608; `this-repo` line 10 | Both say what the workflow does | When those files are next touched |

## Criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | One exact `BUN_VERSION` in every setup-bun step and the npm install | Met | Test fails with one `bun-version` dropped, with `latest`, with the npm install unpinned. Run 46191336130: `bun-version: 1.4.5`, `1.4.5+a7733435c`, `bun test v1.4.5` |
| 2 | Only `journey-times-*` fetched, said plainly when none, no `\|\|` | Met | Run 46190417946: "Main run 46184418062 kept no journey times."; test fails with `\|\| echo` put back |
| 3 | `journeys-ran` ignores a `ran.txt` below a piece folder | Met | Unit test; fails on main's code |
| 4 | 1 journey starts 1 job; the count line; a missing list fails | Met | One `journeys (piece 1)` job; "All 1 journeys ran, each once, across 1 of 6 pieces."; unit test |
| 5 | `gate` green | Met | Runs 46191336130 and 46191778360 on `a8c558e` |

## Ran at `a8c558e` (bun 1.4.4 in this container)

- `bun test tests/scripts/` 26 pass; `bun test --path-ignore-patterns 'tests/journeys/**'` 38 pass; `bun test ./.claude/hooks/` 25 pass; `bun lint`, `bun check` clean.
- The pull request's tests on main's scripts and workflow: 7 fail, 2 errors.
- Eight deliberate breakages: seven caught, one not (V2).
- 100,000 random deals: the matrix always has `min(files, pieces)` jobs and `journeysRan` passes on it.
- `## Reaches`: `deal`, `matrixOf`, `journeysRan` and `readLists` are called only by the workflow and `tests/scripts/`, as listed.

## Not checked

- A real download of `journey-times-*`: this container's network refuses GitHub's artifact storage host. The artifact query against run 46190417946 returned 1; the same `gh run download -p ... -D times` form works on the runner with main's pattern (run 46191725216: "Times from main for 1 files."); a real bun report at `times/journey-times-1/times.xml` gives "Times from main for 1 files." The builder checks the first run after the merge.
- What GitHub does with an empty matrix. Any result but success leaves the gate red.
