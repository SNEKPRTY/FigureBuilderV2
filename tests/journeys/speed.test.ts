// Unit 9: budgets and speed (AC20, AC21). On the cloud's software renderer the times are evidence, not a pass.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Browser } from 'playwright';
import { launch, open, ready, serve, type Served } from './support/app';

let served: Served;
let browser: Browser;

beforeAll(async () => {
  served = serve();
  browser = await launch();
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

describe('budgets and speed', () => {
  test('the budgets hold on a computer, and a phone gets the smaller shadow map', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const c = await page.evaluate(() => (window as any).__look.counters());
      expect(c.splats).toBeLessThanOrEqual(68_000);
      // Read from the WebGL calls: what the GPU was given, so the check fails if the engine makes something else.
      expect(c.shadowMap).toBe(1024);
      expect(c.colourAttachments).toBeLessThanOrEqual(3);
      expect(c.floatTargets).toBe(0);
      expect(c.sceneTarget[0]).toBeGreaterThan(0);
      expect(c.sceneTarget[0]).toBeLessThanOrEqual(704);
      expect(c.sceneTarget[1]).toBeLessThanOrEqual(528);
    } finally {
      await context.close();
    }
    const phone = await open(browser, served.url, 'phone');
    try {
      await ready(phone.page);
      // The phone's plate is under 400 wide, so the next frame drops to the smaller map and frees the larger.
      await phone.page.waitForFunction(() => (window as any).__look.counters().shadowMap === 512, null, { timeout: 10_000 });
      expect((await phone.page.evaluate(() => (window as any).__look.counters())).shadowMap).toBe(512);
    } finally {
      await phone.context.close();
    }
  }, 60_000);

  test('first picture, answer to a key, and frame time are measured and written down', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const plate = page.getByRole('application');
      await plate.focus();
      const answers: number[] = [];
      for (let i = 0; i < 5; i++) {
        await page.keyboard.press('ArrowLeft');
        answers.push(await page.evaluate(() => new Promise<number>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done((window as any).__look.lastResponse()))))));
      }
      const box = (await plate.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      for (let i = 1; i <= 30; i++) await page.mouse.move(box.x + box.width / 2 + i * 6, box.y + box.height / 2);
      await page.mouse.up();
      const speed = await page.evaluate(() => (window as any).__look.speed());
      answers.sort((a, b) => a - b);
      const out = { firstPictureMs: speed.load, keyAnswerMs: answers[2], medianFrameMs: speed.medianFrame, renderer: 'SwiftShader (software), evidence only' };
      const dir = process.env.JOURNEY_OUT ?? join(process.env.TMPDIR ?? '/tmp', 'journeys');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'speed.json'), JSON.stringify(out, null, 2));
      console.log('speed', JSON.stringify(out));
      expect(out.firstPictureMs).toBeGreaterThan(0);
      expect(out.keyAnswerMs).toBeGreaterThan(0);
      expect(out.medianFrameMs).toBeGreaterThan(0);
    } finally {
      await context.close();
    }
  }, 60_000);
});
