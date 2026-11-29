// Unit 9: the look test screen (AC15's drag and keys, AC17, AC18).
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import type { Browser, Page } from 'playwright';
import { COMBINATION } from '../../src/look/colours';
import { launch, open, ready, serve, shoot, sizes, type Served, type SizeName } from './support/app';

let served: Served;
let browser: Browser;

beforeAll(async () => {
  served = serve((path) => path.includes('blocked-by-test'));
  browser = await launch();
});

afterAll(async () => {
  await browser?.close();
  served?.stop();
});

const view = (p: Page) => p.evaluate(() => (window as any).__look.view());
const plate = (p: Page) => p.getByRole('application', { name: 'Body. Drag or use the arrow keys to turn.' });

/** WCAG contrast of two `rgb(...)` colours. */
function contrast(a: string, b: string) {
  const lum = (c: string) => {
    const [r, g, bl] = c.match(/\d+(\.\d+)?/g)!.slice(0, 3).map((v) => {
      const s = Number(v) / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}
const rgbOf = (hex: string) => `rgb(${parseInt(hex.slice(1, 3), 16)}, ${parseInt(hex.slice(3, 5), 16)}, ${parseInt(hex.slice(5, 7), 16)})`;

describe('the screen', () => {
  for (const size of Object.keys(sizes) as SizeName[])
    test(`every control shows and none overlap on a ${size}`, async () => {
      const { context, page } = await open(browser, served.url, size);
      try {
        await ready(page);
        await shoot(page, `screen-${size}`);
        const names = ['Front', 'Angle', 'Above', 'Stand', 'Arms', 'Crouch', 'Small', 'Medium', 'Big', 'Lines', 'Shadow', 'Smooth shading', 'Show speed'];
        const boxes = [];
        for (const name of names) {
          const control = page.getByRole(/^(Small|Medium|Big|Front|Angle|Above|Stand|Arms|Crouch)$/.test(name) ? 'radio' : 'checkbox', { name, exact: true });
          await expect(control.isVisible()).resolves.toBe(true);
          boxes.push({ name, box: (await control.locator('xpath=..').boundingBox())! });
        }
        boxes.push({ name: 'Light from', box: (await page.getByRole('slider', { name: 'Light from' }).boundingBox())! });
        boxes.push({ name: 'plate', box: (await plate(page).boundingBox())! });
        const overlaps: string[] = [];
        for (let a = 0; a < boxes.length; a++)
          for (let b = a + 1; b < boxes.length; b++) {
            const p = boxes[a]!.box, q = boxes[b]!.box;
            if (p.x < q.x + q.width - 0.5 && q.x < p.x + p.width - 0.5 && p.y < q.y + q.height - 0.5 && q.y < p.y + p.height - 0.5)
              overlaps.push(`${boxes[a]!.name} and ${boxes[b]!.name}`);
          }
        expect(overlaps).toEqual([]);
        // Nothing runs off the side.
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      } finally {
        await context.close();
      }
    }, 60_000);

  test('outside the plate every colour is one of combination 321, and text reads at 7 to 1', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const allowed = Object.values(COMBINATION).map(rgbOf);
      const seen = await page.evaluate(() => {
        const out: { what: string; colour: string; text: boolean; back: string }[] = [];
        const backOf = (el: Element | null): string => {
          for (let e = el; e; e = e.parentElement) {
            const b = getComputedStyle(e).backgroundColor;
            if (b !== 'rgba(0, 0, 0, 0)' && b !== 'transparent') return b;
          }
          return 'rgb(255, 255, 255)';
        };
        for (const el of [document.documentElement, ...document.querySelectorAll('body *')]) {
          if (el.closest('canvas')) continue;
          const s = getComputedStyle(el);
          if (s.display === 'none' || s.visibility === 'hidden') continue;
          const tag = el.tagName.toLowerCase();
          if ((el as HTMLElement).innerText?.trim() && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()))
            out.push({ what: `${tag} text`, colour: s.color, text: true, back: backOf(el) });
          if (s.backgroundColor !== 'rgba(0, 0, 0, 0)') out.push({ what: `${tag} fill`, colour: s.backgroundColor, text: false, back: '' });
          for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const)
            if (parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== 'none') out.push({ what: `${tag} edge`, colour: s[`border${side}Color`], text: false, back: '' });
        }
        return out;
      });
      const odd = seen.filter((s) => !allowed.includes(s.colour)).map((s) => `${s.what} ${s.colour}`);
      expect([...new Set(odd)]).toEqual([]);
      const faint = seen.filter((s) => s.text && contrast(s.colour, s.back) < 7).map((s) => `${s.what} ${s.colour} on ${s.back}`);
      expect([...new Set(faint)]).toEqual([]);
      // The swatch card names the combination and its four colours.
      for (const name of ['Combination 321', 'Sulpher Yellow', 'Deep Slate Olive', 'Salvia Blue', 'Light Brown Drab'])
        await expect(page.getByText(name, { exact: true }).isVisible()).resolves.toBe(true);
    } finally {
      await context.close();
    }
  }, 60_000);

  test('edges, the knob, the tick and the focus ring stand out at 3 to 1', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const ground = rgbOf(COMBINATION.ground);
      const edge = await page.getByRole('checkbox', { name: 'Lines' }).evaluate((e) => getComputedStyle(e).borderTopColor);
      expect(contrast(edge, ground)).toBeGreaterThanOrEqual(3);
      const tick = await page.getByRole('checkbox', { name: 'Lines' }).evaluate((e) => getComputedStyle(e, '::after').borderBottomColor);
      expect(contrast(tick, rgbOf(COMBINATION.accent))).toBeGreaterThanOrEqual(3);
      const knob = await page.getByRole('slider', { name: 'Light from' }).evaluate((e) => getComputedStyle(e).getPropertyValue('--knob-edge').trim());
      expect(contrast(rgbOf(knob), ground)).toBeGreaterThanOrEqual(3);
      await page.keyboard.press('Tab');
      const ring = await page.evaluate(() => getComputedStyle(document.activeElement!).outlineColor);
      expect(contrast(ring, ground)).toBeGreaterThanOrEqual(3);
    } finally {
      await context.close();
    }
  }, 60_000);

  test('the keyboard reaches everything, and the ring shows for keys only', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const reached = new Set<string>();
      for (let i = 0; i < 30; i++) {
        await page.keyboard.press('Tab');
        const info = await page.evaluate(() => {
          const a = document.activeElement as HTMLElement;
          // A radio or a tick shows its ring on the word beside it.
          const shown = a.matches('input[type=radio], input[type=checkbox]') ? a.nextElementSibling! : a;
          const label = (a as HTMLInputElement).labels?.[0] ?? a.closest('label');
          return { name: a.getAttribute('aria-label') ?? label?.innerText.trim() ?? a.tagName, ring: getComputedStyle(shown).outlineStyle };
        });
        if (info.name === 'BODY') continue; // past the last control, before the first again
        reached.add(info.name);
        expect(info.ring, `focus ring on ${info.name}`).not.toBe('none');
      }
      for (const name of ['Body. Drag or use the arrow keys to turn.', 'Front', 'Stand', 'Light from', 'Big', 'Lines', 'Shadow', 'Smooth shading', 'Show speed'])
        expect([...reached]).toContain(name);
      // A click gives focus without the ring.
      await page.getByRole('checkbox', { name: 'Smooth shading' }).click();
      expect(await page.evaluate(() => getComputedStyle(document.activeElement!.nextElementSibling!).outlineStyle)).toBe('none');
      // Space ticks a box, arrows move through a group.
      await page.getByRole('checkbox', { name: 'Smooth shading' }).press('Space');
      expect((await view(page)).tidy).toBe(true);
      await page.getByRole('radio', { name: 'Front' }).press('ArrowRight');
      expect((await view(page)).shot).toBe('angle');
    } finally {
      await context.close();
    }
  }, 60_000);

  // Design round 1, F1 (AC17, the sketch): each group's buttons share one row at 360 and 1440, in any system font.
  // The text is set 10 percent wider than CI's font, so the check does not rest on the font CI happens to have.
  for (const size of ['phone', 'computer'] as const)
    test(`each group's buttons share one row on a ${size}, with wider text`, async () => {
      const { context, page } = await open(browser, served.url, size);
      try {
        await ready(page);
        await page.addStyleTag({ content: '.look { letter-spacing: 0.1em }' });
        const rows = await page.evaluate(() =>
          [...document.querySelectorAll('.choice')].map((f) => ({
            group: f.querySelector('legend')!.textContent,
            tops: [...f.querySelectorAll('.buttons span')].map((s) => Math.round(s.getBoundingClientRect().top)),
            clipped: [...f.querySelectorAll('.buttons span')].some((s) => s.scrollWidth > s.clientWidth + 1),
          })),
        );
        for (const r of rows) {
          expect(new Set(r.tops).size, `${r.group}: rows of buttons`).toBe(1);
          expect(r.clipped, `${r.group}: a word cut off`).toBe(false);
        }
      } finally {
        await context.close();
      }
    }, 60_000);

  // Design round 1, F2: on a phone the Show speed tick is below the plate; ticking it brings the readout into view.
  test('ticking Show speed on a phone shows the readout', async () => {
    const { context, page } = await open(browser, served.url, 'phone');
    try {
      await ready(page);
      await page.getByRole('checkbox', { name: 'Show speed' }).click();
      const readout = page.getByText('Opened in');
      await readout.waitFor();
      const box = (await readout.boundingBox())!;
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.y + box.height).toBeLessThanOrEqual(sizes.phone.height);
      // Recheck R1: the readout covers no part of the picture.
      const canvas = (await page.locator('.plate canvas').boundingBox())!;
      const crosses = box.x < canvas.x + canvas.width && canvas.x < box.x + box.width && box.y < canvas.y + canvas.height && canvas.y < box.y + box.height;
      expect(crosses, 'the readout crosses the picture').toBe(false);
    } finally {
      await context.close();
    }
  }, 60_000);

  // Design round 1, F5: the tablet's plate is tall enough for the picture at 2 times.
  test('the tablet draws the picture at 2 times', async () => {
    const { context, page } = await open(browser, served.url, 'tablet');
    try {
      await ready(page);
      const canvas = (await page.locator('.plate canvas').boundingBox())!;
      expect(Math.round(canvas.height)).toBe(528);
    } finally {
      await context.close();
    }
  }, 60_000);

  // AC15: dragging turns the body, and so do the arrow keys when the plate has focus; size changes its height.
  test('drag and arrow keys turn the body; size changes it', async () => {
    const { context, page } = await open(browser, served.url, 'computer');
    try {
      await ready(page);
      const before = await page.evaluate(() => (window as any).__look.pixels().data.join(','));
      const box = (await plate(page).boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      for (let i = 1; i <= 10; i++) await page.mouse.move(box.x + box.width / 2 + i * 15, box.y + box.height / 2);
      await page.mouse.up();
      // The orbit eases to a stop after the drag; wait until the turn holds still for 5 frames.
      await page.evaluate(
        () =>
          new Promise<void>((done) => {
            let last = NaN, still = 0;
            const tick = () => {
              const t = (window as any).__look.view().turn;
              still = t === last ? still + 1 : 0;
              last = t;
              if (still >= 5) done();
              else requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
          }),
      );
      const dragged = await view(page);
      expect(Math.abs(dragged.turn)).toBeGreaterThan(10);
      expect(await page.evaluate(() => (window as any).__look.pixels().data.join(','))).not.toBe(before);
      await plate(page).focus();
      await page.keyboard.press('ArrowLeft');
      expect((await view(page)).turn).toBeCloseTo(dragged.turn + 15, 0);
      await page.keyboard.press('ArrowUp');
      expect((await view(page)).lift).toBeCloseTo(dragged.lift + 10, 0);
      await page.getByRole('radio', { name: 'Small' }).check();
      expect((await view(page)).pixels).toBe(110);
    } finally {
      await context.close();
    }
  }, 60_000);
});

describe('the plate tells what is happening', () => {
  // AC18: loading, then the two failures, each with Try again.
  test('it says Loading while the body comes', async () => {
    const { context, page } = await open(browser, 'about:blank', 'phone');
    try {
      await page.route('**/look/body.splats', async (route) => {
        await new Promise((r) => setTimeout(r, 1500));
        await route.continue();
      });
      await page.goto(served.url);
      await expect(page.getByText('Loading', { exact: true }).isVisible()).resolves.toBe(true);
      await ready(page);
    } finally {
      await context.close();
    }
  }, 60_000);

  test('if the body does not load, it says so and Try again loads it', async () => {
    const { context, page } = await open(browser, 'about:blank', 'phone');
    try {
      let block = true;
      await page.route('**/look/body.splats', (route) => (block ? route.fulfill({ status: 503, body: 'down' }) : route.continue()));
      await page.goto(served.url);
      await page.waitForFunction(() => (window as any).__look?.state === 'error');
      await expect(page.getByText("The body didn't load.", { exact: false }).isVisible()).resolves.toBe(true);
      block = false;
      await page.getByRole('button', { name: 'Try again' }).click();
      await ready(page);
    } finally {
      await context.close();
    }
  }, 60_000);

  test('without WebGL2 it says what to do', async () => {
    const b = await launch(['--disable-webgl2']);
    try {
      const { page } = await open(b, served.url, 'phone');
      await page.waitForFunction(() => (window as any).__look?.state === 'error');
      await expect(page.getByText("This browser can't draw the body.", { exact: false }).isVisible()).resolves.toBe(true);
      await expect(page.getByRole('button', { name: 'Try again' }).isVisible()).resolves.toBe(true);
    } finally {
      await b.close();
    }
  }, 60_000);
});
