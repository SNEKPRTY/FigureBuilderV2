// The look test's materials and their ramps, darkest first. Every colour is a DUEL colour (tests/model/duel.test.ts).
// At most 6 steps each, after Sato's study of KOF XIII: "6 colors + 1 color for outlines" (spec 2.8).
import type { StepName } from './bands';

export type Material = { id: number; name: string; ramp: readonly string[]; steps?: readonly (StepName | null)[] };

export const MATERIALS: readonly Material[] = [
  { id: 1, name: 'skin', ramp: ['583126', '885041', 'ad6e51', 'd58d6b', 'fbaa84'] },
  { id: 2, name: 'shorts', ramp: ['03315f', '07487c', '1476c0', '55b1f1'] },
  { id: 3, name: 'ground', ramp: ['625d54', '857565', '9e8c79', 'aea189'] },
];

export const MAX_STEPS = 6;
export const GROUND = MATERIALS.find((m) => m.name === 'ground')!;
export const materialById = (id: number) => MATERIALS.find((m) => m.id === id);

/** Every ramp colour as [r, g, b], keyed by material id, for tests and the ramp table the shader reads. */
export const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(0, 2), 16),
  parseInt(hex.slice(2, 4), 16),
  parseInt(hex.slice(4, 6), 16),
];

/** The body's parts. A splat's part comes from its strongest bone. */
export const PARTS = ['none', 'head', 'torso', 'arm.L', 'arm.R', 'hand.L', 'hand.R', 'leg.L', 'leg.R', 'foot.L', 'foot.R', 'ground'] as const;
export type PartName = (typeof PARTS)[number];
export const partId = (p: PartName) => PARTS.indexOf(p);
