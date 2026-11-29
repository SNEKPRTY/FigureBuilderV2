// The ramp table the shade pass reads: one row per material, one colour per step. The engine's fullscreen
// passes take plain uniforms, so the 24 colours ride in six 4x4 matrices, one colour per column.
import { MATERIALS, MAX_STEPS, rgb } from '../../model/ramps';

export const RAMP_ROWS = 4; // material ids 0..3; row 0 is never drawn
export const RAMP_MATRICES = (RAMP_ROWS * MAX_STEPS) / 4;

export function rampUniforms() {
  const table = new Float32Array(RAMP_ROWS * MAX_STEPS * 4);
  const steps = new Float32Array(4);
  for (const m of MATERIALS) {
    steps[m.id] = m.ramp.length;
    m.ramp.forEach((hex, i) => table.set([...rgb(hex).map((c) => c / 255), 1], (m.id * MAX_STEPS + i) * 4));
  }
  const out: Record<string, { value: Float32Array; type: string }> = { uSteps: { value: steps, type: 'vec4<f32>' } };
  for (let k = 0; k < RAMP_MATRICES; k++) out[`uRamp${k}`] = { value: table.slice(k * 16, k * 16 + 16), type: 'mat4x4<f32>' };
  return out;
}

/** GLSL that reads colour `k` (material * MAX_STEPS + step) from the matrices. */
export const rampGlsl = `
vec3 rampColour(int k) {
  int m = k / 4, c = k - m * 4;
${Array.from({ length: RAMP_MATRICES }, (_, k) => `  if (m == ${k}) return uRamp${k}[c].rgb;`).join('\n')}
  return vec3(0.0);
}
`;
