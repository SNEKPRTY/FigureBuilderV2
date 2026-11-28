# Queue

The work list, in roadmap order. The coordinator reads it on every wake and starts the next item whose wait is met whenever a writer place is free. One line per item: what it is, its lane, what it waits on, and where it stands (waiting, building, in review, merged).

| Item | Lane | Waits on | Status |
|---|---|---|---|
| Look test, spec and plan (staged path): base mesh choice, splat conversion, renderer passes, phone budget | 1 | nothing | merged (#2; plan audit passed at e090923) |
| Look test, pull request A: CI runs the browser tests (workflow change, under the standing permission of 2026-11-28) | 3 | the spec's audit | merged (#4 at 1915043) |
| Look test, pull request B, the build (spec section 8, 10 units): converted base body as pixel-art gaussians in PixiJS, skinned to a pose, DUEL ramps, selective outlines, key light, cast shadow, desktop and phone | 2 | pull request A | building (draft #6) |
| CI cleanup from the #4 review: pin bun in every job, fetch only the journey times, read exactly each piece's ran.txt, no job for an empty piece | 3 | nothing | merged (#7) |
| Owner accepts the look (milestone 1 gate) | 1 | the look test build | waiting |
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
| Pin bun's version in every CI job (pre-existing, from the review of #4) | 3 | nothing | waiting |

The order follows the brief's milestones (section 13). Nothing goes past the look test until the owner accepts the look.

Nits from the review of #4, fixed when those files are next touched: the times fetch downloads whole `journeys-*` artifacts and hides download errors; `journeys-ran` reads any file ending `ran.txt`; empty pieces still pull the image.
