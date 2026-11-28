- Current task: lane 3 implementation review, cycle 1, of pull request #4 (CI runs the browser tests).
- Last commit examined: `7577b90` (branch `claude/project-thread-pep05v`), gate run 46183784721, green.
- Next step: the builder fixes I1; this reviewer rechecks only the fix diff.
- Open decisions: none.

# CI browser tests: implementation audit, cycle 1

**7577b90 FAIL: 1 important**

Read against `REVIEW.md` and section 8 of `docs/superpowers/specs/2026-11-28-look-test-design.md`, both
from `main` at `5aadc45`. The repo is not indexed in Graphify; callers were found by reading the files.
The full diff was read at `d024aac`, then `git diff d024aac 7577b90` (one workflow line).

## Findings

| # | Tag | Unit | Requirement | Reason | Evidence | Expected | Fix |
|---|---|---|---|---|---|---|---|
| I1 | Important | `scripts/journey-pieces.ts` (`journeyFiles`), used by `scripts/journeys-ran.ts` | Criterion 4: the 6 lists together are exactly the files in `tests/journeys/`; `release`: the pieces "together are shown to have run every file" | `journeyFiles` lists only `*.test.ts` directly in `tests/journeys/`; the `test` job ignores `tests/journeys/**`. A nested test file, a `.spec.ts` or a `.test.tsx` runs in no job and `journeys-ran` passes | At `d024aac`, with `tests/journeys/sub/nested.test.ts`, `other.spec.ts` and `third.test.tsx` added: `journey-pieces` dealt only `browser.test.ts`; `journeys-ran` printed "All 1 journeys ran, each once, across 6 pieces." and exited 0; the unit run listed 4 files, none of the three | Every file under `tests/journeys/` that bun treats as a test is dealt and run, or fails the check by name | Walk the folder recursively and match bun's test names, or fail on any such file not given; failing unit test first. Files: `scripts/journey-pieces.ts`, `scripts/journeys-ran.ts`, `tests/scripts/`, the `this-repo` line if its wording changes |
| N1 | Nit | `ci.yml`, "Fetch the journey times" | none | Downloads whole `journeys-*` artifacts when only `times.xml` is read; `\|\| echo` reports any download failure as "kept no journey times" | The step's two lines | Only the times are fetched; a failed download says so | When next touched |
| N2 | Nit | `scripts/journeys-ran.ts` | none | Reads any file whose name ends in `ran.txt`, so a file a journey saves under `$JOURNEY_OUT` could be read as a list | The `endsWith('ran.txt')` filter | Exactly `<piece>/ran.txt` | When next touched |
| N3 | Nit | `ci.yml`, `journeys` | none | An empty piece still pulls the image, 20 to 40 seconds each | Run 46183243790, "Initialize containers" | Follows the spec; noted only | None |
| P1 | Pre-existing | every job | none | bun is unpinned, so a new release can change CI under an unchanged commit | `oven-sh/setup-bun@v2` with no version; `npm install -g bun` | A pinned bun | To queue |

## Criteria

| # | Criterion | Result | Evidence |
|---|---|---|---|
| 1 | `journeys` job in the pinned image, builds, runs its piece, 6 pieces | Met | Run 46183784721, pieces 1 to 6 green; the digest equals the registry's `docker-content-digest` for `v1.63.0-noble` |
| 2 | Dealt by main's times, evenly with none | Met | Unit tests; `readTimes` on bun 1.4.4's real report returned the file's time |
| 3 | Each piece uploads its list and `$JOURNEY_OUT` | Met | Artifact `journeys-1`, 2 files |
| 4 | `journeys-ran` fails unless the lists are exactly the files | Not met | I1. The demo itself holds: run 46183243790 on `e952e9c` failed with "Not run: tests/journeys/browser.test.ts", gate "Not passed: journeys-ran"; `07bfaee` reverts it |
| 5 | `test` leaves the journeys out and checks its report | Met | Local run at `d024aac`: 28 pass, 4 files, no journey |
| 6 | `build` has bun and prints its version | Met | Steps `oven-sh/setup-bun@v2`, `bun --version` green |
| 7 | Gate requires the three jobs wherever it requires `test` | Met | The `must` list; gate log of 46183784721 |
| 8 | The journey opens the page, reads the heading, gets WebGL2 | Met | Local: `pnpm build`, then 3 runs, 2 pass each |

## Also checked

- `bun lint` and `bun check` clean at `d024aac`.
- `7577b90`: `!cancelled()` still runs `journeys-ran` after a failed piece or a failed dealer, and the gate stays red in both.
- The setup-bun deviation is stated in the body and sound. Seven commits and the fix carry the owner's identity and a `Checked:` line; the body ends "Requested by **McThayDT**"; no live-state file is left.
- No product code, no pictures, no Three.js, no keys.
