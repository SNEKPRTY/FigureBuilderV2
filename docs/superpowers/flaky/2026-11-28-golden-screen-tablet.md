# Golden journey: screen-tablet

- Test: `tests/journeys/golden.test.ts`, the picture `screen-tablet`.
- Commit: b5dcd50. Run: CI run 46193307798, journeys (piece 3), failed with "screen-tablet: pixels that differ from the approved picture". The approved picture came from CI run 46192126665 on 540cab4, which had no app change since.
- Both results: the same build shot on the tablet size 10 times in the cloud container gave two pictures, 6 and 4 times. They differ in one pixel, the anti-aliased edge of the plate's rounded top-left corner (16, 58): 56,67,48 against 49,60,44. The plate's own pixels were the same every time.
- Cause: race condition. Chromium rasters page tiles on several threads, and how the corner's edge pixel is blended depends on which raster pass paints it. With `--num-raster-threads=1 --disable-partial-raster` the same 10 shots gave one picture 10 times. The golden journey now launches its browser with those two switches, and the three screen pictures are recorded again from CI.
- Closed: 2026-11-28. CI run 46193711501 on 8034900 passed the golden journey against all 12 committed pictures with the two switches.
