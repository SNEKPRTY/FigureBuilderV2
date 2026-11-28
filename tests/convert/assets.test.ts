import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = 'assets/makehuman';
const listed = [...readFileSync(join(dir, 'SOURCE.md'), 'utf8').matchAll(/^\| `([^`]+)` \| `[^`]+` \| `([0-9a-f]{64})` \|$/gm)].map(
  (m) => ({ file: m[1]!, sha: m[2]! }),
);

describe('licences (AC5)', () => {
  test('MakeHuman licence text is vendored, naming CC0 for the assets', () => {
    expect(readFileSync(join(dir, 'LICENSE.md'), 'utf8')).toContain('These assets have been released under CC0 1.0 Universal');
    expect(readFileSync(join(dir, 'LICENSE.ASSETS.md'), 'utf8')).toStartWith('# Creative Commons CC0 1.0 Universal');
  });
  test('every vendored file is listed in SOURCE.md with its hash, and nothing else is there', () => {
    const files = readdirSync(dir, { recursive: true, encoding: 'utf8' }).filter((f) => f.includes('.') && f !== 'SOURCE.md').map((f) => f.split('\\').join('/')).sort();
    expect(listed.map((l) => l.file).sort()).toEqual(files);
    for (const { file, sha } of listed) expect(createHash('sha256').update(readFileSync(join(dir, file))).digest('hex'), file).toBe(sha);
  });
  test('the file ported from Spark keeps its MIT notice', () => {
    const text = readFileSync('src/render/splatBit.ts', 'utf8');
    expect(text).toContain('Copyright © 2025 WORLD LABS TECHNOLOGIES, INC.');
    expect(text).toContain('Permission is hereby granted, free of charge');
    expect(text).toContain('sparkjsdev/spark');
  });
});
