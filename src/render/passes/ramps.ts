// The ramp table the shade pass reads: a texture of 64 rows by 6 texels, one row per material id and one texel per
// step, darkest first. A texture rather than uniforms, so two characters' materials and the ground fit with room
// to spare. Each texel's alpha names its step (line, shadow, middle, base, shine), so the banded style finds its
// steps in the table itself, and a ramp can name its steps its own way. Alpha 0 means the ramp has no such step.
import { roles, stepNames, type StepName } from '../../model/bands';
import { MAX_STEPS, rgb, type Material } from '../../model/ramps';

export const RAMP_ROWS = 64;
export const RAMP_WIDTH = MAX_STEPS;

/** A material as the table takes it: its ramp, and its own step names if it has them. */
export type TableMaterial = Pick<Material, 'id' | 'name' | 'ramp'> & { steps?: readonly (StepName | null)[] };

const CODES: Record<StepName, number> = { line: 2, shadow: 3, middle: 4, base: 5, shine: 6 };
/** The alpha a step's texel carries: 1 for a step with no name, 2 to 6 for a named one. */
export const roleCode = (n: StepName | null) => (n ? CODES[n] : 1);

export type RampTable = { width: number; height: number; data: Uint8Array };

export function rampTable(materials: readonly TableMaterial[]): RampTable {
  const data = new Uint8Array(RAMP_ROWS * RAMP_WIDTH * 4);
  const seen = new Set<number>();
  for (const m of materials) {
    if (!Number.isInteger(m.id) || m.id < 0 || m.id >= RAMP_ROWS) throw new Error(`The ramp table holds ${RAMP_ROWS} materials, ids 0 to ${RAMP_ROWS - 1}; ${m.name} is ${m.id}.`);
    if (seen.has(m.id)) throw new Error(`The material id ${m.id} is used twice (${m.name}).`);
    seen.add(m.id);
    if (m.ramp.length > RAMP_WIDTH) throw new Error(`${m.name} has ${m.ramp.length} steps; a ramp has at most ${RAMP_WIDTH}.`);
    const names = m.steps ?? stepNames(m.ramp.length);
    if (names.length !== m.ramp.length) throw new Error(`${m.name} names ${names.length} steps for a ramp of ${m.ramp.length}.`);
    // The shader reads the line, shadow and base steps of every ramp, so a ramp without one is refused here.
    roles(names);
    m.ramp.forEach((hex, i) => data.set([...rgb(hex), roleCode(names[i]!)], (m.id * RAMP_WIDTH + i) * 4));
  }
  return { width: RAMP_WIDTH, height: RAMP_ROWS, data };
}

/**
 * GLSL that reads the table, bound as `uRampTable`, with texelFetch: texel centres only, never filtered. A
 * material's steps are the texels with a non-zero alpha; `stepAt` finds a named step, or -1.
 */
export const rampGlsl = /* glsl */ `
vec4 rampTexel(int mat, int s) { return texelFetch(uRampTable, ivec2(s, mat), 0); }
vec3 rampColour(int mat, int s) { return rampTexel(mat, s).rgb; }
float rampCode(int mat, int s) { return floor(rampTexel(mat, s).a * 255.0 + 0.5); }
float stepsOf(float mat) {
  float n = 0.0;
  for (int i = 0; i < ${RAMP_WIDTH}; i++) if (rampCode(int(mat), i) > 0.5) n += 1.0;
  return n;
}
float stepAt(float mat, float code) {
  for (int i = 0; i < ${RAMP_WIDTH}; i++) if (rampCode(int(mat), i) == code) return float(i);
  return -1.0;
}
`;

export const STEP_CODE = CODES;
