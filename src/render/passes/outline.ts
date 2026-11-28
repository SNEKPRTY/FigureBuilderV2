// Selective outlines (spec 5.5 step 4), after Sato's study of KOF XIII: lines on the shadow side, thinned or
// dropped on the lit side, kept where parts overlap. A line takes its colour from the ramp of the material it
// is drawn on (the owner's answer, D1). Found from part ids and depth, never from colour.
export const outlineGlsl = /* glsl */ `
// Returns the outlined step, and whether a line was drawn, in .y.
vec2 outlineStep(float s, float steps, float mat, float part, float dist, bool nSolid[4], float nMat[4], float nPart[4], float nDist[4]) {
  if (uLines < 0.5) return vec2(s, 0.0);
  float gap = uBodyHeight * 0.02;
  int background = 0; bool overlap = false; bool edge = false;
  for (int i = 0; i < 4; i++) {
    if (!nSolid[i]) { background++; continue; }
    if (nPart[i] != part && nDist[i] < dist - gap) overlap = true;
    if (nMat[i] != mat && abs(nDist[i] - dist) <= gap && mat > nMat[i]) edge = true;
  }
  if (overlap) return vec2(0.0, 1.0); // drawn on the part behind, in its darkest step
  if (background > 0) {
    if (s < steps * 0.5) return vec2(0.0, 1.0); // shadowed side: the darkest step
    if (s >= steps - 1.0) return vec2(s, 0.0); // the top step: no line
    return vec2(s - 1.0, 1.0); // lit side: one step darker
  }
  if (edge) return vec2(max(s - 1.0, 0.0), 1.0);
  return vec2(s, 0.0);
}
`;
