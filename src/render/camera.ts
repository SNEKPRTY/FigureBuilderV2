// The three shots and their framing. The size setting moves the camera, never the pixel grid (spec 5.6).
import type { SkeletonData } from '../model/skeleton';

/** How much taller than the art pixels the body draws in the front shot, from the journey. */
export const PERSPECTIVE_FIT = 1.02;

/** The ground disc's radius as a share of the body's height, as src/convert/body.ts makes it. */
const GROUND_RADIUS = 0.42;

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
  yaw: number; // degrees round the body, 0 in front, toward the body's left (+X) as it grows
  tilt: number; // degrees above the horizon, clamped to -60..80
  distance: number;
  position: [number, number, number];
  target: [number, number, number];
  mode: Shot['mode'];
  fov: number;
  orthographicSize: number; // half the view's width in world units
  near: number;
  far: number;
};

/** What the close camera looks at instead of the whole body: a point, and how tall the thing there is. */
export type Aim = { target: [number, number, number]; size: number };

/** Art pixels tall the head stands in the close camera (look test 2's spec 5.6: about 100). */
export const HEAD_PIXELS = 100;

/**
 * The head in the rest pose, crown to the neck joint as B2 measures it, for the close camera (`?zoom=head`).
 * It is aimed at the rest pose, so it suits the standing poses; a crouch moves the head out of it.
 */
export function headAim(sk: SkeletonData & { height: number }): Aim {
  const neck = sk.bones.find((b) => b.name === 'neck01')!.head;
  const head = sk.bones.find((b) => b.name === 'head')!.head;
  return { target: [0, (neck[1] + sk.height) / 2, head[2]], size: sk.height - neck[1] };
}

/**
 * Places the camera so a body `height` tall stands `pixels` art pixels tall in a plate `width` x `plate`,
 * looking at its middle, turned by the shot's yaw plus `turn` and tilted by its tilt plus `lift`. With an `aim`,
 * it looks at that instead, and the aimed thing stands `pixels` tall.
 */
export function frame(shot: Shot, height: number, pixels: number, width: number, plate: number, turn = 0, lift = 0, aim?: Aim): Framing {
  const yawDeg = shot.yaw + turn, tiltDeg = Math.max(-60, Math.min(80, shot.tilt + lift));
  const yaw = (yawDeg * Math.PI) / 180, tilt = (tiltDeg * Math.PI) / 180;
  // Measured, not derived: the feet stand nearer the camera than its target, and a disc's edge adds about a
  // pixel, so at 1 the standing body came out 2.5% tall (AC15, tests/journeys/camera.test.ts).
  const worldPerPixel = aim ? aim.size / pixels : (height * PERSPECTIVE_FIT) / pixels;
  // Seen from above, the ground's near edge falls below the feet, by the disc's radius (0.42 of the height,
  // src/convert/body.ts) times the sine of the tilt. Aiming lower by half of that lifts the picture so the ground
  // stays on the plate (design round 1, F6). It is made for the shot's own angle, so it fades out over the first
  // 20 degrees a drag or the arrow keys turn or tilt away: past that the body is aimed at its middle again, which
  // keeps it inside the plate at every angle (review of 1db53f8: Above, lift -20, the head left the plate).
  const shotTilt = (Math.max(0, shot.tilt) * Math.PI) / 180;
  const away = Math.max(Math.abs(tiltDeg - shot.tilt), Math.abs((((turn % 360) + 540) % 360) - 180));
  const fade = Math.max(0, 1 - away / 20);
  const lower = ((GROUND_RADIUS * height * Math.sin(shotTilt) * 0.5) / Math.cos(shotTilt)) * fade;
  const target: [number, number, number] = aim ? [...aim.target] : [0, height * 0.5 - lower, 0];
  const viewHeight = plate * worldPerPixel;
  const distance = shot.mode === 'perspective' ? viewHeight / 2 / Math.tan(((shot.fov / 2) * Math.PI) / 180) : height * 3;
  const dir = [Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt)];
  return {
    yaw: yawDeg,
    tilt: tiltDeg,
    distance,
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
