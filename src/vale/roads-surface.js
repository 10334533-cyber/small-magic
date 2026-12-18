// Lay a single course from the market street onto the bridge. Both
// materials use the same world projection, stone palette and joints.
export const SETTS = /* glsl */ `
  uniform sampler2D tValeSetts;
  const mat2 settCourse = mat2(0.144, -0.008, 0.008, 0.144);
  vec2 settUV(vec2 xz, float warp, float wear) {
    return settCourse * xz + vec2(warp, wear) * vec2(0.009, 0.004);
  }
  vec3 settColor(vec4 stone, float warp, float wear, vec2 ink, vec2 strokes) {
    float top = smoothstep(0.176, 0.557, stone.r);
    float sunward = dot(stone.gb - 0.502, uSun.xz);
    float fleck = dot(strokes - 0.5, vec2(0.31, 0.193)) + dot(ink - 0.5, vec2(0.11, 0.15));
    float wash = smoothstep(0.21, 0.78, warp * 0.69 + wear * 0.31 + fleck);
    vec3 tint = mix(vec3(0.25, 0.222, 0.233), vec3(0.437, 0.334, 0.243), stone.a);
    tint *= (0.51 + 0.64 * stone.r + 0.8 * sunward) * (0.79 + 0.322 * wash + fleck);
    tint += vec3(0.486, 0.31, 0.143) * max(0.0, sunward - 0.027);
    // Little cushions of moss and ochre lichen in the open joints.
    float moss = 0.45 * wear + 0.21 * stone.a + 0.34 * ink.r + fleck + (ink.g - 0.5) * 0.37;
    float sprig = smoothstep(0.557, 0.739, moss);
    vec3 seam = mix(vec3(0.131, 0.097, 0.074), vec3(0.181, 0.223, 0.042), sprig);
    return mix(seam * (0.7 + 0.47 * wash), tint, top);
  }
`;

// Part of the district's existing material. Decks are pitched in short,
// independently destructible pieces. Keep wear continuous and filter the
// smaller features separately so broad marks survive a grazing view.
export const BRIDGE_PAINT = /* glsl */ `
  ${SETTS}
  float cartPolish(float across, float wash, float width) {
    float wheel = abs(abs(across) - 0.86 + (wash - 0.5) * 0.13);
    return (1.0 - smoothstep(0.035, 0.29, wheel)) * (1.0 - smoothstep(0.16, 0.48, width));
  }
  vec3 bridgeSetts(vec2 xz, vec2 dx, vec2 dy, float side, float span, inout vec3 normal) {
    // The ramp can cover a metre along the ray but only a few centimetres
    // across it. Explicit gradients let the same anisotropic sampler that
    // serves the street preserve detail along the shorter axis.
    vec2 pixel = vec2(length(dx), length(dy));
    float depth = max(pixel.x, pixel.y);
    float warp = mix(aNoise(xz * 0.67), 0.5, smoothstep(0.55, 1.71, depth));
    float wear = mix(aNoise(xz * 1.3), 0.5, smoothstep(0.31, 0.88, depth));
    vec4 stone = textureGrad(tValeSetts, settUV(xz, warp, wear), settCourse * dx, settCourse * dy);
    vec3 stonework = settColor(stone, warp, wear, vec2(0.5), vec2(0.5));
    normal.xz += (stone.gb - 0.502) * 0.67;
    normal = normalize(normal);
    float carts = cartPolish(side, warp, min(pixel.x, pixel.y));
    float edge = 1.0 - smoothstep(0.34, 0.99, span * 0.5 - abs(side) + (wear - 0.5) * 0.21);
    return stonework * (0.939 - 0.184 * edge + vec3(0.167, 0.149, 0.117) * carts);
  }
  vec3 bridgePlanks(vec3 base, vec2 deck, vec2 pixel, float span) {
    // Timber runs across the bridge. Filter nail-width joints before
    // individual boards, then leave the broader wheel and rain marks.
    float t = deck.x / 0.236;
    float board = houseRand(vec2(floor(t), 6.8));
    float gap = min(fract(t), 1.0 - fract(t)) * 0.236;
    float joint = 1.0 - smoothstep(0.001, 0.012 + pixel.x * 0.35, gap);
    float grain = 1.0 - smoothstep(0.035, 0.152, pixel.x);
    float course = 1.0 - smoothstep(0.086, 0.245, pixel.x);
    vec4 timber = trowel(deck.yx * vec2(0.309, 0.511) + vec2(2.72, 0.759) * board, 0.473 * max(pixel.x, pixel.y));
    base *= 0.943 + (board - 0.5) * 0.314 * course - 0.41 * joint * grain;
    base *= 1.0 + course * (0.987 * timber.b + 0.24 * timber.r + 0.172 * timber.a);
    float rain = smoothstep(0.35, 0.97, span * 0.5 - abs(deck.y));
    float carts = cartPolish(deck.y, 0.5 + 0.29 * sin(deck.x * 0.78), pixel.y);
    return base * (0.789 + 0.207 * rain + vec3(0.14, 0.16, 0.18) * carts);
  }
`;
