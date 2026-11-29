// The splat material: the splat bit plus a lighting bit that only records the key light's shadow.
import { BaseMaterial3D, createLightingBit } from '@pixi/3d';
import { splatBit } from './splatBit';

const shadowOnly = createLightingBit({
  name: 'lookShadowOnly',
  preLighting: { gpu: '', gl: '' },
  perLight: { gpu: '', gl: 'keyShadow = max(keyShadow, shadow);' },
  postLighting: { gpu: '', gl: 'finalColor = albedo;' },
});

export function splatMaterial() {
  const m = new BaseMaterial3D({ descriptor: { bitsGpu: [splatBit, shadowOnly], bitsGl: [splatBit, shadowOnly] } } as never);
  m.data.renderSize = [2, 2];
  m.data.minRadius = 0.7;
  m.data.backMargin = 0.15;
  m.data.hidePart = -1;
  return m;
}
