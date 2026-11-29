// The painted face (look test 2, unit 5), on the test-only character face-test: its painting baked onto its
// face, seen close up with ?zoom=head. F2: the eyes are wide enough and show every colour they are painted in,
// and turn with the head; F3: every pixel is still a ramp step. The fixture is built here and served to the page
// as if the build had written it (spec 5.3 step 5), so it never ships in the app.
import { afterAll, beforeAll, describe, expect, test } from 'bun:test';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import { buildCharacter } from '../../src/convert/body';
import { headHeight } from '../../src/convert/face';
import { readCharacter, readPainting } from '../../src/convert/characters';
import { transformPoint, type V3 } from '../../src/lib/maths';
import { numberedMaterials } from '../../src/model/character';
import { POSES } from '../../src/model/poses';
import { skinMatrices } from '../../src/model/skeleton';
import { encodeSplats } from '../../src/model/splats';
import { launch, open, ready, serve, shoot, type Served } from './support/app';

const FIXTURES = join(import.meta.dir, '../fixtures/characters');
const character = readCharacter('face-test', FIXTURES);
const body = buildCharacter(character, undefined, readPainting(character, FIXTURES));
const materials = numberedMaterials(character);
const files: Record<string, { body: Buffer; contentType: string }> = {
  'face-test.splats': { body: Buffer.from(encodeSplats(body.splats)), contentType: 'application/octet-stream' },
  'face-test.skeleton.json': { body: Buffer.from(JSON.stringify(body.skeleton)), contentType: 'application/json' },
  'face-test.materials.json': { body: Buffer.from(JSON.stringify(materials)), contentType: 'application/json' },
};

const rampOf = (id: string) => new Set(materials[character.materials.findIndex((m) => m.id === id)]!.ramp.map((h) => parseInt(h, 16)));
const EYE = { white: rampOf('eye-white'), iris: rampOf('iris'), pupil: rampOf('pupil'), lid: rampOf('lid') };
const own = new Set(materials.flatMap((m) => m.ramp.map((h) => parseInt(h, 16))));

// The eye line on the head, rest pose: the painting's middle row, laid on as src/convert/face.ts lays it.
const head = headHeight(body.source);
const eyeLine: V3 = [0, head.neck + character.face!.eyeHeight * head.size, 0.1];
const headBone = body.skeleton.bones.findIndex((b) => b.name === 'head');

let served: Served;
let browser: Browser;
let page: Page;
let errors: string[];

beforeAll(async () => {
  served = serve();
  browser = await launch();
  ({ page, errors } = await open(browser, 'about:blank'));
  await page.route('**/look/face-test.*', (route) => {
    const file = files[new URL(route.request().url()).pathname.split('/').pop()!];
    return file ? route.fulfill({ status: 200, body: file.body, contentType: file.contentType }) : route.fulfill({ status: 404 });
  });
  await page.goto(`${served.url}?body=face-test&zoom=head`);
  await ready(page);
  await shoot(page, 'face-test-close');
}, 120_000);

afterAll(async () => {
  await page?.context().close();
  await browser?.close();
  served?.stop();
});

type Drawn = { width: number; height: number; data: number[]; vp: number[]; camera: number[] };

/** Draws a view standing and returns its pixels, its view-projection and where the camera stands. */
const draw = async (view: object): Promise<Drawn> =>
  page.evaluate((view) => {
    const look = (window as any).__look;
    look.show(view, 'stand');
    const p = look.pixels();
    const c = look.camera();
    return { width: p.width, height: p.height, data: Array.from(p.data as Uint8ClampedArray), vp: c.viewProjection as number[], camera: c.framing.position as number[] };
  }, view);

/** Where a rest-pose point on the head lands on the plate, standing: column and row. */
const onPlate = (r: Drawn, p: V3): [number, number] => {
  const [x, y, z] = transformPoint(skinMatrices(body.skeleton, POSES.stand)[headBone]!, p);
  const vp = r.vp;
  const w = vp[3]! * x + vp[7]! * y + vp[11]! * z + vp[15]!;
  return [(((vp[0]! * x + vp[4]! * y + vp[8]! * z + vp[12]!) / w + 1) / 2) * r.width, ((1 - (vp[1]! * x + vp[5]! * y + vp[9]! * z + vp[13]!) / w) / 2) * r.height];
};

const colourAt = (r: Drawn, x: number, y: number) => {
  const i = (y * r.width + x) * 4;
  return r.data[i + 3] === 255 ? (r.data[i]! << 16) | (r.data[i + 1]! << 8) | r.data[i + 2]! : -1;
};

/** An eye on the plate: its first and last column, its width in columns that show it, and its colours. */
type Eye = { left: number; right: number; width: number; shows: Record<keyof typeof EYE, number> };

/**
 * The two eyes in a fixed band, 8 rows either side of the eye line: the columns that hold eye colours, split
 * at the widest gap into the eye on the left of the plate and the eye on the right, each with the colours it shows.
 */
function findEyes(r: Drawn): [Eye, Eye] {
  const row = Math.round(onPlate(r, eyeLine)[1]);
  const hits: [number, keyof typeof EYE][] = [];
  for (let y = row - 8; y <= row + 8; y++)
    for (let x = 0; x < r.width; x++) {
      const c = colourAt(r, x, y);
      for (const k of Object.keys(EYE) as (keyof typeof EYE)[]) if (EYE[k].has(c)) hits.push([x, k]);
    }
  // A column counts when it holds two eye pixels or more, so one stray pixel at a turned eye's corner does not.
  const count = new Map<number, number>();
  for (const [x] of hits) count.set(x, (count.get(x) ?? 0) + 1);
  const columns = [...count].filter(([, n]) => n >= 2).map(([x]) => x).sort((a, b) => a - b);
  if (columns.length < 2) throw new Error('No eyes are drawn: no eye colours in the band round the eye line.');
  let split = 0;
  for (let i = 1; i < columns.length; i++) if (columns[i]! - columns[i - 1]! > columns[split + 1]! - columns[split]!) split = i - 1;
  const eye = (lo: number, hi: number): Eye => {
    const shows = { white: 0, iris: 0, pupil: 0, lid: 0 };
    for (const [x, k] of hits) if (x >= lo && x <= hi) shows[k]++;
    return { left: lo, right: hi, width: columns.filter((x) => x >= lo && x <= hi).length, shows };
  };
  return [eye(columns[0]!, columns[split]!), eye(columns[split + 1]!, columns.at(-1)!)];
}

describe('the painted face, close up', () => {
  test('?zoom=head draws the head 80 to 120 art pixels tall', async () => {
    const r = await draw({ shot: 'front', turn: 0 });
    let top = r.height;
    for (let y = 0; y < r.height && top === r.height; y++) for (let x = 0; x < r.width; x++) if (colourAt(r, x, y) >= 0) top = y;
    // The neck joint, where the head is measured to (B2), projected in the standing pose.
    const neck = body.skeleton.bones.find((b) => b.name === 'neck01')!;
    const p = transformPoint(skinMatrices(body.skeleton, POSES.stand)[body.skeleton.bones.indexOf(neck)]!, neck.head);
    const vp = r.vp;
    const w = vp[3]! * p[0] + vp[7]! * p[1] + vp[11]! * p[2] + vp[15]!;
    const neckRow = ((1 - (vp[1]! * p[0] + vp[5]! * p[1] + vp[9]! * p[2] + vp[13]!) / w) / 2) * r.height;
    console.log(`head ${(neckRow - top).toFixed(1)} art pixels tall`);
    expect(neckRow - top).toBeGreaterThanOrEqual(80);
    expect(neckRow - top).toBeLessThanOrEqual(120);
    expect(errors).toEqual([]);
  }, 60_000);

  test('F2: from the front, each eye is at least 10 art pixels wide and shows its white, iris, pupil and lid line', async () => {
    const r = await draw({ shot: 'front', turn: 0 });
    const centre = onPlate(r, eyeLine)[0];
    for (const [i, e] of findEyes(r).entries()) {
      console.log(`front, eye ${i + 1}: columns ${e.left} to ${e.right}`, e.shows);
      expect(e.width, `eye ${i + 1}`).toBeGreaterThanOrEqual(10);
      for (const [k, n] of Object.entries(e.shows)) expect(n, `eye ${i + 1} ${k}`).toBeGreaterThan(0);
    }
    // One eye each side of the face's middle, so the two found are the two painted.
    const [a, b] = findEyes(r);
    expect(a.right).toBeLessThan(centre);
    expect(b.left).toBeGreaterThan(centre);
  }, 60_000);

  test('F2: turned 35 degrees either way, the far eye is narrower than the near eye', async () => {
    for (const turn of [35, -35]) {
      const r = await draw({ shot: 'front', turn });
      // Which painted eye is nearer the camera, and which side of the plate it lands on.
      const [onLeft, onRight] = findEyes(r);
      const sides = ([-1, 1] as const).map((side) => {
        const p: V3 = [(side * character.face!.eyeGap * head.size) / 2, eyeLine[1], eyeLine[2]];
        const at = transformPoint(skinMatrices(body.skeleton, POSES.stand)[headBone]!, p);
        return { x: onPlate(r, p)[0], away: Math.hypot(...at.map((v, i) => v - r.camera[i]!)) };
      });
      const nearOnLeft = sides[0]!.away < sides[1]!.away === sides[0]!.x < sides[1]!.x;
      const [near, far] = nearOnLeft ? [onLeft, onRight] : [onRight, onLeft];
      console.log(`turned ${turn}: near eye ${near.width} wide, far eye ${far.width} wide`);
      expect(far.width, `turned ${turn}`).toBeGreaterThan(0);
      expect(far.width, `turned ${turn}`).toBeLessThan(near.width);
    }
  }, 60_000);

  for (const style of ['five', 'anime'])
    test(`F3: every pixel close up is a ramp step of the character's own, in the style ${style}`, async () => {
      for (const turn of [0, 35, -35]) {
        const r = await draw({ shot: 'front', turn, style, lines: true });
        const stray = new Map<number, number>();
        let solid = 0;
        for (let i = 0; i < r.data.length; i += 4) {
          if (r.data[i + 3] !== 255) continue;
          solid++;
          const c = (r.data[i]! << 16) | (r.data[i + 1]! << 8) | r.data[i + 2]!;
          if (!own.has(c)) stray.set(c, (stray.get(c) ?? 0) + 1);
        }
        expect([...stray].map(([c, n]) => `${c.toString(16).padStart(6, '0')} x${n}`), `turned ${turn}`).toEqual([]);
        expect(solid, `turned ${turn}`).toBeGreaterThan(5000);
      }
    }, 120_000);
});
