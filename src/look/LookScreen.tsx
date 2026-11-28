import { useEffect, useRef } from 'react';
import { POSES, type PoseName } from '../model/poses';
import { SplatRenderer, type View } from '../render/renderer';
import { loadBody } from './load';
import { watchGrid } from './pixelGrid';

const DEFAULT_VIEW: View = { shot: 'front', pixels: 220, turn: 0, lift: 0, light: 7, lines: true, shadow: true, tidy: true, ground: true, debug: 'colour' };

export function LookScreen() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let r: SplatRenderer | undefined;
    let stop = () => {};
    const hook = ((window as never as { __look: Record<string, unknown> }).__look = { state: 'loading' as string });
    (async () => {
      try {
        const body = await loadBody();
        r = await SplatRenderer.create(body.splats, body.skeleton);
        host.current?.appendChild(r.canvas);
        r.pose(POSES.stand);
        r.draw(DEFAULT_VIEW);
        if (host.current)
          stop = watchGrid(host.current, r.canvas, (width) => {
            r!.resize(width);
            r!.draw(DEFAULT_VIEW);
          });
        Object.assign(hook, {
          pixels: () => r!.pixels(),
          counters: () => r!.counters(),
          camera: () => r!.camera(),
          // For the journeys: draw a given view in a pose, or in the bind pose the mesh was made in.
          show: (view: Partial<View>, pose: PoseName | 'bind' = 'stand') => {
            r!.pose(pose === 'bind' ? {} : POSES[pose]);
            r!.draw({ ...DEFAULT_VIEW, ...view });
          },
          state: 'ready',
        });
      } catch (e) {
        Object.assign(hook, { state: 'error', error: String(e) });
      }
    })();
    return () => {
      stop();
      r?.renderer.destroy();
    };
  }, []);
  return (
    <main>
      <h1>Look test</h1>
      <div ref={host} style={{ position: 'relative', minWidth: 240, minHeight: 264, height: '70vh' }} />
    </main>
  );
}
