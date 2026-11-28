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

/** The key light's direction as seen on the plate, a unit vector with y up: where an edge faces the light. */
export function lightOnPlate(f: Framing, toLight: [number, number, number]): [number, number] {
  const fw = [f.target[0] - f.position[0], f.target[1] - f.position[1], f.target[2] - f.position[2]];
  const fl = Math.hypot(fw[0]!, fw[1]!, fw[2]!);
  const [fx, fy, fz] = [fw[0]! / fl, fw[1]! / fl, fw[2]! / fl];
  // right = forward x world up; up = right x forward
  let rx = -fz, rz = fx;
  const rl = Math.hypot(rx, rz) || 1;
  rx /= rl;
  rz /= rl;
  const ux = -rz * fy, uy = rz * fx - rx * fz, uz = rx * fy;
  const x = toLight[0] * rx + toLight[2] * rz;
  const y = toLight[0] * ux + toLight[1] * uy + toLight[2] * uz;
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
}
