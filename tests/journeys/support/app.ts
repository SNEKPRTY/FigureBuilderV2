// Serves the built app as the deploy does and opens it in Chromium, for the journeys.
import { existsSync, mkdirSync } from 'node:fs';
import { join, normalize } from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright';

const dist = join(import.meta.dir, '../../../dist');

export type Served = { url: string; stop: () => void };

export function serve(block: (path: string) => boolean = () => false): Served {
  if (!existsSync(join(dist, 'index.html'))) throw new Error('No built app in dist/: run pnpm build first.');
  const server = Bun.serve({
    port: 0,
    async fetch(req) {
      const path = normalize(decodeURIComponent(new URL(req.url).pathname)).replace(/^(\.\.[/\\])+/, '');
      if (block(path)) return new Response('Blocked by the test', { status: 503 });
      const file = Bun.file(join(dist, path === '/' ? 'index.html' : path));
      return (await file.exists()) ? new Response(file) : new Response('Not found', { status: 404 });
    },
  });
  return { url: server.url.href, stop: () => server.stop(true) };
}

// Headless Chromium has no GPU here: SwiftShader gives it a software WebGL2.
export const launch = (args: string[] = []) => chromium.launch({ args: ['--enable-unsafe-swiftshader', ...args] });

export const sizes = {
  phone: { width: 360, height: 640 },
  tablet: { width: 768, height: 1024 },
  computer: { width: 1440, height: 900 },
} as const;
export type SizeName = keyof typeof sizes;

export async function open(browser: Browser, url: string, size: SizeName = 'computer', deviceScaleFactor = 1) {
  const context: BrowserContext = await browser.newContext({ viewport: sizes[size], deviceScaleFactor });
  const page: Page = await context.newPage();
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(url);
  return { context, page, errors };
}

/** Waits until the plate has drawn its first picture, or says what state it is stuck in. */
export async function ready(page: Page, timeout = 60_000) {
  await page.waitForFunction(() => (window as any).__look?.state === 'ready' || (window as any).__look?.state === 'error', null, {
    timeout,
  });
  const state = await page.evaluate(() => (window as any).__look.state);
  if (state !== 'ready') throw new Error(`The plate did not draw: state ${state}`);
}

/** Saves a screenshot where the CI piece uploads it, or in the system temp folder locally. */
export async function shoot(page: Page, name: string) {
  const out = process.env.JOURNEY_OUT ?? join(process.env.TMPDIR ?? '/tmp', 'journeys');
  mkdirSync(out, { recursive: true });
  await page.screenshot({ path: join(out, `${name}.png`) });
}
