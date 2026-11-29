// Shade (spec 5.5 steps 2 to 5), per art pixel after the vote: diffuse key light onto the material's ramp by the
// style's band map (src/model/bands.ts), the cast shadow, then clean, outline and present. The result is a ramp
// texel, never a mix.
import { cleanGlsl } from './clean';
import { outlineGlsl } from './outline';
import { rampGlsl, STEP_CODE } from './ramps';

export const DEBUG = { colour: 0, step: 1, outline: 2, ids: 3 } as const;

export const shadeFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: /* glsl */ `
${rampGlsl}
${cleanGlsl}
${outlineGlsl}
struct Cell { bool solid; float mat; float part; float shadow; vec3 n; float dist; };

vec3 octDecode(vec2 e) {
  e = e * 2.0 - 1.0;
  vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y));
  if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
  return normalize(n);
}

Cell rawCell(vec2 c) {
  Cell r;
  if (c.x < 0.0 || c.y < 0.0 || c.x >= uArt.x || c.y >= uArt.y) { r.solid = false; return r; }
  vec2 uv = (c + 0.5) / uArt;
  vec4 a = sampleColor(uv);
  vec4 b = sampleColor2(uv);
  r.solid = a.a > 0.5;
  r.mat = floor(a.r * 255.0 + 0.5);
  r.part = floor(a.g * 255.0 + 0.5);
  r.shadow = a.b > 0.5 ? 1.0 : 0.0;
  r.n = octDecode(b.rg);
  float t = (floor(b.b * 255.0 + 0.5) * 256.0 + floor(b.a * 255.0 + 0.5)) / 65535.0;
  r.dist = uDepth.x + t * (uDepth.y - uDepth.x);
  return r;
}

// Gaps between splats, not gaps in the body, filled whether Tidy is on or off. Splats seen side-on are
// thinner than a pixel and leave them at some turns and tilts (the 2026-11-28 review found 1 to 6 a view).
// - A hole or a notch: an empty pixel with solid pixels on three or four sides takes the nearest of them
//   (a two-pixel hole leaves each of its pixels with three).
// - A seam: an empty pixel between two solid pixels of one surface (opposite sides, nearly the same depth)
//   takes the nearer of the two, unless it is a channel running the other way, such as between two fingers.
Cell nearer(Cell a, Cell b) {
  if (a.dist <= b.dist) return a;
  return b;
}

Cell cellAt(vec2 c) {
  Cell r = rawCell(c);
  if (r.solid) return r;
  Cell lt = rawCell(c + vec2(-1.0, 0.0)), rt = rawCell(c + vec2(1.0, 0.0));
  Cell up = rawCell(c + vec2(0.0, -1.0)), dn = rawCell(c + vec2(0.0, 1.0));
  int around = int(lt.solid) + int(rt.solid) + int(up.solid) + int(dn.solid);
  if (around >= 3) {
    Cell best = r;
    best.dist = 1e30;
    if (lt.solid) best = nearer(best, lt);
    if (rt.solid) best = nearer(best, rt);
    if (up.solid) best = nearer(best, up);
    if (dn.solid) best = nearer(best, dn);
    return best;
  }
  float seam = 0.02 * (uDepth.y - uDepth.x);
  if (lt.solid && rt.solid && abs(lt.dist - rt.dist) < seam && (up.solid || dn.solid)) return nearer(lt, rt);
  if (up.solid && dn.solid && abs(up.dist - dn.dist) < seam && (lt.solid || rt.solid)) return nearer(up, dn);
  return r;
}

// The steps a material's ramp has, and where its named ones are, read once a pixel from the ramp table.
struct Steps { float n; float line; float shadow; float middle; float base; };
Steps stepsFor(float mat) {
  Steps st;
  st.n = stepsOf(mat);
  st.line = max(stepAt(mat, ${STEP_CODE.line}.0), 0.0);
  st.shadow = stepAt(mat, ${STEP_CODE.shadow}.0);
  st.base = stepAt(mat, ${STEP_CODE.base}.0);
  st.middle = stepAt(mat, ${STEP_CODE.middle}.0);
  if (st.middle < 0.0) st.middle = st.base;
  return st;
}

// uStyle: the style's id, then where middle and base start (bands.ts). Style 0 splits the light evenly over
// every step and drops one step in a cast shadow; a banded style picks shadow, middle or base, and a cast
// shadow drops base and middle to shadow.
float shadeStep(Cell c, Steps st) {
  float light = uLight.w + uKey * max(dot(c.n, uLight.xyz), 0.0);
  bool inCast = uShadow > 0.5 && c.shadow < 0.5;
  if (uStyle.x > 0.5) {
    if (inCast || light < uStyle.y) return st.shadow;
    return light < uStyle.z ? st.middle : st.base;
  }
  float s = clamp(floor(light * st.n), 0.0, st.n - 1.0);
  if (inCast) s = max(s - 1.0, 0.0);
  return s;
}

// One step darker, for a thinned outline: the next step down, or in a banded style the next band down.
float darker(float s, Steps st) {
  if (uStyle.x < 0.5) return max(s - 1.0, 0.0);
  if (s == st.base && st.middle != st.base) return st.middle;
  if (s == st.base || s == st.middle) return st.shadow;
  return st.line;
}

vec4 effect(vec2 uv) {
  vec2 cell = floor(uv * uArt);
  Cell c = cellAt(cell);
  if (!c.solid) return vec4(0.0);
  Steps st = stepsFor(c.mat);
  float s = shadeStep(c, st);
  vec2 dirs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
  float ns[4]; bool same[4]; bool nSolid[4]; float nMat[4]; float nPart[4]; float nDist[4];
  for (int i = 0; i < 4; i++) {
    Cell n = cellAt(cell + dirs[i]);
    nSolid[i] = n.solid; nMat[i] = n.mat; nPart[i] = n.part; nDist[i] = n.dist;
    same[i] = n.solid && n.mat == c.mat && n.part == c.part;
    ns[i] = same[i] ? shadeStep(n, st) : -1.0;
  }
  s = cleanStep(s, ns, same);
  // Which way the edge faces: the sum of the directions to empty cells among all eight neighbours, so a
  // staircase edge reads as the slope it draws, not as its separate steps.
  vec2 outward = vec2(0.0);
  for (int i = 0; i < 4; i++) if (!nSolid[i]) outward += dirs[i];
  vec2 diag[4] = vec2[4](vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0));
  for (int i = 0; i < 4; i++) if (!cellAt(cell + diag[i]).solid) outward += diag[i] * 0.7071;
  vec2 o = outlineStep(s, st.line, darker(s, st), c.mat, c.part, c.dist, outward, nSolid, nMat, nPart, nDist);
  s = o.x;
  if (uDebug > 2.5) return vec4(c.mat / 255.0, c.part / 255.0, 0.0, 1.0);
  if (uDebug > 1.5) return vec4(o.y, s / 255.0, c.mat / 255.0, 1.0);
  if (uDebug > 0.5) return vec4(s / 255.0, c.mat / 255.0, 0.0, 1.0);
  return vec4(rampColour(int(c.mat), int(s)), 1.0);
}
`,
};
