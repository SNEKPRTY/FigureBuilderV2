import { describe, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const dir = 'docs/reference/look-test-2';

describe('approved reference sheets', () => {
  for (const id of ['man', 'woman']) {
    test(`${id}: the sheet matches its record`, () => {
      const record = JSON.parse(readFileSync(`${dir}/${id}-sheet.json`, 'utf8'));
      const sheet = readFileSync(`${dir}/${id}-sheet.png`);
      expect(createHash('sha256').update(sheet).digest('hex')).toBe(record.sheetSha256);
      expect(record.character).toBe(id);
      expect(record.model).toBe('blackforestlabs/flux-3/edit-image');
      expect(record.prompt.length).toBeGreaterThan(100);
      expect('seed' in record).toBe(true);
      expect(record.inputs).toHaveLength(2);
      for (const input of record.inputs) expect(input.sha256).toMatch(/^[0-9a-f]{64}$/);
    });
  }

  test('the approval is recorded in history.md', () => {
    const history = readFileSync('docs/superpowers/history.md', 'utf8');
    expect(history).toMatch(/approved by the owner.*the man, sheet C.*the woman, sheet B/);
  });
});
