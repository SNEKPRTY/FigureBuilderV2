// What a character file is (assets/characters/<id>/character.json, spec 5.2), and the checker that reads one
// before anything is built from it. The checker returns plain messages, one per failure, so the authoring
// session and the build script can show them as they are (spec A1, A3).
import type { StepName } from './bands';
import { isDuel } from './duel';
import { GROUND, PARTS, type Material } from './ramps';

export type Proportions = {
  targets: { file: string; weight: number }[];
  boneScale?: Record<string, [number, number, number]>;
  /** Standing height relative to the man. */
  height: number;
};

export type CharacterMaterial = { id: string; name: string; ramp: string[]; steps?: Partial<Record<StepName, number>> };

export type Ellipsoid = { kind: 'ellipsoid'; bone: string; centre: [number, number, number]; radii: [number, number, number]; turn?: [number, number, number] };
export type Tube = { kind: 'tube'; bones: string[]; points: { at: [number, number, number]; radius: number }[]; taper?: number; facets?: number; flat?: boolean };
export type Shell = { kind: 'shell'; region: string; offset: number; from: number; to: number; cut?: [number, number, number, number][] };
export type Shape = Ellipsoid | Tube | Shell;

export type CharacterPart = { id: string; kind: 'hair' | 'garment' | 'accessory'; material: string; shapes: Shape[]; covers?: string[] };

export type Character = {
  id: string;
  name: string;
  proportions: Proportions;
  materials: CharacterMaterial[];
  parts: CharacterPart[];
  /**
   * The face painting, a PNG in the character's folder, seen from the front: its middle row is the eye line and
   * its eyes are centred a quarter and three quarters across. eyeHeight is the eye line's height above the neck
   * joint, eyeGap the distance between the eye centres, both in head heights (crown to the neck joint).
   */
  face?: { painting: string; eyeHeight: number; eyeGap: number };
  springs?: unknown;
};

/** What the checker checks a file against: the rig's bone names and each vendored target's weight range. */
export type Known = { bones: readonly string[]; targets: ReadonlyMap<string, readonly [number, number]> };

/** Bones a character may scale: head, neck, hands and feet (spec 5.2). */
export const SCALABLE_BONES = ['head', 'neck01', 'wrist.L', 'wrist.R', 'foot.L', 'foot.R'] as const;
export const BONE_SCALE = [0.8, 1.25] as const;
export const HEIGHT = [0.85, 1] as const;
export const MAX_SHAPES = 200;
export const RAMP_STEPS = [3, 6] as const;
/** Where a face's eyes may sit, in head heights; MakeHuman's own eyes sit at about 0.56 and 0.24. */
export const EYE_HEIGHT = [0.3, 0.8] as const;
export const EYE_GAP = [0.15, 0.4] as const;
/** The material a bare body is drawn in. */
export const SKIN = 'skin';
/** The body regions a shell may lift off: every body part but the ground. */
export const REGIONS: readonly string[] = PARTS.filter((p) => p !== 'none' && p !== 'ground');

const STEP_NAMES: readonly StepName[] = ['line', 'shadow', 'middle', 'base', 'shine'];
const SHAPE_KINDS = ['ellipsoid', 'tube', 'shell'];
const PART_KINDS = ['hair', 'garment', 'accessory'];
const ID = /^[a-z][a-z0-9-]*$/;

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const isVec = (v: unknown, n: number) => Array.isArray(v) && v.length === n && v.every(isNumber);
const inRange = (v: number, [lo, hi]: readonly [number, number]) => v >= lo && v <= hi;

export type Checked = { ok: true; character: Character } | { ok: false; failures: string[] };

export function checkCharacter(file: unknown, known: Known): Checked {
  const fail: string[] = [];
  if (!isObject(file)) return { ok: false, failures: ['The character file is not an object.'] };
  const c = file as Record<string, unknown>;

  if (typeof c.id !== 'string' || !ID.test(c.id)) fail.push('The id must be lower-case letters, digits and dashes, starting with a letter.');
  if (typeof c.name !== 'string' || !c.name.trim()) fail.push('The character needs a name.');

  const p = c.proportions;
  if (!isObject(p)) fail.push('The character needs proportions.');
  else {
    if (!Array.isArray(p.targets)) fail.push('proportions.targets must be a list.');
    else
      p.targets.forEach((t, i) => {
        if (!isObject(t) || typeof t.file !== 'string' || !isNumber(t.weight)) return fail.push(`Target ${i + 1} needs a file and a weight.`);
        const range = known.targets.get(t.file);
        if (!range) fail.push(`The target ${t.file} is not in the vendored set.`);
        else if (!inRange(t.weight, range)) fail.push(`The target ${t.file} has weight ${t.weight}, outside ${range[0]} to ${range[1]}.`);
      });
    if (p.boneScale !== undefined) {
      if (!isObject(p.boneScale)) fail.push('proportions.boneScale must map bone names to [x, y, z].');
      else
        for (const [bone, s] of Object.entries(p.boneScale)) {
          if (!(SCALABLE_BONES as readonly string[]).includes(bone)) fail.push(`The bone ${bone} cannot be scaled; only ${SCALABLE_BONES.join(', ')} can.`);
          if (!isVec(s, 3) || !(s as number[]).every((v) => inRange(v, BONE_SCALE)))
            fail.push(`The scale of ${bone} must be three numbers from ${BONE_SCALE[0]} to ${BONE_SCALE[1]}.`);
        }
    }
    if (!isNumber(p.height) || !inRange(p.height, HEIGHT)) fail.push(`proportions.height must be from ${HEIGHT[0]} to ${HEIGHT[1]}.`);
  }

  const materials = Array.isArray(c.materials) ? c.materials : (fail.push('materials must be a list.'), []);
  const materialIds = new Set<string>();
  materials.forEach((m, i) => {
    if (!isObject(m) || typeof m.id !== 'string' || !ID.test(m.id)) return fail.push(`Material ${i + 1} needs an id.`);
    if (materialIds.has(m.id)) fail.push(`The material id ${m.id} is used twice.`);
    materialIds.add(m.id);
    if (typeof m.name !== 'string' || !m.name.trim()) fail.push(`The material ${m.id} needs a name.`);
    if (!Array.isArray(m.ramp) || !inRange(m.ramp.length, RAMP_STEPS)) fail.push(`The material ${m.id} needs a ramp of ${RAMP_STEPS[0]} to ${RAMP_STEPS[1]} steps.`);
    else for (const hex of m.ramp) if (typeof hex !== 'string' || !isDuel(hex)) fail.push(`The material ${m.id} has ${String(hex)}, which is not a DUEL colour.`);
    if (m.steps !== undefined) {
      if (!isObject(m.steps)) fail.push(`The material ${m.id} names its steps as a map of name to step.`);
      else
        for (const [name, at] of Object.entries(m.steps)) {
          if (!(STEP_NAMES as readonly string[]).includes(name)) fail.push(`The material ${m.id} names a step ${name}; step names are ${STEP_NAMES.join(', ')}.`);
          if (!Number.isInteger(at) || (at as number) < 0 || (at as number) >= (Array.isArray(m.ramp) ? m.ramp.length : 0))
            fail.push(`The material ${m.id} puts ${name} on step ${String(at)}, which its ramp does not have.`);
        }
    }
  });
  if (!materialIds.has(SKIN)) fail.push(`The character needs a material with the id ${SKIN}.`);

  const bones = new Set(known.bones);
  const parts = Array.isArray(c.parts) ? c.parts : (fail.push('parts must be a list.'), []);
  const partIds = new Set<string>();
  let shapes = 0;
  parts.forEach((part, i) => {
    if (!isObject(part) || typeof part.id !== 'string' || !ID.test(part.id)) return fail.push(`Part ${i + 1} needs an id.`);
    const name = part.id;
    if (partIds.has(name) || REGIONS.includes(name)) fail.push(`The part id ${name} is already taken.`);
    partIds.add(name);
    if (!PART_KINDS.includes(part.kind as string)) fail.push(`The part ${name} must be hair, a garment or an accessory.`);
    if (!materialIds.has(part.material as string)) fail.push(`The part ${name} uses the material ${String(part.material)}, which the character does not have.`);
    for (const r of Array.isArray(part.covers) ? part.covers : []) if (!REGIONS.includes(r)) fail.push(`The part ${name} covers ${String(r)}, which is not a body region.`);
    if (!Array.isArray(part.shapes) || !part.shapes.length) return fail.push(`The part ${name} needs at least one shape.`);
    shapes += part.shapes.length;
    part.shapes.forEach((s: unknown, k: number) => {
      const where = `Shape ${k + 1} of ${name}`;
      if (!isObject(s) || !SHAPE_KINDS.includes(s.kind as string)) return fail.push(`${where} must be an ellipsoid, a tube or a shell.`);
      const named = s.kind === 'ellipsoid' ? [s.bone] : s.kind === 'tube' ? (Array.isArray(s.bones) ? s.bones : [undefined]) : [];
      for (const b of named) if (typeof b !== 'string' || !bones.has(b)) fail.push(`${where} names the bone ${String(b)}, which the rig does not have.`);
      if (s.kind === 'shell' && !REGIONS.includes(s.region as string)) fail.push(`${where} lifts off ${String(s.region)}, which is not a body region.`);
    });
  });
  if (shapes > MAX_SHAPES) fail.push(`The character has ${shapes} shapes; at most ${MAX_SHAPES} are allowed.`);

  const f = c.face;
  if (f !== undefined) {
    if (!isObject(f)) fail.push('face must give painting, eyeHeight and eyeGap.');
    else {
      if (typeof f.painting !== 'string' || !/^[a-z0-9][a-z0-9-]*\.png$/.test(f.painting))
        fail.push('face.painting must be the name of a PNG picture in the character\'s folder, such as face.png.');
      if (!isNumber(f.eyeHeight) || !inRange(f.eyeHeight, EYE_HEIGHT)) fail.push(`face.eyeHeight must be from ${EYE_HEIGHT[0]} to ${EYE_HEIGHT[1]} head heights.`);
      if (!isNumber(f.eyeGap) || !inRange(f.eyeGap, EYE_GAP)) fail.push(`face.eyeGap must be from ${EYE_GAP[0]} to ${EYE_GAP[1]} head heights.`);
    }
  }

  return fail.length ? { ok: false, failures: fail } : { ok: true, character: file as Character };
}

/** A material's step names in ramp order, as the ramp table takes them, or undefined to use the defaults by length. */
export function stepList(m: CharacterMaterial): (StepName | null)[] | undefined {
  if (!m.steps) return undefined;
  const names: (StepName | null)[] = m.ramp.map(() => null);
  for (const [name, at] of Object.entries(m.steps)) names[at!] = name as StepName;
  return names;
}

/** The character's materials as the renderer numbers them: its own from 1 in file order, then the ground. */
export function numberedMaterials(ch: Character): Material[] {
  const own = ch.materials.map((m, i): Material => ({ id: i + 1, name: m.name, ramp: m.ramp, steps: stepList(m) }));
  return [...own, { ...GROUND, id: own.length + 1 }];
}
