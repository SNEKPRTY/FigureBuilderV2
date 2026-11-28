// Shade (spec 5.5 steps 2 to 5), per art pixel after the vote: diffuse key light onto the material's ramp, a
// one-step drop in shadow, then clean, outline and present. The result is a ramp texel, never a mix.
import { cleanGlsl } from './clean';
import { outlineGlsl } from './outline';
import { MAX_STEPS } from '../../model/ramps';
import { rampGlsl } from './ramps';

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

// Tidy also fills a lone hole: an empty pixel with solid pixels on all four sides takes the one above, so
// neither it nor its neighbours draw an edge there.
Cell cellAt(vec2 c) {
  Cell r = rawCell(c);
  if (r.solid || uTidy < 0.5) return r;
  Cell up = rawCell(c + vec2(0.0, -1.0));
  if (up.solid && rawCell(c + vec2(0.0, 1.0)).solid && rawCell(c + vec2(1.0, 0.0)).solid && rawCell(c + vec2(-1.0, 0.0)).solid) return up;
  return r;
}

float stepsOf(float mat) { int m = int(mat); return m == 1 ? uSteps.y : m == 2 ? uSteps.z : uSteps.w; }

float shadeStep(Cell c) {
  float steps = stepsOf(c.mat);
  float light = uLight.w + uKey * max(dot(c.n, uLight.xyz), 0.0);
  float s = clamp(floor(light * steps), 0.0, steps - 1.0);
  if (uShadow > 0.5 && c.shadow < 0.5) s = max(s - 1.0, 0.0);
  return s;
}

vec4 effect(vec2 uv) {
  vec2 cell = floor(uv * uArt);
  Cell c = cellAt(cell);
  if (!c.solid) return vec4(0.0);
  float steps = stepsOf(c.mat);
  float s = shadeStep(c);
  vec2 dirs[4] = vec2[4](vec2(1.0, 0.0), vec2(-1.0, 0.0), vec2(0.0, 1.0), vec2(0.0, -1.0));
  float ns[4]; bool same[4]; bool nSolid[4]; float nMat[4]; float nPart[4]; float nDist[4];
  for (int i = 0; i < 4; i++) {
    Cell n = cellAt(cell + dirs[i]);
    nSolid[i] = n.solid; nMat[i] = n.mat; nPart[i] = n.part; nDist[i] = n.dist;
    same[i] = n.solid && n.mat == c.mat && n.part == c.part;
    ns[i] = same[i] ? shadeStep(n) : -1.0;
  }
  s = cleanStep(s, ns, same);
  // Which way the edge faces: the sum of the directions to empty cells among all eight neighbours, so a
  // staircase edge reads as the slope it draws, not as its separate steps.
  vec2 outward = vec2(0.0);
  for (int i = 0; i < 4; i++) if (!nSolid[i]) outward += dirs[i];
  vec2 diag[4] = vec2[4](vec2(1.0, 1.0), vec2(-1.0, 1.0), vec2(1.0, -1.0), vec2(-1.0, -1.0));
  for (int i = 0; i < 4; i++) if (!cellAt(cell + diag[i]).solid) outward += diag[i] * 0.7071;
  vec2 o = outlineStep(s, steps, c.mat, c.part, c.dist, outward, nSolid, nMat, nPart, nDist);
  s = o.x;
  if (uDebug > 2.5) return vec4(c.mat / 255.0, c.part / 255.0, 0.0, 1.0);
  if (uDebug > 1.5) return vec4(o.y, s / 255.0, c.mat / 255.0, 1.0);
  if (uDebug > 0.5) return vec4(s / 255.0, c.mat / 255.0, 0.0, 1.0);
  return vec4(rampColour(int(c.mat) * ${MAX_STEPS} + int(s)), 1.0);
}
`,
};
