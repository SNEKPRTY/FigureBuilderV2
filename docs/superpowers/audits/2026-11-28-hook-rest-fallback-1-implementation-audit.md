- Current task: lane 3 implementation review, cycle 1, of #13 (rule hooks REST fallback).
- Last commit examined: `75e313c` (branch `claude/project-thread-eohhoa`, on `main` at `dec1b11`), at 2026-11-28 23:15 UTC.
- Next step: recheck only the fix (the pull request body) when the builder sends it.
- Open decisions: none for the owner.

# Rule hooks REST fallback: implementation review, cycle 1

**75e313c FAIL: 1 important**

The code passes. The one Important finding is in the pull request body, and its fix needs no commit.

Read against `CLAUDE.md`, `REVIEW.md` and the `review` skill from `main` at `dec1b11`, the spec
`docs/superpowers/specs/2026-11-28-hook-rest-fallback-design.md` and the diff `dec1b11...75e313c`. Graphify is not
indexed, so callers were read by hand: `readPr` is called only from `gateChecks` (from `bashChecks`: `gh pr ready`,
`gh pr merge`; from `mcpChecks`: `update_pull_request` draft false, `merge_pull_request`, `enable_pr_auto_merge`);
`slugOf` and `allPages` from `readPr` and `createChecks` (`gh pr create`, `create_pull_request`). `## Reaches` lists
them all.

## What I ran (this cloud container, gh 2.89.0)

- `bun test ./.claude/hooks/` at `75e313c`: 31 pass, 0 fail.
- The same tests with `main`'s `rules.mjs` put in place of the branch's: 26 pass, 5 fail, and the 5 are the new
  "cloud sessions" cases. So the new tests fail by themselves without the fix.
- CI on `75e313c`: all 11 check runs succeeded (lint, typecheck, test, build, journeys, commit-authors, gate).
- A7, the real hook with real `gh`: `gh pr view`, `gh pr list` and `gh repo view` each return HTTP 403 here.
  `update_pull_request` (draft false) on #11 exits 0; on #6 it exits 2 ("Lane 2 needs a PASS naming 676ed3d"); on #13
  ready and merge exit 2 ("Lane 3 needs a PASS naming 75e313c"); a draft create exits 2 on the limit ("3 pull requests
  are open and the limit is 3"; open: #13, #12, #6). A logging `gh` wrapper showed the four REST reads per pull request
  and the one paged open-count read.
- Live REST answers the code leans on: `pulls?head=snekprty:<branch>&state=open` (lower-case owner) returns [13]; an
  unknown owner or branch returns [], so the no-number route cannot pick up another pull request; `--paginate --slurp`
  returns an array of pages, which `allPages` flattens.
- `slugOf` by hand: `github.com/o/r`, a `.git` URL, a pull request URL (also with `/files` after it) and `o/r/` all
  give the right slug; `-R` wins over a URL.

## Criteria

A1 to A7 and the spec's A8 (the slug) hold, each with a test or the run above. No check got looser: both routes
failing still refuses (prFlow, openPrs), an unknown slug fails closed (`repos/null` cannot be read), and the private
flag failing counts as public, so the draft rule still applies.

## Findings

### I1. The pull request body's criteria are not the plan's

- UNIT: the body of #13.
- TAG: Important.
- REQUIREMENT: `REVIEW.md` Order 1 (the acceptance criteria come first; a gap against one is Important); CLAUDE.md
  "Report honestly".
- REASON: the body still carries the criteria from before the plan audit, so it lists one this change does not meet
  and leaves out one it does.
- EVIDENCE: body A8 reads "The kit (mcthaydt/claude-md-kit) gets the same files, and its tests pass." The kit is not
  changed here (spec item 4, plan audit I1, the new queue line). The spec's A8 is the slug test. The body's Checked
  says "30 pass ... the four new REST cases"; it is 31 and five.
- EXPECTED: the body's criteria match the spec's A1 to A8, and Checked gives the numbers at the head.
- FIX: edit the body only: replace A8 with the spec's A8, say under "Not in this change" that the kit is a queue
  line, and set Checked to 31 pass and five new cases. No file changes; the last line stays "Requested by **McThayDT**".

### N1. The no-number route trusts the first answer

- TAG: Nit. `readPr` takes `[0]` of `pulls?head=<owner>:<branch>` without checking its `head.ref` is the branch, and
  puts the branch name in the URL unescaped (a `#` or `&` in a branch name breaks the query; it fails closed). GitHub
  returned [] for every mismatch I tried, so this is belt and braces. `.claude/hooks/rules.mjs`.

### N2. An unreadable `-R` falls back to origin

- TAG: Nit. `slugOf(cwd, 'justname')` returns origin's slug, not null. `gh` itself rejects such a `-R`, so nothing
  gets through, but null would be truer. `.claude/hooks/rules.mjs`.

### N3. A2's wording

- TAG: Nit, carried from the plan audit. The test shows the pages are asked for and flattened, not that `gh` pages.

### P1. Anyone's comment counts as a verdict

- TAG: Pre-existing.
- REASON: `gateChecks` reads the verdict line from every comment and review and never looks at who wrote it. The
  repo is public, so any GitHub user can comment "<head> PASS" and the hook will count it.
- EVIDENCE: the `verdicts` map in `gateChecks` uses only `body` and the time, on both routes; `main` at `dec1b11`
  does the same.
- EXPECTED: only a verdict from the repo's own writers counts.
- FIX: a later rules change (owner's yes needed): read the author on both routes (`author_association` over REST) and
  count OWNER, MEMBER and COLLABORATOR only. Queue line, not this pull request.
