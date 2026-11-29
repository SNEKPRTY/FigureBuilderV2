# Queue

The work list, in roadmap order. The coordinator reads it on every wake and starts the next item whose wait is met whenever a writer place is free. One line per item: what it is, its lane, what it waits on, and where it stands (waiting, building, in review, merged).

| Item | Lane | Waits on | Status |
|---|---|---|---|
| Look test, spec and plan (staged path): base mesh choice, splat conversion, renderer passes, phone budget | 1 | nothing | merged (#2; plan audit passed at e090923) |
| Look test, pull request A: CI runs the browser tests (workflow change, under the standing permission of 2026-11-28) | 3 | the spec's audit | merged (#4 at 1915043) |
| Look test, pull request B, the build (spec section 8, 10 units): converted base body as pixel-art gaussians in PixiJS, skinned to a pose, DUEL ramps, selective outlines, key light, cast shadow, desktop and phone | 2 | pull request A | merged (#6 at f04daff) |
| CI cleanup from the #4 review: pin bun in every job, fetch only the journey times, read exactly each piece's ran.txt, no job for an empty piece | 3 | nothing | merged (#7 at a3ae52b) |
| Look test 2, the stylized pair, spec and plan (staged path): a man and a woman of our own, from owner-approved reference sheets, with hair, clothes and painted faces (`docs/superpowers/specs/2026-11-28-look-test-2-design.md`) | 1 | nothing | merged (#10; plan audit passed at fc77c0f) |
| Look test 2, unit 1, sheets: test fal models, three candidate sheets for each character, the owner picks (spec section 8) | 2 | the look test 2 spec's audit | done (PR 11, dec1b11) |
| The owner picks a sheet for the man and for the woman | 1 | look test 2 unit 1 | waiting |
| Look test 2, unit 2, band map and ramp table: shading by style, behind `?style=`; ramps as a table any character can fill | 2 | the look test build (#6) | done (#21 at 95c99b1) |
| Look test 2, unit 3, character file and two bodies: the checker, the female and face targets, both bare bodies behind `?body=` | 2 | look test 2 unit 2 | waiting |
| Look test 2, unit 4, parts from shapes (hard): shapes to splats, covered-body flags, hiding a part | 2 | look test 2 unit 3 | waiting |
| Look test 2, unit 5, painted face: a face painting baked onto face splats | 2 | look test 2 unit 3 | waiting |
| Look test 2, unit 6, authoring loop (hard): the unit's own Claude session writes both character files from the approved sheets, with no Claude API call and no key; the session runs on Fable 5.2 (owner, 2026-11-28 22:50 UTC); when it moves `scripts/sheet.ts` into `src/author/`, it fixes the 5 nits of PR 11's review (issuecomment-7247154798): cost added per picture, a failed status and a time limit in the wait, `--count` checked, the default `--out` outside the repo, and the model-test note that the woman's sheet B does have both sides | 2 | the owner's sheet picks, look test 2 units 3, 4 and 5 | waiting |
| Look test 2, unit 7, the two faces: both face paintings from the sheets | 2 | the owner's sheet picks, look test 2 unit 5 (merges after unit 6) | waiting |
| Look test 2, unit 8, the screen and the pictures: both characters on the screen, 13 pictures, the comparison sheet | 2 | look test 2 units 2, 4, 6 and 7 | waiting |
| Owner accepts the look (milestone 1 gate), judged on look test 2's comparison sheet | 1 | look test 2 unit 8 and the slice end | waiting |
| Rule hooks read GitHub over REST when GraphQL is closed (cloud sessions), owner's yes 2026-11-28 23:03 UTC | 3 | nothing | merged (#13 at aadf1e0) |
| Kit: carry the hooks' REST fallback (#13) and the trusted-reviewer verdicts (below) into the kit website's hooks source, with a `prFlow.reviewers` blank in the kit's `rules.json`, publish the kit and tag v4 | 3 | #13 and the trusted-reviewer build | done (McThayDT-Website #109 at f50a9df and #110 at a7a47be, claude-md-kit #4 and #5; tag v4 at 98e89ab, tag v5 at f2df7c2) |
| High priority, next after the current work. Security: on this public repo the hook counts any commenter's '<hash> PASS' as a review verdict; restrict verdicts to trusted authors (repo collaborators / the owner's sessions) (`docs/superpowers/specs/2026-11-28-trusted-verdicts-design.md`) | 3 | #13 | merged (#15 at 17a2168) |
| High priority. Cloud launcher ~/.claude/hooks/kit-rules-launch.mjs exits 0 when the tool call's cwd is the repo, assuming repo settings run the hooks; sessions started in /home/user never load them, so rule hooks check nothing after cd into the repo. Fix in the kit website hooks source together with the REST fallback and trusted verdicts (v4). | 3 | nothing | done (kit v4 and v5; this repo on v5 since #16 at 8d6d07b; the owner pasted the v5 `--print-setup` into the FigureBuilder cloud environment's setup script, 2026-11-29 00:52 UTC) |
| Pre-existing, from the kit v4 review: `rules.mjs`'s main guard (`import.meta.url === pathToFileURL(resolve(argv[1]))`) is false when the script path goes through a symlink, so the hook exits 0 and checks nothing; fix with `realpathSync` on both sides and a test, in the kit website hooks source | 3 | nothing | waiting |
| Pre-existing, from the kit v5 plan audit: the kit hook tests' `config()` starts from the project's own `rules.json` while the tests hard-code `main`, `src/**`, `tests/golden/**` and the notes paths, so a project that changes those goes red; fix in the kit website hooks source | 3 | nothing | waiting |
| Pre-existing, from the review of #6 at a6804c3: in the Arms pose, a turn and a tilt together (more than 20 degrees from the shot) put the hands on or within 2 pixels of the plate's top edge in 32 of 3,240 views at 220 tall (e.g. front turn 75 lift -50, angle turn 45 lift -60); fit the framing to the pose's reach when tilted, and add a turn by tilt grid to `tests/journeys/camera.test.ts` | 2 | nothing | waiting |
| Uptime check and one-command rollback for the pages.dev app | 3 | the first deploy | waiting |
| Mockups: every wizard step as a clickable screen in the Wada paper style | 2 | the owner accepting the look | waiting |
| Reference sheet step and the Claude authoring loop | 2 | mockups | waiting |
| Parts, colour, face and painted eyes | 2 | the authoring loop | waiting |
| Sculpt tools | 2 | parts | waiting |
| Rig, springs, IK, animation sources, starter library | 2 | sculpt tools | waiting |
| Props | 2 | rig and animation | waiting |
| Full lighting and highlight marks | 2 | props | waiting |
| Exports and runtime package | 3 | full lighting | waiting |
| Accounts and storage (brought forward if hosting needs it) | 3 | exports | waiting |
| WGSL twins of the splat shader bits, so the renderer also runs on WebGPU | 2 | the owner accepting the look | waiting |

The order follows the brief's milestones (section 13). Nothing goes past the look test until the owner accepts the look. Each look test 2 unit is its own thread and pull request; units whose waits are met run side by side, up to three writers.
