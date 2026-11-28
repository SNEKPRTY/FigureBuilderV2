import { describe, expect, test } from 'bun:test';
import { onRequestGet } from '../functions/api/health';

describe('health', () => {
  test('answers ok', async () => {
    const res = onRequestGet();
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
  });
});
