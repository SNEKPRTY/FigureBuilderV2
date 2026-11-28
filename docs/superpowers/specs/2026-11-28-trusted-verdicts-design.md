# Rule hooks: only trusted reviewers' verdicts count

Lane 3 (the hooks, `.claude/`). Queued as high priority by the coordinator after the #13 review's P1 finding. The
owner said yes to this exact change on 2026-11-28 at 23:24 UTC ("Approve the hook change so only your account's review
verdicts count?": "Yes, make the change"), recorded in `owner-rules.md`.

Duration: about 90 minutes of builder time, plan to merge; the overrun point (twice that, Settings) is 3 hours.

## Route

The staged path: this spec and its plan audit merge first, on green; the build starts from `main` on the same branch
name, in its own pull request, which gets the one review.

## The problem, with evidence

- `gateChecks` in `.claude/hooks/rules.mjs` (at `aadf1e0`) turns every comment and review into a verdict from its body
  and time alone: `.map((c) => ({ at: ..., m: VERDICT.exec((c.body ?? '').split('\n')[0]) }))`. `readPr` keeps only
  `body` and the time on the REST route, and `gh pr view` is asked for no author field on the GraphQL route.
- The repo is public, so any GitHub account can comment `<head> PASS` on a pull request, and the hook then lets a lane
  2 or 3 pull request go ready, merge or get auto-merge. The #13 implementation review raised it as P1
  (`docs/superpowers/audits/2026-11-28-hook-rest-fallback-1-implementation-audit.md`).
- Who writes the real verdicts, measured over REST on #13: both verdict comments are by `mcthaydt`, user type `User`,
  `author_association` `MEMBER` (the repo belongs to the SNEKPRTY organization, so the owner shows as MEMBER, not
  OWNER). Every session here acts as `mcthaydt` (`gh api user` gives `mcthaydt`).
- The write-access check (`gh api repos/<slug>/collaborators/<login>/permission`) is refused in a cloud session
  ("Access to this GitHub API path is not permitted through this proxy", HTTP 403), so the hook cannot ask GitHub who
  can write. It has to decide from what the comment itself carries.

## The change

1. **Who is trusted.** A new `prFlow.reviewers` list in `.claude/hooks/rules.json`, the GitHub logins whose verdicts
   count; for this repo `["mcthaydt"]`. A verdict counts only when its author's login is on the list (case does not
   matter) **and** its author association is `OWNER`, `MEMBER` or `COLLABORATOR`. The second test keeps a renamed or
   reclaimed login from counting unless that account also belongs to the repo.
2. **Reading the author on both routes.** `readPr` asks `gh pr view` for the same fields (comments and reviews already
   carry `author { login }` and `authorAssociation` in gh's JSON), and the REST route maps `user.login` and
   `author_association` into that same shape: `{ body, createdAt, author: { login }, authorAssociation }`.
3. **`gateChecks`** drops every comment or review whose author is not trusted before it looks for the newest verdict.
   An untrusted PASS or FAIL counts for nothing, as any other comment does.
4. **No list, no merge.** With `prFlow.reviewers` missing or empty, a lane 2 or 3 pull request is refused with
   "rules.json names no trusted reviewer (prFlow.reviewers)". Lane 1 is not touched.
5. **The #13 reviewer's nits, in `readPr` and `slugOf`:**
   - N1: the no-number route escapes the branch in the query (`encodeURIComponent`) and takes the first answer whose
     `head.ref` is the branch, not blindly `[0]`.
   - N2: a `-R` (or tool owner/repo) that does not read as `owner/repo` gives no slug (null, so the read fails closed),
     instead of falling back to the origin remote's.
6. **The queue,** in this spec's pull request: the hook-fix line is marked merged (#13 at `aadf1e0`), and this item
   moves to building. The kit
   line ("carry the hooks' REST fallback (#13) into the kit website's hooks source") says it carries this change too,
   with the kit's `rules.json` getting a `reviewers` blank for `--check` to report. Written for the coordinator, as
   the commit says.
7. Docs that describe the verdict say who it counts from: the `release` skill's "The hooks" and the `review` skill's
   "The verdict line" each gain a half line ("from a login in `prFlow.reviewers`"). These are rules files (lane 3,
   the owner's yes), carried in the same pull request.

## Not in this change

- The kit itself (separate queue item, as for #13).
- Checking write access through GitHub (the permission route is closed in cloud sessions; see above).
- Who may edit a comment: GitHub lets only the author and the repo's writers edit one, so an edited trusted comment
  stays trusted.

## Acceptance criteria

- C1. A `<head> PASS` from an author not on `prFlow.reviewers` does not let `gh pr ready`,
  `mcp__github__update_pull_request` (draft false) or `mcp__github__merge_pull_request` through, on the GraphQL route
  and on the REST route (tests in `rules.test.ts`).
- C2. The same PASS from a listed login with association `MEMBER`, `OWNER` or `COLLABORATOR` lets them through, and
  login case does not matter.
- C3. A listed login with association `NONE` or `CONTRIBUTOR` does not count.
- C4. An untrusted FAIL after a trusted PASS does not block; a trusted FAIL after a trusted PASS still blocks.
- C5. With `prFlow.reviewers` missing or empty, a lane 2 pull request is refused naming `prFlow.reviewers`.
- C6. The no-number route ignores an answer whose `head.ref` is not the branch, and asks with the branch escaped
  (a branch with `#` in its name is asked for as `%23`).
- C7. `slugOf(cwd, 'justname')` is null; `slugOf(cwd, 'o/r')` is `o/r`.
- C8. Each new test fails against `main`'s `rules.mjs`; every existing hook test still passes, with its fixtures given
  a trusted author (named in the body); lint and typecheck pass.
- C9. Run like a person in a cloud container: the real hook with real `gh` lets `update_pull_request` (draft false)
  through on a pull request whose head has a PASS by `mcthaydt`, and refuses when that PASS is not on the head; both
  well inside the launcher's 30 second timeout.

## Plan

| # | Unit | Waits on | Files | Output | Check |
|---|---|---|---|---|---|
| 1 | Failing tests for C1 to C7 | this spec's audit | `.claude/hooks/rules.test.ts` | new cases; old fixtures get `author`/`authorAssociation` | they fail on `main`'s `rules.mjs` |
| 2 | Author on both routes, trusted filter, empty-list refusal | 1 | `.claude/hooks/rules.mjs`, `.claude/hooks/rules.json` | C1 to C5 pass | `bun test ./.claude/hooks/` |
| 3 | N1 and N2 | 1 | `.claude/hooks/rules.mjs` | C6, C7 pass | `bun test ./.claude/hooks/` |
| 4 | Skill half lines | 2 | `.claude/skills/release/SKILL.md`, `.claude/skills/review/SKILL.md` | text | rules length test, `bun lint` |
| 5 | Run like a person (C9) | 2, 3 | none | the run's output in the body | exit codes |
