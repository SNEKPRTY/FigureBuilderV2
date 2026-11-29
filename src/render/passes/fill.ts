// Fill (after the vote, before shade): closes gaps between splats, not gaps in the body, whether Tidy is on or
// off. Splats seen side-on are thinner than a pixel and leave such gaps at some turns and tilts (the review of
// 2026-11-28 found 1 to 6 a view). An empty cell copies a solid neighbour when it is a hole or a notch (solid
// on three or four sides) or a seam (solid on two opposite sides at nearly the same depth, and solid on a
// third side, so the gap between two fingers stays open). Shade applies the same rule once more, so a gap two
// cells wide closes too. Two passes, one per voted texture, each copying from the same neighbour.

const fillGlsl = /* glsl */ `
bool solidAt(vec2 c) {
  if (c.x < 0.0 || c.y < 0.0 || c.x >= uArt.x || c.y >= uArt.y) return false;
  return sampleColor((c + 0.5) / uArt).a > 0.5;
}

float depthAt(vec2 c) {
  vec4 b = sampleColor2((c + 0.5) / uArt);
  return (floor(b.b * 255.0 + 0.5) * 256.0 + floor(b.a * 255.0 + 0.5)) / 65535.0;
}

// The neighbour an empty cell copies, or the cell itself when it stays empty.
vec2 source(vec2 c) {
  if (solidAt(c)) return c;
  vec2 ways[4] = vec2[4](vec2(-1.0, 0.0), vec2(1.0, 0.0), vec2(0.0, -1.0), vec2(0.0, 1.0));
  bool s[4];
  int around = 0;
  for (int i = 0; i < 4; i++) { s[i] = solidAt(c + ways[i]); around += int(s[i]); }
  bool seamX = s[0] && s[1] && abs(depthAt(c + ways[0]) - depthAt(c + ways[1])) < 0.02 && (s[2] || s[3]);
  bool seamY = s[2] && s[3] && abs(depthAt(c + ways[2]) - depthAt(c + ways[3])) < 0.02 && (s[0] || s[1]);
  if (around < 3 && !seamX && !seamY) return c;
  vec2 best = c;
  float near = 2.0;
  for (int i = 0; i < 4; i++) {
    if (!s[i]) continue;
    float d = depthAt(c + ways[i]);
    if (d < near) { near = d; best = c + ways[i]; }
  }
  return best;
}
`;

export const fillIdsFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: `${fillGlsl}
vec4 effect(vec2 uv) { return sampleColor((source(floor(uv * uArt)) + 0.5) / uArt); }`,
};

export const fillShapeFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: `${fillGlsl}
vec4 effect(vec2 uv) { return sampleColor2((source(floor(uv * uArt)) + 0.5) / uArt); }`,
};
