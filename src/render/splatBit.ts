// The splat shader bit: draws each splat's four vertices as the screen ellipse of its disc, opaque.
//
// The covariance projection in `afterTransform` (the Jacobian, the 2D covariance, its eigenvectors and
// the corner offsets) is ported from Spark, github.com/sparkjsdev/spark at f94964a,
// src/shaders/splatVertex.glsl, under this notice:
//
// The MIT License
//
// Copyright © 2025 WORLD LABS TECHNOLOGIES, INC.
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in
// all copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
// THE SOFTWARE.
//
// Everything else here is written fresh: the skinning of the centre and axes with the engine's own bone
// rows, the hard cut-off disc, and the scene outputs. WebGL2 only for the look test (spec 3, choice 5).
import type { ShaderBit } from '@pixi/3d';
import { idsOutput, nrmOutput } from './outputs';

export const splatBit: ShaderBit = {
  name: 'lookSplat',
  attributes: { aCentre: 'float32x3', aAxisU: 'float32x3', aAxisV: 'float32x3', aIds: 'unorm8x4' },
  interStage: { vCorner: 'vec2<f32>', vIds: 'vec2<f32>', vSplatNormal: 'vec3<f32>' },
  outputs: { [idsOutput.name]: 'vec4<f32>', [nrmOutput.name]: 'vec4<f32>' },
  bindings: { material: { renderSize: 'vec2<f32>', minRadius: 'f32', backMargin: 'f32', hidePart: 'f32' } },
  gl: {
    vertex: {
      afterTransform: /* glsl */ `{
        // Skin the centre and the disc's two half-axes with the blended bone rows the engine just used.
        vec4 c4 = vec4(aCentre, 1.0);
        vec3 sc = vec3(dot(skinRow0, c4), dot(skinRow1, c4), dot(skinRow2, c4));
        vec3 su = vec3(dot(skinRow0.xyz, aAxisU), dot(skinRow1.xyz, aAxisU), dot(skinRow2.xyz, aAxisU));
        vec3 sv = vec3(dot(skinRow0.xyz, aAxisV), dot(skinRow1.xyz, aAxisV), dot(skinRow2.xyz, aAxisV));
        vec4 worldCentre = modelMatrix * vec4(sc, 1.0);
        mat3 toView = mat3(uViewMatrix) * mat3(modelMatrix);
        vec3 viewCenter = (uViewMatrix * worldCentre).xyz;
        vec3 vu = toView * su;
        vec3 vv = toView * sv;
        vec3 vn = normalize(cross(vu, vv));
        bool isOrthographic = uProjectionMatrix[3][3] > 0.5;
        vec3 toEye = isOrthographic ? vec3(0.0, 0.0, 1.0) : normalize(-viewCenter);
        vec4 clipCenter = uProjectionMatrix * vec4(viewCenter, 1.0);
        vSplatNormal = worldNormal;
        vIds = aIds.xy;
        vCorner = aIds.zw * 2.0 - 1.0;
        bool hidden = abs(aIds.y * 255.0 - material.hidePart) < 0.5; // a part switched off, such as the ground
        if (hidden || dot(vn, toEye) < -material.backMargin || (!isOrthographic && viewCenter.z >= 0.0)) {
          gl_Position = vec4(0.0, 0.0, 2.0, 1.0); // facing away by more than the margin: dropped
        } else {
          // Spark: the Jacobian of the projection at the centre, and the 2D covariance it gives.
          mat3 cov3D = outerProduct(vu, vu) + outerProduct(vv, vv);
          vec2 focal = 0.5 * material.renderSize * vec2(uProjectionMatrix[0][0], uProjectionMatrix[1][1]);
          mat3 J;
          if (isOrthographic) {
            J = mat3(focal.x, 0.0, 0.0, 0.0, focal.y, 0.0, 0.0, 0.0, 0.0);
          } else {
            float invZ = 1.0 / viewCenter.z;
            vec2 J1 = focal * invZ;
            vec2 J2 = -(J1 * viewCenter.xy) * invZ;
            J = mat3(J1.x, 0.0, J2.x, 0.0, J1.y, J2.y, 0.0, 0.0, 0.0);
          }
          mat3 cov2D = transpose(J) * cov3D * J;
          float a = cov2D[0][0];
          float d = cov2D[1][1];
          float b = cov2D[0][1];
          float det = a * d - b * b;
          float eigenAvg = 0.5 * (a + d);
          float halfDiagDiff = 0.5 * (a - d);
          float eigenDelta = sqrt(halfDiagDiff * halfDiagDiff + b * b);
          float eigen1 = eigenAvg + eigenDelta;
          float eigen2 = max(0.0, det / max(eigen1, 1e-12));
          vec2 eigenVec1Unnorm = (halfDiagDiff >= 0.0) ? vec2(eigenDelta + halfDiagDiff, b) : vec2(b, eigenDelta - halfDiagDiff);
          float eigenVec1Len2 = dot(eigenVec1Unnorm, eigenVec1Unnorm);
          vec2 eigenVec1 = (eigenVec1Len2 > 0.0) ? eigenVec1Unnorm * inversesqrt(eigenVec1Len2) : vec2(1.0, 0.0);
          // Clockwise from the first axis, as Spark has it: the corners then wind the way the engine keeps (front faces).
          vec2 eigenVec2 = vec2(eigenVec1.y, -eigenVec1.x);
          // The disc's edge is one "standard deviation" out; a floor on the radius stops lone splats flickering.
          float scale1 = max(material.minRadius, sqrt(eigen1));
          float scale2 = max(material.minRadius, sqrt(eigen2));
          vec2 pixelOffset = vCorner.x * eigenVec1 * scale1 + vCorner.y * eigenVec2 * scale2;
          vec2 ndcOffset = (2.0 / material.renderSize) * pixelOffset;
          vec3 ndcCenter = clipCenter.xyz / clipCenter.w;
          gl_Position = vec4((ndcCenter.xy + ndcOffset) * clipCenter.w, clipCenter.zw);
        }
      }`,
    },
    fragment: {
      // Declared outside braces so the light loop, which runs between the material and end slots, can set it.
      material: /* glsl */ `float keyShadow = 0.0;`,
      end: /* glsl */ `{
        if (dot(vCorner, vCorner) > 1.0) discard;
        outputs.${idsOutput.name} = vec4(vIds, keyShadow, 1.0);
        outputs.${nrmOutput.name} = vec4(normalize(vSplatNormal) * 0.5 + 0.5, 1.0);
      }`,
    },
  },
};
