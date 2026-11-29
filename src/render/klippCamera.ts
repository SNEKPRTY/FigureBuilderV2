// Klipp's core drives the camera (spec 5.8): one orbit (KlippControls) round the body's middle, which the
// shot, the size and the arrow keys set and a drag turns. Its shot is copied onto the engine's Camera3D.
import type { Camera3D } from '@pixi/3d';
import { Klipp, KlippControls, targetPose } from '@pmndrs/klipp';
import { connectControls } from '@pmndrs/klipp/dom';
import { rotate, type Q, type V3 } from '../lib/maths';
import type { Framing } from './camera';

const STEP = 1 / 60;

export class LookCamera {
  readonly klipp = new Klipp();
  readonly controls: KlippControls;
  private readonly target = targetPose.create();

  constructor() {
    this.controls = new KlippControls('look', { target: this.target, priority: 10, distance: 7, minDistance: 0.5, maxDistance: 100 });
    this.controls.vertical.range = [-60, 80];
    this.klipp.add(this.controls);
    this.klipp.setSize(352, 264);
    this.klipp.update(STEP);
  }

  /** Puts the orbit where a framing says: round its target, at its distance, turned and tilted. */
  aim(f: Framing) {
    this.target.position[0] = f.target[0];
    this.target.position[1] = f.target[1];
    this.target.position[2] = f.target[2];
    this.controls.setLookAt(f.position, f.target);
    // Klipp applies a move on a frame with time in it; with no damping one frame lands it exactly.
    this.klipp.update(STEP);
  }

  /** The yaw and tilt the orbit holds now, in the framing's terms, after a drag. */
  angles() {
    // Klipp turns the other way round: its horizontal 90 puts the camera on the -X side, the framing's yaw 90 on +X.
    return { yaw: -this.controls.horizontal.value, tilt: this.controls.vertical.value };
  }

  /** Copies the shot's position and direction onto the engine's camera, with the framing's lens. */
  copyTo(cam: Camera3D, f: Framing) {
    const s = this.klipp.shot;
    const p = [s.position[0], s.position[1], s.position[2]] as V3;
    const forward = rotate([s.quaternion[0], s.quaternion[1], s.quaternion[2], s.quaternion[3]] as Q, [0, 0, -1]);
    cam.mode = f.mode;
    cam.fov = f.fov;
    cam.orthographicSize = f.orthographicSize;
    cam.near = f.near;
    cam.far = f.far;
    cam.position.set(p[0], p[1], p[2]);
    cam.lookAt({ x: p[0] + forward[0], y: p[1] + forward[1], z: p[2] + forward[2] });
  }

  /** Lets a drag on the canvas turn and tilt the orbit; no pan and no zoom, since size is its own control. */
  connect(canvas: HTMLElement, onMove: () => void): () => void {
    this.klipp.setSize(canvas.clientWidth || 352, canvas.clientHeight || 264);
    const link = connectControls(this.klipp, this.controls, canvas, {
      mouseButtons: { right: null, middle: null },
      modifiers: null,
      touches: { two: null, three: null },
      wheel: null,
      pinch: null,
    });
    let frame = 0, last = 0;
    const tick = (now: number) => {
      // Klipp moves only on a frame with time in it, so the first frame after a rest counts as one 60th.
      const moving = this.klipp.update(last ? Math.min((now - last) / 1000, 0.1) : STEP);
      last = now;
      onMove();
      frame = moving ? requestAnimationFrame(tick) : 0;
      if (!moving) last = 0;
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };
    canvas.addEventListener('pointerdown', wake);
    canvas.addEventListener('pointermove', wake);
    return () => {
      canvas.removeEventListener('pointerdown', wake);
      canvas.removeEventListener('pointermove', wake);
      cancelAnimationFrame(frame);
      link.stop();
    };
  }
}
