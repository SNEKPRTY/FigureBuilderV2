// Candidate reference sheets for one look test 2 character, made by a fal.ai model from the
// owner's head and outfit pictures. Usage: bun run sheet <man|woman> [--model <endpoint>] [--count 3] [--out <dir>]
// The owner's pictures are read from LOOK_TEST_2_INPUTS and never copied into the repo; each saved
// sheet gets a JSON record beside it with the model, prompt, seed, hashes and price.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

type Body = Record<string, unknown>;

export interface SheetModel {
  price: number; // US dollars for one picture
  priceSource: string;
  priceRead: string;
  takesSeed: boolean;
  input: (prompt: string, imageUrls: string[]) => Body;
}

const PRICE_SOURCE = 'https://api.fal.ai/v1/models/pricing?endpoint_id=';
const READ = '2026-11-28';

// Each takes several reference pictures and is priced per picture. Kling names its pictures in
// the prompt; the others take them in order.
export const MODELS: Record<string, SheetModel> = {
  'fal-ai/nano-banana-pro/edit': {
    price: 0.15, priceSource: `${PRICE_SOURCE}fal-ai/nano-banana-pro/edit`, priceRead: READ, takesSeed: true,
    input: (prompt, image_urls) => ({ prompt, image_urls, aspect_ratio: '16:9', resolution: '2K', output_format: 'png' }),
  },
  'fal-ai/nano-banana-2/edit': {
    price: 0.08, priceSource: `${PRICE_SOURCE}fal-ai/nano-banana-2/edit`, priceRead: READ, takesSeed: true,
    input: (prompt, image_urls) => ({ prompt, image_urls, aspect_ratio: '16:9', resolution: '2K', output_format: 'png' }),
  },
  'blackforestlabs/flux-3/edit-image': {
    price: 0.048, priceSource: `${PRICE_SOURCE}blackforestlabs/flux-3/edit-image`, priceRead: READ, takesSeed: false,
    input: (prompt, image_urls) => ({ prompt, image_urls, aspect_ratio: '16:9', resolution: '2k', output_format: 'png' }),
  },
  'fal-ai/kling-image/o1': {
    price: 0.028, priceSource: `${PRICE_SOURCE}fal-ai/kling-image/o1`, priceRead: READ, takesSeed: false,
    input: (prompt, image_urls) => ({
      prompt: `Picture 1 is @Image1 and picture 2 is @Image2. ${prompt}`, image_urls, aspect_ratio: '16:9', resolution: '2K', output_format: 'png',
    }),
  },
};

const CHARACTERS: Record<string, { files: [string, string]; words: string }> = {
  man: {
    files: ['male-head.png', 'male-outfit.png'],
    words:
      'The character is an adult man with dark brown wavy hair to the jaw, thick dark eyebrows and hazel eyes. ' +
      'He wears a navy quilted puffer vest, open, over a light grey button-down oxford shirt with long sleeves, charcoal slim trousers with turned-up hems, ' +
      'dark brown penny loafers, and a steel wristwatch on his left wrist.',
  },
  woman: {
    files: ['female-head.png', 'female-outfit.jpg'],
    words:
      'The character is an adult woman with short dark brown curly hair and brown eyes. ' +
      'She wears a short dark brown velvet double-breasted jacket dress with full puffed sleeves and rose-gold buttons, a large pink pointed collar ' +
      'with a thin pink tie and a rose-gold brooch at the throat, black leather gloves, brown ribbed over-the-knee socks, and black patent high heels.',
  },
};

function character(id: string) {
  const found = CHARACTERS[id];
  if (!found) throw new Error(`No character called "${id}". Known: ${Object.keys(CHARACTERS).join(', ')}`);
  return found;
}

function model(id: string): SheetModel {
  const found = MODELS[id];
  if (!found) throw new Error(`No sheet model called "${id}". Known: ${Object.keys(MODELS).join(', ')}`);
  return found;
}

export function characterPrompt(id: string): string {
  const template = readFileSync(join(import.meta.dir, 'sheet.prompt.md'), 'utf8').trim();
  return template.replace('{character}', character(id).words);
}

export function inputFiles(id: string, folder: string): string[] {
  return character(id).files.map((f) => join(folder, f));
}

export function buildRequest(modelId: string, prompt: string, imageUrls: string[], seed: number): Body {
  const m = model(modelId);
  const body = m.input(prompt, imageUrls);
  return m.takesSeed ? { ...body, seed } : body;
}

export function costOf(modelId: string, pictures: number): number {
  return model(modelId).price * pictures;
}

export interface Spend { capUsd: number; runs: { usd: number }[] }

export function spendTotal(spend: Spend): number {
  return spend.runs.reduce((sum, run) => sum + run.usd, 0);
}

const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex');
const mime = (file: string) => (file.endsWith('.png') ? 'image/png' : 'image/jpeg');

export interface SheetRun {
  id: string;
  model: string;
  count: number;
  inputs: string;
  out: string;
  spendFile: string;
  fetch: (url: string | URL | Request, init?: RequestInit) => Promise<Response>;
  seed: number;
  wait: () => Promise<void>;
  now: () => string;
  key?: string;
}

async function json(res: Response, what: string): Promise<Body> {
  if (!res.ok) throw new Error(`${what} failed: ${res.status} ${await res.text()}`);
  return (await res.json()) as Body;
}

// One queued request per picture, so each candidate has its own seed and its own record.
export async function runSheet(run: SheetRun): Promise<{ files: string[]; usd: number }> {
  const m = model(run.model);
  const spend = JSON.parse(readFileSync(run.spendFile, 'utf8')) as Spend & { runs: Body[] };
  const usd = costOf(run.model, run.count);
  if (spendTotal(spend) + usd > spend.capUsd) {
    throw new Error(`This run costs $${usd.toFixed(3)} and would pass the $${spend.capUsd} cap ($${spendTotal(spend).toFixed(3)} spent).`);
  }
  const prompt = characterPrompt(run.id);
  const paths = inputFiles(run.id, run.inputs);
  const bytes = paths.map((p) => readFileSync(p));
  const imageUrls = bytes.map((b, i) => `data:${mime(paths[i]!)};base64,${b.toString('base64')}`);
  const headers = { Authorization: `Key ${run.key ?? ''}`, 'Content-Type': 'application/json' };
  mkdirSync(run.out, { recursive: true });

  const files: string[] = [];
  for (let n = 1; n <= run.count; n++) {
    const seed = run.seed + n - 1;
    const body = buildRequest(run.model, prompt, imageUrls, seed);
    const queued = await json(await run.fetch(`https://queue.fal.run/${run.model}`, { method: 'POST', headers, body: JSON.stringify(body) }), 'Queueing');
    for (;;) {
      const status = await json(await run.fetch(String(queued.status_url), { headers }), 'Status');
      if (status.status === 'COMPLETED') break;
      await run.wait();
    }
    const result = await json(await run.fetch(String(queued.response_url), { headers }), 'Result');
    const image = (result.images as { url: string }[] | undefined)?.[0];
    if (!image) throw new Error(`No picture came back: ${JSON.stringify(result).slice(0, 300)}`);
    const picture = new Uint8Array(await (await run.fetch(image.url)).arrayBuffer());
    const file = join(run.out, `${run.id}-${n}.png`);
    writeFileSync(file, picture);
    const { image_urls: _sent, ...request } = body;
    writeFileSync(join(run.out, `${run.id}-${n}.json`), JSON.stringify({
      character: run.id,
      model: run.model,
      prompt,
      request,
      seed: m.takesSeed ? seed : null,
      returnedSeed: result.seed ?? null,
      inputs: paths.map((p, i) => ({ file: basename(p), sha256: sha256(bytes[i]!) })),
      sheetSha256: sha256(picture),
      priceUsd: m.price,
      priceSource: m.priceSource,
      priceRead: m.priceRead,
      madeAt: run.now(),
    }, null, 2) + '\n');
    files.push(file);
  }

  spend.runs.push({ at: run.now(), character: run.id, model: run.model, pictures: run.count, price: m.price, priceSource: m.priceSource, usd });
  writeFileSync(run.spendFile, JSON.stringify(spend, null, 2) + '\n');
  return { files, usd };
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  const flag = (name: string, fallback: string) => {
    const at = args.indexOf(`--${name}`);
    return at >= 0 && args[at + 1] ? args[at + 1]! : fallback;
  };
  const id = args[0];
  const inputs = process.env.LOOK_TEST_2_INPUTS;
  if (!id || id.startsWith('--')) throw new Error('Name a character: bun run sheet <man|woman>');
  if (!inputs) throw new Error('Set LOOK_TEST_2_INPUTS to the folder with the owner\'s pictures.');
  if (!process.env.FAL_KEY) throw new Error('Set FAL_KEY.');
  const result = await runSheet({
    id,
    model: flag('model', 'blackforestlabs/flux-3/edit-image'),
    count: Number(flag('count', '3')),
    inputs,
    out: flag('out', join('docs/reference/look-test-2/candidates', id)),
    spendFile: 'docs/reference/look-test-2/spend.json',
    fetch,
    seed: Number(flag('seed', String(Date.now() % 1_000_000))),
    wait: () => Bun.sleep(3000),
    now: () => new Date().toISOString(),
    key: process.env.FAL_KEY,
  });
  console.log(`Saved ${result.files.join(', ')}`);
  console.log(`This run cost $${result.usd.toFixed(3)}.`);
}
