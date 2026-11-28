import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { spendTotal } from '../../scripts/sheet';

describe('fal.ai spend for look test 2', () => {
  const spend = JSON.parse(readFileSync('docs/reference/look-test-2/spend.json', 'utf8'));

  test('stays inside the 10 dollar cap', () => {
    expect(spend.capUsd).toBe(10);
    expect(spendTotal(spend)).toBeLessThanOrEqual(spend.capUsd);
  });

  test('every run names its model, pictures, price and where the price was read', () => {
    for (const run of spend.runs) {
      expect(typeof run.model).toBe('string');
      expect(run.pictures).toBeGreaterThan(0);
      expect(run.usd).toBeCloseTo(run.pictures * run.price, 10);
      expect(run.priceSource).toContain('fal');
      expect(run.at).toMatch(/^\d{4}-\d\d-\d\dT/);
    }
  });

  test('the total adds every run', () => {
    expect(spendTotal({ capUsd: 10, runs: [{ usd: 0.1 }, { usd: 0.25 }] })).toBeCloseTo(0.35, 10);
  });
});
