import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { MODELS, buildRequest, characterPrompt, costOf, inputFiles, runSheet } from '../../scripts/sheet';

const standIns = ['data:image/png;base64,SEVBRA==', 'data:image/png;base64,T1VURklU'];

describe('sheet prompt', () => {
  test('names the character, the style and the seven views', () => {
    const man = characterPrompt('man');
    expect(man).toContain('navy quilted');
    expect(man).toContain('anime');
    for (const view of ['front', 'back', 'left side', 'right side', 'three-quarter', 'head close-up from the front', 'head close-up from the side']) {
      expect(man).toContain(view);
    }
    expect(man).toContain('A-pose');
    expect(man).not.toContain('{character}');
    expect(characterPrompt('woman')).toContain('pink pointed collar');
  });

  test('refuses a character it does not know', () => {
    expect(() => characterPrompt('nobody')).toThrow('nobody');
  });

  test('reads each character from its own two pictures, head first', () => {
    expect(inputFiles('man', '/in')).toEqual(['/in/male-head.png', '/in/male-outfit.png']);
    expect(inputFiles('woman', '/in')).toEqual(['/in/female-head.png', '/in/female-outfit.jpg']);
  });
});

describe('sheet request', () => {
  test('every model gets both pictures in order and the prompt', () => {
    expect(Object.keys(MODELS).length).toBeGreaterThanOrEqual(3);
    for (const id of Object.keys(MODELS)) {
      const body = buildRequest(id, 'the prompt', standIns, 7);
      expect(body.image_urls).toEqual(standIns);
      expect(String(body.prompt)).toContain('the prompt');
    }
  });

  test('a seed is sent only to a model that takes one', () => {
    for (const [id, model] of Object.entries(MODELS)) {
      const body = buildRequest(id, 'p', standIns, 7);
      expect('seed' in body).toBe(model.takesSeed);
    }
  });

  test('cost is pictures times the listed price', () => {
    const [id, model] = Object.entries(MODELS)[0]!;
    expect(costOf(id, 3)).toBeCloseTo(model.price * 3, 10);
    expect(() => costOf('fal-ai/unknown', 1)).toThrow('fal-ai/unknown');
  });
});

describe('sheet run', () => {
  test('goes only to the fal queue, saves each picture with its request, and adds the cost', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sheet-'));
    const inputs = join(dir, 'in');
    const out = join(dir, 'out');
    const spend = join(dir, 'spend.json');
    await Bun.write(join(inputs, 'male-head.png'), 'head');
    await Bun.write(join(inputs, 'male-outfit.png'), 'outfit');
    writeFileSync(spend, JSON.stringify({ capUsd: 10, runs: [] }));
    const called: string[] = [];
    const fakeFetch = async (url: string | URL | Request, init?: RequestInit) => {
      const u = String(url);
      called.push(u);
      if (init?.method === 'POST') {
        const sent = JSON.parse(String(init.body));
        expect(sent.image_urls.map((s: string) => s.slice(0, 22))).toEqual(['data:image/png;base64,', 'data:image/png;base64,']);
        return Response.json({ request_id: 'r1', status_url: 'https://queue.fal.run/x/requests/r1/status', response_url: 'https://queue.fal.run/x/requests/r1' });
      }
      if (u.endsWith('/status')) return Response.json({ status: 'COMPLETED' });
      if (u.endsWith('/r1')) return Response.json({ images: [{ url: 'https://v3.fal.media/files/a.png' }], seed: 7 });
      return new Response(new Uint8Array([137, 80, 78, 71]));
    };
    const model = Object.keys(MODELS)[0]!;
    const result = await runSheet({ id: 'man', model, count: 2, inputs, out, spendFile: spend, fetch: fakeFetch, seed: 7, wait: async () => {}, now: () => '2026-11-28T00:00:00Z' });

    expect(called.filter((u) => !u.startsWith('https://queue.fal.run/') && !u.startsWith('https://v3.fal.media/'))).toEqual([]);
    expect(result.files.length).toBe(2);
    expect(readdirSync(out).sort()).toEqual(['man-1.json', 'man-1.png', 'man-2.json', 'man-2.png']);
    const record = JSON.parse(readFileSync(join(out, 'man-1.json'), 'utf8'));
    expect(record.model).toBe(model);
    expect(record.inputs.map((i: { file: string }) => i.file)).toEqual(['male-head.png', 'male-outfit.png']);
    expect(record.inputs[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(record.sheetSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(record)).not.toContain('base64');
    const spent = JSON.parse(readFileSync(spend, 'utf8'));
    expect(spent.runs.length).toBe(1);
    expect(spent.runs[0].usd).toBeCloseTo(costOf(model, 2), 10);
  });

  test('refuses a run that would pass the cap, before calling out', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'sheet-'));
    const spend = join(dir, 'spend.json');
    writeFileSync(spend, JSON.stringify({ capUsd: 10, runs: [{ usd: 9.99 }] }));
    const called: string[] = [];
    const model = Object.keys(MODELS)[0]!;
    await expect(
      runSheet({ id: 'man', model, count: 3, inputs: dir, out: dir, spendFile: spend, fetch: async (u) => { called.push(String(u)); return new Response(''); }, seed: 1, wait: async () => {}, now: () => '' }),
    ).rejects.toThrow('cap');
    expect(called).toEqual([]);
  });
});
