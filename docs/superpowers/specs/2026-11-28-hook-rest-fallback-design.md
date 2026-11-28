# Rule hooks: a REST fallback for cloud sessions

Lane 3 (the hooks, `.claude/`). The owner said yes on 2026-11-28 at 23:03 UTC to "fix the hook to fall back to GitHub's other API, so later PRs don't get stuck".

## The problem, with evidence

- In a cloud session every GraphQL call returns HTTP 403 ("GitHub GraphQL is not available from Claude Code sessions; use the REST API"). `gh pr view`, `gh pr list` and `gh repo view` all use GraphQL. The REST API (`gh api repos/...`) works.
- `.claude/hooks/rules.mjs` reads GitHub three ways, all GraphQL: `gateChecks` (`gh pr view`, before ready, merge and auto-merge), and `createChecks` (`gh pr list` for the open pull request count, `gh repo view` for the private-repo draft exception).
- Measured in this container at dec1b11: a PreToolUse input for `mcp__github__merge_pull_request` on #11 exits 2 with "prFlow: Could not read the pull request (gh pr view failed)", and one for `mcp__github__create_pull_request` exits 2 with "openPrs: Could not count the open pull requests (gh pr list failed)". So from a cloud session nothing can go ready, merge or even open.
- What changed: the hooks did not (rules.mjs is unchanged since d1162fe). The FigureBuilder cloud environment's setup script now installs the kit's launcher (`--print-setup`), and this container's `~/.claude/settings.json` is dated 22:45 UTC. Cloud sessions start in `/home/user`, one folder above the repo, so before the launcher they ran no repo hooks at all. #10 merged at 22:42 UTC through `mcp__github__merge_pull_request` with no hook output; #11, after 22:45, was refused.

## The change

1. `readPr(cwd, pr, repo)`: try `gh pr view` as today. When it fails, read the same fields over REST and return the same shape (`number, headRefName, headRefOid, body, comments[{body, createdAt}], reviews[{body, submittedAt}], files[{path}]`):
   - `gh api repos/<slug>/pulls/<n>` for number, `head.ref`, `head.sha`, body;
   - `gh api --paginate --slurp repos/<slug>/issues/<n>/comments`, `.../pulls/<n>/reviews`, `.../pulls/<n>/files` (all pages, so a long review history or more than 100 files is read in full).
   - `<slug>` is `-R`/the tool's owner/repo, else the pull request URL's, else the `origin` remote's last two path parts. With no number given, the open pull request for the current branch (`gh api repos/<slug>/pulls?head=<owner>:<branch>&state=open`).
   - When both fail the refusal stays, naming both routes.
2. `createChecks`: the open count falls back to `gh api --paginate --slurp "repos/<slug>/pulls?state=open&per_page=100"`; the private flag to `gh api repos/<slug> --jq .private`. Both failing still refuses as today.
3. Every check keeps its rule. No check gets looser: an unreadable pull request is still refused.
4. The same change goes to the kit (mcthaydt/claude-md-kit: `hooks/`, `apps/.claude/hooks/`, `games/.claude/hooks/`), which ships these files.

## Not in this change

- `gh pr ready` and `gh pr merge` themselves use GraphQL, so in a cloud session the route to ready and merge is the GitHub tools (`update_pull_request` with `draft: false`, `merge_pull_request`), which the hooks gate the same way. The CCR REST routes (`.../pulls/<n>/ccr/ready_for_review`, `.../ccr/auto_merge`) stay refused by `bypassFlags`; gating them is a separate rules change if it is wanted.

## Acceptance criteria

- A1. With `gh pr view` failing and the REST answers given, `gh pr ready 5` and `mcp__github__update_pull_request` (draft false) are let through on a PASS naming the head, and refused on a FAIL or on no verdict, exactly as on the GraphQL route (tests in `rules.test.ts`).
- A2. The REST route reads every page of comments, reviews and files: a PASS on the second page counts, and a picture in the second page of files is still gated.
- A3. With both routes failing the hook still refuses (prFlow, openPrs).
- A4. With `gh pr list` and `gh repo view` failing, create counts open pull requests and reads the private flag over REST, and the limit and draft rules still refuse.
- A5. With no number, the REST route finds the branch's open pull request.
- A6. Every existing hook test still passes (`bun test ./.claude/hooks/`), and lint and typecheck pass.
- A7. Run like a person in this cloud container: the real hook, with real `gh`, lets `mcp__github__update_pull_request` through on a pull request whose head has a PASS, and refuses one without.
- A8. The kit's three copies match this repo's files, and the kit's own tests pass.
