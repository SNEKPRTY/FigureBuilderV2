import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { existsSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';

// The built app, served as the deploy serves it, so a journey sees what a person would.
const dist = join(import.meta.dir, '../../dist');
let server: ReturnType<typeof Bun.serve>;
let browser: Browser;
let page: Page;

beforeAll(async () => {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('No built app in dist/: run pnpm build first.');
  server = Bun.serve({
    port: 0,
    fetch(req) {
      const path = normalize(new URL(req.url).pathname).replace(/^(\.\.[/\\])+/, '');
      const file = Bun.file(join(dist, path === '/' ? 'index.html' : path));
      return file.exists().then((ok) => (ok ? new Response(file) : new Response('Not found', { status: 404 })));
    },
  });
  // Headless Chromium has no GPU here: SwiftShader gives it a software WebGL2.
  browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  page = await browser.newPage();
  await page.goto(server.url.href);
});

afterAll(async () => {
  await browser?.close();
  server?.stop(true);
});

describe('the browser', () => {
  test('opens the built start page', async () => {
    await expect(page.getByRole('heading', { level: 1 }).textContent()).resolves.toBe('FigureBuilder');
  });

  test('gives WebGL2', async () => {
    const gl = await page.evaluate(() => {
      const ctx = document.createElement('canvas').getContext('webgl2');
      return ctx && { version: ctx.getParameter(ctx.VERSION) as string, drawBuffers: ctx.getParameter(ctx.MAX_DRAW_BUFFERS) as number };
    });
    expect(gl?.version).toStartWith('WebGL 2.0');
    expect(gl?.drawBuffers).toBeGreaterThanOrEqual(4);
  });
});
