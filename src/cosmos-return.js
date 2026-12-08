// The breath travels from the caster's feet. The banks take its impulse, lift, and shed their light.
export const RETURN_SECONDS = 3;
const reach = 34, horizon = 0.94;

export function windRadius(phase, limit) {
  return Math.min(limit, reach * phase / Math.max(0.001, horizon - phase));
}

export const FIRMAMENT_RETURN = /* glsl */ `
  uniform vec4 uReturn;
  float firmamentArrival(float distanceOut) {
    return ${horizon} * distanceOut / (distanceOut + ${reach.toFixed(1)});
  }
  float firmamentOrder(vec3 offset) {
    float reach = length(offset * vec3(1.0, 0.76, 1.0));
    float ripple = sin(dot(offset, vec3(0.083, 0.057, -0.073))) * sin(dot(offset, vec3(0.041, -0.075, 0.063)));
    return firmamentArrival(reach) + 0.018 * ripple;
  }
  float firmamentWindBound() {
    return uReturn.w <= 0.0 ? 0.0 : 11.8 * smoothstep(0.0, 0.21, uReturn.w);
  }
  vec3 firmamentWind(vec3 world) {
    if (uReturn.w <= 0.0) return vec3(0.0);
    vec3 offset = world - uReturn.xyz;
    float age = ${RETURN_SECONDS.toFixed(1)} * max(0.0, uReturn.w - firmamentOrder(offset));
    if (age <= 0.0) return vec3(0.0);
    vec2 radial = offset.xz / max(length(offset.xz), 1.0);
    vec2 side = vec2(-radial.y, radial.x);
    float eddy = sin(dot(offset, vec3(0.17, 0.09, -0.11)) + 2.4 * age);
    float curl = sin(dot(offset, vec3(-0.09, 0.13, 0.16)) - 1.3 * age);
    float run = 1.0 - exp(-2.75 * age);
    vec2 drift = radial * (0.70 + 0.14 * curl) + side * (0.19 * eddy);
    float lift = 0.26 + 0.14 * eddy + 0.07 * curl;
    return vec3(drift.x, lift, drift.y) * run * run * firmamentWindBound();
  }
  vec3 firmamentWindSource(vec3 world) {
    if (uReturn.w <= 0.0) return world;
    vec3 first = firmamentWind(world);
    return world - mix(first, firmamentWind(world - first), 0.72);
  }
  float firmamentLight(vec3 world) {
    if (uReturn.w <= 0.0) return 1.0;
    float start = firmamentOrder(world - uReturn.xyz);
    return 1.0 - smoothstep(max(0.0, start + 0.045), min(1.0, start + 0.33), uReturn.w);
  }`;
