# Implementation review, cycle 1: move to kit v5 (PR #16)

- Current task: lane 3 review of SNEKPRTY/FigureBuilderV2 #16, done.
- Last commit: 3e4c693 (the head examined; the reviewer committed nothing).
- Next step: the builder commits this file; the owner merges; the cloud setup script is pasted again.
- Open decisions: none.

Verdict: **3e4c693 PASS**, 0 Important, 2 Nits. Base `main` 17a2168. Kit tag `v5` = f2df7c2 (read from mcthaydt/claude-md-kit).

## What was checked, and how

| Check | Result | Evidence |
|---|---|---|
| Hooks equal kit v5 `apps/.claude/hooks/` | PASS | `cmp` on `check.mjs`, `launch.mjs`, `rules.mjs`, `rules.test.ts`: all identical. `rules.json` differs in one line only, the filled blank (`"reviewers": ["mcthaydt"]`). |
| Nothing else in the kit moved between v2 and v5 that the repo lacks | PASS | `git diff v2 v5 -- apps` touches the hooks, three skills and `paste/`. `diff -r` of v5 `apps/.claude` against the head leaves only filled blanks (`release` rows 19 and 101, `gauntlet` row 10), `verify` and `this-repo` (the repo's own). `settings.json` identical. `CLAUDE.md` and `REVIEW.md` did not change in the kit. |
| v3 skill lines | PASS | `owner-updates` gains the "Scheduled tasks" bullet and `release` the setup-check line, both word for word the kit's. |
| v4 skill lines | PASS | `review` verdict line now the kit's wording; `release` "from a login in `prFlow.reviewers`" was already on `main` from #15 and matches. |
| Hook tests with the real `rules.json` | PASS | `bun test ./.claude/hooks/`: 43 pass, 0 fail, 148 expects (reviewer's run at 3e4c693). 64 tests in the file against 59 on `main`; the one changed line widens a loop to cover the non-array case, no assertion weakened. |
| Rules length | PASS | `bun test tests/rules-length.test.ts`: 11 pass. |
| Lint, typecheck, blanks | PASS | `bun lint`, `bun check` clean; `node .claude/hooks/rules.mjs --check`: "No blank left." |
| `--print-setup` carries the v5 launcher | PASS | Output embeds the walk-up launcher (`hasHooks`). |
| Identity | PASS | Author and committer McThayDT noreply; `Checked:` line present; no co-author or session trailer; body ends "Requested by **McThayDT**". CI `commit-authors` green on the second run (the first ran before the body was cleaned). |
| `history.md` | PASS | Records v5 at f2df7c2 with what each tag brought. |
| `owner-rules.md` | PASS | 00:16 UTC yes quoted; 00:35 UTC matches kit #5's merge time (2026-11-29 00:35:19 UTC). |
| `queue.md` | PASS | #15 merged at 17a2168 (is `main`'s head). Kit and launcher rows closed. Both older gaps queued as lane 3, waiting: the symlinked main guard and the tests that read the project's own `rules.json`. |
| `## Reaches` | PASS | No exported symbol changed (`gateChecks` is internal). Graphify does not index this repo, so read by hand. No journey on the feature map is touched. |
| Live-state file | PASS | None on the branch. |

Not checked: the website hashes in `queue.md` (McThayDT-Website #109 at f50a9df, #110 at a7a47be); that repo is outside this session's access. CI: every finished job green at review time, `journeys-ran` still queued.

## Findings

UNIT: `docs/superpowers/queue.md`, the kit row. TAG: Nit. REQUIREMENT: hashes are measured, never typed. REASON: "tags v4 and v5 at f2df7c2" reads as both tags on one commit. EVIDENCE: `git rev-parse v4` = 98e89ab, `v5` = f2df7c2. EXPECTED: "tag v4 at 98e89ab, tag v5 at f2df7c2". FIX: that row only.

UNIT: `docs/superpowers/queue.md`, the launcher row. TAG: Nit. REQUIREMENT: the body's fourth acceptance criterion; report honestly. REASON: the row says "done" while the step that makes the fix live (pasting the new `--print-setup` into the cloud environment) is only a clause inside it, where nothing picks it up. EVIDENCE: this review's own container still has the old launcher (`~/.claude/hooks/kit-rules-launch.mjs` differs from the head's `launch.mjs`; matchers `Bash|mcp__.*`). EXPECTED: its own waiting row, or the row stays open until the paste is confirmed. FIX: `queue.md` only.

## Outside the pull request

The kit's `paste/project-instructions.md` changed in v3 (the pulse and recap line now names the model field). The project's instructions and `/mnt/project-files/setup/project-instructions.md` still carry the v2 line. For the coordinator, not a finding on this diff.
