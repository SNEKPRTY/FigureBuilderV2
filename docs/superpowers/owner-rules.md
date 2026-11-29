# Owner rules

Every instruction the owner gives, one dated line each, written in the turn it is given (time from `date`), in the owner's words where they are short. Every session loads this file. A rule that changes how work runs also goes into the owner's own rule-change pull request that turn.

- 2026-11-28 18:58 UTC: Set up FigureBuilder with the claude-md-kit apps kit at tag v2 and run it; what it is for is the attached brief (`docs/superpowers/brief.md`).
- 2026-11-28 18:58 UTC: Repo SNEKPRTY/FigureBuilderV2, public.
- 2026-11-28 18:58 UTC: Every commit authored as McThayDT with the GitHub noreply email.
- 2026-11-28 18:58 UTC: Cloudflare free plan until a limit hits.
- 2026-11-28 18:58 UTC: Free pages.dev address.
- 2026-11-28 18:58 UTC: Development Claude and fal.ai keys, capped at $50 a month.
- 2026-11-28 18:58 UTC: Standing permission for CI workflow and D1 migration merges (after audit, review and green CI).
- 2026-11-28 21:12 UTC: Wait for the owner's acceptance of the look test before milestone 2 mockups. Each plan unit runs as its own thread, in parallel where units don't depend on each other. (Owner's words: "wait until I accept the look, I meant more like each unit is it's own thread".)
- 2026-11-28 22:05 UTC: "We're gonna need a female version too", and the look "much more stylized" than the first look test.
- 2026-11-28 22:08 UTC: The stylized look is "anime, but realistic"; the two pictures of a modern 3D fighting-game character (portrait, full body) are the style target only, kept in the project's files.
- 2026-11-28 22:10 UTC: "We should do the image reference process for our custom character though": the test characters come from reference sheets, as the brief's sections 5.3 and 5.4 say.
- 2026-11-28 22:11 UTC: For look test 2, scripts now and screens later: fal makes the sheets, the owner approves them, Claude builds body, hair and clothes from them by script.
- 2026-11-28 22:18 UTC: The test characters are the man and the woman in the owner's four input pictures (a head turnaround and an outfit each), kept in the project's files.
- 2026-11-28 22:19 UTC: Stylized shading is two tones and a thin middle tone. Outlines stay thin and on the shadow side only, as the brief says.
- 2026-11-28 (time not recorded; passed on by the coordinator): Resolve every thread as soon as its work is complete.
- 2026-11-28 22:35 UTC: "I made all domains available to use, and we don't really need to use ANTHROPIC_API_KEY because we're using claude here, that's mostly for the editor once that's here": all domains are allowed in the cloud environment; Claude's authoring is done by the session itself, and the Claude API key waits for the in-app editor.
- 2026-11-28 22:50 UTC: "oh fable then since that's the most capable": look test 2 unit 6 (Claude authoring the characters) runs on Fable 5.2, not Opus 5.5.
- 2026-11-28 23:03 UTC: "yes" to fixing the rule hook to fall back to GitHub's REST API, so pull requests from cloud sessions are not stuck (a lane 3 rules change, PR 13).
- 2026-11-28 23:24 UTC: "Yes, make the change" (decision card): only the owner's account's review verdicts count in the rule hooks (lane 3 rules change, trusted-reviewer verdicts).
- 2026-11-29 00:16 UTC: "Yes, release v4" (decision card): kit v4 with the REST fallback, trusted-reviewer verdicts and the launcher fix (lane 3 rules change, McThayDT-Website #109, claude-md-kit #4); 2026-11-29 00:35 UTC the owner ran the v5 release (claude-md-kit #5, tag v5), the fix for v4's shipped hook test.
- 2026-11-29 03:22 UTC: "we need to include links on those PRs": every pull request body links to see its change: the preview address, plus each address switch it adds (such as `?style=anime`, `?body=woman`).
