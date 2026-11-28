// The three shots and their framing. The size setting moves the camera, never the pixel grid (spec 5.6).
export type ShotName = 'front' | 'angle' | 'above';

export type Shot = {
  mode: 'perspective' | 'orthographic';
  fov: number; // vertical, degrees
  yaw: number; // degrees, 0 looks at the body's front
  tilt: number; // degrees above the horizon
};

export const SHOTS: Record<ShotName, Shot> = {
  front: { mode: 'perspective', fov: 20, yaw: 0, tilt: 0 },
  angle: { mode: 'perspective', fov: 20, yaw: 35, tilt: 8 },
  // Isometric, as in the owner's reference: orthographic, 45 degrees round, 30 up.
  above: { mode: 'orthographic', fov: 20, yaw: 45, tilt: 30 },
};

export type Framing = {
  position: [number, number, number];
  target: [number, number, number];
  mode: Shot['mode'];
  fov: number;
  orthographicSize: number; // half the view's width in world units
  near: number;
  far: number;
};

/**
 * Places the camera so a body `height` tall stands `pixels` art pixels tall in a plate `width` x `plate`,
 * looking at its middle, turned by the shot's yaw plus `turn` and tilted by its tilt plus `lift`.
 */
export function frame(shot: Shot, height: number, pixels: number, width: number, plate: number, turn = 0, lift = 0): Framing {
  const yaw = ((shot.yaw + turn) * Math.PI) / 180;
  const tilt = (Math.max(-60, Math.min(80, shot.tilt + lift)) * Math.PI) / 180;
  const worldPerPixel = height / pixels;
  const target: [number, number, number] = [0, height * 0.5, 0];
  const viewHeight = plate * worldPerPixel;
  const distance = shot.mode === 'perspective' ? viewHeight / 2 / Math.tan(((shot.fov / 2) * Math.PI) / 180) : height * 3;
  const dir = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
  return {
    position: [target[0] + dir[0]! * distance, target[1] + dir[1]! * distance, target[2] + dir[2]! * distance],
    target,
    mode: shot.mode,
    fov: shot.fov,
    orthographicSize: (width * worldPerPixel) / 2,
    near: Math.max(0.05, distance - height * 1.5),
    far: distance + height * 1.5,
  };
}

/** The key light's 8 stops, 45 degrees apart round the body, always from above: 0 is in front, 6 the viewer's left. */
export function lightDirection(stop: number): [number, number, number] {
  const a = (((stop % 8) + 8) % 8) * (Math.PI / 4);
  const up = Math.PI / 4;
  return [Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)];
}
