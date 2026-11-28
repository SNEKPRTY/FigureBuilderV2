// Loads the body the build wrote (public/look/), the way the app ships it.
import type { SkeletonData } from '../model/skeleton';
import { decodeSplats } from '../model/splats';

export async function loadBody(base = '/look/') {
  const [s, k] = await Promise.all([fetch(base + 'body.splats'), fetch(base + 'body.skeleton.json')]);
  if (!s.ok || !k.ok) throw new Error('no-file');
  const splats = decodeSplats(new Uint8Array(await s.arrayBuffer()));
  const skeleton = (await k.json()) as SkeletonData & { height: number; spacing: number };
  return { splats, skeleton };
}
