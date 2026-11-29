// Shading styles: how the key light's strength picks a step on a material's ramp. The shade pass reads these
// numbers as uniforms and each ramp's step names from the ramp table, so a style is data, not shader code.
//
// "five" is look test 1's even split, floor(light * steps), with a cast shadow one step darker: every step of
// the ramp is in use. "anime" is the owner's two tones and a thin middle: base, a narrow middle band, shadow,
// and a cast shadow drops straight to shadow. Line is drawn only by the outline; shine is kept for highlights.

export type StyleName = 'five' | 'anime';
export type StepName = 'line' | 'shadow' | 'middle' | 'base' | 'shine';
export type Band = 'shadow' | 'middle' | 'base';

/** Each style's id in the shader and, for a banded style, the light where middle and base start. */
export const STYLES = {
  five: { id: 0 },
  anime: { id: 1, middle: 0.45, base: 0.55 },
} as const satisfies Record<StyleName, { id: number; middle?: number; base?: number }>;

export const isStyle = (s: string | null | undefined): s is StyleName => !!s && Object.hasOwn(STYLES, s);

/**
 * The step names a ramp of this length gets when it names none itself: 3 steps have no middle of their own,
 * 5 and 6 keep their last for shine, and a 6-step ramp's fifth step is unused by the banded style.
 */
export function stepNames(length: number): (StepName | null)[] {
  switch (length) {
    case 3:
      return ['line', 'shadow', 'base'];
    case 4:
      return ['line', 'shadow', 'middle', 'base'];
    case 5:
      return ['line', 'shadow', 'middle', 'base', 'shine'];
    case 6:
      return ['line', 'shadow', 'middle', 'base', null, 'shine'];
    default:
      throw new Error(`A ramp has 3 to 6 steps, not ${length}.`);
  }
}

export type Roles = Record<StepName, number>;

/** Which step each name is on; a ramp with no middle uses its base, and one with no shine says -1. */
export function roles(names: readonly (StepName | null)[]): Roles {
  const at: Partial<Roles> = {};
  names.forEach((n, i) => {
    if (!n) return;
    if (at[n] !== undefined) throw new Error(`The step name ${n} is used twice.`);
    at[n] = i;
  });
  for (const need of ['line', 'shadow', 'base'] as const) if (at[need] === undefined) throw new Error(`A ramp needs a ${need} step.`);
  return { line: at.line!, shadow: at.shadow!, middle: at.middle ?? at.base!, base: at.base!, shine: at.shine ?? -1 };
}

/** The band a banded style gives light of this strength, in or out of a cast shadow (the shader's twin). */
export function band(style: StyleName, light: number, inShadow: boolean): Band {
  const s = STYLES[style];
  if (!('base' in s)) throw new Error(`The style ${style} has no band map.`);
  if (inShadow) return 'shadow';
  return light >= s.base ? 'base' : light >= s.middle ? 'middle' : 'shadow';
}
