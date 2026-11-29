// Wires the passes after the scene into the engine's render graph: two vote passes at art resolution, two fill
// passes, then shade, clean, outline and present into a render texture the app owns.
import { FullscreenPass, Pass3D, type PassContext, type RenderGraph, type ShaderBit } from '@pixi/3d';
import { BufferImageSource, UniformGroup, type BindGroup, type RenderTexture, type TextureSource } from 'pixi.js';
import { STYLES, type StyleName } from '../model/bands';
import { MATERIALS } from '../model/ramps';
import { idsOutput, nrmOutput } from './outputs';
import { rampTable, type TableMaterial } from './passes/ramps';
import { fillIdsFragment, fillShapeFragment } from './passes/fill';
import { shadeFragment } from './passes/shade';
import { voteIdsFragment, voteShapeFragment } from './passes/vote';

export type LookUniforms = { vote: UniformGroup; shade: UniformGroup; ramps: TextureSource };

/** The ramp table as a texture: exact bytes, no filtering, no premultiplied alpha (its alpha names the steps). */
export function rampTexture(materials: readonly TableMaterial[]): TextureSource {
  const t = rampTable(materials);
  return new BufferImageSource({
    resource: t.data,
    width: t.width,
    height: t.height,
    format: 'rgba8unorm',
    alphaMode: 'no-premultiply-alpha',
    scaleMode: 'nearest',
    autoGenerateMipmaps: false,
  });
}

/** The style's numbers for the shade pass: its id, and where middle and base start. */
export function styleUniform(style: StyleName): Float32Array {
  const s = STYLES[style];
  return new Float32Array([s.id, 'middle' in s ? s.middle : 0, 'base' in s ? s.base : 0, 0]);
}

// The engine's fullscreen pass binds only its colour and depth reads, so the ramp table rides in as one more
// texture in the pass's own group: this bit declares it in the shader, and `bindRamps` adds it to the group.
const rampTableBit: ShaderBit = {
  name: 'lookRampTable',
  bindings: { fx: { uRampTable: 'texture_2d<f32>', uRampTableSampler: 'sampler' } },
  gl: { header: '' },
  gpu: { header: '' },
} as never;

/**
 * Adds the ramp table to a fullscreen pass's group. The group is made inside the pass with only the names the
 * pass knows, so the two new names are added to its layout after the ones it has, then set.
 */
function bindRamps(pass: FullscreenPass, ramps: TextureSource) {
  const group = (pass as never as { _fxBindGroup: BindGroup })._fxBindGroup;
  const layout = group.layout as Record<string, number>;
  for (const name of ['uRampTable', 'uRampTableSampler']) layout[name] ??= Object.keys(layout).length;
  group.setResource(ramps, 'uRampTable');
  group.setResource(ramps.style, 'uRampTableSampler');
}

export function lookUniforms(materials: readonly TableMaterial[] = MATERIALS): LookUniforms {
  const art = { value: new Float32Array([240, 264]), type: 'vec2<f32>' };
  const depth = () => ({ value: new Float32Array([0.1, 10, 0, 0]), type: 'vec4<f32>' });
  return {
    vote: new UniformGroup({ uArt: { ...art, value: art.value.slice() }, uDepth: depth() } as never),
    shade: new UniformGroup({
      uArt: { ...art, value: art.value.slice() },
      uDepth: depth(),
      uLight: { value: new Float32Array([0, 0.7, 0.7, 0.25]), type: 'vec4<f32>' }, // direction to the light, ambient
      uLightScreen: { value: new Float32Array([0, 1]), type: 'vec2<f32>' }, // the light's way on the plate, in cells
      uKey: { value: 0.8, type: 'f32' },
      uShadow: { value: 1, type: 'f32' },
      uLines: { value: 1, type: 'f32' },
      uTidy: { value: 1, type: 'f32' },
      uDebug: { value: 0, type: 'f32' },
      uBodyHeight: { value: 2, type: 'f32' },
      uStyle: { value: styleUniform('five'), type: 'vec4<f32>' },
    } as never),
    ramps: rampTexture(materials),
  };
}

export class LookPass extends Pass3D {
  readonly stage = 'afterTransparent' as const;
  readonly requiredOutputs = [idsOutput, nrmOutput];
  constructor(
    private readonly target: () => RenderTexture,
    private readonly art: () => { width: number; height: number },
    private readonly uniforms: LookUniforms,
  ) {
    super();
  }

  build(graph: RenderGraph, ctx: PassContext) {
    const { width, height } = this.art();
    const voted = (label: string) => graph.createColor({ width, height, resolution: 1, format: 'rgba8unorm', scaleMode: 'nearest', label });
    const ids = voted('lookVoteIds'), shape = voted('lookVoteShape');
    const reads = { color: graph.getSceneOutput(idsOutput), color2: graph.getSceneOutput(nrmOutput), depth: graph.sceneDepth };
    const renderer = ctx.renderer as never;
    graph.addPass(new FullscreenPass({ renderer, label: 'lookVoteIds', fragment: voteIdsFragment, uniforms: this.uniforms.vote, reads, writes: ids }));
    graph.addPass(new FullscreenPass({ renderer, label: 'lookVoteShape', fragment: voteShapeFragment, uniforms: this.uniforms.vote, reads, writes: shape }));
    const filledIds = voted('lookFillIds'), filledShape = voted('lookFillShape');
    const voteReads = { color: ids, color2: shape };
    graph.addPass(new FullscreenPass({ renderer, label: 'lookFillIds', fragment: fillIdsFragment, uniforms: this.uniforms.vote, reads: voteReads, writes: filledIds }));
    graph.addPass(new FullscreenPass({ renderer, label: 'lookFillShape', fragment: fillShapeFragment, uniforms: this.uniforms.vote, reads: voteReads, writes: filledShape }));
    const out = graph.importColor(() => this.target().source as never);
    const shade = new FullscreenPass({ renderer, label: 'lookShade', fragment: shadeFragment, uniforms: this.uniforms.shade, reads: { color: filledIds, color2: filledShape }, writes: out, extraBits: [rampTableBit] });
    bindRamps(shade, this.uniforms.ramps);
    graph.addPass(shade);
  }
}
