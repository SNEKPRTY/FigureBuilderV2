// What the scene draw writes besides colour (spec 5.4): 8-bit, so no float target and no phone ruled out.
import type { SceneOutput } from '@pixi/3d';

/** Material id, part id, key-light shadow (0 shadowed, 1 lit), coverage. */
export const idsOutput: SceneOutput = { name: 'lookIds', format: 'rgba8unorm', clearValue: [0, 0, 0, 0] };
/** World normal, packed from -1..1 into 0..1. */
export const nrmOutput: SceneOutput = { name: 'lookNrm', format: 'rgba8unorm', clearValue: [0, 0, 0, 0] };
