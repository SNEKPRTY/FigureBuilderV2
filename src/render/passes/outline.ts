// Selective outlines (spec 5.5 step 4), after Sato's study of KOF XIII: lines on the shadow side, thinned or
// dropped on the lit side, kept where parts overlap. The side is the way the edge faces the key light on the
// plate. A line takes its colour from the ramp of the material it is drawn on (the owner's answer, D1).
// Found from part ids and depth, never from colour.
export const outlineGlsl = /* glsl */ `
// Returns the outlined step, and whether a line was drawn, in .y. line is the ramp's line step and thin the step
// one darker than s. outward points from the pixel to the background it touches, in cells; uLightScreen is the
// key light's direction on the plate, in the same cells.
vec2 outlineStep(float s, float line, float thin, float mat, float part, float dist, vec2 outward, bool nSolid[4], float nMat[4], float nPart[4], float nDist[4]) {
  if (uLines < 0.5) return vec2(s, 0.0);
  float gap = uBodyHeight * 0.02;
  int background = 0; bool overlap = false; bool edge = false;
  for (int i = 0; i < 4; i++) {
    if (!nSolid[i]) { background++; continue; }
    if (nPart[i] != part && nDist[i] < dist - gap) overlap = true;
    if (nMat[i] != mat && abs(nDist[i] - dist) <= gap && mat > nMat[i]) edge = true;
  }
  if (overlap) return vec2(line, 1.0); // drawn on the part behind, in its line step
  if (background > 0) {
    float facing = dot(normalize(outward + vec2(1e-6)), uLightScreen);
    if (facing > -0.2) return vec2(s, 0.0); // facing the key light, or side-on to it: the line is dropped
    if (facing > -0.6) return vec2(thin, 1.0); // turning away: thinned to one step darker
    return vec2(line, 1.0); // the edge facing away: the line step
  }
  if (edge) return vec2(thin, 1.0);
  return vec2(s, 0.0);
}
`;
