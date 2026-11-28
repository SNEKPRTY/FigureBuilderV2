// Engine spike (deleted before merge): answers five questions about @pixi/3d 0.1.0 by drawing.
import {
  BaseMaterial3D,
  Box,
  Vector3,
  createLightingBit,
  DirectionalLight,
  FullscreenPass,
  Geometry3D,
  Mesh3D,
  Pass3D,
  Skeleton,
  View3D,
  type PassContext,
  type RenderGraph,
  type SceneOutput,
  type ShaderBit,
} from '@pixi/3d';
import { autoDetectRenderer, Buffer, BufferUsage, Container, RenderTexture, UniformGroup } from 'pixi.js';

const idsOutput: SceneOutput = { name: 'ids', format: 'rgba8unorm', clearValue: [0, 0, 0, 0] };
const nrmOutput: SceneOutput = { name: 'nrm', format: 'rgba8unorm', clearValue: [0, 0, 0, 0] };

const splatBit: ShaderBit = {
  name: 'spikeSplat',
  attributes: { aCentre: 'float32x3', aAxisU: 'float32x3', aAxisV: 'float32x3', aCorner: 'float32x2', aIds: 'unorm8x4' },
  interStage: { vCorner: 'vec2<f32>', vIds: 'vec4<f32>' },
  outputs: { ids: 'vec4<f32>', nrm: 'vec4<f32>' },
  bindings: { material: { renderSize: 'vec2<f32>' } },
  gl: {
    vertex: {
      afterTransform: /* glsl */ `{
        vec4 c4 = vec4(aCentre, 1.0);
        vec3 sc = vec3(dot(skinRow0, c4), dot(skinRow1, c4), dot(skinRow2, c4));
        vec3 su = vec3(dot(skinRow0.xyz, aAxisU), dot(skinRow1.xyz, aAxisU), dot(skinRow2.xyz, aAxisU));
        vec3 sv = vec3(dot(skinRow0.xyz, aAxisV), dot(skinRow1.xyz, aAxisV), dot(skinRow2.xyz, aAxisV));
        vec4 wc = modelMatrix * vec4(sc, 1.0);
        vec3 wu = mat3(modelMatrix) * su;
        vec3 wv = mat3(modelMatrix) * sv;
        vec4 clipC = uViewProjectionMatrix * wc;
        vec4 clipU = uViewProjectionMatrix * vec4(wc.xyz + wu, 1.0);
        vec4 clipV = uViewProjectionMatrix * vec4(wc.xyz + wv, 1.0);
        vec2 ndcC = clipC.xy / clipC.w;
        vec2 du = clipU.xy / clipU.w - ndcC;
        vec2 dv = clipV.xy / clipV.w - ndcC;
        vec2 ndc = ndcC + du * aCorner.x + dv * aCorner.y;
        gl_Position = vec4(ndc * clipC.w, clipC.zw);
        vCorner = aCorner;
        vIds = aIds;
      }`,
    },
    fragment: {
      // Declared outside braces so the lighting loop (which runs between material and end) can set it.
      material: /* glsl */ `float keyShadow = 0.0;`,
      end: /* glsl */ `{
        if (dot(vCorner, vCorner) > 1.0) discard;
        outputs.ids = vec4(vIds.x, vIds.y, keyShadow, 1.0);
        outputs.nrm = vec4(normal * 0.5 + 0.5, 1.0);
      }`,
    },
  },
};

const shadowOnlyLighting = createLightingBit({
  name: 'spikeShadowOnly',
  preLighting: { gpu: '', gl: '' },
  perLight: { gpu: 'keyShadow = max(keyShadow, shadow);', gl: 'keyShadow = max(keyShadow, shadow);' },
  postLighting: { gpu: 'finalColor = albedo;', gl: 'finalColor = albedo;' },
});

// One splat as four vertices; `flat` puts every corner at the centre, so only the bit can give it area.
function splatQuads(splats: { c: number[]; r: number; mat: number; joint: number; flat?: boolean }[]) {
  const n = splats.length * 4;
  const positions = new Float32Array(n * 3), normals = new Float32Array(n * 3);
  const centre = new Float32Array(n * 3), axisU = new Float32Array(n * 3), axisV = new Float32Array(n * 3);
  const corner = new Float32Array(n * 2), ids = new Uint8Array(n * 4);
  const joints = new Uint8Array(n * 4), weights = new Float32Array(n * 4);
  const indices = new Uint16Array(splats.length * 6);
  const k = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  splats.forEach((s, i) => {
    for (let j = 0; j < 4; j++) {
      const v = i * 4 + j;
      const [cx, cy] = k[j]!;
      positions.set(s.flat ? s.c : [s.c[0]! + cx! * s.r, s.c[1]! + cy! * s.r, s.c[2]!], v * 3);
      normals.set([0, 0, 1], v * 3);
      centre.set(s.c, v * 3);
      axisU.set([s.r, 0, 0], v * 3);
      axisV.set([0, s.r, 0], v * 3);
      corner.set([cx!, cy!], v * 2);
      ids.set([s.mat, 0, 0, 255], v * 4);
      joints.set([s.joint, 0, 0, 0], v * 4);
      weights.set([1, 0, 0, 0], v * 4);
    }
    indices.set([0, 1, 2, 0, 2, 3].map((x) => x + i * 4), i * 6);
  });
  const vb = (data: Float32Array | Uint8Array, format: string, stride: number) => ({
    buffer: new Buffer({ data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST }),
    format,
    stride,
    offset: 0,
  });
  const g = new Geometry3D({
    attributes: {
      aPosition: vb(positions, 'float32x3', 12),
      aNormal: vb(normals, 'float32x3', 12),
      aJoints: vb(joints, 'uint8x4', 4),
      aWeights: vb(weights, 'float32x4', 16),
      aCentre: vb(centre, 'float32x3', 12),
      aAxisU: vb(axisU, 'float32x3', 12),
      aAxisV: vb(axisV, 'float32x3', 12),
      aCorner: vb(corner, 'float32x2', 8),
      aIds: vb(ids, 'unorm8x4', 4),
    } as any,
    indices,
    bounds3D: new Box(new Vector3(-3, -3, -3), new Vector3(3, 3, 3)),
  } as any);
  return g;
}

const ramp = [
  [0, 0, 0],
  [17, 133, 201], // material 1 lit
  [201, 74, 33], // material 2 lit
];
const rampDark = [
  [0, 0, 0],
  [9, 60, 101],
  [100, 30, 11],
];

const shadeFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: /* glsl */ `
  vec4 effect(vec2 uv) {
    vec4 ids = sampleColor(uv);
    if (ids.a < 0.5) return vec4(0.0);
    int m = int(ids.r * 255.0 + 0.5);
    bool lit = ids.b > 0.5;
    vec3 c = m == 1 ? (lit ? uLit1 : uDark1) : (lit ? uLit2 : uDark2);
    return vec4(c, 1.0);
  }`,
};

export async function runSpike(host: HTMLElement) {
  const W = 64, H = 64;
  const renderer = await autoDetectRenderer({ preference: 'webgl', width: W, height: H, resolution: 1, antialias: false, backgroundAlpha: 0 });
  host.appendChild(renderer.canvas);
  const out = RenderTexture.create({ width: W, height: H, resolution: 1, scaleMode: 'nearest' });

  const toRgb = (c: number[]) => new Float32Array(c.map((x) => x / 255));
  const uniforms = new UniformGroup({
    uLit1: { value: toRgb(ramp[1]!), type: 'vec3<f32>' },
    uLit2: { value: toRgb(ramp[2]!), type: 'vec3<f32>' },
    uDark1: { value: toRgb(rampDark[1]!), type: 'vec3<f32>' },
    uDark2: { value: toRgb(rampDark[2]!), type: 'vec3<f32>' },
  });

  class ShadePass extends Pass3D {
    readonly stage = 'afterTransparent' as const;
    readonly requiredOutputs = [idsOutput, nrmOutput];
    build(graph: RenderGraph, ctx: PassContext) {
      const target = graph.importColor(() => out.source);
      const pass = new FullscreenPass({ renderer: ctx.renderer as any, label: 'spikeShade', fragment: shadeFragment, uniforms, reads: { color: graph.getSceneOutput(idsOutput) }, writes: target });
      (pass as any).sideEffect = true;
      graph.addPass(pass);
    }
  }

  const view = new View3D({ width: W, height: H, resolution: 1, shadowQuality: 'low', passes: [new ShadePass()] } as any);
  const stage = new Container();
  stage.addChild(view);
  view.camera.mode = 'orthographic';
  view.camera.orthographicSize = 2;
  view.camera.position.set(0, 0, 10);
  view.camera.lookAt({ x: 0, y: 0, z: 0 });

  // Two joints: the root, and a child moved right by 0.5 to show skinning moves the splat.
  const ibm = new Float32Array(32);
  ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 0);
  ibm.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], 16);
  const skeleton = new Skeleton({ parent: new Int16Array([-1, 0]), joints: new Int16Array([0, 1]), inverseBindMatrices: ibm });
  skeleton.setLocalTRS(1, 0.5, 0, 0, 0, 0, 0, 1);

  const material = new BaseMaterial3D({ descriptor: { bitsGpu: [splatBit, shadowOnlyLighting], bitsGl: [splatBit, shadowOnlyLighting] } } as any);
  material.data.renderSize = [W, H];
  const geometry = splatQuads([
    { c: [-1.2, 0.8, 1], r: 0.35, mat: 1, joint: 1, flat: true }, // Q1: area only from the bit; moved by joint 1
    { c: [0.2, 0.2, 1.5], r: 0.4, mat: 1, joint: 0 }, // Q5: a real square that should cast a shadow
    { c: [0, 0, 0], r: 1.9, mat: 2, joint: 0 }, // the ground the shadow falls on
  ]);
  const mesh = new Mesh3D({ geometry, material, skeleton });
  view.root.addChild(mesh);
  const light = new DirectionalLight({ intensity: 1, castShadow: true });
  light.position.set(0, 0, 5);
  light.lookAt({ x: 0, y: 0, z: 0 });
  view.root.addChild(light);

  renderer.render({ container: stage });
  const px = renderer.extract.pixels(out);
  return { width: px.width, height: px.height, data: Array.from(px.pixels), ramp, rampDark };
}
