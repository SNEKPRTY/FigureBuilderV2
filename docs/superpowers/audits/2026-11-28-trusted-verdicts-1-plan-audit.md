- Current task: plan audit, cycle 1, of the trusted-reviewer verdicts spec (PR #14).
- Last commit examined: 19bcc36 (branch claude/project-thread-d9xo68), at 2026-11-28 23:25 UTC.
- Next step: the builder commits this file and fixes the nits when it touches the spec; recheck only on request.
- Open decisions: none.

# Plan audit, cycle 1: rule hooks count only trusted reviewers' verdicts

Examined: `docs/superpowers/specs/2026-11-28-trusted-verdicts-design.md` at 19bcc36 (9b31462 plus the owner's yes),
against `.claude/hooks/rules.mjs`, `rules.json`, `rules.test.ts`, `settings.json`, `launch.mjs`, `ci.yml`,
`tests/rules-length.test.ts` and the `release` and `review` skills, all at `main` (aadf1e0). Graphify: not indexed.

Audit all of your work for completeness, consistency, cohesion, and harmony, both within itself and relative to the
spec and relative to the codebase. Assume nothing. Verify everything. Investigate any incomplete implementations or
incomplete integrations. Do your best work.

**Verdict: PASS. 0 Important, 4 Nits.**

## What was verified

- The problem is real as stated: `gateChecks` (rules.mjs 256-257) builds verdicts from body and time only; `readPr`'s
  REST map (163-164) keeps only `body` and the time. No other code reads verdicts: `VERDICT` is used only at line 257,
  and `ci.yml` has no verdict gate. So rules.mjs is the whole integration surface.
- The author data exists on both routes. REST, measured on #13: `issues/13/comments` gives `user.login` `mcthaydt`,
  `author_association` `MEMBER` for both verdicts (`**75e313c FAIL: 1 important**`, `**c478f0b PASS**`). GraphQL:
  closed here (HTTP 403), so `gh pr view --json comments,reviews` could not be run; the gh 2.89.0 binary's query
  strings carry `authorAssociation`. The fake-gh tests cover that route (C1).
- The permission route is refused (spec's claim), so deciding from the comment's own login and association is the
  only route left; the login-plus-association pair is sound.
- The criteria C1 to C9 are observable and cover every change in "The change" 1 to 5; C8 requires the new tests to
  fail on `main`. Item 6 (queue) is already in this pull request's diff and matches. Item 7 is covered by unit 4.
- The timeout in C9 matches: PreToolUse is 30 s in `settings.json` and in `launch.mjs`.
- The owner's yes (23:24/23:25 UTC, "only your account's review verdicts count") matches the change; the build is
  lane 3 and the spec names its route (staged, own pull request, one review).
- Rows budget for item 7, measured with the rules-length test's own count: `review` is 79 of 80, `release` 199 of 200.
  The verdict line (review line 14) is 314 chars, so 46 more stay in 3 rows; release line 31 is 1136 chars, so 64
  more stay in 10 rows. A half line fits, and unit 4's check (the rules-length test) catches it if not.

## Findings

1. UNIT: spec, "Plan" unit 1 and C8. TAG: Nit. REQUIREMENT: the kit carry-over (queue line) and `rules.test.ts`'s
   own note that it runs in the kit's hooks folder too. REASON: "fixtures given a trusted author" reads as fixtures
   with `mcthaydt`, which only pass because this repo's `rules.json` lists `mcthaydt`; carried to the kit, whose
   `rules.json` has a blank, every lane 2 gate test would fail. EVIDENCE: `config()` (rules.test.ts) starts from the
   repo's own `rules.json`. EXPECTED: the tests pass with any `rules.json`. FIX: the tests set their own list, e.g.
   `config({ prFlow: { reviewers: ['ann'] } })` (the shallow merge keeps `notesPaths`), and C5 uses `reviewers: []`.
   Files: `.claude/hooks/rules.test.ts` only.
2. UNIT: spec, C9 and unit 5. TAG: Nit. REQUIREMENT: C9 must be a check a program can judge. REASON: it names no pull
   request and does not say whether the tool is really called or the hook fed its input. EVIDENCE: #13 is the only
   pull request with a PASS on its head (c478f0b, by `mcthaydt`). EXPECTED: a run anyone can repeat. FIX: name it:
   pipe a PreToolUse `mcp__github__update_pull_request` (draft false) for #13 into the real hook (expect exit 0) and
   one for #14 or the build pull request, whose head has no PASS (expect exit 2), each timed. Files: the spec.
3. UNIT: spec, "Not in this change". TAG: Nit. REQUIREMENT: report honestly. REASON: every session acts as
   `mcthaydt`, so the trusted list stops outside accounts but not a builder session posting its own PASS; the spec
   says the first fact but not what follows from it. EXPECTED: one line saying the hook does not tell reviewer from
   builder, and that the review skill (a fresh reviewer thread) is what does. FIX: one line in the spec.
4. UNIT: owner-rules.md vs. the spec and the live file. TAG: Nit. REQUIREMENT: times are measured, never typed.
   REASON: the same yes is 23:25 UTC in `owner-rules.md` and 23:24 UTC in the spec and the live file. FIX: read the
   card's answer time and use it in all three. Files: those three.

Note for the kit queue item (not this spec): the `--check` blank is found by `/\[[A-Z][A-Z0-9 _-]{2,}\]/`, so a blank
like `"reviewers": ["[REVIEWER LOGIN]"]` is a non-empty list and the gate would say "needs a PASS" instead of item 4's
"names no trusted reviewer". The kit build should treat a bracketed blank as empty.

## What ran

- `git diff aadf1e0...19bcc36`, reads of the files named above, `gh api repos/SNEKPRTY/FigureBuilderV2/issues/13/comments`
  and `.../pulls/13` (head c478f0b), the rules-length row count on both skills.
- Not run: `gh pr view` (GraphQL 403 here); no tests (no code changed in this pull request).
