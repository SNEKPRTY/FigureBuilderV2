// The pixel grid (spec 5.6): one art pixel is always a whole number of device pixels, at any pixel ratio.
export const PLATE_HEIGHT = 264;
export const MIN_WIDTH = 240;
export const MAX_WIDTH = 352;

export type Grid = { m: number; width: number; cssWidth: number; cssHeight: number; left: number; top: number };

/** For a box `boxW x boxH` device pixels: device pixels per art pixel, the plate's width, and the canvas's CSS box. */
export function gridFor(boxW: number, boxH: number, dpr: number): Grid {
  const m = Math.max(1, Math.floor(boxH / PLATE_HEIGHT));
  const width = Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, Math.floor(boxW / m)));
  const devW = width * m, devH = PLATE_HEIGHT * m;
  return {
    m,
    width,
    cssWidth: devW / dpr,
    cssHeight: devH / dpr,
    left: Math.max(0, Math.round((boxW - devW) / 2)) / dpr,
    top: Math.max(0, Math.round((boxH - devH) / 2)) / dpr,
  };
}

/** Watches the plate's box and keeps the canvas on the grid; calls `onWidth` when the plate's width changes. */
export function watchGrid(box: HTMLElement, canvas: HTMLCanvasElement, onWidth: (width: number) => void): () => void {
  canvas.style.position = 'absolute';
  canvas.style.imageRendering = 'pixelated';
  let last = 0;
  const apply = (devW: number, devH: number) => {
    const dpr = devicePixelRatio;
    const g = gridFor(devW, devH, dpr);
    // The box itself may sit between device pixels; move the canvas so its own corner lands on one. The canvas
    // is placed from inside the box's border, so that is where its offsets start.
    const at = box.getBoundingClientRect();
    const snap = (start: number, offset: number) => (Math.round((start + offset) * dpr) / dpr - start).toFixed(6);
    const left = snap(at.left + box.clientLeft, g.left), top = snap(at.top + box.clientTop, g.top);
    Object.assign(canvas.style, { width: `${g.cssWidth}px`, height: `${g.cssHeight}px`, left: `${left}px`, top: `${top}px` });
    if (g.width !== last) onWidth((last = g.width));
  };
  const observer = new ResizeObserver(([entry]) => {
    const device = entry?.devicePixelContentBoxSize?.[0];
    const fromCss = [Math.round(box.clientWidth * devicePixelRatio), Math.round(box.clientHeight * devicePixelRatio)] as const;
    // A browser emulating a pixel ratio can report the device box at the real one; then the CSS size is the truth.
    const agrees = device && Math.abs(device.inlineSize - fromCss[0]) <= 1 && Math.abs(device.blockSize - fromCss[1]) <= 1;
    if (device && agrees) apply(device.inlineSize, device.blockSize);
    else apply(...fromCss);
  });
  try {
    observer.observe(box, { box: 'device-pixel-content-box' });
  } catch {
    observer.observe(box);
  }
  return () => observer.disconnect();
}
