// Clean (spec 5.5 step 3): a lone step among four neighbours of its own material and part takes their majority.
export const cleanGlsl = /* glsl */ `
float cleanStep(float s, float ns[4], bool same[4]) {
  if (uTidy < 0.5) return s;
  for (int i = 0; i < 4; i++) if (!same[i] || ns[i] == s) return s;
  float best = ns[0]; int bestCount = 0;
  for (int i = 0; i < 4; i++) {
    int c = 0;
    for (int j = 0; j < 4; j++) if (ns[j] == ns[i]) c++;
    if (c > bestCount || (c == bestCount && ns[i] < best)) { best = ns[i]; bestCount = c; }
  }
  return best;
}
`;
