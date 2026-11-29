// What the GPU was actually given, recorded from the WebGL2 calls (AC20): the size and format of every texture
// a framebuffer draws into while it lives, and the most colour attachments one draw wrote. The counters read
// these, not settings.
type Tex = { width: number; height: number; layers: number; format: number; target?: boolean };

const DEPTH = new Set([0x81a5, 0x81a6, 0x8cac, 0x88f0, 0x8cad, 0x1902, 0x84f9]); // sized depth formats, DEPTH_COMPONENT, DEPTH_STENCIL
const FLOAT = new Set([0x8814, 0x881a, 0x822e, 0x822d, 0x8230, 0x822f, 0x8815, 0x881b, 0x8c3a]); // RGBA32F, RGBA16F, R32F, R16F, RG32F, RG16F, RGB32F, RGB16F, R11F_G11F_B10F
const BYTES: Record<number, number> = { 0x81a5: 2, 0x81a6: 4, 0x8cac: 4, 0x88f0: 4, 0x8cad: 8, 0x8814: 16, 0x881a: 8, 0x822e: 4, 0x822d: 2, 0x8230: 8, 0x822f: 4 };

export class GlCounters {
  private readonly live = new Map<WebGLTexture, Tex>();
  private readonly bound = new Map<string, WebGLTexture | null>();
  private unit = 0;
  maxDrawBuffers = 1;

  constructor(gl: WebGL2RenderingContext) {
    const g = gl as unknown as Record<string, (...a: unknown[]) => unknown>;
    const wrap = (name: string, after: (...a: unknown[]) => void) => {
      const original = g[name]!.bind(gl);
      g[name] = (...a: unknown[]) => {
        const r = original(...a);
        after(...a);
        return r;
      };
    };
    const n = (v: unknown) => v as number;
    wrap('activeTexture', (u) => (this.unit = n(u) - gl.TEXTURE0));
    wrap('bindTexture', (target, t) => this.bound.set(`${this.unit}:${n(target)}`, t as WebGLTexture | null));
    wrap('deleteTexture', (t) => this.live.delete(t as WebGLTexture));
    wrap('texStorage2D', (target, _levels, format, width, height) => this.store(n(target), n(format), n(width), n(height), 1));
    wrap('texStorage3D', (target, _levels, format, width, height, depth) => this.store(n(target), n(format), n(width), n(height), n(depth)));
    // The sized forms: target, level, internalformat, width, height, [depth,] border, format, type, pixels.
    wrap('texImage2D', (...a) => a.length >= 8 && typeof a[3] === 'number' && a[1] === 0 && this.store(n(a[0]), n(a[2]), n(a[3]), n(a[4]), 1));
    wrap('texImage3D', (...a) => a.length >= 9 && a[1] === 0 && this.store(n(a[0]), n(a[2]), n(a[3]), n(a[4]), n(a[5])));
    wrap('framebufferTexture2D', (_fb, _at, _target, t) => this.attach(t));
    wrap('framebufferTextureLayer', (_fb, _at, t) => this.attach(t));
    wrap('drawBuffers', (list) => (this.maxDrawBuffers = Math.max(this.maxDrawBuffers, (list as unknown[]).length)));
  }

  private store(target: number, format: number, width: number, height: number, layers: number) {
    const t = this.bound.get(`${this.unit}:${target}`);
    if (t) this.live.set(t, { width, height, layers, format, target: this.live.get(t)?.target });
  }

  private attach(t: unknown) {
    const tex = this.live.get(t as WebGLTexture);
    if (tex) tex.target = true;
  }

  /** The live render targets: the largest colour one, the largest depth one that is not the scene's, float ones, and bytes. */
  read() {
    let colour: [number, number] = [0, 0], floats = 0, bytes = 0;
    const depths: Tex[] = [];
    for (const t of this.live.values()) {
      if (!t.target) continue;
      bytes += t.width * t.height * t.layers * (BYTES[t.format] ?? 4);
      if (FLOAT.has(t.format)) floats++;
      if (DEPTH.has(t.format)) depths.push(t);
      else if (t.width * t.height > colour[0] * colour[1]) colour = [t.width, t.height];
    }
    // The shadow map is the depth target whose size is not a colour target's (the scene's own depth matches it).
    const sizes = new Set([...this.live.values()].filter((t) => t.target && !DEPTH.has(t.format)).map((t) => `${t.width}x${t.height}`));
    const shadow = Math.max(0, ...depths.filter((t) => !sizes.has(`${t.width}x${t.height}`)).map((t) => Math.max(t.width, t.height)));
    return { largestColour: colour, shadowMap: shadow, floatTargets: floats, targetBytes: bytes, colourAttachments: this.maxDrawBuffers };
  }
}
