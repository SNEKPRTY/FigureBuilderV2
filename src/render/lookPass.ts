// Wires the passes after the scene into the engine's render graph: two vote passes at art resolution, two fill
// passes, then shade, clean, outline and present into a render texture the app owns.
import { FullscreenPass, Pass3D, type PassContext, type RenderGraph } from '@pixi/3d';
import { UniformGroup, type RenderTexture } from 'pixi.js';
import { idsOutput, nrmOutput } from './outputs';
import { rampUniforms } from './passes/ramps';
import { fillIdsFragment, fillShapeFragment } from './passes/fill';
import { shadeFragment } from './passes/shade';
import { voteIdsFragment, voteShapeFragment } from './passes/vote';

export type LookUniforms = { vote: UniformGroup; shade: UniformGroup };

export function lookUniforms(): LookUniforms {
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
      ...rampUniforms(),
    } as never),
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
    graph.addPass(new FullscreenPass({ renderer, label: 'lookShade', fragment: shadeFragment, uniforms: this.uniforms.shade, reads: { color: filledIds, color2: filledShape }, writes: out }));
  }
}
