import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, normalize, relative } from 'node:path';

// The layer order, lowest first. A file may import only from its own layer or one below it.
export const layers = ['lib', 'model', 'convert', 'render', 'look'] as const;
// Files directly in src/ (main.tsx, App.tsx) sit above every layer.
const top = layers.length;

const src = 'src';
const sourceFile = /\.(ts|tsx)$/;

export function layerOf(file: string): number {
  const rel = relative(src, file).split('\\').join('/');
  if (!rel.includes('/')) return top;
  const i = layers.indexOf(rel.split('/')[0] as (typeof layers)[number]);
  if (i < 0) throw new Error(`${file} is in no layer: add its folder to the layer list.`);
  return i;
}

/** Relative imports of one file, resolved to source paths. */
export function importsOf(file: string, text = readFileSync(file, 'utf8')): string[] {
  const out: string[] = [];
  for (const m of text.matchAll(/(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|import\(\s*['"](\.[^'"]+)['"]\s*\)/g)) {
    const spec = m[1] ?? m[2]!;
    const base = normalize(join(dirname(file), spec));
    out.push(sourceFile.test(base) ? base : base.replace(/\.js$/, '') + '.ts');
  }
  return out;
}

export function upward(edges: [string, string][]): string[] {
  return edges.filter(([from, to]) => layerOf(to) > layerOf(from)).map(([from, to]) => `${from} -> ${to}`);
}

export function cycles(edges: [string, string][]): string[][] {
  const next = new Map<string, string[]>();
  for (const [a, b] of edges) next.set(a, [...(next.get(a) ?? []), b]);
  const found: string[][] = [];
  const state = new Map<string, 'open' | 'done'>();
  const walk = (n: string, path: string[]) => {
    state.set(n, 'open');
    for (const m of next.get(n) ?? []) {
      if (state.get(m) === 'open') found.push([...path.slice(path.indexOf(m)), m]);
      else if (!state.has(m)) walk(m, [...path, m]);
    }
    state.set(n, 'done');
  };
  for (const n of next.keys()) if (!state.has(n)) walk(n, [n]);
  return found;
}

function allEdges(): [string, string][] {
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' })
    .filter((f) => sourceFile.test(f))
    .map((f) => join(src, f));
  const known = new Set(files);
  return files.flatMap((f) =>
    importsOf(f).map((to): [string, string] => [f, known.has(to) ? to : known.has(to.replace(/\.ts$/, '.tsx')) ? to.replace(/\.ts$/, '.tsx') : to]),
  );
}

describe('architecture', () => {
  const edges = allEdges();
  test('imports only go down the layers', () => expect(upward(edges)).toEqual([]));
  test('no import cycles', () => expect(cycles(edges)).toEqual([]));
  test('render never imports convert or look', () =>
    expect(edges.filter(([a, b]) => a.startsWith('src/render') && /src\/(convert|look)\//.test(b))).toEqual([]));
  test('the app never imports convert', () =>
    expect(edges.filter(([a, b]) => !a.startsWith('src/convert') && b.startsWith('src/convert'))).toEqual([]));

  // The rule itself can fail: an upward import and a cycle are both caught.
  test('an upward import is caught', () => expect(upward([['src/lib/a.ts', 'src/render/b.ts']])).toHaveLength(1));
  test('a cycle is caught', () =>
    expect(cycles([['src/lib/a.ts', 'src/lib/b.ts'], ['src/lib/b.ts', 'src/lib/a.ts']])).toHaveLength(1));
  test('an import is read from source text', () =>
    expect(importsOf('src/render/x.ts', "import { a } from '../lib/maths';")).toEqual(['src/lib/maths.ts']));
});
