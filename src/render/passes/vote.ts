// The vote (spec 5.5 step 1): four scene samples per art pixel decide it, never an average, so no art pixel
// is a blend of two materials. Written after the method in cobanov's MIT post.js, on ids rather than colours.
// Two passes run the same vote: one keeps the ids, one the normal and the distance.

/** GLSL shared by both vote passes. Reads ids (colour), normals (colour 2) and depth. */
export const voteGlsl = /* glsl */ `
struct Vote { bool solid; float mat; float part; float shadow; vec3 n; float dist; };

// Distance from the camera, in world units, from a raw depth value; straight for orthographic.
float toDistance(float d) {
  float near = uDepth.x, far = uDepth.y;
  if (uDepth.z > 0.5) return near + (far - near) * d;
  float z = d * 2.0 - 1.0;
  return 2.0 * near * far / (far + near - z * (far - near));
}

Vote vote(vec2 cell) {
  vec4 ids[4]; vec3 nrm[4]; float dist[4];
  int covered = 0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(float(i - (i / 2) * 2), float(i / 2));
    vec2 uv = (cell * 2.0 + o + 0.5) / (uArt * 2.0);
    ids[i] = sampleColor(uv);
    nrm[i] = sampleColor2(uv).xyz * 2.0 - 1.0;
    dist[i] = toDistance(sampleDepth(uv));
    if (ids[i].a > 0.5) covered++;
  }
  Vote v;
  v.solid = covered >= 2;
  v.mat = 0.0; v.part = 0.0; v.shadow = 1.0; v.n = vec3(0.0, 0.0, 1.0); v.dist = uDepth.y;
  if (!v.solid) return v;
  // The (material, part) pair most samples hold; ties go to the nearest.
  int best = -1; int bestVotes = 0; float bestDist = 1e9;
  for (int i = 0; i < 4; i++) {
    if (ids[i].a < 0.5) continue;
    int votes = 0;
    for (int j = 0; j < 4; j++)
      if (ids[j].a > 0.5 && abs(ids[j].r - ids[i].r) < 0.002 && abs(ids[j].g - ids[i].g) < 0.002) votes++;
    if (votes > bestVotes || (votes == bestVotes && dist[i] < bestDist)) { best = i; bestVotes = votes; bestDist = dist[i]; }
  }
  vec3 n = vec3(0.0); float lit = 0.0; float near = 1e9; float count = 0.0;
  for (int i = 0; i < 4; i++) {
    if (ids[i].a < 0.5 || abs(ids[i].r - ids[best].r) > 0.002 || abs(ids[i].g - ids[best].g) > 0.002) continue;
    n += nrm[i]; lit += ids[i].b; near = min(near, dist[i]); count += 1.0;
  }
  v.mat = floor(ids[best].r * 255.0 + 0.5);
  v.part = floor(ids[best].g * 255.0 + 0.5);
  v.shadow = lit * 2.0 >= count ? 1.0 : 0.0;
  v.n = normalize(n);
  v.dist = near;
  return v;
}

vec2 octEncode(vec3 n) {
  n /= abs(n.x) + abs(n.y) + abs(n.z);
  vec2 e = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
  return e * 0.5 + 0.5;
}
`;

/** Ids: material, part, shadow, solid. */
export const voteIdsFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: `${voteGlsl}
vec4 effect(vec2 uv) {
  Vote v = vote(floor(uv * uArt));
  if (!v.solid) return vec4(0.0);
  return vec4(v.mat / 255.0, v.part / 255.0, v.shadow, 1.0);
}`,
};

/** Normal (two octahedral bytes) and distance (16 bits over the camera's depth range). */
export const voteShapeFragment = {
  gpu: 'fn effect(uv: vec2<f32>) -> vec4<f32> { return vec4<f32>(0.0); }',
  gl: `${voteGlsl}
vec4 effect(vec2 uv) {
  Vote v = vote(floor(uv * uArt));
  if (!v.solid) return vec4(0.0);
  float t = clamp((v.dist - uDepth.x) / (uDepth.y - uDepth.x), 0.0, 1.0) * 65535.0;
  float hi = floor(t / 256.0);
  return vec4(octEncode(v.n), hi / 255.0, (floor(t) - hi * 256.0) / 255.0);
}`,
};
