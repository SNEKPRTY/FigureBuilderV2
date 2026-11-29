// The splat renderer: one skinned mesh of splats in a @pixi/3d view, drawn at twice the art resolution, then
// voted, shaded and outlined into a render texture of art pixels that the canvas shows one to one.
import { DirectionalLight, Mesh3D, Skeleton, View3D } from '@pixi/3d';
import { autoDetectRenderer, Container, RenderTexture, Sprite, TexturePool, type Renderer } from 'pixi.js';
import type { Q, V3 } from '../lib/maths';
import type { StyleName } from '../model/bands';
import type { Pose, SkeletonData } from '../model/skeleton';
import { partId, type Material } from '../model/ramps';
import type { SplatSet } from '../model/splats';
import { frame, HEAD_PIXELS, headAim, lightDirection, lightOnPlate, SHOTS, type Framing, type ShotName } from './camera';
import { splatGeometry } from './geometry';
import { GlCounters } from './glCounters';
import { LookPass, lookUniforms, styleUniform, type LookUniforms } from './lookPass';
import { LookCamera } from './klippCamera';
import { DEBUG } from './passes/shade';
import { splatMaterial } from './splatMaterial';

export type View = {
  shot: ShotName;
  pixels: number; // how many art pixels tall the standing body is
  turn: number; // degrees the body is turned, by drag or keys
  lift: number; // degrees the camera is tilted
  light: number; // the key light's stop, 0 to 7
  lines: boolean;
  shadow: boolean;
  tidy: boolean;
  ground: boolean;
  debug: keyof typeof DEBUG;
  style: StyleName; // how light picks a ramp step (src/model/bands.ts)
  zoom?: 'body' | 'head'; // the whole body, or the head close up at HEAD_PIXELS tall (?zoom=head)
};

export const ART_HEIGHT = 264;
export const SAMPLES = 2;

export class SplatRenderer {
  readonly view: View3D;
  private out: RenderTexture;
  private readonly scratch: RenderTexture;
  private readonly screen = new Container();
  private sprite!: Sprite;
  private readonly sceneStage = new Container();
  private readonly uniforms: LookUniforms;
  private readonly skeleton: Skeleton;
  private readonly light: DirectionalLight;
  private readonly material = splatMaterial();
  /** The camera's orbit; a drag turns it, and `turnedView` reads the turn back. */
  readonly look = new LookCamera();
  private width = 240;
  private framing!: Framing;
  readonly geometryBytes: number;
  readonly vertices: number;

  private constructor(
    readonly renderer: Renderer,
    private readonly gl: GlCounters,
    private readonly splats: SplatSet,
    private readonly bones: SkeletonData & { height: number },
    materials: readonly Material[],
  ) {
    this.uniforms = lookUniforms(materials);
    this.fitScene();
    this.out = RenderTexture.create({ width: this.width, height: ART_HEIGHT, resolution: 1, scaleMode: 'nearest' });
    this.scratch = RenderTexture.create({ width: this.width, height: ART_HEIGHT, resolution: 1 });
    this.screen.addChild(this.sprite = new Sprite(this.out));
    this.view = new View3D({
      width: this.width,
      height: ART_HEIGHT,
      resolution: SAMPLES,
      shadowQuality: 'medium',
      shadowFilter: 'hard',
      passes: [new LookPass(() => this.out, () => ({ width: this.width, height: ART_HEIGHT }), this.uniforms)],
    } as never);
    this.sceneStage.addChild(this.view);
    this.skeleton = engineSkeleton(bones);
    const g = splatGeometry(splats);
    this.geometryBytes = g.bytes;
    this.vertices = g.vertices;
    this.view.root.addChild(new Mesh3D({ geometry: g.geometry, material: this.material, skeleton: this.skeleton }));
    this.light = new DirectionalLight({ intensity: 1, castShadow: true });
    this.view.root.addChild(this.light);
    this.uniforms.shade.uniforms.uBodyHeight = bones.height;
  }

  /**
   * Starts the WebGL2 context (and the engine's code it loads) while the body is still downloading, then builds
   * the renderer when both are ready, so the first picture waits for the slower of the two, not their sum. The
   * body's materials fill the ramp table: look test 1's, or a loaded character's own.
   */
  static async create(body: Promise<{ splats: SplatSet; skeleton: SkeletonData & { height: number }; materials: readonly Material[] }>) {
    const [renderer, { splats, skeleton, materials }] = await Promise.all([
      autoDetectRenderer({
        preference: 'webgl',
        width: 240,
        height: ART_HEIGHT,
        resolution: 1,
        antialias: false,
        backgroundAlpha: 0,
        preserveDrawingBuffer: true,
      }),
      body,
    ]);
    if (!('gl' in renderer) || !(renderer.gl instanceof WebGL2RenderingContext)) throw new Error('no-webgl2');
    return new SplatRenderer(renderer as Renderer, new GlCounters(renderer.gl), splats, skeleton, materials);
  }

  get canvas() {
    return this.renderer.canvas as HTMLCanvasElement;
  }

  /** The plate's width in art pixels; its height is always 264. */
  resize(width: number) {
    if (width === this.width) return;
    this.width = width;
    this.fitScene();
    this.renderer.resize(width, ART_HEIGHT);
    // A new texture and sprite: a resized one keeps its first frame, and the sprite squeezed the plate into it.
    const old = this.out;
    this.out = RenderTexture.create({ width, height: ART_HEIGHT, resolution: 1, scaleMode: 'nearest' });
    this.sprite.destroy();
    this.screen.addChild((this.sprite = new Sprite(this.out)));
    old.destroy(true);
    this.scratch.resize(width, ART_HEIGHT);
    this.view.width = width;
    this.view.height = ART_HEIGHT;
    this.view.passes = [...this.view.passes]; // rebuild the graph at the new size
  }

  /**
   * Tells pixi's texture pool the scene's size, so the graph's scene textures are made at exactly that size.
   * Without it the pool rounds 704 x 528 up to 1024 x 1024 (about 16 MB for the 3 colour and depth targets).
   */
  private fitScene() {
    TexturePool.setScreenSize(this.sceneKey, this.width * SAMPLES, ART_HEIGHT * SAMPLES, 1);
  }

  /** A key for the scene's size in the pool that no renderer uses (renderer uids count up from 0). */
  private get sceneKey() {
    return -1 - this.renderer.uid;
  }

  /** Stops drawing and gives back what the renderer and the scene's size in the pool hold. */
  destroy() {
    TexturePool.removeScreen(this.sceneKey);
    this.renderer.destroy();
  }

  /** A 512 shadow map for a plate under 400 CSS pixels wide, else 1024 (spec 5.7). */
  shadowLow(low: boolean) {
    this.view.shadowQuality = low ? 'low' : 'medium';
  }

  pose(pose: Pose, lift: V3 = [0, 0, 0]) {
    this.bones.bones.forEach((b, i) => {
      const p = b.parent >= 0 ? this.bones.bones[b.parent]!.head : [0, 0, 0];
      const q: Q = pose[b.name] ?? [0, 0, 0, 1];
      const off = b.parent < 0 ? lift : [0, 0, 0];
      this.skeleton.setLocalTRS(i, b.head[0] - p[0]! + off[0]!, b.head[1] - p[1]! + off[1]!, b.head[2] - p[2]! + off[2]!, q[0], q[1], q[2], q[3]);
    });
  }

  draw(v: View) {
    const aim = v.zoom === 'head' ? headAim(this.bones) : undefined;
    const pixels = aim ? HEAD_PIXELS : v.pixels;
    const f = (this.framing = frame(SHOTS[v.shot], this.bones.height, pixels, this.width, ART_HEIGHT, v.turn, v.lift, aim));
    this.look.aim(f);
    this.look.copyTo(this.view.camera, f);

    const dir = lightDirection(v.light);
    const h = this.bones.height;
    this.light.position.set(dir[0] * h * 4, dir[1] * h * 4, dir[2] * h * 4);
    this.light.lookAt({ x: 0, y: h * 0.4, z: 0 });

    const depth = new Float32Array([f.near, f.far, f.mode === 'orthographic' ? 1 : 0, 0]);
    const s = this.uniforms.shade.uniforms as Record<string, unknown>;
    (this.uniforms.vote.uniforms as Record<string, unknown>).uArt = new Float32Array([this.width, ART_HEIGHT]);
    (this.uniforms.vote.uniforms as Record<string, unknown>).uDepth = depth;
    s.uArt = new Float32Array([this.width, ART_HEIGHT]);
    s.uDepth = depth;
    s.uLight = new Float32Array([...dir, 0.22]);
    const [lx, ly] = lightOnPlate(f, dir);
    s.uLightScreen = new Float32Array([lx, -ly]); // the passes count cells from the top row down
    s.uShadow = v.shadow ? 1 : 0;
    s.uLines = v.lines ? 1 : 0;
    s.uTidy = v.tidy ? 1 : 0;
    s.uDebug = DEBUG[v.debug];
    s.uStyle = styleUniform(v.style);
    this.uniforms.vote.update();
    this.uniforms.shade.update();
    this.material.data.renderSize = [this.width * SAMPLES, ART_HEIGHT * SAMPLES];
    this.material.data.hidePart = v.ground ? -1 : partId('ground');

    this.renderer.render({ container: this.sceneStage, target: this.scratch, clear: true });
    this.renderer.render({ container: this.screen, clear: true });
  }

  /** A view with the turn and tilt the orbit holds now, after a drag moved it. */
  turnedView(v: View): View {
    const { yaw, tilt } = this.look.angles();
    const shot = SHOTS[v.shot];
    return { ...v, turn: Math.round((((yaw - shot.yaw + 540) % 360) - 180) * 10) / 10, lift: Math.round((tilt - shot.tilt) * 10) / 10 };
  }

  /** The art pixels as last drawn, top row first, RGBA. */
  pixels() {
    const p = this.renderer.extract.pixels(this.out);
    return { width: p.width, height: p.height, data: p.pixels };
  }

  /** The camera's view-projection matrix (column-major) as last drawn, so a test can rasterise its own mask. */
  camera() {
    return { viewProjection: Array.from(this.view.camera.viewProjection.elements), framing: this.framing, width: this.width, height: ART_HEIGHT };
  }

  /** What the GPU holds now, read from the WebGL calls (AC20), beside the splats drawn. */
  counters() {
    const g = this.gl.read();
    return {
      splats: this.splats.count,
      vertices: this.vertices,
      geometryBytes: this.geometryBytes,
      shadowMap: g.shadowMap,
      colourAttachments: g.colourAttachments,
      floatTargets: g.floatTargets,
      sceneTarget: g.largestColour,
      targetBytes: g.targetBytes,
    };
  }
}

function engineSkeleton(sk: SkeletonData): Skeleton {
  const n = sk.bones.length;
  const ibm = new Float32Array(n * 16);
  sk.bones.forEach((b, i) => ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, -b.head[0], -b.head[1], -b.head[2], 1], i * 16));
  return new Skeleton({
    parent: Int16Array.from(sk.bones.map((b) => b.parent)),
    joints: Int16Array.from(sk.bones.map((_, i) => i)),
    inverseBindMatrices: ibm,
    labels: sk.bones.map((b) => b.name),
  });
}

