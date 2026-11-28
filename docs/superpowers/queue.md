# Queue

The work list, in roadmap order. The coordinator reads it on every wake and starts the next item whose wait is met whenever a writer place is free. One line per item: what it is, its lane, what it waits on, and where it stands (waiting, building, in review, merged).

| Item | Lane | Waits on | Status |
|---|---|---|---|
| Look test, spec and plan (staged path): base mesh choice, splat conversion, renderer passes, phone budget | 2 | nothing | waiting |
| Look test build: converted base body as pixel-art gaussians in PixiJS, skinned to a pose, DUEL ramps, selective outlines, key light, cast shadow, desktop and phone | 2 | the spec's audit; the owner's reference GIF and its Three.js source | waiting |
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

The order follows the brief's milestones (section 13). Nothing goes past the look test until the owner accepts the look.
