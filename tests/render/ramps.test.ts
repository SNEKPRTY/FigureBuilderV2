import { describe, expect, test } from 'bun:test';
import { stepNames } from '../../src/model/bands';
import { MATERIALS, rgb } from '../../src/model/ramps';
import { RAMP_ROWS, RAMP_WIDTH, roleCode, rampTable } from '../../src/render/passes/ramps';

const texel = (data: Uint8Array, row: number, step: number) => Array.from(data.slice((row * RAMP_WIDTH + step) * 4, (row * RAMP_WIDTH + step) * 4 + 4));

describe('the ramp table', () => {
  test('is 64 rows of 6 texels, one row per material id, one texel per step', () => {
    const t = rampTable(MATERIALS);
    expect([t.width, t.height]).toEqual([6, 64]);
    expect(RAMP_ROWS).toBe(64);
    expect(t.data.length).toBe(6 * 64 * 4);
    for (const m of MATERIALS)
      m.ramp.forEach((hex, i) => expect(texel(t.data, m.id, i).slice(0, 3), `${m.name} ${i}`).toEqual(rgb(hex)));
  });

  test("each texel's alpha names its step, and a missing step is 0", () => {
    const t = rampTable(MATERIALS);
    const skin = MATERIALS.find((m) => m.name === 'skin')!;
    const names = stepNames(skin.ramp.length);
    names.forEach((n, i) => expect(texel(t.data, skin.id, i)[3]).toBe(roleCode(n)));
    expect(texel(t.data, skin.id, 5)[3]).toBe(0);
    expect(texel(t.data, 0, 0)).toEqual([0, 0, 0, 0]); // row 0 is no material
  });

  test('a ramp that names its own steps keeps them', () => {
    const t = rampTable([{ id: 7, name: 'cloth', ramp: ['111111', '222222', '333333', '444444'], steps: ['line', 'shadow', 'base', 'middle'] }]);
    expect(texel(t.data, 7, 2)[3]).toBe(roleCode('base'));
    expect(texel(t.data, 7, 3)[3]).toBe(roleCode('middle'));
  });

  test('a ramp that names its own steps needs a line, a shadow and a base', () => {
    const ramp = ['111111', '222222', '333333'];
    expect(() => rampTable([{ id: 1, name: 'x', ramp, steps: ['line', null, null] }])).toThrow(/shadow/);
    expect(() => rampTable([{ id: 1, name: 'x', ramp, steps: ['line', 'shadow', null] }])).toThrow(/base/);
  });

  test('64 rows hold; a 65th is refused', () => {
    const many = Array.from({ length: 64 }, (_, id) => ({ id, name: `m${id}`, ramp: ['111111', '222222', '333333'] }));
    const t = rampTable(many);
    expect(texel(t.data, 63, 2).slice(0, 3)).toEqual([0x33, 0x33, 0x33]);
    expect(() => rampTable([...many, { id: 64, name: 'one too many', ramp: ['111111', '222222', '333333'] }])).toThrow(/64/);
  });

  test('a ramp of more than 6 steps, or one id twice, is refused', () => {
    expect(() => rampTable([{ id: 1, name: 'long', ramp: ['1', '2', '3', '4', '5', '6', '7'].map((d) => d.repeat(6)) }])).toThrow();
    const m = { id: 1, name: 'a', ramp: ['111111', '222222', '333333'] };
    expect(() => rampTable([m, { ...m, name: 'b' }])).toThrow(/twice/);
  });
});
