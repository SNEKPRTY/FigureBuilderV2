- Current task: lane 3 plan audit, cycle 1, of `docs/superpowers/specs/2026-11-28-hook-rest-fallback-design.md`.
- Last commit examined: `31b5e8b` (branch `claude/project-thread-eohhoa`, on `main` at `dec1b11`).
- Next step: recheck only the spec's fixes when the builder sends them.
- Open decisions: none for the owner.

# Rule hooks REST fallback: plan audit, cycle 1

**31b5e8b FAIL: 3 important**

Read against `CLAUDE.md`, `REVIEW.md` and the `review` and `staged-path` skills from `main` at `dec1b11`, against
`.claude/hooks/rules.mjs`, `launch.mjs` and `rules.test.ts` at `31b5e8b`, and against mcthaydt/claude-md-kit `main`
at `d4ed8cd`. The repo is not indexed in Graphify, so callers were read by hand: `gateChecks` is called from
`bashChecks` (`gh pr ready`, `gh pr merge`) and `mcpChecks` (`update_pull_request` draft false,
`merge_pull_request`, `enable_pr_auto_merge`); `createChecks` from `bashChecks` (`gh pr create`) and `mcpChecks`
(`create_pull_request`). The spec covers all of them.

## What I verified (this container, 2026-11-28 ~23:09 UTC)

- `gh pr list` returns HTTP 403 "GitHub GraphQL is not available from Claude Code sessions". `gh api
  "repos/SNEKPRTY/FigureBuilderV2/pulls?state=open&per_page=100"` works (open: #12, #6) and `gh api
  repos/SNEKPRTY/FigureBuilderV2 --jq .private` prints `false`. The spec's problem statement holds.
- `gateChecks` and `createChecks` read GitHub only through `gh pr view`, `gh pr list` and `gh repo view`, as the
  spec says. `~/.claude/settings.json` is dated 22:45 UTC and runs `kit-rules-launch.mjs` on `Bash|mcp__.*`, timeout 30 s.
- `gh` is 2.89.0, so `--paginate --slurp` exists. Measured: `--slurp` refuses `--jq` ("the `--slurp` option is not
  supported with `--jq`"), so the flattening of pages has to happen in `rules.mjs`.
- The repo's `rules.mjs` and `rules.test.ts` are byte-identical to the kit's three copies (`hooks/`,
  `apps/.claude/hooks/`, `games/.claude/hooks/`).
- No check gets looser: both routes failing still refuses (A3), and the bypass routes stay refused.

## Findings

### I1. The kit copies are published output, not the source

- UNIT: spec "The change" item 4 and A8.
- TAG: Important.
- REQUIREMENT: A8 (the kit carries the change), and "Report honestly" (done means it stays done).
- REASON: the kit's files are written by a publish from the kit website's build, so an edit made only in the kit repo is
  undone by the next publish.
- EVIDENCE: kit commit `acd30f5` "Publish the kit files from the website build at 90ce202", checked with "diff -rq of the
  website's dist/kit at 90ce202 against this repo (only README.md differs)". The website source is not one of this
  session's repositories.
- EXPECTED: the spec says where the hooks' source lives and how the change reaches it, so A8 cannot pass and then revert.
- FIX: in the spec only, either name the website source and make the same change there before the kit publish, or (my
  recommendation, since that repo is out of reach) take item 4 and A8 out of this change and add a queue line "carry the
  REST fallback into the kit website's hooks source, then publish the kit" for the owner. Files: the spec, and
  `docs/superpowers/queue.md` if it takes the second route.

### I2. No duration estimate

- UNIT: the spec's header.
- TAG: Important.
- REQUIREMENT: CLAUDE.md "The brief": the spec carries its boundaries, budget and duration; Settings: "Overrun: twice
  the duration the brief estimated".
- REASON: without an estimate the overrun point cannot be measured.
- EVIDENCE: the spec has no duration line; both earlier specs do ("Duration estimate for the build: 3 working days...").
- EXPECTED: a duration estimate and its overrun point.
- FIX: one line under the lane line. File: the spec.

### I3. The route to a pull request is not stated, and the staged path's order cannot hold

- UNIT: the spec as a whole.
- TAG: Important.
- REQUIREMENT: `staged-path`: "The spec merges on green once its plan audit passes, and the build starts from `main`."
- REASON: the bug this spec fixes stops any pull request from being opened from a cloud session, so the spec cannot merge
  first. The only working route is that the branch's own fixed `rules.mjs` (the launcher runs the checkout's copy) gates
  the opening, the ready and the merge of the very pull request that changes it. A reviewer has to know that.
- EVIDENCE: the builder's measured refusal "openPrs: Could not count the open pull requests (gh pr list failed)" at
  `dec1b11`; `launch.mjs` runs `<cwd>/<dir>/.claude/hooks/rules.mjs` from the working tree.
- EXPECTED: the spec says the spec and the build share one branch and one pull request because of this bug, that the pull
  request opens only once the fix is committed, and that the owner merges it by hand if the fixed hook still refuses.
- FIX: a short "Route" paragraph. File: the spec.

### N1. The slug from an SSH remote

- TAG: Nit. "The `origin` remote's last two path parts" gives `git@github.com:owner` for `git@github.com:owner/repo.git`.
  The kit ships these hooks to other repos; split on `/` and `:` and drop `.git`, with a test.

### N2. What A2's test can prove

- TAG: Nit. The stand-in `gh` returns the whole slurped answer, so the test proves that `--paginate --slurp` is passed and
  `[[page 1], [page 2]]` is flattened, not that `gh` pages. Say so in A2. The stand-in matches by prefix with the first
  key that fits, so give each REST answer its full argument string.

### N3. A7's pull requests and time

- TAG: Nit. Name the real pull requests A7 uses (one whose head has a PASS, one without), and record the hook's run time
  against the launcher's 30 s timeout: the REST route makes up to five `gh` calls and a `git fetch`.

### N4. The owner's yes is not on file

- TAG: Nit. The owner's 23:03 UTC yes is in the spec but not in `docs/superpowers/owner-rules.md` or under the
  history's permissions, where every session looks for it.
