import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { seeded } from '../../src/lib/random';
import { decodePng } from '../../src/convert/png';
import { encodePng } from './support/png';

const PILLOW = '892acbe45c3b05872bffdc7d0fa6c91f845aa6bc3e911d49cb4fe02c22a4224e';

const noise = (n: number, seed: number) => {
  const r = seeded(seed);
  return Uint8Array.from({ length: n }, () => Math.floor(r() * 256));
};

describe('reading a PNG picture', () => {
  test('RGBA comes back byte for byte, through every row filter', () => {
    const data = noise(13 * 11 * 4, 1);
    const p = decodePng(encodePng(13, 11, data));
    expect([p.width, p.height]).toEqual([13, 11]);
    expect(Array.from(p.data)).toEqual(Array.from(data));
  });

  test('RGB comes back solid, through every row filter', () => {
    const rgb = noise(9 * 7 * 3, 2);
    const p = decodePng(encodePng(9, 7, rgb, 3));
    for (let i = 0; i < 9 * 7; i++) expect(Array.from(p.data.subarray(i * 4, i * 4 + 4))).toEqual([...rgb.subarray(i * 3, i * 3 + 3), 255]);
  });

  test('reads a picture another program wrote: the approved front shot, clear or solid, with a body drawn', () => {
    const p = decodePng(readFileSync(join(import.meta.dir, '../golden/look/plate-front-220.png')));
    expect(p.width).toBeGreaterThan(100);
    expect(p.data.length).toBe(p.width * p.height * 4);
    const alpha = Array.from({ length: p.width * p.height }, (_, i) => p.data[i * 4 + 3]!);
    expect(new Set(alpha)).toEqual(new Set([0, 255]));
    expect(alpha.filter((a) => a === 255).length).toBe(12200);
    // The same bytes Pillow 13 reads from it (Image.open(...).convert('RGBA').tobytes(), hashed), a decoder not ours.
    expect(createHash('sha256').update(p.data).digest('hex')).toBe(PILLOW);
  });

  test('refuses what it cannot read, in plain words', () => {
    expect(() => decodePng(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]))).toThrow('This is not a PNG picture.');
    const sixteen = encodePng(2, 2, new Uint8Array(16));
    sixteen[8 + 8 + 8] = 16; // the bit depth in IHDR
    expect(() => decodePng(sixteen)).toThrow('16 bits a channel');
  });
});
