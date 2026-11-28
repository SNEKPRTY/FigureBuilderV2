# Feature map

One line per journey a person can take, with the test that drives it. `tests/features.test.ts` fails when a line names a test file that does not exist.

- Open the app and get a browser with WebGL2: `tests/journeys/browser.test.ts`
- Look at the body on the look test plate, turn it, change the view, pose, light and size: `tests/journeys/look.test.ts`
- See the plate sharp at any screen size and pixel ratio: `tests/journeys/grid.test.ts`
- See outlines on the shadow side of the body, in its own colours: `tests/journeys/outline.test.ts`
- See the body shaded by the key light, with cast shadows: `tests/journeys/shade.test.ts`
- Pose the body and size it, and see it whole on the plate: `tests/journeys/camera.test.ts`
- Use the look test screen with a mouse, a finger or the keyboard, and see what to do when it cannot draw: `tests/journeys/screen.test.ts`
- See how fast the plate answers, and that it stays inside its budgets: `tests/journeys/speed.test.ts`
- See the approved pictures of the plate and the screen: `tests/journeys/golden.test.ts`
