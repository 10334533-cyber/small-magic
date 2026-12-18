// The sun and small contact shadows share the final scene pass. A quality
// change is a uniform update, including Auto stepping down after a slow draw.
// The normal is reconstructed against the nearer plane at a discontinuity.
// The depth samples are taken at pixel centers to avoid dark silhouette halos.
export function shaftCount(quality) {
  return quality === 'low' ? 8 : quality === 'medium' ? 16 : 24;
}
export const CONTACT = /* glsl */ `
  // xy are reciprocal projection scales. zw are the near and far planes.
  uniform vec4 uValeView;
  uniform float uContact;
  uniform int uSunSteps;
  float distanceInView(vec2 uv) {
    float t = textureLod(tDepth, uv, 0.0).r;
    return uValeView.z * uValeView.w / (uValeView.w + (uValeView.z - uValeView.w) * t);
  }
  vec3 viewPoint(vec2 uv, float depth) {
    return vec3((uv * 2.0 - 1.0) * uValeView.xy, -1.0) * depth;
  }
  vec3 tangentAt(vec2 uv, vec3 p, vec2 stepUV) {
    float plus = distanceInView(uv + stepUV);
    float minus = distanceInView(uv - stepUV);
    return abs(plus + p.z) < abs(minus + p.z)
      ? viewPoint(uv + stepUV, plus) - p
      : p - viewPoint(uv - stepUV, minus);
  }
  float shadeAt(vec2 uv, vec3 p, vec3 normal, vec2 offset) {
    vec2 st = uv + round(offset) / uSize;
    vec3 to = viewPoint(st, distanceInView(st)) - p;
    float d2 = dot(to, to);
    // Ink a soft contact between nearby surfaces. The bias grows slowly with
    // distance to keep the depth slope of smooth surfaces out of the result.
    float h = (dot(normal, to) - (.008 - .00045 * p.z)) * inversesqrt(max(d2, .00001));
    return max(0.0, h - .085) * max(0.0, 1.0 - d2 * 1.4);
  }
  float contactInView(vec2 pos) {
    vec2 uv = (floor(pos * uSize) + .5) / uSize;
    float z = distanceInView(uv);
    if (z > 64.0 || z < .32) return 0.0;
    vec3 p = viewPoint(uv, z);
    vec3 dx = tangentAt(uv, p, vec2(1.0 / uSize.x, 0.0));
    vec3 dy = tangentAt(uv, p, vec2(0.0, 1.0 / uSize.y));
    vec3 n = normalize(cross(dx,dy));
    // Interleave angles and radii across screen pixels. Fixed screen
    // positions avoid a temporal crawl in still scenes. Staggered concentric
    // rings break up repeated silhouettes without adding depth reads.
    float radius = clamp(.198 * uSize.y / (uValeView.y * z), 3.0, .030 * uSize.y);
    float phi=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    float shift=fract(52.982*fract(dot(gl_FragCoord.yx,vec2(.06711056,.00583715))));
    float ao = 0.0;
    vec2 axis = vec2(cos(phi*1.047198),sin(phi*1.047198));
    for (int k = 0; k < 6; k++) {
      vec2 a = axis * radius;
      float inner = shadeAt(uv, p, n, a * (.202+.277*shift));
      vec2 across = mat2(.8660254,.5,-.5,.8660254)*a;
      float outer = shadeAt(uv, p, n, across * (1.088-.456*shift));
      ao += .59*inner+.42*outer+.316*max(inner,outer);
      axis = mat2(.5,.8660254,-.8660254,.5) * axis;
      shift=fract(shift+.618034);
    }
    return min(.44, ao * uContact / 6.0) * (1.0 - smoothstep(35.0,64.0,z));
  }
`;
