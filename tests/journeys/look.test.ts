import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { launch, open, ready, serve, shoot, type Served } from './support/app';

let served: Served;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  served = serve();
  browser = await launch();
  ({ page } = await open(browser, served.url));
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

/** The plate's art pixels, read back from the renderer through the test hook. */
const pixels = (p: Page) =>
  p.evaluate(async () => {
    const look = (window as any).__look;
    if (!look) return { width: 0, height: 0, data: [] as number[] };
    return look.pixels();
  });

describe('the look test', () => {
  test('the plate shows the body', async () => {
    await ready(page).catch(() => {});
    await shoot(page, 'look-first');
    const { data } = await pixels(page);
    let solid = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] === 255) solid++;
    expect(solid, 'solid pixels on the plate').toBeGreaterThan(1000);
  }, 90_000);
});
