- Current task: implementation review, cycle 1, of the trusted-reviewer verdicts build (PR #15).
- Last commit examined: 0bd9392 (branch claude/project-thread-d9xo68), at 2026-11-28 23:31 UTC.
- Next step: the builder commits this file (an audits path, so the PASS still covers the head); recheck only on request.
- Open decisions: none.

# Implementation audit, cycle 1: rule hooks count only trusted reviewers' verdicts

Examined: PR #15 at 0bd9392 (336ae93 the change, 6fe4d2c and 0bd9392 one `queue.md` line each), against the spec
`docs/superpowers/specs/2026-11-28-trusted-verdicts-design.md` and `REVIEW.md`, both read from `main` (2075242), and
the plan audit (19bcc36 PASS, 4 nits). Reviewer: Fable 5.2, medium. Graphify: not indexed, callers read by hand.

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

**Verdict: PASS. 0 Important, 3 Nits.**

## Criteria

| # | Result | Evidence |
|---|---|---|
| C1 | met | Test "a PASS from a login not on the list counts for nothing": `gh pr ready`, `update_pull_request` and `merge_pull_request` all refused on the `gh pr view` and REST routes, comments and a REST review. |
| C2 | met | Test "a PASS from a listed login ... counts": MEMBER, OWNER, COLLABORATOR; `Ann` and `ANN` against `ann`. Live: a list of `["MCTHAYDT"]` lets #13 through (exit 0). |
| C3 | met | Test covers NONE, CONTRIBUTOR, FIRST_TIME_CONTRIBUTOR and an empty association, both routes. |
| C4 | met | Test: untrusted FAIL after a trusted PASS passes; trusted FAIL after it is refused. |
| C5 | met | Test: `[]` and a missing list both refused, text names `prFlow.reviewers`. Live: `[]` on #13 exits 2 with "rules.json names no trusted reviewer (prFlow.reviewers)". |
| C6 | met | Test: an answer with `head.ref` `other` is refused; branch `fix#1` is asked for as `fix%231`. |
| C7 | met | Test: `slugOf(repo, 'justname')` is null with an origin remote set; `o/r` gives `o/r`. |
| C8 | met | With `main`'s `rules.mjs` under the new test file: 32 pass, 6 fail (C1, C3, C4, C5, C6, C7; C2 is the let-through case). With the head's: 38 pass. `bun lint` and `bun check` clean. |
| C9 | met | Real hook, real `gh`, cloud container (REST route), run by this reviewer at 0bd9392: #13 ready exit 0 in 2.29 s, #13 merge exit 0 in 2.47 s, #15 ready (no verdict yet) exit 2 in 2.46 s, #6 ready exit 2 in 2.88 s (newest verdict a FAIL), #13 with the list set to another login exit 2 in 2.67 s. All far inside 30 s. |

## What else was verified

- The filter runs before the newest verdict is picked (`gateChecks`), so an untrusted comment can neither pass nor
  block. `VERDICT` is still read in one place only; `ci.yml` has no verdict gate, so `rules.mjs` is the whole surface.
- Fails closed: no author (deleted account, `user` null), no association, a `-R` that is not owner/repo (slug null,
  `readPr` null, and in `createChecks` the draft rule and the open count both refuse).
- `## Reaches` is complete: `gateChecks` is called from `bashChecks` (`gh pr ready`, `gh pr merge`) and `mcpChecks`
  (`update_pull_request` draft false, `merge_pull_request`, `enable_pr_auto_merge`); `slugOf` from `readPr` and twice
  from `createChecks`; `readPr` from `gateChecks` only. No caller is left out.
- Changed tests, read first: old fixtures gain a trusted author and the no-number fixture gains `head.ref`; no
  assertion changed, as the body says. The test config sets its own list (`ann`), so the tests do not lean on this
  repo's `rules.json` (plan audit nit 1). Plan audit nit 2 (C9 names its pull requests) and nit 4 (23:24 UTC in both
  `owner-rules.md` and the spec) are fixed.
- Rules files: the two half lines match the spec's item 7; the rules-length test passes (11 pass).
- Identity: all 3 commits are by McThayDT, each with a `Checked:` line, no attribution lines. The body has `## Lane`,
  `## Acceptance criteria`, `## Reaches`, and its last line is "Requested by **McThayDT**". No live-state file on the
  head. The feature map: no journey is touched.
- Who posts: `gh api user` is `mcthaydt`; on #13 both verdicts show `mcthaydt`, `MEMBER`.
- CI on 6fe4d2c: lint, typecheck, test, build, commit-authors, deploy green; journeys were still running when read.
  0bd9392 adds one `queue.md` line only.

## Findings

1. UNIT: `gateChecks`, the `reviewers` line. TAG: Nit. REQUIREMENT: spec item 4 (no list, no merge, with its
   message). REASON: a list that is not an array of strings (`"reviewers": "mcthaydt"`, or a number in it) throws on
   `.map` or `.toLowerCase`, so the session sees a hook error, not the "names no trusted reviewer" line. It still
   refuses (hookError is enforce), so nothing gets through. EXPECTED: the plain refusal. FIX: keep only strings
   (`[].concat(cfg.prFlow?.reviewers ?? []).filter((r) => typeof r === 'string')`). Files: `.claude/hooks/rules.mjs`,
   `rules.test.ts`.
2. UNIT: the `gh pr view` route. TAG: Nit. REQUIREMENT: report honestly. REASON: GraphQL is closed here (403), so
   that gh's real JSON carries `author.login` and `authorAssociation` on comments and reviews is shown only by the
   stand-in gh in the tests. If a field were missing the gate would refuse, never pass. EXPECTED: one live run where
   GraphQL is open. FIX: on the next session with GraphQL open, run `gh pr view 13 --json comments,reviews` and note
   the fields in `history.md`. Files: none in this pull request.
3. UNIT: the spec, "Not in this change". TAG: Nit. REQUIREMENT: plan audit nit 3. REASON: the line that the hook
   cannot tell a builder session from a reviewer session is in the pull request body but not in the spec.
   FIX: one line in the spec when it is next touched. Files: the spec.

## What ran

- At 0bd9392: `bun test ./.claude/hooks/` (38 pass), the same with `main`'s `rules.mjs` swapped in (32 pass, 6 fail,
  then restored), `bun lint`, `bun check`, `bun test --path-ignore-patterns 'tests/journeys/**'` (52 pass),
  `bun test tests/rules-length.test.ts` (11 pass), the real hook fed PreToolUse input for #13, #15 and #6 with the
  list as committed, another login, empty and upper case (`rules.json` restored after).
- Not run: the journeys (none reached; CI runs them), `gh pr view` (GraphQL 403 here).
