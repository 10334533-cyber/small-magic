// Astral Firmament: the fifth Domain (domain.js), called by pressing 5 while the Domain is held.
//
// An immense celestial dome opens over the battlefield in flowing veils of nebula and stardust. The day drains into
// velvet cosmic night lit only by starlight; above the dark silhouettes of the land and towers burn two vast deep-space
// nebulae (Orion's rose-magenta heart veiled behind dark dust beside sapphire diffraction stars, and the Helix's azure
// eye ringed in fiery amber-crimson), crossed by a dusty Milky Way. All through the sky, hundreds of 3D stars drift
// within sight, gleaming and detaching in graceful homing comet arcs to strike whatever is against the caster.
// Constellations are written in all quarters, and are written anew about whoever journeys from them. Near at hand
// drift folds of auroral light and little clouds of the same dust as makes the sky. All are given back to the day.
import * as THREE from 'three';
import { AIR } from './air.js';
import { createCosmosAir, ADD, OVER, COSMOS_TOOLS, MANDALA_R, WAVE_R } from './cosmos-air.js';
import { FIRMAMENT_RETURN, RETURN_SECONDS, windRadius } from './cosmos-return.js';

const R_DEFAULT = 52;
const OPEN = 2.2;
const FALL = 2.2;
const BLOOM_AT = 0.45;
const IGNITE_AT = 1.55;
const IGNITE_STEP = 0.105;
const NOVA_FALL = 0.42;
const SKY_R = 4500;
const HELIX_AT = 8.15, HELIX_CHARGE = 2.55, HELIX_DROP = 2.80, HELIX_AFTER = 1.65;
const HELIX_RELEASE = HELIX_AT + HELIX_CHARGE, HELIX_HUSH = HELIX_DROP + HELIX_AFTER;
const HELIX_DISTANCE = 139, HELIX_AIM_LOCK = 1.03;
// (the lesser stars give their place to the descending dwarf; their own season, and the hand's time at the end, are kept whole)
const STAR_SEASON = 15.0, LIVE = STAR_SEASON + HELIX_HUSH;
const RETURN_LEAD = RETURN_SECONDS - FALL;
const PILLARS_AT = 10.72 + HELIX_HUSH, PILLARS_GROW = 2.28, PILLARS_LOCK = 0.24, PILLARS_CLOSE = 2.39, PILLARS_HIT = 3.38, PILLARS_END = 4.22;
const PILLARS_STARS_BORN = 0.76, PILLARS_STARS_END = 4.61;
const BUTTERFLY_SPREAD = 1.12, BUTTERFLY_LIFE = 3.06;
const PILLARS_WAVE_GAP = 0.22, PILLARS_WAVE_LIFE = 0.72;

const MAX_STARS = 520;
const MAX_LINES = 180;
const MAX_TRAILS = 1800;
const MAX_RINGS = 28;
const AMBIENT_COUNT = 320;
// (the stars stand over the whole map: a field of them fixed in the world, this far about the eye each way (m), wrapped as it goes)
const FIELD_R = 85;
const MAX_HOMING = 96;

// (whoever it is for is bombarded, as in the quick Shrine: « pas assez rapide, fais comme le domaine rapide du shrine,
// il faut bombarder la cible ». How long between two stars as it begins, and once it is at its height (s); how much of
// its span it takes to come to that; what one star takes from a boss, and from the rival: what one of Zoltraak's beams took, which now takes what a
// star did: « échange les dégats du domaine et zoltraak », « le zoltraak fait trop de dégats et le domaine pas assez »)
const STAR_FIRST = 0.16, STAR_LAST = 0.04, STAR_RISE = 0.3, STAR_DMG = 10, STAR_DMG_RIVAL = 2.5;
const STAR_FLY = 96;
const STAR_TURN = 6.5;
const STAR_TURN_MORE = 15.0;
const STAR_LONGEST = 2.4;
const STAR_CLOSE = 7.5;
const STAR_HIT = 1.25;
const TRAIL_LIFE = 0.55;
const PEARL = [0.95, 0.94, 1.0];
const SAPPHIRE = [0.33, 0.58, 1.0];
const ICE = [0.45, 0.90, 1.0];
const CHAMPAGNE = [1.0, 0.83, 0.57];
const ROSE_PEARL = [1.0, 0.73, 0.87];
const STAR_PALETTE = [SAPPHIRE, PEARL, CHAMPAGNE, ROSE_PEARL, [0.66, 0.83, 1.0]];
const BREATH_COLOURS = [SAPPHIRE, ICE, PEARL];
const ORION_BELT = [3, 4, 5];
const COMET = { kind: 'cosmos', dmgBoss: STAR_DMG, dmgRival: STAR_DMG_RIVAL, push: 2.0 };
const BELT_STAR = { kind: 'orion', dmgBoss: 26, dmgRival: 2.2, push: 5, blast: 1.5 };
const DIPPER_STAR = { kind: 'ursa', dmgBoss: 19, dmgRival: 1.6, push: 4, blast: 1.2, spread: 0.55 };
const CROWN_STAR = { kind: 'cassiopeia', dmgBoss: 18, dmgRival: 1.5, push: 2.5, spread: 0.85 };
const BREATH_STAR = { kind: 'draco', dmgBoss: 15, dmgRival: 1.3 };

const AUTO_WAKE = 2.45;
const CON_COOL = 5.5;
const AIM_CONE = Math.cos(18 * Math.PI / 180);
const TOUCH_REACH = 13.5;
const RECHART = 41;
const COMET_ECHO = { ...COMET, spread: 0.33 };
const COMET_FAN = { ...COMET, spread: 0.72 };
const COMET_DIVE = { ...COMET, spread: 0.21 };

const COSMOS_NIGHT = {
  uHaze: [0.014, 0.012, 0.038],
  uHazeSun: [0.045, 0.024, 0.068],
  uSkyCol: [0.11, 0.14, 0.34],
  uSunCol: [0.80, 0.86, 1.08],
  uG1: [0.020, 0.032, 0.065],
  uG2: [0.032, 0.044, 0.085],
  uG3: [0.055, 0.052, 0.095],
  uG4: [0.012, 0.022, 0.048],
  uEarth: [0.038, 0.032, 0.058],
};

// Real astronomical constellations: positions in local normalized coordinates [-1, 1] with subtle Z parallax.
const CONSTELLATION_DEFS = [
  {
    key: 'orion',
    name: 'Orion',
    powerName: 'Arrow of Orion',
    az: -0.46,
    dist: 24.0,
    height: 14.8,
    scale: 6.2,
    col: [0.42, 0.78, 1.0],
    accent: [1.0, 0.76, 0.35],
    // Betelgeuse, Bellatrix, Meissa, Alnitak, Alnilam, Mintaka, Saiph, Rigel, Bow top/mid/bot, raised arm
    stars: [
      [-0.32, 0.48, 0.40, 1.45, [1.0, 0.68, 0.38]],
      [0.28, 0.44, -0.30, 1.15, [0.76, 0.88, 1.0]],
      [0.00, 0.72, 0.12, 0.90, [0.85, 0.92, 1.0]],
      [-0.14, 0.04, 0.48, 1.18, [0.72, 0.90, 1.0]],
      [0.00, 0.08, 0.22, 1.24, [0.82, 0.94, 1.0]],
      [0.14, 0.12, -0.08, 1.15, [0.75, 0.90, 1.0]],
      [-0.24, -0.52, -0.22, 1.05, [0.80, 0.90, 1.0]],
      [0.34, -0.48, 0.50, 1.48, [0.64, 0.86, 1.0]],
      [0.66, 0.46, 0.30, 0.88, [0.95, 0.86, 0.70]],
      [0.72, 0.18, 0.42, 0.92, [0.95, 0.90, 0.78]],
      [0.62, -0.12, 0.20, 0.86, [0.90, 0.86, 0.78]],
      [-0.44, 0.92, -0.28, 0.84, [1.0, 0.82, 0.65]],
    ],
    edges: [
      [0, 2], [2, 1], [0, 1], [0, 3], [1, 5], [3, 4], [4, 5],
      [3, 6], [5, 7], [6, 7], [1, 9], [8, 9], [9, 10], [0, 11],
    ],
  },
  {
    key: 'ursa',
    name: 'Ursa Major',
    powerName: 'Weight of the Seven Stars',
    az: 0.49,
    dist: 24.0,
    height: 15.6,
    scale: 6.4,
    col: [1.0, 0.82, 0.42],
    accent: [0.58, 0.44, 1.0],
    // Dubhe, Merak, Phecda, Megrez, Alioth, Mizar, Alkaid
    stars: [
      [-0.68, 0.42, 0.30, 1.32, [1.0, 0.84, 0.55]],
      [-0.65, -0.08, -0.20, 1.18, [0.85, 0.92, 1.0]],
      [-0.24, -0.20, 0.40, 1.15, [0.88, 0.92, 1.0]],
      [-0.14, 0.24, -0.12, 1.02, [0.92, 0.92, 1.0]],
      [0.22, 0.30, 0.30, 1.28, [0.84, 0.90, 1.0]],
      [0.52, 0.36, -0.28, 1.22, [0.88, 0.92, 1.0]],
      [0.84, 0.14, 0.20, 1.30, [0.76, 0.88, 1.0]],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  {
    key: 'cassiopeia',
    name: 'Cassiopeia',
    powerName: 'Crown of Nova',
    az: 0.04,
    dist: 22.0,
    height: 18.6,
    scale: 5.5,
    col: [1.0, 0.48, 0.84],
    accent: [0.46, 0.90, 1.0],
    // Caph, Schedar, Gamma Cas, Ruchbah, Segin
    stars: [
      [-0.78, 0.28, 0.30, 1.18, [0.96, 0.92, 0.82]],
      [-0.40, -0.32, -0.30, 1.32, [1.0, 0.78, 0.52]],
      [0.02, 0.22, 0.40, 1.36, [0.72, 0.90, 1.0]],
      [0.42, -0.26, -0.20, 1.16, [0.86, 0.92, 1.0]],
      [0.80, 0.36, 0.28, 1.12, [0.76, 0.86, 1.0]],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  {
    key: 'scorpius',
    name: 'Scorpius',
    powerName: 'Sting of Antares',
    az: -1.46,
    dist: 23.5,
    height: 13.8,
    scale: 6.2,
    col: [1.0, 0.30, 0.24],
    accent: [1.0, 0.74, 0.28],
    // Graffias, Dschubba, Pi Sco, Antares, Tau, Epsilon, Mu, Zeta, Sargas, Shaula, Lesath
    stars: [
      [-0.58, 0.56, 0.30, 1.06, [0.82, 0.90, 1.0]],
      [-0.50, 0.32, -0.20, 1.12, [0.80, 0.88, 1.0]],
      [-0.42, 0.08, 0.22, 0.96, [0.82, 0.88, 1.0]],
      [-0.22, 0.26, 0.50, 1.62, [1.0, 0.36, 0.20]],
      [-0.10, 0.08, 0.10, 0.95, [0.92, 0.76, 0.68]],
      [0.08, -0.22, -0.28, 1.08, [1.0, 0.74, 0.45]],
      [0.22, -0.46, 0.22, 0.98, [0.88, 0.90, 1.0]],
      [0.48, -0.62, -0.20, 1.02, [1.0, 0.82, 0.62]],
      [0.66, -0.44, 0.38, 1.10, [1.0, 0.88, 0.68]],
      [0.62, -0.14, 0.30, 1.38, [0.76, 0.92, 1.0]],
      [0.50, -0.18, 0.12, 1.05, [0.82, 0.90, 1.0]],
    ],
    edges: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10]],
  },
  {
    key: 'draco',
    name: 'Draco',
    powerName: 'Breath of Draco',
    az: 1.50,
    dist: 23.5,
    height: 14.8,
    scale: 6.4,
    col: [0.37, 0.78, 1.0],
    accent: [0.68, 0.56, 1.0],
    // Eltanin, Rastaban, Kuma, Grumium, Athebyne, Aldhibah, Edasich, Thuban, Kappa, Giausar
    stars: [
      [-0.64, 0.42, 0.40, 1.36, [1.0, 0.72, 0.44]],
      [-0.82, 0.28, -0.20, 1.15, [0.98, 0.84, 0.62]],
      [-0.78, 0.02, 0.22, 0.96, [0.72, 0.96, 0.96]],
      [-0.56, 0.12, -0.30, 1.02, [0.92, 0.88, 0.78]],
      [-0.24, 0.38, 0.30, 1.08, [0.76, 0.94, 0.94]],
      [0.06, 0.56, -0.20, 1.12, [0.82, 0.96, 1.0]],
      [0.32, 0.24, 0.40, 1.04, [0.94, 0.86, 0.66]],
      [0.52, -0.10, -0.30, 1.18, [0.78, 0.96, 1.0]],
      [0.72, -0.36, 0.20, 0.98, [0.76, 0.92, 1.0]],
      [0.88, -0.18, -0.12, 0.96, [0.92, 0.78, 0.66]],
    ],
    edges: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9]],
  },
  {
    key: 'lyra', name: 'Lyra', powerName: 'Echo of Vega',
    az: 2.22, dist: 23, height: 15.8, scale: 5.2, col: [0.74, 0.49, 1.0], accent: ICE,
    volley: [4, 0.15, COMET_ECHO],
    stars: [
      [-0.38, 0.78, 0.22, 1.58, PEARL], [-0.16, 0.37, -0.22, 0.92, ICE],
      [0.45, 0.24, 0.26, 1.03, SAPPHIRE], [-0.34, -0.43, 0.33, 1.08, ROSE_PEARL],
      [0.31, -0.53, -0.18, 1.29, CHAMPAGNE], [-0.61, 0.62, -0.16, 0.76, PEARL],
    ],
    edges: [[0, 1], [0, 5], [1, 2], [2, 4], [4, 3], [3, 1]],
  },
  {
    key: 'cygnus', name: 'Cygnus', powerName: 'Wings of Deneb',
    az: 3.08, dist: 26, height: 17.1, scale: 6.3, col: [0.37, 1.0, 0.80], accent: SAPPHIRE,
    volley: [6, 0.065, COMET_FAN],
    stars: [
      [0.12, 0.85, 0.20, 1.50, PEARL], [0.02, 0.10, -0.08, 1.15, ICE],
      [-0.14, -0.70, 0.45, 1.08, CHAMPAGNE], [-0.50, 0.17, -0.32, 1.04, SAPPHIRE],
      [0.55, -0.06, 0.17, 1.15, ICE], [-0.88, 0.40, 0.28, 0.86, PEARL],
      [0.94, 0.12, -0.25, 0.91, SAPPHIRE],
    ],
    edges: [[0, 1], [1, 2], [1, 3], [3, 5], [1, 4], [4, 6]],
  },
  {
    key: 'aquila', name: 'Aquila', powerName: 'Dive of Altair',
    az: -2.30, dist: 23.8, height: 14.7, scale: 5.9, col: [1.0, 0.63, 0.38], accent: ROSE_PEARL,
    volley: [3, 0.078, COMET_DIVE],
    stars: [
      [0.29, 0.54, 0.33, 1.47, PEARL], [0.44, 0.76, -0.20, 0.95, CHAMPAGNE],
      [0.11, 0.31, 0.16, 1.07, PEARL], [-0.12, 0.04, -0.15, 1.10, ROSE_PEARL],
      [-0.80, 0.23, 0.28, 0.98, CHAMPAGNE], [-0.53, -0.65, 0.25, 1.12, PEARL],
      [0.64, -0.37, -0.40, 0.98, SAPPHIRE],
    ],
    edges: [[1, 0], [0, 2], [2, 3], [3, 4], [3, 5], [3, 6]],
  },
];
const igniteTime = (i) => IGNITE_AT + Math.min(i, 4) * IGNITE_STEP + Math.max(i - 4, 0) * 0.073;

// Deep-space sky vault shader: world-anchored Galactic band, Orion Nebula M42,
// distant spiral galaxies, optical diffraction stars, and flowing nebula reveal/dissolve veil.
const SKY_FRAG = /* glsl */ `
uniform float uTime;
uniform float uOpen;
uniform float uBloom;
uniform float uPulse;
uniform vec3 uOrionDir;
uniform vec3 uOrionU;
uniform vec3 uOrionV;
uniform vec3 uGalN;
uniform vec3 uGalU;
uniform vec3 uGalV;
uniform float uNebS;
uniform float uMW;
uniform float uNight;
uniform float uMeteor;
uniform float uAurora;
varying vec3 vDir;

float cHash2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float cNoise2(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(cHash2(i), cHash2(i + vec2(1.0, 0.0)), f.x),
    mix(cHash2(i + vec2(0.0, 1.0)), cHash2(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
float cFbm2(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    s += a * cNoise2(p);
    p = rot * p * 2.07 + vec2(7.3, 11.1);
    a *= 0.5;
  }
  return s;
}
float cFbm3(vec3 p) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++) {
    s += a * aNoise3(p);
    p = p * 2.05 + 9.4;
    a *= 0.5;
  }
  return s;
}

// Optical telescope star with razor-sharp 4-point diffraction spikes + halo.
vec3 cDiffStar(vec2 d, float scale, vec3 col, float strength) {
  vec2 q = d / scale;
  float r = length(q);
  if (r > 3.2) return vec3(0.0);
  float core = exp(-r * r * 140.0) * 2.8 + exp(-r * r * 18.0) * 0.65;
  float halo = exp(-r * 2.1) * 0.22;
  float spH = exp(-abs(q.y) * 52.0) * exp(-abs(q.x) * 1.45);
  float spV = exp(-abs(q.x) * 52.0) * exp(-abs(q.y) * 1.45);
  float spike = (spH + spV) * 1.15;
  return (vec3(1.0, 0.99, 1.0) * core + col * (halo + spike)) * strength;
}

float cNebulaFbm(vec2 p) {
  float s = 0.0, a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 6; i++) { s += a * cNoise2(p); p = rot * p * 2.03 + vec2(7.3, 11.1); a *= 0.5; }
  return s;
}
float cBell(float x) { return exp(-x * x); }

// (the Trapezium lights the inside of a hollow; cold light runs round its walls, and dust stands before it)
vec3 orionNebula(vec3 d) {
  if (dot(d, uOrionDir) < 0.83) return vec3(0.0);
  vec2 p = vec2(dot(d, uOrionU), dot(d, uOrionV)) / (0.205 * uNebS);
  p = cRot(p, -0.26);
  float frame = 1.0 - smoothstep(1.05, 1.72, length(p * vec2(1.04, 0.89)));
  if (frame < 0.001) return vec3(0.0);
  float t = uTime * 0.008;
  vec2 w = vec2(cNebulaFbm(p * 1.86 + vec2(9.0, t)),
                cNebulaFbm(p * 1.74 + vec2(t, 12.0))) - 0.49;
  vec2 q = p + w * 0.58;
  q += (vec2(cNebulaFbm(q * 4.1 + 4.0), cNebulaFbm(q * 3.8 - 7.0)) - 0.49) * 0.13;
  vec2 bowl = (q - vec2(-0.02, 0.13)) * vec2(1.1, 0.86);
  float a = cAtan(bowl.y, bowl.x);
  float ribs = cNebulaFbm(vec2(a * 2.6, length(bowl) * 5.0) + w * 3.4);
  float r = length(bowl) + 0.12 * sin(a * 3.0 - 0.65) + 0.13 * cos(a * 2.0 + 1.1);
  float cloud = cNebulaFbm(q * 3.7 + 4.0);
  float weave = cNebulaFbm(q * 9.0 + w * 4.0 + 17.0);
  float fine = cNebulaFbm(q * 22.0 + w * 6.0);

  float bowlGas = cBell((r - 0.36 - 0.17 * (ribs - 0.5)) / 0.48);
  float petals = smoothstep(0.24, 0.77, cloud * 0.65 + weave * 0.35);
  vec3 gas = mix(vec3(0.24, 0.035, 0.19), vec3(1.10, 0.135, 0.46), petals);
  vec3 col = gas * bowlGas * (0.26 + 0.95 * petals);
  float wingR = r - 0.14 * (weave - 0.5) + 0.06 * sin(5.0 * a + 0.9);
  float wing = cBell((wingR - 0.85) / 0.21) * (0.22 + 0.78 * smoothstep(0.28, 0.78, ribs));
  float sweep = smoothstep(-0.62, 0.85, cos(a - 2.8));
  col += mix(vec3(0.06, 0.12, 0.39), vec3(0.24, 0.50, 0.97), weave) * wing * (0.26 + 0.75 * sweep);
  col += vec3(0.17, 0.31, 0.65) * cBell((wingR - 1.04) / 0.31) * sweep * petals * 0.46;
  vec2 trap = cRot(q - vec2(-0.31, -0.05), 0.36) * vec2(1.42, 0.88);
  col += vec3(1.04, 0.37, 0.60) * cBell(length(trap) * 2.6) * (0.2 + 0.78 * fine);
  col += vec3(1.62, 1.03, 1.28) * cBell(length(trap) * 5.8) * (0.45 + weave) * (1.0 + 0.18 * uPulse);

  // (the dust is closest to the eye: three uneven ridges, with exceedingly little light on their lit side)
  float trunk = q.x + 0.61 + 0.25 * sin(q.y * 3.1 + 0.42) + (weave - 0.5) * 0.28;
  float branch = q.y - 0.05 - 0.31 * sin(q.x * 4.2 + 0.8) - (fine - 0.5) * 0.20;
  float east = q.x - 0.79 - 0.20 * sin(q.y * 4.2) + (weave - 0.5) * 0.23;
  float spine = cBell(trunk / (0.11 + 0.10 * weave)) * (1.0 - smoothstep(-0.78, -0.08, q.y - 0.24 * q.x));
  float split = cBell(branch / (0.055 + 0.092 * weave)) * smoothstep(-0.15, 0.75, q.x) * (1.0 - smoothstep(0.82, 1.18, q.x));
  float wall = cBell(east / 0.13) * (1.0 - smoothstep(-0.75, 0.47, q.y)) * (0.45 + 0.55 * cloud);
  float dust = max(spine, max(split * 0.86, wall)) * (0.68 + 0.32 * smoothstep(0.34, 0.64, fine));
  col = col * (1.0 - 0.96 * dust) + vec3(0.026, 0.010, 0.019) * dust * bowlGas;
  col *= frame * (0.80 + 0.30 * fine);

  vec3 sapphire = vec3(0.27, 0.70, 1.0);
  col += cDiffStar(p - vec2(0.53, -1.02), 0.18, sapphire, 1.34);
  col += cDiffStar(p - vec2(0.87, -0.91), 0.135, sapphire, 0.87);
  col += cDiffStar(p - vec2(1.06, -1.13), 0.084, sapphire, 0.69);
  col += cDiffStar(p - vec2(0.29, -1.12), 0.077, sapphire, 0.61);
  col += cDiffStar(p - vec2(-0.61, 0.51), 0.086, sapphire, 0.74);
  col += cDiffStar(p - vec2(-0.29, -0.04), 0.047, vec3(0.86, 0.89, 1.0), 0.80);
  return col;
}

vec3 farGalaxy(vec3 d, vec3 g, float size, float tilt, vec3 tint) {
  if (dot(d, g) < 0.975) return vec3(0.0);
  vec3 upRef = abs(g.y) > 0.96 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 u = normalize(cross(g, upRef)), v = cross(u, g);
  vec2 p = vec2(dot(d, u), dot(d, v)) / size;
  float cs = cos(tilt), sn = sin(tilt);
  p = vec2(cs * p.x - sn * p.y, sn * p.x + cs * p.y);
  p.y *= 2.3;
  float r = length(p), a = cAtan(p.y, p.x);
  float arms = 0.5 + 0.5 * sin(2.0 * a - 5.2 * log(r + 0.04));
  return tint * (exp(-r * r * 28.0) * 1.45 + exp(-r * 3.8) * arms * 0.42 * smoothstep(1.2, 0.2, r));
}

vec3 skyStars(vec3 d) {
  vec3 c = vec3(0.0);
  vec3 upRef = abs(d.y) > 0.96 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  vec3 dRight = normalize(cross(d, upRef));
  vec3 dUp = cross(dRight, d);
  for (int l = 0; l < 2; l++) {
    float k = l == 0 ? 74.0 : 195.0;
    float rare = l == 0 ? 0.945 : 0.865;
    vec3 q = d * k, id = floor(q), f = fract(q) - 0.5;
    float h = aHash3(id + float(l) * 23.0);
    if (h > rare) {
      vec3 o = vec3(aHash3(id + 3.1), aHash3(id + 7.7), aHash3(id + 1.9)) - 0.5;
      vec3 df = f - o * 0.58;
      float r = length(df);
      float bright = (h - rare) / (1.0 - rare);
      float tw = 0.72 + 0.28 * sin(uTime * (1.5 + 3.2 * h) + h * 60.0);
      vec3 tint = mix(vec3(0.55, 0.78, 1.0), vec3(1.0, 0.86, 0.68), fract(h * 19.0));
      float dotS = smoothstep(0.18, 0.0, r) * bright * tw * (l == 0 ? 2.1 : 0.95);
      c += tint * dotS;
      // Subtle 4-point diffraction glint on the brightest 1.2% of tier-0 stars
      if (l == 0 && h > 0.986) {
        vec2 sd = vec2(dot(df, dRight), dot(df, dUp));
        float sp = exp(-abs(sd.x) * 34.0) * exp(-abs(sd.y) * 5.0) + exp(-abs(sd.y) * 34.0) * exp(-abs(sd.x) * 5.0);
        c += tint * sp * 1.1 * tw;
      }
    }
  }
  return c;
}

// ---- the night of the parent's Sun That Walks (its world.js, nNightSky), as he asked: « regarde dans le parent,
// pour hyperion, sa supernova [...] le ciel est étoilé, fais un truc du genre ». Its stars are small balls in a grid of
// cells that the sky's sphere cuts through: no seam, no pole, each as round and as fine as a pixel allows; few are
// bright; blue-white through white to gold. The band of the galaxy about pole, its heart toward heart, clouds of
// light with lanes of dust down its middle, where the faintest stars crowd.
vec3 nStars(vec3 d, float S, float many, float wide, float px, float tw) {
  vec3 p = d * S, i = floor(p), f = p - i - 0.5; float h = aHash3(i);
  if (h > many) return vec3(0.0);
  // (the finest, a pixel each, stand anywhere in their cells: kept to the middle of them, their rows showed as a grid)
  vec3 o = (vec3(aHash3(i + 17.0), aHash3(i + 31.0), aHash3(i + 53.0)) - 0.5) * (S > 200.0 ? 0.86 : 0.5);
  float r = min(0.2, max(wide, px * S * 0.9)), dist = length(f - o), mag = pow(max(aHash3(i + 71.0), 1e-5), 7.0), t = aHash3(i + 91.0);
  float b = (0.5 + 5.0 * mag) * (wide * wide) / (r * r) * (exp(-dist * dist / (r * r * 0.4)) + 0.04 * mag * exp(-dist / (r * 1.6)));
  vec3 c = t < 0.5 ? mix(vec3(0.6, 0.74, 1.0), vec3(1.0), t * 2.0) : mix(vec3(1.0), vec3(1.0, 0.74, 0.5), (t - 0.5) * 2.0);
  // (its glow is gone before the wall of its cell, which would else cut it off square: « des étoiles carrées bizarres »)
  b *= 1.0 - smoothstep(0.10, 0.24, dist);
  return c * b * (1.0 + tw * 0.35 * sin(uTime * (3.0 + 6.0 * t) + h * 40.0));
}
float nFbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * aNoise3(p); p = p.yzx * 2.07 + vec3(3.1, 7.7, 1.3); a *= 0.5; } return s; }
vec3 nNightSky(vec3 d, vec3 pole, vec3 heart, float px) {
  float lat = dot(d, pole), warp = nFbm(d * 2.6 + 11.0), toward = 0.5 + 0.5 * dot(d, heart);
  float wide = 0.13 + 0.16 * toward * toward, l2 = lat + 0.1 * (warp - 0.5);
  float band = exp(-l2 * l2 / (wide * wide)), clouds = nFbm(d * 6.5 + 2.0), fine = nFbm(d * 17.0 + 5.0);
  float dust = smoothstep(0.4, 0.62, nFbm(d * 4.6 + vec3(9.0, 1.0, 4.0)) * 0.75 + 0.25 * fine) * exp(-lat * lat / (wide * wide * 0.3));
  float glow = band * (0.4 + 1.0 * clouds + 0.5 * fine) * (0.5 + 0.8 * toward * toward) * (1.0 - 0.85 * dust);
  // (brighter here than there: there it is the ground of a fight, here it is the whole of the spell)
  vec3 mw = mix(vec3(0.2, 0.28, 0.72), vec3(0.95, 0.66, 0.5), smoothstep(0.35, 0.95, toward) * band) * glow * 0.26;
  mw += vec3(0.75, 0.16, 0.38) * smoothstep(0.52, 0.74, nFbm(d * 5.2 + 20.0)) * band * (1.0 - dust) * 0.2;
  mw += vec3(0.1, 0.34, 0.42) * smoothstep(0.56, 0.8, nFbm(d * 3.1 + 40.0)) * 0.07;
  vec3 st = nStars(d, 38.0, 0.1, 0.085, px, 1.0) * 2.4 + nStars(d, 110.0, 0.15, 0.13, px, 0.6) + nStars(d, 230.0, min(0.5, 0.16 + 0.45 * glow), 0.15, px, 0.0) * 0.7 + nStars(d, 420.0, min(0.42, 0.06 + 0.6 * glow), 0.17, px, 0.0) * 0.5;
  vec3 dark = mix(vec3(0.008, 0.011, 0.027), vec3(0.0012, 0.0017, 0.0048), smoothstep(0.0, 0.5, d.y));
  return dark + (mw * 0.50 + st * 1.12 * (1.0 - 0.6 * dust)) * smoothstep(-0.02, 0.16, d.y);
}

vec3 meteors(vec3 d) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float per = 1.1 + 0.31 * fi;
    float tt = uTime / per + fi * 0.618;
    float id = floor(tt), ph = fract(tt);
    vec3 h = vec3(aHash3(vec3(id, fi, 1.0)), aHash3(vec3(id, fi, 2.0)), aHash3(vec3(id, fi, 3.0)));
    float az = h.x * 6.2832, el = 0.30 + 0.95 * h.y;
    vec3 a = vec3(cos(az) * cos(el), sin(el), sin(az) * cos(el));
    if (dot(d, a) < 0.55) continue;
    float az2 = az + 1.3 + h.z;
    vec3 t = vec3(cos(az2), -0.6, sin(az2));
    t = normalize(t - a * dot(t, a));
    float s = dot(d - a, t);
    vec3 perp = d - a - t * s;
    float w2 = dot(perp, perp);
    float head = ph * 1.25 * (0.7 + 0.6 * h.z) - 0.1;
    float life = smoothstep(0.0, 0.08, ph) * smoothstep(0.62, 0.38, ph);
    float tail = smoothstep(head - 0.34, head, s) * step(s, head);
    vec3 tint = mix(vec3(0.62, 0.88, 1.0), vec3(1.0, 0.80, 0.62), h.y);
    c += tint * exp(-w2 * 60000.0) * tail * tail * life * 2.6;
    c += tint * exp(-w2 * 3500.0) * tail * life * 0.22;
    c += vec3(1.0) * exp(-(w2 + (s - head) * (s - head)) * 22000.0) * life * 3.2;
  }
  return c;
}

vec3 aurora(vec3 d) {
  if (d.y < 0.01) return vec3(0.0);
  vec2 q = d.xz / max(length(d.xz), 0.001);
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float wave = cFbm2(q * 2.3 + vec2(fi * 5.1 + uTime * 0.03, fi * 3.0 - uTime * 0.02));
    float base = 0.05 + 0.075 * fi + 0.20 * (wave - 0.45);
    float h = d.y - base;
    float curtain = smoothstep(0.0, 0.012, h) * exp(-h * (9.0 - fi * 1.2)) * smoothstep(0.28, 0.52, cFbm2(q * 1.3 + vec2(fi * 2.7 - uTime * 0.012, fi * 4.1)));
    float rays = 0.35 + 0.65 * cNoise2(q * (38.0 + fi * 13.0) + vec2(fi * 9.0, uTime * 0.22));
    rays *= 0.6 + 0.4 * cNoise2(q * 7.0 + vec2(uTime * 0.11, fi));
    vec3 tint = mix(vec3(0.14, 0.36, 0.95), vec3(0.32, 0.20, 0.85), clamp(h * 6.5, 0.0, 1.0));
    col += tint * curtain * rays * (0.28 - 0.05 * fi);
  }
  return col;
}

// (and the same light high over whoever stands in it, « rajoute les aurores meme dans le ciel autour du joueur »: three
// long ribbons that wander right across the vault, sapphire, indigo and rose, thin along their
// middles, rayed, a faint glow about each; the stars are seen through them)
vec3 auroraHigh(vec3 d) {
  vec3 col = vec3(0.0);
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    vec3 pole = normalize(vec3(sin(fi * 2.1 + 0.4), 0.30 + 0.22 * fi, cos(fi * 2.1 + 0.4)));
    float warp = cFbm3(d * 1.6 + vec3(fi * 7.0, uTime * 0.02, fi * 3.0)) - 0.44;
    float lat = dot(d, pole) + warp * 0.62;
    float band = exp(-lat * lat / 0.004), soft = exp(-lat * lat / 0.045);
    float rays = 0.35 + 0.65 * aNoise3(d * 26.0 + vec3(fi * 5.0, uTime * 0.12, 0.0));
    vec3 tint = i == 0 ? vec3(0.14, 0.36, 0.95) : i == 1 ? vec3(0.32, 0.20, 0.85) : vec3(0.68, 0.28, 0.62);
    col += tint * (band * 0.29 * rays + soft * 0.03);
  }
  return col * smoothstep(-0.05, 0.22, d.y);
}

void main() {
  vec3 d = normalize(vDir);
  float horizon = smoothstep(-0.08, 0.36, d.y);
  // Deep velvet night sky matching COSMOS_NIGHT.uHaze at the horizon
  vec3 horizonCol = vec3(0.014, 0.012, 0.038);
  vec3 zenithCol = vec3(0.002, 0.003, 0.014);
  vec3 col = mix(horizonCol, zenithCol, horizon);

  // Sweeping Galactic Milky Way band across the dome
  float gLat = dot(d, uGalN);
  if (abs(gLat) < 0.44) {
    float gBand = exp(-gLat * gLat / 0.036);
    float gLon = cAtan(dot(d, uGalV), dot(d, uGalU));
    vec2 gp = vec2(gLon * 2.1, gLat * 5.2);
    float gDust = cFbm2(gp + vec2(uTime * 0.003, 1.7));
    float gRift = exp(-pow(max(abs(gLat - 0.03 * sin(gLon * 3.0)), 1e-5), 2.0) / 0.0028) * (0.45 + 0.55 * cNoise2(gp * 2.4 + 6.0));
    vec3 mwCol = mix(vec3(0.04, 0.05, 0.14), vec3(0.22, 0.12, 0.28), smoothstep(0.35, 0.8, gDust));
    mwCol += vec3(0.07, 0.14, 0.28) * smoothstep(0.5, 0.85, cNoise2(gp * 3.2 + 9.0));
    col += mwCol * uMW * gBand * (0.35 + 0.65 * gDust) * (1.0 - 0.72 * gRift) * smoothstep(0.0, 0.18, d.y + 0.08);
    // (its bright heart, as the band is made greater)
    col += vec3(1.0, 0.74, 0.52) * (uMW - 1.0) * 0.16 * exp(-gLat * gLat / 0.012) * exp(-gLon * gLon / 0.9) * (0.5 + 0.5 * gDust) * (1.0 - 0.8 * gRift);
  }

  col += skyStars(d) * smoothstep(-0.04, 0.14, d.y);
  if (uNight > 0.0) col = mix(col, nNightSky(d, uGalN, uGalU, max(length(dFdx(d)), length(dFdy(d)))), uNight);
  float veilNoise = cFbm3(d * 3.2 + vec3(0.0, uTime * 0.026, 0.0)) - 0.4;
  float hOrder = 1.0 - clamp((d.y + 0.12) / 1.12, 0.0, 1.0);
  float drawn = smoothstep(hOrder + veilNoise * 0.38 - 0.22, hOrder + veilNoise * 0.38 + 0.16, uBloom * 1.55 - 0.20);
  col = mix(mix(horizonCol, zenithCol, horizon), col, drawn);
  if (drawn > 0.002) {
    float exposed = drawn * smoothstep(-0.02, 0.16, d.y);
    col += orionNebula(d) * exposed * 0.78;
  }
  col += farGalaxy(d, normalize(uOrionDir * -0.68 + uOrionU * 0.58 + uOrionV * 0.45), 0.048, 0.7, vec3(0.58, 0.72, 1.0));
  col += farGalaxy(d, normalize(uOrionDir * -0.52 - uOrionU * 0.76 + uOrionV * 0.39), 0.038, -1.1, vec3(0.95, 0.68, 0.92));
  col += farGalaxy(d, normalize(uOrionDir * -0.25 + uOrionU * 0.15 + uOrionV * 0.95), 0.034, 2.0, vec3(0.65, 0.88, 1.0));
  if (uAurora > 0.0) col += (aurora(d) + auroraHigh(d)) * uAurora * drawn;
  if (uMeteor > 0.0) col += meteors(d) * uMeteor * drawn;

  // Blend smoothly into cosmic horizon mist below d.y = 0.06
  col = mix(horizonCol, col, smoothstep(-0.06, 0.12, d.y));

  // Organic nebula-veil sweep during opening and dissolving mist during fall (no sharp circle edges)
  float skyDistance = min(680.0, max(24.0, uReturn.y + 67.0 - cameraPosition.y) / max(0.065, d.y));
  float alphaFade = firmamentLight(cameraPosition + d * skyDistance);
  float rimFade = 3.0 * alphaFade * (1.0 - alphaFade) * (0.55 + 0.45 * veilNoise);
  float alpha = clamp(uOpen * alphaFade, 0.0, 1.0);
  col += vec3(0.15, 0.32, 0.72) * rimFade * 0.28;
  if (alpha < 0.004) discard;
  gl_FragColor = vec4(col, alpha);
}
`;

export function createCosmos({ air, world, fx, ruin = null, fire = null, scene, camera, heard = null }) {
  const U = air.uniforms;
  const cosmosAir = createCosmosAir({ air, world, scene });
  const chart = cosmosAir.own;
  const rnd = fx.rnd;
  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const shared = () => Object.fromEntries(Object.keys(U).map((k) => [k, U[k]]));
  const sstep = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

  // Snapshot undisturbed daylight air uniforms once at factory creation (domains-and-air.md).
  const daylight = {};
  const nightKeys = Object.keys(COSMOS_NIGHT);
  for (const key of nightKeys) {
    if (U[key]) daylight[key] = U[key].value.clone();
  }
  const nightC = new THREE.Color();
  let nightOn = false;
  function night(k) {
    if (k <= 0.0005) {
      if (!nightOn) return;
      for (const key of nightKeys) {
        if (daylight[key]) U[key].value.copy(daylight[key]);
      }
      nightOn = false;
      return;
    }
    nightOn = true;
    for (const key of nightKeys) {
      if (!daylight[key]) continue;
      const rgb = COSMOS_NIGHT[key];
      U[key].value.copy(daylight[key]).lerp(nightC.setRGB(rgb[0], rgb[1], rgb[2]), k);
    }
  }

  // Multiply uDuskMul safely (same undo-before-reapply guard as void.js).
  // (the land all but gone, « de l'assombrissement, il doit etre lui meme dans l'espace »)
  const DUSK = new THREE.Color(0.10, 0.105, 0.20);
  // (its own part of the dusk is taken out by dividing it out again, and never by finding the colour as it was left:
  // another spell that darkens through the same dusk between two frames, or a rounding of it, left that test false,
  // and the dusk then went down frame upon frame and stayed, with the water and the trees black after it)
  const duskMine = new THREE.Color(1, 1, 1);
  let duskOn = false;
  function dusk(k) {
    const m = U.uDuskMul?.value;
    if (!m) return;
    if (duskOn) m.setRGB(m.r / duskMine.r, m.g / duskMine.g, m.b / duskMine.b);
    duskOn = k > 0.001;
    if (duskOn) m.multiply(duskMine.setRGB(1, 1, 1).lerp(DUSK, k));
    else duskMine.setRGB(1, 1, 1);
    if (!(Number.isFinite(m.r) && Number.isFinite(m.g) && Number.isFinite(m.b))) m.setRGB(1, 1, 1);
    // (what its own part leaves within a rounding of the whole day is the whole day)
    if (!duskOn && Math.abs(m.r - 1) + Math.abs(m.g - 1) + Math.abs(m.b - 1) < 1e-4) m.setRGB(1, 1, 1);
  }

  // 1. Deep-space cosmic sky vault (Orion Nebula M42 + Helix Nebula NGC 7293 + Galactic band)
  const skyUniforms = {
    uReturn: chart.uReturn,
    ...shared(),
    uTime: { value: 0 },
    uOpen: { value: 0 },
    uBloom: { value: 0 },
    uPulse: { value: 0 },
    uOrionDir: { value: V(0.75, 0.48, -0.45).normalize() },
    uOrionU: { value: V(1, 0, 0) },
    uOrionV: { value: V(0, 1, 0) },
    uGalN: { value: V(0.32, 0.88, -0.35).normalize() },
    uGalU: { value: V(1, 0, 0) },
    uGalV: { value: V(0, 1, 0) },
    uNebS: { value: 1 },
    uMW: { value: 1 },
    uNight: { value: 0 },
    uMeteor: { value: 0 },
    uAurora: { value: 0 },
  };
  // (the vault's look: the night of the parent's Sun That Walks, curtains of light, falling stars, the two clouds
  // greater; `?cosmos=today`, or `look` set by a tool, is the first that was made, kept to be set beside it)
  const LOOKS = {
    today: { uNebS: 1, uMW: 1, uNight: 0, uMeteor: 0, uAurora: 0 },
    night: { uNebS: 1.14, uMW: 1, uNight: 1, uMeteor: 0.36, uAurora: 0.27 },
  };
  let lookName = 'night';
  function setLook(name) {
    const L = LOOKS[name] ?? LOOKS.night;
    lookName = LOOKS[name] ? name : 'night';
    for (const k of Object.keys(L)) skyUniforms[k].value = L[k];
  }
  setLook(typeof location !== 'undefined' ? new URLSearchParams(location.search).get('cosmos') : null);
  const skyMesh = new THREE.Mesh(
    new THREE.SphereGeometry(1, 96, 64),
    new THREE.ShaderMaterial({
      ...OVER,
      side: THREE.BackSide,
      uniforms: skyUniforms,
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: AIR + COSMOS_TOOLS + FIRMAMENT_RETURN + SKY_FRAG,
    })
  );
  skyMesh.visible = false;
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -5;
  scene.add(skyMesh);

  // 2. Pooled 3D Optical Diffraction Stars (constellation stars + floating 3D sky stars + homing heads)
  const starGeo = new THREE.InstancedBufferGeometry();
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  starGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const sPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 4).fill(-99), 4); // xyz, size
  const sCol = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 4), 4); // rgb, seed
  const sDat = new THREE.InstancedBufferAttribute(new Float32Array(MAX_STARS * 4), 4); // alpha, spike, pulse, kind
  for (const a of [sPos, sCol, sDat]) a.setUsage(THREE.DynamicDrawUsage);
  starGeo.setAttribute('aPos', sPos);
  starGeo.setAttribute('aCol', sCol);
  starGeo.setAttribute('aDat', sDat);
  starGeo.instanceCount = 0;

  const starsMesh = new THREE.Mesh(
    starGeo,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uReturn: chart.uReturn },
      vertexShader: FIRMAMENT_RETURN + /* glsl */ `
        attribute vec4 aPos;
        attribute vec4 aCol;
        attribute vec4 aDat;
        uniform float uTime;
        varying vec2 vP;
        varying vec4 vCol;
        varying vec4 vDat;
        varying float vCam;
        void main() {
          if (aPos.w <= 0.0 || aDat.x <= 0.002) {
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
            return;
          }
          vec3 camFwd = normalize(cameraPosition - aPos.xyz);
          vec3 upRef = abs(camFwd.y) > 0.96 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 right = normalize(cross(upRef, camFwd));
          vec3 up = cross(camFwd, right);
          float tw = 0.86 + 0.14 * sin(uTime * (2.6 + fract(aCol.w) * 3.0) + aCol.w * 41.0);
          float dist = distance(cameraPosition, aPos.xyz);
          float sz = aPos.w * (1.0 + 0.25 * aDat.z) * tw * (0.75 + 0.012 * dist);
          vec3 wp = aPos.xyz + firmamentWind(aPos.xyz) + (right * position.x + up * position.y) * sz;
          vP = position.xy;
          vCol = aCol;
          vDat = aDat;
          vCam = smoothstep(0.6, 2.8, dist) * firmamentLight(aPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vP;
        varying vec4 vCol;
        varying vec4 vDat;
        varying float vCam;
        void main() {
          float r = length(vP);
          if (r > 1.0) discard;
          float core = exp(-r * r * 68.0) * 2.5 + exp(-r * r * 14.0) * 0.7;
          float halo = exp(-r * 5.1) * (0.24 + 0.25 * vDat.z);
          float sp4 = exp(-abs(vP.x) * 26.0) * exp(-abs(vP.y) * 2.4) + exp(-abs(vP.y) * 26.0) * exp(-abs(vP.x) * 2.4);
          vec2 d45 = vec2(vP.x + vP.y, vP.x - vP.y) * 0.7071;
          float sp8 = (exp(-abs(d45.x) * 38.0) * exp(-abs(d45.y) * 5.2) + exp(-abs(d45.y) * 38.0) * exp(-abs(d45.x) * 5.2)) * 0.45;
          float spikes = (sp4 + sp8 * vDat.w) * vDat.y;
          float fadeEdge = 1.0 - smoothstep(0.72, 1.0, r);
          vec3 c = (vec3(1.0, 0.99, 1.0) * core + vCol.rgb * (halo + spikes)) * vDat.x * vCam * fadeEdge;
          if (max(c.r, max(c.g, c.b)) < 0.005) discard;
          gl_FragColor = vec4(c, 1.0);
        }
      `,
    })
  );
  starsMesh.visible = false;
  starsMesh.frustumCulled = false;
  starsMesh.renderOrder = 9;
  scene.add(starsMesh);

  // 3. Pooled Constellation Lines, Bowstring & Starlight Snare Threads (tapered 12-segment strip)
  const lineGeo = new THREE.InstancedBufferGeometry();
  {
    const pos = [];
    const idx = [];
    const N = 4;
    for (let i = 0; i <= N; i++) pos.push(i / N, -1, 0, i / N, 1, 0);
    for (let i = 0; i < N; i++) idx.push(2 * i, 2 * i + 2, 2 * i + 3, 2 * i, 2 * i + 3, 2 * i + 1);
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    lineGeo.setIndex(idx);
  }
  const lA = new THREE.InstancedBufferAttribute(new Float32Array(MAX_LINES * 4).fill(-99), 4); // ax, ay, az, width
  const lB = new THREE.InstancedBufferAttribute(new Float32Array(MAX_LINES * 4), 4); // bx, by, bz, drawK (0..1)
  const lC = new THREE.InstancedBufferAttribute(new Float32Array(MAX_LINES * 4), 4); // r, g, b, alpha
  for (const a of [lA, lB, lC]) a.setUsage(THREE.DynamicDrawUsage);
  lineGeo.setAttribute('aA', lA);
  lineGeo.setAttribute('aB', lB);
  lineGeo.setAttribute('aC', lC);
  lineGeo.instanceCount = 0;

  const linesMesh = new THREE.Mesh(
    lineGeo,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: { uTime: { value: 0 }, uReturn: chart.uReturn },
      vertexShader: FIRMAMENT_RETURN + /* glsl */ `
        attribute vec4 aA;
        attribute vec4 aB;
        attribute vec4 aC;
        uniform float uTime;
        varying float vY;
        varying float vX;
        varying vec4 vC;
        void main() {
          if (aA.w <= 0.0 || aB.w <= 0.002 || aC.w <= 0.002) {
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
            return;
          }
          vec3 endP = mix(aA.xyz, aB.xyz, clamp(aB.w, 0.0, 1.0));
          vec3 p = mix(aA.xyz, endP, position.x);
          vec3 dir = endP - aA.xyz;
          vec3 n = cross(dir, cameraPosition - p);
          vec3 across = n * inversesqrt(max(dot(n, n), 1e-8));
          float w = aA.w * (1.0 + 0.008 * distance(cameraPosition, p));
          p += across * position.y * w;
          vY = position.y;
          vX = position.x;
          vC = aC;
          vC.w *= firmamentLight(p);
          gl_Position = projectionMatrix * viewMatrix * vec4(p + firmamentWind(p), 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        varying float vY;
        varying float vX;
        varying vec4 vC;
        void main() {
          float y = abs(vY);
          float px = max(fwidth(vY), 0.002);
          float core = (1.0 - smoothstep(0.045, 0.095 + px * 0.32, y)) * min(1.0, 0.24 / px);
          float glow = exp(-y * y * 6.2) * (1.0 - smoothstep(0.66, 1.0, y));
          float pulse = 0.81 + 0.19 * sin(vX * 6.283 - uTime * 5.0);
          vec3 tint = mix(vC.rgb, vec3(1.0, 0.98, 1.0), 0.46);
          vec3 col = (tint * core * 0.86 + vC.rgb * glow * pulse * 0.44) * vC.w;
          gl_FragColor = vec4(min(col, vec3(2.2)), 1.0);
        }
      `,
    })
  );
  linesMesh.visible = false;
  linesMesh.frustumCulled = false;
  linesMesh.renderOrder = 9;
  scene.add(linesMesh);

  // 4. Pooled Comet Trails, Celestial Lance & Draco Breath Beam
  const trailGeo = new THREE.InstancedBufferGeometry();
  trailGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3));
  trailGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const tA = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TRAILS * 4).fill(-99), 4); // ax, ay, az, width
  const tB = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TRAILS * 4), 4); // bx, by, bz, life
  const tT = new THREE.InstancedBufferAttribute(new Float32Array(MAX_TRAILS * 4).fill(-99), 4); // born, r, g, b
  for (const a of [tA, tB, tT]) a.setUsage(THREE.DynamicDrawUsage);
  trailGeo.setAttribute('aA', tA);
  trailGeo.setAttribute('aB', tB);
  trailGeo.setAttribute('aT', tT);
  trailGeo.instanceCount = 0;

  const trailsMesh = new THREE.Mesh(
    trailGeo,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: { uClock: { value: 0 }, uTrailLight: { value: 1 }, uReturn: chart.uReturn, uPillarsAt: chart.uPillarsAt, uPillarsFx: chart.uPillarsFx },
      vertexShader: FIRMAMENT_RETURN + /* glsl */ `
        attribute vec4 aA;
        attribute vec4 aB;
        attribute vec4 aT;
        uniform float uClock;
        varying float vY;
        varying float vX;
        varying float vOn;
        varying float vBeam;
        varying vec3 vSeg;
        varying vec3 vCol;
        varying vec3 vTrailWorld;
        void main() {
          float age = uClock - aT.x;
          float life = aB.w;
          float u = age / max(life, 0.001);
          float on = step(-50.0, aT.x) * step(0.0, age) * step(u, 1.0) * (1.0 - smoothstep(0.0, 1.0, u));
          if (on <= 0.001) {
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
            return;
          }
          // (each piece runs a little past both its ends and fades there: two that meet at a turn cross over into each
          // other, with no gap and no bright bead between them)
          float segL = max(distance(aA.xyz, aB.xyz), 0.0001), segE = min(0.3, 0.3 * segL), segS = mix(-segE, segL + segE, position.x);
          vSeg = vec3(segS, segL, segE);
          vec3 p = aA.xyz + (aB.xyz - aA.xyz) / segL * segS;
          vec3 n = cross(aB.xyz - aA.xyz, cameraPosition - p);
          vec3 across = n * inversesqrt(max(dot(n, n), 1e-8));
          // (a star's wake is many short pieces laid end to end, one a frame: each is as wide and as bright from end to
          // end, and only its age thins it, so that they read as one ribbon and not as beads; a long piece is a
          // lance or a beam, one thing by itself, narrow where it leaves and wide where it lands)
          vBeam = step(6.0, distance(aA.xyz, aB.xyz));
          float w = aA.w * mix(1.0, 0.45 + 0.55 * position.x, vBeam) * (1.0 - 0.78 * u) * (1.0 + 0.009 * distance(cameraPosition, p));
          p += across * position.y * w;
          vY = position.y;
          vX = position.x;
          vOn = on * firmamentLight(p);
          vCol = aT.yzw;
          vTrailWorld = p + firmamentWind(p);
          gl_Position = projectionMatrix * viewMatrix * vec4(vTrailWorld, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uClock;
        uniform float uTrailLight;
        uniform vec4 uPillarsAt;
        uniform vec3 uPillarsFx;
        varying float vY;
        varying float vX;
        varying float vOn;
        varying float vBeam;
        varying vec3 vSeg;
        varying vec3 vCol;
        varying vec3 vTrailWorld;
        void main() {
          float y = abs(vY);
          float px = max(fwidth(vY), 0.001);
          float core = exp(-y * 9.0) * (1.0 - smoothstep(0.27, 0.40 + px * 0.12, y));
          float glow = exp(-y * y * 7.8) * (1.0 - smoothstep(0.63, 1.0, y));
          float shimmer = mix(1.0, 0.72 + 0.28 * sin(vX * 25.0 - uClock * 38.0), vBeam);
          vec3 c = (mix(vCol, vec3(1.0, 0.98, 1.0), 0.67) * core * 1.32
                    + vCol * glow * shimmer * 0.83) * vOn * mix(0.71, 0.30 + 0.70 * vX, vBeam);
          c *= smoothstep(-vSeg.z, vSeg.z, vSeg.x) * (1.0 - smoothstep(vSeg.y - vSeg.z, vSeg.y + vSeg.z, vSeg.x));
          // (the comets go out behind the veil, or when they come into the hollow of the hand)
          if (uPillarsFx.z > 0.004) {
            float raised = uPillarsFx.x * (1.0 - 0.75 * uPillarsFx.y);
            vec3 size = vec3(13.0, 3.4 + 11.6 * raised, 13.0);
            vec3 centre = uPillarsAt.xyz + vec3(0.0, 0.6 + 8.9 * raised, 0.0);
            vec3 eye = (cameraPosition - centre) / size, p = (vTrailWorld - centre) / size;
            vec3 way = p - eye;
            float nearest = clamp(-dot(eye, way) / max(dot(way, way), 1e-5), 0.0, 1.0);
            float r = length(eye + way * nearest);
            float cover = max((1.0 - smoothstep(0.77, 1.14, r)) * smoothstep(0.62, 1.04, length(eye)),
                              1.0 - smoothstep(0.89, 1.15, length(p)));
            c *= 1.0 - cover * uPillarsFx.z * smoothstep(0.07, 0.36, uPillarsFx.x);
          }
          gl_FragColor = vec4(min(c * uTrailLight, vec3(2.2)), 1.0);
        }
      `,
    })
  );
  trailsMesh.visible = false;
  trailsMesh.frustumCulled = false;
  trailsMesh.renderOrder = 10;
  scene.add(trailsMesh);

  // 5. Pooled Celestial Astrolabe / Gravity Lens / Supernova Rings (noise-broken, never bare circles)
  const ringGeo = new THREE.InstancedBufferGeometry();
  ringGeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  ringGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const rPos = new THREE.InstancedBufferAttribute(new Float32Array(MAX_RINGS * 4).fill(-99), 4); // xyz, radius
  const rNorm = new THREE.InstancedBufferAttribute(new Float32Array(MAX_RINGS * 4), 4); // nx, ny, nz, seed
  const rCol = new THREE.InstancedBufferAttribute(new Float32Array(MAX_RINGS * 4), 4); // rgb, alpha
  const rTime = new THREE.InstancedBufferAttribute(new Float32Array(MAX_RINGS * 4).fill(-99), 4); // born, life, spin, kind
  for (const a of [rPos, rNorm, rCol, rTime]) a.setUsage(THREE.DynamicDrawUsage);
  ringGeo.setAttribute('aPos', rPos);
  ringGeo.setAttribute('aNorm', rNorm);
  ringGeo.setAttribute('aCol', rCol);
  ringGeo.setAttribute('aTime', rTime);
  ringGeo.instanceCount = 0;

  const ringsMesh = new THREE.Mesh(
    ringGeo,
    new THREE.ShaderMaterial({
      ...ADD,
      side: THREE.DoubleSide,
      uniforms: { uClock: { value: 0 }, uReturn: chart.uReturn },
      vertexShader: FIRMAMENT_RETURN + /* glsl */ `
        attribute vec4 aPos;
        attribute vec4 aNorm;
        attribute vec4 aCol;
        attribute vec4 aTime;
        uniform float uClock;
        varying vec2 vP;
        varying vec4 vCol;
        varying vec4 vMeta;
        void main() {
          float age = uClock - aTime.x;
          float life = aTime.y;
          float u = age / max(life, 0.001);
          if (aTime.x < -50.0 || age < 0.0 || u > 1.0) {
            gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
            return;
          }
          vec3 n = normalize(aNorm.xyz);
          vec3 upRef = abs(n.y) > 0.95 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
          vec3 rgt = normalize(cross(upRef, n));
          vec3 up = cross(n, rgt);
          float kind = aTime.w;
          float expand = kind == 5.0 ? 0.11 + 0.94 * u : kind == 2.0 ? 0.25 + 1.12 * u : kind == 3.0 ? 0.97 - 0.32 * u : 0.51 + 0.49 * smoothstep(0.0, 0.43, u);
          vec3 centre = aPos.xyz;
          if (kind == 3.0) centre.y -= 9.0 * u * u;
          vec3 wp = centre + (rgt * position.x + up * position.y) * aPos.w * expand;
          vP = position.xy;
          vCol = aCol;
          vCol.a *= firmamentLight(wp);
          wp += firmamentWind(centre);
          vMeta = vec4(u, aNorm.w, aTime.z, kind);
          gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
        }
      `,
      fragmentShader: AIR + COSMOS_TOOLS + /* glsl */ `
        uniform float uClock;
        varying vec2 vP;
        varying vec4 vCol;
        varying vec4 vMeta;
        void main() {
          float u = vMeta.x, seed = vMeta.y, kind = vMeta.w;
          float r = length(vP), a = cAtan(vP.y, vP.x) + uClock * vMeta.z + seed * 6.283;
          float px = max(fwidth(r), 0.001);
          if (kind == 5.0) {
            // (the pressure runs in ragged crests, with a second, paler edge just behind it)
            vec2 around = vec2(cos(a), sin(a));
            float rough = cFbmA(around * 6.3 + vec2(seed * 11.7, u * 0.62));
            float fibre = aNoise(around * 22.0 + vec2(u * 3.8, seed * 4.7));
            float seam = 0.79 + 0.065 * (rough - 0.50) + 0.020 * sin(a * 9.0 + seed * 7.0);
            float tear = smoothstep(0.25 + 0.21 * u, 0.72 + 0.10 * u, rough + 0.25 * fibre);
            float crest = cLine(abs(r - seam), 0.0039, px);
            float wake = cLine(abs(r - seam + 0.039 + 0.019 * fibre), 0.0022, px);
            float halo = exp(-abs(r - seam) * (31.0 + 29.0 * fibre));
            float gone = smoothstep(0.0, 0.072, u) * (1.0 - smoothstep(0.30, 1.0, u));
            vec3 tint = mix(vCol.rgb, vec3(1.0, 0.97, 0.89), 0.47 * fibre);
            vec3 light = tint * (crest * tear + 0.32 * wake * fibre + 0.13 * halo * tear);
            gl_FragColor = vec4(min(light * gone * vCol.w, vec3(1.45)), 1.0);
            return;
          }
          float twist = cos(a * (kind == 4.0 ? 5.0 : 12.0));
          float lace = 0.75 + (kind == 4.0 ? 0.12 : 0.025) * twist;
          float edge = cLine(abs(r - lace), 0.0028, px);
          float meridian = cLine(abs(r - (lace - 0.042)), 0.00165, px) * 0.65;
          float tick = abs(fract(a * 7.63944) - 0.5) * 0.1309 * r;
          float ticks = cLine(tick, 0.0020, px) * smoothstep(lace - 0.096, lace - 0.077, r)
                         * (1.0 - smoothstep(lace - 0.039, lace - 0.030, r));
          vec2 knot = vec2((fract(a * 0.795775 + 0.5) - 0.5) * 1.256637 * r, r - lace);
          float diamond = (1.0 - smoothstep(0.008, 0.012 + px, abs(knot.x) + abs(knot.y))) * 0.6;
          float stars = diamond + cGlint(knot, 0.036) * 0.65;
          float turn = fract(a * 0.159155 + 0.17 * seed);
          float ink = (1.0 - smoothstep(u * 3.2 - 0.18, u * 3.2 + 0.04, turn)) * smoothstep(0.0, 0.16, u);
          float breakup = aNoise(vec2(cos(a), sin(a)) * 3.6 + seed * 13.0 + u * 0.48);
          float holes = smoothstep(0.08 + u * 0.36, 0.54 + u * 0.29, breakup + twist * 0.13);
          float gone = (1.0 - smoothstep(0.46, 1.0, u)) * (1.0 - smoothstep(0.91, 1.0, r));
          float light = (edge + meridian + ticks * 0.59) * mix(0.27, 1.0, holes);
          vec3 col = vCol.rgb * (light + 0.075 * exp(-abs(r - lace) * 34.0)) + mix(vCol.rgb, vec3(0.98, 0.95, 1.0), 0.7) * stars;
          gl_FragColor = vec4(min(col * ink * gone * vCol.w, vec3(2.2)), 1.0);
        }
      `,
    })
  );
  ringsMesh.visible = false;
  ringsMesh.frustumCulled = false;
  ringsMesh.renderOrder = 8;
  scene.add(ringsMesh);

  // Module state & pre-allocated temporaries (zero per-frame allocations)
  const trailBuffers = [tA, tB, tT], ringBuffers = [rPos, rNorm, rCol, rTime];
  const dirty = new WeakMap();
  for (const attr of [sPos, sCol, sDat, lA, lB, lC, ...trailBuffers, ...ringBuffers]) {
    dirty.set(attr, [{ start: 0, count: 0 }, { start: 0, count: 0 }]);
  }
  function upload(attr, from, amount, wrapped = 0) {
    const r = dirty.get(attr);
    r[0].start = from * 4; r[0].count = amount * 4;
    attr.updateRanges.length = 0;
    attr.updateRanges.push(r[0]);
    if (wrapped > 0) { r[1].count = wrapped * 4; attr.updateRanges.push(r[1]); }
    attr.needsUpdate = true;
  }
  function uploadPool(attributes, sent, wrote, capacity) {
    if (sent === wrote) return;
    const count = Math.min(capacity, wrote - sent);
    const start = count === capacity ? 0 : sent % capacity;
    const first = Math.min(count, capacity - start);
    for (const attr of attributes) upload(attr, start, first, count - first);
  }

  const C = V(), bearer = V(), skyForward = V(), skyRight = V();
  const fwd = V();
  const right = V();
  const up = V(0, 1, 0);
  const tmp = V();
  const tmp2 = V();
  const tmp3 = V();
  const tmp4 = V();
  const tmp5 = V();
  const trailReach = V(), trailCurl = V(), trailTip = V();
  const light = { x: 0, y: -999, z: 0, r: 1, c: [0.45, 0.7, 1.2], power: 0 };
  const shockAt = V();
  const grassWave = new THREE.Vector4();
  let sweptGround = 0;
  let shockR = 0;
  let shockP = 0;

  let phase = 'idle';
  let t = 0;
  let clock = 0;
  let radius = R_DEFAULT;
  let white = 0;
  let shake = 0;
  let fov = 0;
  let grade = 0;
  let within = 0;
  let openK = 0;
  let fadeK = 0;
  let nebulaPulse = 0;
  let bloomed = false;
  let litConstellations = 0;
  let wakeTimer = 0.8;
  let ambientTimer = 0;
  let trailSlot = 0, uploadedTrails = 0, lastTrail = 0;
  let ringSlot = 0, uploadedRings = 0, lastRing = 0;
  let ringSeed = 1;
  let clickWanted = false;
  let wasDown = false;
  let hoveredKey = null;
  let hudTip = '';

  let totalFired = 0;
  let totalHits = 0;
  let totalDmg = 0;

  const hooks = { targets: null };
  const pickAt = V();
  const liveTargets = [];
  const noTargets = [];
  const airShaftTop = V(), airShaftBottom = V();
  const helix = { at: V(), from: V(), head: V(), lastHead: V(), lastProgress: 0, laid: 0, target: null, began: false, hit: false };
  const trailMark = V();
  const pillars = { at: V(), target: null, yaw: 0, began: false, hit: false };
  const strikePoint = V(), strikeWay = V();
  const butterflyOrigin = V(), butterflyTrack = V();
  let butterflyTarget = null, butterflyBorn = 0;

  // Ambient 3D floating sky stars
  const ambientStars = Array.from({ length: AMBIENT_COUNT }, (_, idx) => ({
    baseOffset: V(),
    pos: V(),
    col: [1, 1, 1],
    size: 0.25,
    seed: (idx * 0.6180339887) % 1,
    phase: idx * 1.37,
    speed: 0.14 + (idx % 7) * 0.03,
    cool: 0,
    cell: NaN,
    ground: 0,
    fade: 0,
  }));

  // Active homing star projectiles (pooled)
  const homingStars = Array.from({ length: MAX_HOMING }, () => ({
    on: false,
    p: V(),
    prev: V(),
    v: V(),
    speed: STAR_FLY,
    t: 0,
    size: 0.42,
    kind: 'cosmos',
    dmgBoss: 14,
    dmgRival: 1.4,
    push: 2.2,
    lift: 0,
    blast: 0,
    mark: false,
    col: [0.65, 0.88, 1.0],
    targetHint: null,
    glanced: -1,
    ribbon: 0,
    ribbonPrev: V(),
  }));

  // (each figure keeps its place while it charges or strikes, even as the one that called it goes on)
  const constellations = CONSTELLATION_DEFS.map((def, i) => ({
    def,
    origin: V(), reveal: 1, rechart: RECHART + (i % 3 - 1) * 3, delay: (i % 4) * 0.11,
    centre: V(),
    right: V(),
    up: V(),
    fwd: V(),
    tip: `${def.name} \u00b7 ${def.powerName} \u2014 click to unleash`,
    stars: def.stars.map(() => V()),
    state: 'ready', // 'ready' | 'charge' | 'active' | 'cool'
    timer: 0,
    cool: 0,
    drawK: 0,
    firedCount: 0,
    shotsLeft: 0,
    shotTimer: 0,
    tickTimer: 0,
    landed: false,
    novaPrev: V(),
    novaPos: V(),
    beamAxis: V(),
    emberTimer: 0,
    targetRef: null,
    impactPos: V(),
    snareAt: V(),
    beamAt: V(),
    lastBeamAt: V(),
    hovered: false,
  }));

  const cue = { what: '', p: null, key: null, stage: null, i: 0 };
  function say(what, p = null, key = null, stage = null, i = 0) {
    if (!heard) return;
    cue.what = what; cue.p = p; cue.key = key; cue.stage = stage; cue.i = i;
    heard('cosmos', cue);
  }

  const spark = { kind: 3, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, size: [0, 0], colour: PEARL, drag: 0 };
  function sparkAt(p, colour, kind, life, width, end, drag, vx = 0, vy = 0, vz = 0, x = 0, y = 0, z = 0) {
    spark.kind = kind; spark.x = p.x + x; spark.y = p.y + y; spark.z = p.z + z;
    spark.vx = vx; spark.vy = vy; spark.vz = vz; spark.life = life; spark.drag = drag;
    spark.size[0] = width; spark.size[1] = end; spark.colour = colour;
    fx.spawn(spark);
  }

  function addTrail(a, b, width, life, col) {
    const i = trailSlot++ % MAX_TRAILS;
    tA.array[i * 4] = a.x;
    tA.array[i * 4 + 1] = a.y;
    tA.array[i * 4 + 2] = a.z;
    tA.array[i * 4 + 3] = width;
    tB.array[i * 4] = b.x;
    tB.array[i * 4 + 1] = b.y;
    tB.array[i * 4 + 2] = b.z;
    tB.array[i * 4 + 3] = life;
    tT.array[i * 4] = clock;
    tT.array[i * 4 + 1] = col[0];
    tT.array[i * 4 + 2] = col[1];
    tT.array[i * 4 + 3] = col[2];
    lastTrail = Math.max(lastTrail, clock + life);
  }

  function addRing(pos, norm, r, life, spin, col, alpha = 1, kind = 1, late = 0) {
    const i = ringSlot++ % MAX_RINGS;
    rPos.array[i * 4] = pos.x;
    rPos.array[i * 4 + 1] = pos.y;
    rPos.array[i * 4 + 2] = pos.z;
    rPos.array[i * 4 + 3] = r;
    rNorm.array[i * 4] = norm.x;
    rNorm.array[i * 4 + 1] = norm.y;
    rNorm.array[i * 4 + 2] = norm.z;
    rNorm.array[i * 4 + 3] = (ringSeed++ * 0.37) % 1;
    rCol.array[i * 4] = col[0];
    rCol.array[i * 4 + 1] = col[1];
    rCol.array[i * 4 + 2] = col[2];
    rCol.array[i * 4 + 3] = alpha;
    rTime.array[i * 4] = clock + late;
    rTime.array[i * 4 + 1] = life;
    rTime.array[i * 4 + 2] = spin;
    rTime.array[i * 4 + 3] = kind;
    lastRing = Math.max(lastRing, clock + late + life);
  }

  function refreshTargets() {
    liveTargets.length = 0;
    const list = hooks.targets?.() ?? noTargets;
    for (let i = 0; i < list.length; i++) {
      const e = list[i];
      if (e && e.alive?.()) liveTargets.push(e);
    }
  }

  function pickTargetNear(from, fallbackTarget = null) {
    if (fallbackTarget && fallbackTarget.alive?.()) return fallbackTarget;
    if (!liveTargets.length) return null;
    let best = liveTargets[0];
    let bestD = Infinity;
    for (let i = 0; i < liveTargets.length; i++) {
      const e = liveTargets[i];
      e.at(tmp);
      const d = from.distanceToSquared(tmp);
      if (d < bestD) {
        bestD = d;
        best = e;
      }
    }
    return best;
  }

  function resolveGoal(from, targetObj, out) {
    if (targetObj && targetObj.alive?.()) {
      targetObj.at(out);
      return true;
    }
    if (liveTargets.length) {
      liveTargets[0].at(out);
      return true;
    }
    // No enemy present: converge gracefully onto where the player aims in the arena
    camera.getWorldDirection(tmp5);
    const hit = world.aim(camera.position, tmp5, 70);
    if (!hit.none) {
      out.copy(hit.point);
      out.y += 1.0;
    } else {
      out.copy(camera.position).addScaledVector(tmp5, 36);
      out.y = Math.max(world.ground(out.x, out.z) + 1.2, out.y);
    }
    return false;
  }

  function applyDamage(targetObj, amount, at, dir, push = 0, lift = 0, chill = 0, kind = 'cosmos') {
    if (!targetObj || !targetObj.alive?.()) return false;
    targetObj.harm(amount, at, dir, push, lift, chill, kind);
    totalHits++;
    totalDmg += amount;
    return true;
  }

  function skyImpact(kind, at, from, radius, harm, rivalHarm, push, lift, col, reach = radius) {
    const reach2 = reach * reach;
    let caught = null, closest = Infinity;
    for (const foe of liveTargets) {
      if (!foe.alive?.()) continue;
      foe.at(strikePoint);
      const gap2 = strikePoint.distanceToSquared(at);
      if (gap2 > reach2 || foe.isRival && foe.wardBlock?.(from, strikePoint, 2)) continue;
      strikeWay.copy(strikePoint).sub(at).addScaledVector(up, 1.4).normalize();
      const hit = applyDamage(foe, foe.isRival ? rivalHarm : harm, strikePoint.clone(), strikeWay.clone(), push, lift, 0, kind);
      if (hit && kind === 'pillars' && (!caught || foe === pillars.target || (caught !== pillars.target && gap2 < closest))) {
        caught = foe;
        closest = gap2;
        butterflyOrigin.copy(strikePoint);
      }
    }
    if (caught) {
      butterflyTarget = caught;
      butterflyBorn = clock;
      chart.uButterflyAt.value.set(butterflyOrigin.x, butterflyOrigin.y, butterflyOrigin.z, pillars.yaw);
    }
    ruin?.blast(at, radius, 3.5);
    if (world.digs && world.ground(at.x, at.z) > (world.water ?? -99)) {
      world.dig(at.x, at.z, radius * 0.57, 1.8);
      world.mark(at.x, at.z, radius, 0, 0.90);
    }
    const ringLight = caught ? 0.34 : 1;
    addRing(at, up, radius * 0.64, 0.80, 2.4, col, 1.05 * ringLight, 2);
    addRing(at, up, radius, 1.05, -2.0, PEARL, 0.70 * ringLight, 2, 0.11);
    if (kind === 'pillars') {
      tmp4.copy(at).y += 0.38;
      addRing(tmp4, up, 28.5, 0.68, 0.27, CHAMPAGNE, 1.24, 5);
      tmp4.y += 0.54;
      addRing(tmp4, up, 24.7, PILLARS_WAVE_LIFE, -0.32, ICE, 0.98, 5, PILLARS_WAVE_GAP);
    }
    for (let i = 0, count = caught ? 16 : 32; i < count; i++) {
      sparkAt(at, i % 3 ? col : CHAMPAGNE, i % 2 ? 3 : 1, 0.46 + 0.40 * Math.random(),
        0.19, 0.024, 1.5, rnd(12), 2 + rnd(12), rnd(12), rnd(4), rnd(1.7), rnd(4));
    }
    shockAt.copy(at); shockR = 2.1; shockP = Math.max(shockP, caught ? 0.46 : 0.89);
    shake = Math.max(shake, 0.64); white = Math.max(white, caught ? 0.065 : 0.15);
    say('meteor', at);
  }

  function updateButterfly(dt) {
    if (!butterflyTarget) return;
    const age = clock - butterflyBorn, fx = chart.uButterflyFx.value;
    if (age >= BUTTERFLY_LIFE) {
      butterflyTarget = null;
      fx.set(0, 0);
      return;
    }
    // (the waist goes with the one first taken for a breath, then the gas is left where it has opened)
    if (age < 0.29 && butterflyTarget.alive?.()) {
      butterflyTarget.at(butterflyTrack);
      if (butterflyTrack.distanceToSquared(butterflyOrigin) < 12.25) {
        const centre = chart.uButterflyAt.value, k = Math.min(1, dt * 20) * (1 - sstep(0.13, 0.29, age));
        centre.x += (butterflyTrack.x - centre.x) * k;
        centre.y += (butterflyTrack.y - centre.y) * k;
        centre.z += (butterflyTrack.z - centre.z) * k;
      }
    }
    const bloom = sstep(-0.027, 0.068, age) * (1 - sstep(2.48, BUTTERFLY_LIFE, age));
    const growth = clamp(age / BUTTERFLY_SPREAD, 0, 1);
    const drift = 0.42 * growth + 0.58 * clamp((age - BUTTERFLY_SPREAD) / (BUTTERFLY_LIFE - BUTTERFLY_SPREAD), 0, 1);
    fx.set(drift, bloom);
    chart.uPillarsFx.value.z *= 1 - 0.79 * sstep(0.04, 0.24, age);
  }

  function readyAt(act, feet) {
    act.target = pickTargetNear(feet, act.target);
    resolveGoal(feet, act.target, act.at);
  }

  const pillarsTime = () => phase === 'live' ? t - PILLARS_AT : phase === 'fall' && pillars.hit ? LIVE - PILLARS_AT + t : -1;
  const lesserStarsAwake = () => phase === 'live' && (t < HELIX_RELEASE || t >= HELIX_RELEASE + HELIX_HUSH);

  function bendAtPillars() {
    const p = pillarsTime(), after = p - PILLARS_HIT;
    if (p < PILLARS_CLOSE || after >= PILLARS_WAVE_GAP + PILLARS_WAVE_LIFE) return;
    // (the air is drawn in with the fingers. Two crests run back out when they meet.)
    shockAt.copy(pillars.at);
    if (after < 0) {
      const fold = sstep(PILLARS_CLOSE, PILLARS_HIT, p);
      shockR = 13.8 - 11.4 * fold;
      shockP = 0.83 * sstep(0.0, 0.57, fold) * (0.94 + 0.06 * Math.sin(24 * p));
    } else {
      const first = after < PILLARS_WAVE_GAP, age = first ? after : after - PILLARS_WAVE_GAP;
      shockR = 2.45 + (first ? 35 : 26) * age;
      shockP = (first ? 1.0 : 0.66) * (1 - sstep(first ? 0.08 : 0.09, first ? 0.38 : PILLARS_WAVE_LIFE, age));
    }
  }

  // Leave the earlier folds where the star shed them, even as the quarry leads the rest of its flight aside.
  function recordHelixFlight(progress) {
    if (progress <= 0 || helix.lastProgress >= 1) return;
    const points = chart.uHelixTrail.value, spans = points.length - 1;
    helix.head.lerpVectors(helix.from, helix.at, progress);
    const reached = Math.floor(progress * spans);
    while (helix.laid < reached) {
      const last = points[helix.laid], i = ++helix.laid;
      const fraction = (i / spans - helix.lastProgress) / (progress - helix.lastProgress);
      trailMark.lerpVectors(helix.lastHead, helix.head, fraction);
      points[i].set(trailMark.x, trailMark.y, trailMark.z, last.w + trailMark.distanceTo(last));
    }
    let count = helix.laid + 1;
    if (helix.laid < spans && progress > helix.laid / spans) {
      const last = points[helix.laid], head = helix.head;
      points[count++].set(head.x, head.y, head.z, last.w + head.distanceTo(last));
    }
    chart.uHelixTrailCount.value = count;
    helix.lastHead.copy(helix.head); helix.lastProgress = progress;
  }

  function updateGreatStars(feet) {
    const h = phase === 'live' ? t - HELIX_AT : phase === 'fall' ? LIVE + t - HELIX_AT : -1;
    const land = HELIX_CHARGE + HELIX_DROP;
    const eye = chart.uHelixEye.value;
    const afterwake = helix.hit ? 0.88 * sstep(0.10, 0.78, h - land) : 0;
    chart.uHelixAfterwake.value = afterwake;
    if (h >= 0 && h < land + HELIX_AFTER) {
      if (!helix.began) {
        helix.from.copy(feet).addScaledVector(chart.uHelixDir.value, HELIX_DISTANCE);
        chart.uHelixFrom.value.copy(helix.from);
        chart.uHelixTrail.value[0].set(helix.from.x, helix.from.y, helix.from.z, 0);
        helix.lastHead.copy(helix.from); helix.lastProgress = 0; helix.laid = 0;
        say('bloom', helix.from);
      }
      if (!helix.began || h < land - HELIX_AIM_LOCK) {
        readyAt(helix, feet);
        chart.uHelixAt.value.copy(helix.at);
      }
      helix.began = true;
      const gather = sstep(0, HELIX_CHARGE, h), drop = clamp((h - HELIX_CHARGE) / HELIX_DROP, 0, 1);
      const fire = drop * (0.60 + 0.40 * drop);
      recordHelixFlight(fire);
      const tail = 1 - sstep(land + 0.24, land + HELIX_AFTER, h);
      eye.set(gather * (1 - sstep(land - 0.40, land + HELIX_AFTER, h)),
        gather * gather * (1 - sstep(0, 0.30, drop)), drop, skyUniforms.uNebS.value);
      chart.uHelixFx.value.set(fire, (0.86 * gather + 0.32 * sstep(0, 0.76, drop)) * tail, Math.max(h - land, 0));
      if (h >= land && !helix.hit) {
        helix.hit = true;
        skyImpact('helix', helix.at, helix.from, 8.8, 840, 38, 10.5, 3.4, ICE);
      }
    } else {
      eye.set(0, 0, 0, 1);
      if (afterwake > 0) chart.uHelixFx.value.set(1, 0, h - land);
      else {
        chart.uHelixFx.value.set(0, 0, 0);
        chart.uHelixTrailCount.value = 0;
      }
    }

    const p = pillarsTime();
    const starCloud = p >= PILLARS_STARS_BORN && p < PILLARS_STARS_END;
    if (p >= 0 && p < PILLARS_END) {
      if (!pillars.began || p < PILLARS_LOCK) {
        readyAt(pillars, feet);
        pillars.yaw = Math.atan2(pillars.at.x - feet.x, pillars.at.z - feet.z);
        chart.uPillarsAt.value.set(pillars.at.x, pillars.at.y, pillars.at.z, pillars.yaw);
      }
      if (!pillars.began) { pillars.began = true; say('bloom', pillars.at); }
      const rise = clamp(p / PILLARS_GROW, 0, 1), close = sstep(PILLARS_CLOSE, PILLARS_HIT, p);
      const fade = sstep(PILLARS_LOCK, 1.62, p) * (1 - sstep(PILLARS_HIT + 0.12, PILLARS_END, p));
      chart.uPillarsFx.value.set(rise, close, fade);
      if (p >= PILLARS_HIT && !pillars.hit) {
        pillars.hit = true;
        // (only what remains in the palm is crushed; the shock travels farther through what is built)
        skyImpact('pillars', pillars.at, feet, 7.4, 1050, 45, 5.2, 1.3, CHAMPAGNE, 4.8);
      }
    } else {
      const closed = starCloud ? 1 : 0;
      chart.uPillarsFx.value.set(closed, closed, 0);
    }
    if (starCloud) {
      const gather = sstep(PILLARS_STARS_BORN, 2.14, p);
      const disperse = sstep(PILLARS_HIT + 0.20, PILLARS_STARS_END, p);
      const lights = sstep(PILLARS_STARS_BORN, 1.12, p) * (1 - sstep(PILLARS_HIT + 0.36, PILLARS_STARS_END, p));
      chart.uPillarsLights.value.set(gather, disperse, lights);
    } else chart.uPillarsLights.value.set(0, 0, 0);
  }

  function spawnHomingStar(from, col, opt, size, target = null, ribbon = 0) {
    let i = 0;
    while (i < MAX_HOMING && homingStars[i].on) i++;
    const slot = homingStars[i === MAX_HOMING ? 0 : i];
    slot.on = true;
    slot.p.copy(from);
    slot.prev.copy(from);
    slot.t = 0;
    slot.glanced = -1;
    slot.ribbon = ribbon;
    slot.ribbonPrev.copy(from);
    slot.speed = opt.speed ?? (STAR_FLY * (0.9 + 0.25 * Math.random()));
    slot.size = size;
    slot.kind = opt.kind ?? 'cosmos';
    slot.dmgBoss = opt.dmgBoss ?? 14;
    slot.dmgRival = opt.dmgRival ?? 1.4;
    slot.push = opt.push ?? 2.2;
    slot.lift = opt.lift ?? 0;
    slot.blast = opt.blast ?? 0;
    slot.mark = Boolean(opt.mark);
    slot.col = col;
    slot.targetHint = target ?? pickTargetNear(from);

    resolveGoal(from, slot.targetHint, tmp);
    tmp2.copy(tmp).sub(from);
    if (tmp2.lengthSq() < 1e-4) tmp2.set(0, -1, 0);
    tmp2.normalize();

    // Launch off-axis upward/sideways so every star carves a graceful sweeping celestial arc (like Zoltraak)
    tmp3.crossVectors(tmp2, up);
    if (tmp3.lengthSq() < 1e-4) tmp3.set(1, 0, 0);
    tmp3.normalize().applyAxisAngle(tmp2, Math.random() * Math.PI * 2);
    if (tmp3.y < 0.15) tmp3.y = 0.2 + 0.5 * Math.random();
    const spread = opt.spread ?? (0.25 + 0.4 * Math.random());
    slot.v.copy(tmp2).addScaledVector(tmp3, spread).normalize();
    totalFired++;

    sparkAt(from, col, 3, 0.32, 0.35, 0.08, 0, rnd(1.8), rnd(1.8), rnd(1.8));
    return slot;
  }

  function chartFigure(c, origin) {
    c.origin.copy(origin);
    const def = c.def, ca = Math.cos(def.az), sa = Math.sin(def.az);
    tmp.copy(skyForward).multiplyScalar(ca).addScaledVector(skyRight, -sa);
    const x = origin.x + tmp.x * def.dist, z = origin.z + tmp.z * def.dist;
    const ground = Math.max(world.ground(x, z), world.water ?? -99);
    c.centre.set(x, Math.max(origin.y, ground) + def.height, z);
    c.fwd.copy(origin).sub(c.centre);
    c.fwd.y = -0.24 * Math.hypot(c.fwd.x, c.fwd.z);
    c.fwd.normalize();
    c.right.crossVectors(up, c.fwd).normalize();
    c.up.crossVectors(c.fwd, c.right).normalize();
    for (let j = 0; j < def.stars.length; j++) {
      const [x, y, z] = def.stars[j];
      c.stars[j].copy(c.centre).addScaledVector(c.right, x * def.scale)
        .addScaledVector(c.up, y * def.scale).addScaledVector(c.fwd, z * 1.15);
    }
  }

  function setupSkyAndArena(feet, baseYaw) {
    C.copy(feet);
    C.y = Math.max(world.ground(C.x, C.z), world.water ?? -99);
    bearer.copy(feet);
    chart.uBearer.value.set(feet.x, feet.y, feet.z, 0);
    chart.uBearing.value.set(Math.cos(baseYaw), Math.sin(baseYaw));

    chart.uMandala.value.set(C.x, C.z, MANDALA_R, 0);
    chart.uWave.value.set(C.x, C.y, C.z, 0);
    chart.uMist.value.set(C.x, C.z, WAVE_R, 0);
    chart.uArm.value.set(C.x, C.y + 34, C.z, 0);

    // Anchor forward basis from the caster's horizontal view on cast (never tilts with camera afterwards)
    fwd.set(-Math.sin(baseYaw), 0, -Math.cos(baseYaw)).normalize();
    right.crossVectors(fwd, up).normalize();
    skyForward.copy(fwd); skyRight.copy(right);

    // (Orion keeps its quarter; the Helix will open here once the stars have had their turn)
    const oDir = skyUniforms.uOrionDir.value
      .copy(fwd).multiplyScalar(0.76)
      .addScaledVector(right, 0.35)
      .addScaledVector(up, 0.54)
      .normalize();
    skyUniforms.uOrionU.value.crossVectors(oDir, up).normalize();
    skyUniforms.uOrionV.value.crossVectors(skyUniforms.uOrionU.value, oDir).normalize();

    chart.uHelixDir.value
      .copy(fwd).multiplyScalar(0.84)
      .addScaledVector(right, -0.32)
      .addScaledVector(up, 0.56)
      .normalize();

    // Tilted Galactic Milky Way plane weaving right past the two nebulae
    const gN = skyUniforms.uGalN.value
      .copy(fwd).multiplyScalar(-0.32)
      .addScaledVector(right, 0.42)
      .addScaledVector(up, 0.85)
      .normalize();
    skyUniforms.uGalU.value.crossVectors(up, gN).normalize();
    skyUniforms.uGalV.value.crossVectors(gN, skyUniforms.uGalU.value).normalize();

    for (const c of constellations) {
      chartFigure(c, feet);
      c.reveal = 1;
      c.state = 'ready';
      c.timer = 0;
      c.cool = 0;
      c.drawK = 0;
      c.firedCount = 0;
      c.shotsLeft = 0;
      c.shotTimer = 0;
      c.tickTimer = 0;
      c.landed = false;
      c.targetRef = null;
      c.hovered = false;
    }

    // (the many loose stars take their colours from the same five lights)
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      // (a field fixed in the world and even over it; where each stands about the eye is found each frame)
      ambientStars[i].baseOffset.set(((i * 0.7548776662) % 1) * FIELD_R * 2, 6 + 34 * Math.pow((i * 0.381966) % 1, 1.3), ((i * 0.5698402910) % 1) * FIELD_R * 2);
      ambientStars[i].cell = NaN;
      ambientStars[i].fade = 0;
      ambientStars[i].col = STAR_PALETTE[i % STAR_PALETTE.length];
      ambientStars[i].size = 0.30 + 0.42 * ((i * 0.754877) % 1);
      ambientStars[i].cool = 0;
    }
  }

  function triggerConstellation(c) {
    if (c.state !== 'ready' || phase !== 'live') return false;
    c.state = 'charge';
    c.timer = 0;
    c.firedCount++;
    c.landed = false;
    c.targetRef = pickTargetNear(c.centre);
    resolveGoal(c.centre, c.targetRef, c.impactPos);
    c.beamAt.copy(c.impactPos);
    c.lastBeamAt.copy(c.impactPos);
    nebulaPulse = Math.min(1.0, nebulaPulse + 0.65);
    shake = Math.max(shake, 0.28);
    addRing(c.centre, c.fwd, c.def.scale * 0.9, 1.35, 1.8, c.def.col, 1.0, 1);
    say('constellation', c.centre, c.def.key, 'charge');
    return true;
  }

  function strikeConstellation(c) {
    c.state = 'active';
    c.timer = 0;
    c.shotTimer = 0;
    c.tickTimer = 0;
    const def = c.def;
    const targ = pickTargetNear(c.centre, c.targetRef);
    c.targetRef = targ;
    resolveGoal(c.centre, targ, c.impactPos);
    c.beamAt.copy(c.impactPos);
    c.lastBeamAt.copy(c.impactPos);

    if (def.key === 'orion') {
      // Arrow of Orion: blazing piercing celestial lance from Belt center + 3 rapid homing belt stars
      const origin = c.stars[4];
      const aimPos = c.impactPos;
      const dirWay = tmp2.copy(aimPos).sub(origin).normalize();
      addTrail(origin, aimPos, 0.32, 0.43, SAPPHIRE);
      addTrail(origin, aimPos, 0.20, 0.58, def.accent);
      addTrail(origin, aimPos, 0.12, 0.65, PEARL);
      for (let i = 0; i < 3; i++) {
        tmp3.copy(aimPos).addScaledVector(dirWay, -0.75 - i * 1.45);
        addRing(tmp3, dirWay, 3.9 + i * 0.65, 0.76, (i - 1) * 1.85, i === 1 ? SAPPHIRE : def.accent, 1.0, 2, i * 0.064);
      }
      if (targ) {
        const dealt = targ.isRival ? 22 : 300;
        if (!targ.isRival || !targ.wardBlock?.(origin, aimPos, 2)) {
          applyDamage(targ, dealt, aimPos.clone(), dirWay.clone(), 16, 4.5, 0, 'orion');
        }
      }
      ruin?.blast(aimPos, 4.2, 2.2);
      if (world.digs && world.ground(aimPos.x, aimPos.z) > (world.water ?? -99)) {
        world.dig(aimPos.x, aimPos.z, 2.5, 1.1);
        world.mark(aimPos.x, aimPos.z, 3.4, 0, 0.85);
      }
      for (let k = 0; k < 28; k++) {
        sparkAt(aimPos, k % 3 === 0 ? def.accent : def.col, k % 2 === 0 ? 3 : 1, 0.45 + 0.45 * Math.random(),
          0.16, 0.03, 1.4, rnd(14), 2 + Math.random() * 11, rnd(14));
      }
      // Also fire 3 Belt homing stars
      for (const bi of ORION_BELT) {
        spawnHomingStar(c.stars[bi], def.col, BELT_STAR, 0.62, targ);
      }
      shockAt.copy(aimPos);
      shockR = 1.5;
      shockP = 0.85;
      white = Math.max(white, 0.14);
      shake = Math.max(shake, 0.55);
      say('lance', aimPos);
    } else if (def.key === 'ursa') {
      // (seven lenses sink together by different ways, with the rim of every one in the light)
      const groundAt = Math.max(world.ground(c.impactPos.x, c.impactPos.z), world.water ?? -99);
      const weightAt = c.beamAt.set(c.impactPos.x, groundAt + 1, c.impactPos.z);
      for (let i = 0; i < 7; i++) {
        tmp3.copy(weightAt).setY(Math.max(c.impactPos.y, groundAt) + 10.1 + (6 - i) * 1.12);
        tmp4.set(0.17 * Math.cos(i * 2.4), 1, 0.17 * Math.sin(i * 2.4));
        addRing(tmp3, tmp4, 3.5 + i * 0.61, 0.94, i % 2 ? 1.8 : -1.5, i % 2 ? def.col : def.accent, 0.97, 3, 0.061 * i);
      }
      if (targ) {
        const dealt = targ.isRival ? 20 : 260;
        if (!targ.isRival || !targ.wardBlock?.(c.centre, weightAt, 2)) {
          applyDamage(targ, dealt, weightAt.clone(), tmp2.set(0, -1, 0), 8, 0, 0.45, 'ursa');
        }
      }
      ruin?.blast(weightAt, 5.2, 2.2);
      if (world.digs && groundAt > (world.water ?? -99)) {
        world.mark(weightAt.x, weightAt.z, 4.5, 1, 0.75);
      }
      for (let i = 0; i < 7; i++) {
        spawnHomingStar(c.stars[i], i % 2 === 0 ? def.col : def.accent, DIPPER_STAR, 0.58, targ);
      }
      shockAt.copy(weightAt);
      shockR = 2.0;
      shockP = 0.8;
      shake = Math.max(shake, 0.52);
      say('gravity', weightAt);
    } else if (def.key === 'cassiopeia') {
      // Crown of Nova: 18 staggered prismatic homing stars over 0.9 s
      c.shotsLeft = 18;
      c.shotTimer = 0;
      for (let i = 0; i < 3; i++) {
        tmp3.copy(c.stars[2]).addScaledVector(c.up, i * 0.69 - 0.42);
        tmp4.copy(c.up).addScaledVector(c.fwd, 0.18 + i * 0.19).addScaledVector(c.right, (i - 1) * 0.30);
        addRing(tmp3, tmp4, 5.5 - i * 0.74, 1.34, i % 2 ? -0.87 : 0.98, i === 1 ? def.col : def.accent, 1.12, 4, i * 0.085);
      }
      shake = Math.max(shake, 0.35);
      say('constellation', c.centre, def.key, 'fire');
    } else if (def.key === 'scorpius') {
      c.emberTimer = 0;
      c.novaPrev.copy(c.stars[9]);
      c.novaPos.copy(c.novaPrev);
    } else if (def.key === 'draco') {
      // Breath of Draco: sustained emerald-cyan cosmic beam sweeping across the target for 1.3 s
      c.shotsLeft = 6;
      c.shotTimer = 0.12;
      c.tickTimer = 0;
      addRing(c.stars[0], c.fwd, 2.6, 1.35, -3.5, def.col, 1.2, 1);
      shake = Math.max(shake, 0.40);
      say('breath', c.stars[0]);
    } else if (def.volley) {
      c.shotsLeft = def.volley[0];
      addRing(c.stars[0], c.fwd, 2.1, 0.78, 1.25, def.accent, 0.74, 1);
      say('constellation', c.centre, def.key, 'fire');
    }
  }

  function landAntares(c, targ) {
    const def = c.def;
    const stinger = c.stars[9], aimPos = c.snareAt;
    const dirWay = tmp2.copy(aimPos).sub(stinger).normalize();
    tmp3.copy(aimPos).addScaledVector(dirWay, -1.1);
    addRing(tmp3, dirWay, 7.5, 1.15, 2.6, def.accent, 1.32, 2);
    if (targ) {
      const dealt = targ.isRival ? 22 : 290;
      if (!targ.isRival || !targ.wardBlock?.(stinger, aimPos, 2)) {
        applyDamage(targ, dealt, aimPos.clone(), dirWay.clone(), 14, 6.0, 0.65, 'scorpius');
      }
    }
    ruin?.blast(aimPos, 5.0, 2.5);
    fire?.ignite?.(aimPos.x, aimPos.z, 3.5, 0.7);
    if (world.digs && world.ground(aimPos.x, aimPos.z) > (world.water ?? -99)) {
      world.dig(aimPos.x, aimPos.z, 3.0, 1.3);
      world.mark(aimPos.x, aimPos.z, 4.2, 0, 1.0);
    }
    for (let k = 0; k < 34; k++) {
      sparkAt(aimPos, k % 2 === 0 ? def.col : def.accent, k % 3 === 0 ? 0 : 1, 0.55 + 0.55 * Math.random(),
        0.22, 0.04, 1.3, rnd(13), 3 + Math.random() * 11, rnd(13), rnd(0.5), 0.3, rnd(0.5));
    }
    shockAt.copy(aimPos);
    shockR = 1.8;
    shockP = 0.9;
    white = Math.max(white, 0.16);
    shake = Math.max(shake, 0.62);
    say('meteor', aimPos);
  }

  function strikeShaft(c, i, fade) {
    const def = c.def;
    let k = 0, topR = 1.9, bottomR = 0.54;
    let col = def.col;
    if (c.state === 'active') {
      switch (def.key) {
        case 'orion':
          airShaftTop.copy(c.stars[4]).addScaledVector(up, 14);
          airShaftBottom.copy(c.impactPos).addScaledVector(up, -0.2);
          k = 1.30 * (1 - sstep(0.18, 0.65, c.timer));
          break;
        case 'ursa':
          airShaftBottom.copy(c.beamAt);
          airShaftTop.copy(airShaftBottom).addScaledVector(up, 28);
          topR = 3.4; bottomR = 1.25; col = def.accent;
          k = 1.6 * sstep(0, 0.1, c.timer) * (1 - sstep(0.4, 0.65, c.timer));
          break;
        case 'cassiopeia':
          airShaftTop.copy(c.stars[2]).addScaledVector(up, 16);
          airShaftBottom.copy(c.stars[2]).addScaledVector(up, -7);
          topR = 2.8; bottomR = 0.8; col = def.accent;
          k = 0.88 * sstep(0, 0.14, c.timer) * (1 - sstep(0.48, 0.95, c.timer));
          break;
        case 'scorpius':
          airShaftTop.copy(c.stars[9]).addScaledVector(up, 10);
          airShaftBottom.copy(c.novaPos);
          col = def.accent;
          k = 1.02 * sstep(0, 0.10, c.timer) * (1 - sstep(NOVA_FALL, NOVA_FALL + 0.26, c.timer));
          break;
        case 'draco':
          airShaftTop.copy(c.stars[0]).addScaledVector(up, 11);
          airShaftBottom.copy(c.beamAt);
          topR = 2.6; bottomR = 1.3;
          k = 0.9 * sstep(0, 0.21, c.timer) * (1 - sstep(0.9, 1.3, c.timer));
          break;
      }
    }
    if (k * fade > 0.003) cosmosAir.shafts.set(i, airShaftTop, airShaftBottom, topR, bottomR, col, k * fade);
    else cosmosAir.shafts.off(i);
  }

  function updateConstellations(dt, eye, feet) {
    hoveredKey = null;
    hudTip = '';

    camera.getWorldDirection(fwd);
    let bestAimDot = AIM_CONE;
    let bestReady = null;

    for (let i = 0; i < constellations.length; i++) {
      const c = constellations[i];
      c.hovered = false;
      if (c.cool > 0) c.cool = Math.max(0, c.cool - dt);

      if (phase === 'open' || phase === 'live') {
        const comes = igniteTime(i), age = phase === 'open' ? t : OPEN + t;
        if (phase === 'live' && (c.state === 'ready' || c.state === 'cool') && c.origin.distanceToSquared(feet) > c.rechart * c.rechart) {
          c.reveal -= dt * 3.6;
          if (c.reveal <= 0) { chartFigure(c, feet); c.reveal = -c.delay; }
        } else c.reveal = Math.min(1, c.reveal + dt * 2.1);
        c.drawK = sstep(comes, comes + 0.225, age) * sstep(0, 1, c.reveal);
      } else if (phase === 'fall') {
        c.drawK = sstep(0, 1, c.reveal);
      }

      if (phase === 'live' && c.state === 'ready' && c.drawK > 0.64) {
        // Check player touch proximity or aiming cone
        if (tmp.copy(feet).addScaledVector(up, 1.2).distanceToSquared(c.centre) < TOUCH_REACH * TOUCH_REACH) {
          triggerConstellation(c);
          continue;
        }
        tmp.copy(c.centre).sub(eye).normalize();
        const dot = tmp.dot(fwd);
        if (dot > bestAimDot) {
          bestAimDot = dot;
          bestReady = c;
        }
      }
    }

    if (bestReady && phase === 'live') {
      bestReady.hovered = true;
      hoveredKey = bestReady.def.key;
      hudTip = bestReady.tip;
      if (clickWanted) {
        clickWanted = false;
        triggerConstellation(bestReady);
      }
    } else {
      clickWanted = false;
    }

    // Automatic celestial awakening every AUTO_WAKE s (prefer one near player's forward look)
    if (lesserStarsAwake() && dt > 0) {
      wakeTimer -= dt;
      if (wakeTimer <= 0) {
        wakeTimer = AUTO_WAKE;
        let pick = bestReady;
        if (!pick) {
          let bestDot = -2;
          for (let i = 0; i < constellations.length; i++) {
            const c = constellations[i];
            if (c.state !== 'ready' || c.drawK <= 0.64) continue;
            const d = tmp.copy(c.centre).sub(eye).normalize().dot(fwd);
            if (d > bestDot) {
              bestDot = d;
              pick = c;
            }
          }
        }
        if (pick) triggerConstellation(pick);
      }
    }

    // Advance active/charging/cooling constellations
    for (let i = 0; i < constellations.length; i++) {
      const c = constellations[i];
      const def = c.def;
      if (c.state === 'charge') {
        c.timer += dt;
        const targ = pickTargetNear(c.centre, c.targetRef);
        c.targetRef = targ;
        resolveGoal(c.centre, targ, c.impactPos);
        if (def.key === 'scorpius') {
          c.snareAt.copy(c.impactPos);
          if (Math.random() < 16 * dt) {
            sparkAt(c.snareAt, def.col, 3, 0.30, 0.12, 0.03, 0,
              rnd(1.5), 1.5, rnd(1.5), rnd(0.8), rnd(0.8), rnd(0.8));
          }
        }
        const chargeDur = def.key === 'cassiopeia' ? 0.45 : def.key === 'scorpius' || def.key === 'draco' ? 0.55 : 0.65;
        if (c.timer >= chargeDur) strikeConstellation(c);
      } else if (c.state === 'active') {
        c.timer += dt;
        const targ = def.key === 'scorpius' ? c.targetRef : pickTargetNear(c.centre, c.targetRef);
        c.targetRef = targ;
        if (def.key === 'scorpius') {
          if (!c.landed) {
            const u = clamp(c.timer / NOVA_FALL, 0, 1);
            const from = c.stars[9];
            c.novaPrev.copy(c.novaPos);
            c.novaPos.copy(from).lerp(c.snareAt, u * (0.32 + 0.68 * u));
            c.novaPos.addScaledVector(c.up, Math.sin(Math.PI * u) * 2.7);
            chart.uNova.value.set(c.novaPos.x, c.novaPos.y, c.novaPos.z, 2.75 + 1.10 * u);
            chart.uNovaV.value.copy(c.novaPos).sub(c.novaPrev);
            if (chart.uNovaV.value.lengthSq() < 1e-6) chart.uNovaV.value.copy(c.snareAt).sub(from);
            chart.uNovaV.value.normalize();
            chart.uNovaK.value = 1.23 * sstep(0, 0.14, u) * (1 - fadeK);
            if (dt > 0 && c.novaPos.distanceToSquared(c.novaPrev) > 1e-5) {
              addTrail(c.novaPrev, c.novaPos, 0.40, 0.24, def.col);
              addTrail(c.novaPrev, c.novaPos, 0.16, 0.31, def.accent);
              c.emberTimer -= dt;
              if (c.emberTimer <= 0) {
                c.emberTimer += 0.025;
                sparkAt(c.novaPos, def.accent, 1, 0.30, 0.14, 0.015, 1.7,
                  rnd(5) - 5 * chart.uNovaV.value.x, rnd(4) - 5 * chart.uNovaV.value.y, rnd(5) - 5 * chart.uNovaV.value.z);
              }
            }
            if (u >= 1) {
              c.landed = true;
              landAntares(c, targ);
            }
          } else {
            chart.uNovaK.value = 1.23 * (1 - sstep(NOVA_FALL, NOVA_FALL + 0.14, c.timer)) * (1 - fadeK);
            if (c.timer >= 0.65) { c.state = 'cool'; c.cool = CON_COOL; }
          }
        } else if (def.key === 'cassiopeia') {
          c.shotTimer -= dt;
          while (c.shotsLeft > 0 && c.shotTimer <= 0) {
            c.shotTimer += 0.048;
            const sIdx = (18 - c.shotsLeft) % 5;
            const col = (18 - c.shotsLeft) % 3 === 0 ? PEARL : sIdx % 2 === 0 ? def.col : def.accent;
            spawnHomingStar(c.stars[sIdx], col, CROWN_STAR, 0.46, targ, 19 - c.shotsLeft);
            c.shotsLeft--;
          }
          if (c.shotsLeft <= 0 && c.timer >= 0.95) {
            c.state = 'cool';
            c.cool = CON_COOL;
          }
        } else if (def.key === 'draco') {
          resolveGoal(c.stars[0], targ, c.impactPos);
          c.beamAt.lerp(c.impactPos, Math.min(1, dt * 8.0));
          const mouth = c.stars[0];
          c.beamAxis.copy(c.beamAt).sub(mouth).normalize();
          c.tickTimer += dt;
          if (c.tickTimer >= 0.1) {
            c.tickTimer -= 0.1;
            if (targ) {
              const dealt = targ.isRival ? 1.6 : 20;
              if (!targ.isRival || !targ.wardBlock?.(mouth, c.beamAt, 0.8)) {
                tmp2.copy(c.beamAt).sub(mouth).normalize();
                applyDamage(targ, dealt, c.beamAt.clone(), tmp2.clone(), 4.5, 0, 0, 'draco');
              }
            }
            ruin?.blast(c.beamAt, 2.0, 0.9);
            if (world.digs && world.ground(c.beamAt.x, c.beamAt.z) > (world.water ?? -99)) {
              world.mark(c.beamAt.x, c.beamAt.z, 2.2, 0, 0.35);
            }
            sparkAt(c.beamAt, def.col, 3, 0.35, 0.20, 0.04, 0,
              rnd(6), 2 + rnd(4), rnd(6), rnd(0.5), rnd(0.5), rnd(0.5));
          }
          c.shotTimer -= dt;
          if (c.shotsLeft > 0 && c.shotTimer <= 0) {
            c.shotTimer = 0.20;
            c.shotsLeft--;
            spawnHomingStar(c.stars[0], def.col, BREATH_STAR, 0.44, targ);
          }
          if (c.timer >= 1.3) {
            c.state = 'cool';
            c.cool = CON_COOL;
          }
        } else if (def.volley) {
          const [shots, interval, comet] = def.volley;
          c.shotTimer -= dt;
          while (c.shotsLeft > 0 && c.shotTimer <= 0) {
            const j = shots - c.shotsLeft;
            spawnHomingStar(c.stars[j % c.stars.length], j % 2 ? def.accent : def.col, comet, 0.49, targ, j + 1);
            c.shotsLeft--;
            c.shotTimer += interval;
          }
          if (c.shotsLeft <= 0 && c.timer >= 0.69) { c.state = 'cool'; c.cool = CON_COOL; }
        } else {
          if (c.timer >= 0.65) {
            c.state = 'cool';
            c.cool = CON_COOL;
          }
        }
      } else if (c.state === 'cool') {
        if (c.cool <= 0) c.state = 'ready';
      }
    }
  }

  function updateHomingStars(dt) {
    if (phase === 'idle') return;

    // Continuously awaken ambient 3D sky stars into homing attacks during live
    if (lesserStarsAwake() && dt > 0) {
      ambientTimer -= dt;
      // (few at first, then more and more of them, to a rain as it ends)
      const every = STAR_FIRST * Math.pow(STAR_LAST / STAR_FIRST, clamp(t / (STAR_SEASON * STAR_RISE), 0, 1));
      if (liveTargets.length) liveTargets[0].at(pickAt); else pickAt.copy(camera.position);
      while (ambientTimer <= 0) {
        ambientTimer += every;
        // (of a handful that are not resting, the one nearest whom it is for)
        let picked = null, pickedD = Infinity;
        for (let tries = 0; tries < 10; tries++) {
          const cand = ambientStars[Math.floor(Math.random() * AMBIENT_COUNT)];
          if (cand.cool > 0 || cand.fade < 0.35) continue;
          const d2 = cand.pos.distanceToSquared(pickAt);
          if (d2 < pickedD) { pickedD = d2; picked = cand; }
        }
        if (picked) {
          picked.cool = 1.6;
          spawnHomingStar(picked.pos, picked.col, COMET, Math.max(0.36, picked.size * 1.3));
          if (Math.random() < 0.35) say('star', picked.pos);
        }
      }
    }

    const ex = camera.position.x, ez = camera.position.z, W = FIELD_R * 2, lowest = world.water ?? -99;
    for (let i = 0; i < AMBIENT_COUNT; i++) {
      const a = ambientStars[i];
      if (a.cool > 0) a.cool = Math.max(0, a.cool - dt);
      const dx = ((((a.baseOffset.x - ex) % W) + W + FIELD_R) % W) - FIELD_R, dz = ((((a.baseOffset.z - ez) % W) + W + FIELD_R) % W) - FIELD_R;
      const wx = ex + dx, wz = ez + dz;
      // (the ground under it is asked for only as it comes round to a new place)
      const cell = Math.round((wx - a.baseOffset.x) / W) * 4096 + Math.round((wz - a.baseOffset.z) / W);
      if (cell !== a.cell) { a.cell = cell; a.ground = Math.max(world.ground(wx, wz), lowest); }
      a.fade = 1 - sstep(FIELD_R * 0.72, FIELD_R, Math.hypot(dx, dz));
      const bob = Math.sin(clock * a.speed * 3.0 + a.phase) * 0.45;
      const swayX = Math.cos(clock * a.speed * 1.4 + a.phase) * 0.55;
      const swayZ = Math.sin(clock * a.speed * 1.7 + a.phase) * 0.55;
      a.pos.set(wx + swayX, a.ground + a.baseOffset.y + bob, wz + swayZ);
    }

    for (let i = 0; i < MAX_HOMING; i++) {
      const s = homingStars[i];
      if (!s.on) continue;
      s.t += dt;
      if (s.glanced >= 0 && s.t - s.glanced > 0.65) {
        s.on = false;
        continue;
      }
      if (s.t > 4.2 || phase === 'fall') {
        sparkAt(s.p, s.col, 3, 0.38, 0.30, 0.045, 0, 0, -1.6);
        s.on = false;
        continue;
      }

      const targ = pickTargetNear(s.p, s.targetHint);
      s.targetHint = targ;
      const hasEnemy = resolveGoal(s.p, targ, tmp);

      if (s.glanced < 0) {
        tmp2.copy(tmp).sub(s.p);
        const far = tmp2.length();
        if (far > 1e-4) {
          tmp2.divideScalar(far);
          const ang = Math.acos(clamp(s.v.dot(tmp2), -1, 1));
          const most = s.t > STAR_LONGEST || far < STAR_CLOSE ? Math.PI : (STAR_TURN + STAR_TURN_MORE * s.t) * dt;
          if (ang > 1e-4) {
            tmp3.crossVectors(s.v, tmp2);
            if (tmp3.lengthSq() < 1e-10) tmp3.set(0, 1, 0);
            s.v.applyAxisAngle(tmp3.normalize(), Math.min(ang, most)).normalize();
          }
        }
      }

      s.prev.copy(s.p);
      const stepDist = s.speed * dt;
      tmp4.copy(s.p).addScaledVector(s.v, stepDist);

      // Obstacle & ward collision along segment
      let blockedEnd = null;
      let hitGround = false;
      if (stepDist > 1e-4) {
        const hit = world.aim(s.prev, s.v, stepDist);
        const leaves = Boolean(hit.tree);
        const block = ruin ? ruin.ray(s.prev, s.v, leaves ? stepDist : hit.dist) : null;
        if (block !== null) {
          blockedEnd = tmp5.copy(s.prev).addScaledVector(s.v, block);
        } else if (!hit.none && !leaves && hit.dist < stepDist) {
          blockedEnd = tmp5.copy(s.prev).addScaledVector(s.v, hit.dist);
          hitGround = Boolean(hit.ground && !hit.water);
        }
        // Check rival Defensive Magic ward
        if (s.glanced < 0 && targ?.isRival && targ.wardBlock) {
          const ward = targ.wardBlock(s.prev, blockedEnd ?? tmp4, 0.5);
          if (ward) {
            const wAt = ward.at ?? tmp4;
            addTrail(s.prev, wAt, 0.095, TRAIL_LIFE * 0.7, s.col);
            s.p.copy(wAt);
            if (ward.n) {
              s.v.reflect(ward.n).normalize();
            } else {
              s.v.negate();
            }
            s.glanced = s.t;
            s.speed *= 0.8;
            sparkAt(wAt, s.col, 3, 0.18, 0.30, 0.06, 0);
            continue;
          }
        }
      }

      s.p.copy(blockedEnd ?? tmp4);

      // (its wake: one piece a frame, all of one width, so that end to end they are one ribbon)
      const segLen = s.prev.distanceTo(s.p);
      if (segLen > 1e-4) {
        addTrail(s.prev, s.p, 0.095 * (s.size / 0.42), TRAIL_LIFE, s.col);
        if (s.ribbon) {
          const wave = s.t * 25 + s.ribbon * 2.39996, spread = 0.72 * sstep(0, 0.15, s.t);
          trailReach.crossVectors(s.v, up).normalize();
          trailCurl.crossVectors(s.v, trailReach);
          trailTip.copy(s.p).addScaledVector(trailReach, Math.cos(wave) * spread).addScaledVector(trailCurl, Math.sin(wave) * spread);
          addTrail(s.ribbonPrev, trailTip, 0.066, TRAIL_LIFE, s.col);
          s.ribbonPrev.copy(trailTip);
        }
      }

      if (s.glanced >= 0 && !blockedEnd) continue;

      // Closest approach check along this step segment to the target
      let nearHit = false;
      if (hasEnemy && !blockedEnd && segLen > 1e-4) {
        tmp3.copy(s.p).sub(s.prev);
        const frac = clamp(tmp4.copy(tmp).sub(s.prev).dot(tmp3) / Math.max(1e-6, segLen * segLen), 0, 1);
        nearHit = tmp4.copy(s.prev).lerp(s.p, frac).distanceTo(tmp) <= STAR_HIT;
      }

      if (blockedEnd || nearHit) {
        if (nearHit && targ) {
          const dealt = targ.isRival ? s.dmgRival : s.dmgBoss;
          tmp3.copy(s.v).setY(0);
          if (tmp3.lengthSq() > 1e-4) tmp3.normalize();
          applyDamage(targ, dealt, s.p, tmp3, s.push, s.lift, 0, s.kind);
        } else if (blockedEnd) {
          ruin?.blast(s.p, s.blast > 0 ? s.blast : 0.9, 0.8);
          if (hitGround && world.digs && world.ground(s.p.x, s.p.z) > (world.water ?? -99)) {
            world.mark(s.p.x, s.p.z, 0.7, 0, 0.3);
          }
        }
        for (let k = 0; k < 6; k++) {
          sparkAt(s.p, s.col, k % 2 === 0 ? 3 : 1, 0.28 + 0.25 * Math.random(),
            0.11, 0.02, 1.8, rnd(6), 1.5 + Math.random() * 4, rnd(6));
        }
        s.on = false;
      }
    }
  }

  function writeLine(i, a, b, width, draw, col, alpha) {
    if (i >= MAX_LINES || draw < 0.003 || alpha < 0.003) return i;
    const j = i * 4;
    lA.array[j] = a.x; lA.array[j + 1] = a.y; lA.array[j + 2] = a.z; lA.array[j + 3] = width;
    lB.array[j] = b.x; lB.array[j + 1] = b.y; lB.array[j + 2] = b.z; lB.array[j + 3] = draw;
    lC.array[j] = col[0]; lC.array[j + 1] = col[1]; lC.array[j + 2] = col[2]; lC.array[j + 3] = alpha;
    return i + 1;
  }

  function writeBow(i, c, k, fade) {
    const endA = tmp3.copy(c.stars[8]).addScaledVector(c.up, 1.85);
    const endB = tmp4.copy(c.stars[10]).addScaledVector(c.up, -1.65);
    for (let rim = 0; rim < 2; rim++) {
      tmp.copy(endA);
      for (let j = 1; j <= 12; j++) {
        const u = j / 12, arch = Math.sin(Math.PI * u);
        tmp2.copy(endA).lerp(endB, u).addScaledVector(c.right, (2.3 + rim * 0.23) * arch);
        tmp2.addScaledVector(c.fwd, (1.3 - k * 0.7 + rim * 0.16) * arch + 0.22 * Math.sin(u * Math.PI * 3));
        i = writeLine(i, tmp, tmp2, rim ? 0.062 : 0.128, clamp(k * 16 - j * 0.74, 0, 1),
          rim ? SAPPHIRE : c.def.accent, fade * (rim ? 0.7 : 0.93));
        tmp.copy(tmp2);
      }
    }
    tmp.copy(c.stars[9]).addScaledVector(c.right, -2.35 * k).addScaledVector(c.fwd, -3.4 * k);
    i = writeLine(i, endA, tmp, 0.059, k, PEARL, 0.96 * fade);
    return writeLine(i, endB, tmp, 0.059, k, PEARL, 0.96 * fade);
  }

  function writeDraco(i, c, k, withBreath) {
    for (let ribbon = 0; ribbon < BREATH_COLOURS.length; ribbon++) {
      tmp.copy(c.stars[0]);
      for (let j = 1; j <= 18; j++) {
        const u = j / 18, q = Math.sin(Math.PI * u);
        const wave = j * 0.63 + clock * 4.9 + ribbon * 2.094;
        const span = (j - 1) >> 1;
        tmp2.copy(c.stars[span]).lerp(c.stars[span + 1], j % 2 ? 0.5 : 1);
        tmp2.addScaledVector(c.up, Math.cos(wave) * q * 1.3).addScaledVector(c.fwd, Math.sin(wave) * q * 0.91);
        const shine = 0.52 + 0.48 * Math.sin(wave * 0.7) ** 2;
        i = writeLine(i, tmp, tmp2, 0.105 + 0.24 * q, clamp(k * 23 - j * 0.81, 0, 1),
          BREATH_COLOURS[ribbon], k * q * shine * (ribbon === 2 ? 0.57 : 0.36));
        tmp.copy(tmp2);
      }
      if (!withBreath) continue;
      const mouth = c.stars[0];
      const strength = sstep(0, 0.15, c.timer) * (1 - sstep(0.94, 1.3, c.timer));
      tmp3.crossVectors(c.beamAxis, up).normalize();
      tmp4.crossVectors(c.beamAxis, tmp3);
      tmp.copy(mouth);
      for (let j = 1; j <= 10; j++) {
        const u = j / 10, q = Math.sin(Math.PI * u), swell = q * (0.50 + u * 0.9);
        const wave = j * 0.87 - clock * 11 + ribbon * 2.094;
        tmp2.copy(mouth).lerp(c.beamAt, u);
        tmp2.addScaledVector(tmp3, Math.sin(wave) * swell).addScaledVector(tmp4, Math.cos(wave) * swell * 0.63);
        i = writeLine(i, tmp, tmp2, (0.12 + swell * 0.65) * (ribbon === 2 ? 0.43 : 1), 1,
          BREATH_COLOURS[ribbon], k * strength * (0.50 + 0.29 * q));
        tmp.copy(tmp2);
      }
    }
    return i;
  }

  function packBuffers(wingLight) {
    let sc = 0;
    let lc = 0;
    const visK = 1.0 - sstep(0.90, 1.0, chart.uReturn.value.w);

    // 1. Pack Constellation stars & edges
    for (let i = 0; i < constellations.length; i++) {
      const c = constellations[i];
      const def = c.def;
      const isCharge = c.state === 'charge';
      const isActive = c.state === 'active';
      const isCool = c.state === 'cool';
      const baseAlpha = visK * (isCool ? 0.36 : c.hovered ? 1.15 : isCharge || isActive ? 1.35 : 0.92);
      const pulse = isCharge ? 0.6 + 0.4 * Math.sin(clock * 22) : isActive ? 1.0 : c.hovered ? 0.55 : 0.15;

      for (let j = 0; j < c.stars.length; j++) {
        if (sc >= MAX_STARS) break;
        const p = c.stars[j];
        const mark = def.stars[j], sz = mark[3], stCol = mark[4];
        const starReveal = clamp(c.drawK * c.stars.length - j * 0.86, 0, 1);
        const a = baseAlpha * starReveal;
        sPos.array[sc * 4] = p.x;
        sPos.array[sc * 4 + 1] = p.y - fadeK * (1.2 + j * 0.33);
        sPos.array[sc * 4 + 2] = p.z;
        sPos.array[sc * 4 + 3] = 0.64 * sz * (isCharge || isActive ? 1.3 : c.hovered ? 1.2 : 1.0);
        sCol.array[sc * 4] = stCol[0];
        sCol.array[sc * 4 + 1] = stCol[1];
        sCol.array[sc * 4 + 2] = stCol[2];
        sCol.array[sc * 4 + 3] = (i * 13 + j * 3.7) % 1;
        sDat.array[sc * 4] = a;
        sDat.array[sc * 4 + 1] = 1.15;
        sDat.array[sc * 4 + 2] = pulse;
        sDat.array[sc * 4 + 3] = 1.0;
        sc++;
      }

      for (let e = 0; e < def.edges.length; e++) {
        if (lc >= MAX_LINES) break;
        const edge = def.edges[e];
        const width = isCharge || isActive ? 0.080 : c.hovered ? 0.064 : 0.046;
        const draw = clamp(c.drawK * def.edges.length - e * 0.83, 0, 1);
        lc = writeLine(lc, c.stars[edge[0]], c.stars[edge[1]], width, draw, isCharge || isActive ? def.accent : def.col, baseAlpha);
      }
      if (def.key === 'orion' && (isCharge || isActive)) {
        lc = writeBow(lc, c, isCharge ? sstep(0, 0.61, c.timer) : 1, visK * (isCharge ? 1 : 1 - sstep(0, 0.24, c.timer)));
      } else if (def.key === 'scorpius' && (isCharge || isActive)) {
        const reach = isCharge ? sstep(0, 0.45, c.timer) : 1;
        const bright = visK * (isCharge ? 0.84 * reach : 0.84 * (1 - sstep(NOVA_FALL * 0.76, NOVA_FALL + 0.10, c.timer)));
        for (let j = 0; j < 3; j++) {
          const end = tmp.copy(c.snareAt).addScaledVector(c.up, (j - 1) * 0.48);
          lc = writeLine(lc, c.stars[j === 0 ? 3 : j === 1 ? 9 : 10], end, j === 1 ? 0.089 : 0.065,
            reach, j === 0 ? def.accent : def.col, bright);
        }
      } else if (def.key === 'draco' && (isCharge || isActive)) {
        lc = writeDraco(lc, c, visK * (isCharge ? sstep(0, 0.54, c.timer) : 1 - sstep(1.05, 1.3, c.timer)), isActive);
      }
    }

    // (the loose field, then the heads of those which have been called down)
    for (let i = 0; i < AMBIENT_COUNT && sc < MAX_STARS; i++) {
      const a = ambientStars[i];
      const coolDim = a.cool > 0 ? 0.35 : 1.0;
      const rev = phase === 'open' ? sstep(BLOOM_AT + a.seed * 0.48, 1.42 + a.seed * 0.58, t) : visK;
      sPos.array[sc * 4] = a.pos.x;
      sPos.array[sc * 4 + 1] = a.pos.y;
      sPos.array[sc * 4 + 2] = a.pos.z;
      sPos.array[sc * 4 + 3] = a.size;
      sCol.array[sc * 4] = a.col[0];
      sCol.array[sc * 4 + 1] = a.col[1];
      sCol.array[sc * 4 + 2] = a.col[2];
      sCol.array[sc * 4 + 3] = a.seed;
      sDat.array[sc * 4] = rev * coolDim * 0.92 * a.fade;
      sDat.array[sc * 4 + 1] = i % 3 === 0 ? 0.95 : 0.45;
      sDat.array[sc * 4 + 2] = 0.1;
      sDat.array[sc * 4 + 3] = 0.0;
      sc++;
    }

    // 3. Pack active Homing Star heads
    for (let i = 0; i < MAX_HOMING && sc < MAX_STARS; i++) {
      const h = homingStars[i];
      if (!h.on) continue;
      sPos.array[sc * 4] = h.p.x;
      sPos.array[sc * 4 + 1] = h.p.y;
      sPos.array[sc * 4 + 2] = h.p.z;
      sPos.array[sc * 4 + 3] = h.size * 0.95;
      sCol.array[sc * 4] = h.col[0];
      sCol.array[sc * 4 + 1] = h.col[1];
      sCol.array[sc * 4 + 2] = h.col[2];
      sCol.array[sc * 4 + 3] = (i * 0.27) % 1;
      sDat.array[sc * 4] = 1.16 * (1 - 0.70 * wingLight);
      sDat.array[sc * 4 + 1] = 1.35;
      sDat.array[sc * 4 + 2] = 0.85;
      sDat.array[sc * 4 + 3] = 1.0;
      sc++;
    }

    starGeo.instanceCount = sc;
    lineGeo.instanceCount = lc;
    if (sc > 0) {
      upload(sPos, 0, sc);
      upload(sCol, 0, sc);
      upload(sDat, 0, sc);
    }
    if (lc > 0) {
      upload(lA, 0, lc);
      upload(lB, 0, lc);
      upload(lC, 0, lc);
    }
  }

  function updateAir(starlight, wingLight) {
    const opening = phase === 'open', falling = phase === 'fall';
    const laid = opening ? sstep(0, 0.40, t) : 1;
    const bloom = opening ? sstep(BLOOM_AT, IGNITE_AT, t) : 1;
    const fold = falling ? sstep(0.06, FALL, t) : 0;
    const domainAge = t + (opening ? 0 : OPEN) + (falling ? LIVE : 0);
    chart.uRuneNebulaAge.value = domainAge;
    chart.uSkyPillarsTime.value.set(domainAge, Math.min(1, domainAge / (OPEN + LIVE)));
    chart.uMandala.value.w = sstep(0, 0.18, opening ? t : OPEN) * (1 - fold * 0.68);
    chart.uMandalaT.value = laid;
    chart.uMandalaFold.value = fold;
    chart.uWave.value.w = WAVE_R * (1 - (1 - laid) * (1 - laid));
    chart.uWaveK.value = opening ? 0.76 * sstep(0, 0.095, t) * (1 - sstep(0.29, 0.58, t)) : 0;
    chart.uMist.value.w = 0.68 * bloom;
    chart.uDust.value = 0.90 * bloom;
    chart.uDustLift.value = bloom;
    chart.uDustFall.value = fold;
    chart.uArm.value.w = 0.96 * (1 - fadeK * 0.62) * starlight;
    chart.uArmT.value = bloom;

    for (let i = 0; i < constellations.length; i++) {
      const c = constellations[i];
      const age = opening ? t - igniteTime(i) : phase === 'live' ? OPEN + t - igniteTime(i) : 10;
      const ignite = sstep(0, 0.09, age) * (1 - sstep(0.11, 0.44, age));
      if (ignite > 0.003) {
        airShaftTop.copy(c.centre).addScaledVector(up, 23);
        airShaftBottom.copy(c.centre).addScaledVector(up, -7);
        cosmosAir.shafts.set(i, airShaftTop, airShaftBottom, 1.6, 0.38, c.def.col, 0.42 * ignite);
      } else {
        strikeShaft(c, i, (1 - fadeK) * (1 - 0.83 * wingLight));
      }
    }
    cosmosAir.update(camera, clock, typeof innerHeight !== 'undefined' ? innerHeight : 720);
  }

  function hideAll() {
    if (grassWave.w > 0 && U.uShock?.value.equals(grassWave)) U.uShock.value.w = 0;
    grassWave.w = sweptGround = 0;
    skyMesh.visible = false;
    starsMesh.visible = false;
    linesMesh.visible = false;
    trailsMesh.visible = false;
    ringsMesh.visible = false;
    starGeo.instanceCount = 0;
    lineGeo.instanceCount = 0;
    light.power = 0;
    grade = 0;
    within = 0;
    night(0);
    dusk(0);
    butterflyTarget = null;
    cosmosAir.clear();
  }

  const api = {
    get phase() { return phase; },
    get kind() { return phase === 'idle' ? null : 'cosmos'; },
    get busy() { return phase !== 'idle'; },
    get charge() { return phase === 'open' || phase === 'live' ? 1 : 0; },
    get centre() { return C; },
    get radius() { return radius; },
    get size() { return radius; },
    set size(v) { radius = clamp(v, 20, 120); },
    get dark() { return 0; },
    get grade() { return grade; },
    get wet() { return false; },
    get clock() { return clock; },
    get white() { return Math.min(0.35, white); },
    get shake() { return Math.min(0.75, shake); },
    get fov() { return clamp(fov, -5.5, 0); },
    get shockAt() { return shockAt; },
    get shockR() { return shockR; },
    get shockP() { return shockP; },
    get hudTip() { return hudTip; },
    get look() { return lookName; },
    set look(v) { setLook(v); },
    light,
    set targets(fn) { hooks.targets = fn; },
    get state() {
      return {
        phase,
        t: Number(t.toFixed(3)),
        openK: Number(openK.toFixed(3)),
        fadeK: Number(fadeK.toFixed(3)),
        grade: Number(grade.toFixed(3)),
        hoveredKey,
        bearer: bearer.toArray(),
        greatStars: { helix: helix.hit, pillars: pillars.hit },
        activeHoming: homingStars.filter((h) => h.on).length,
        constellations: constellations.map((c) => ({
          key: c.def.key,
          name: c.def.name,
          centre: c.centre.toArray(),
          state: c.state,
          firedCount: c.firedCount,
        })),
        totalFired,
        totalHits,
        totalDmg: Number(totalDmg.toFixed(1)),
      };
    },
    call(feet, held = false) {
      const ok = api.cast(feet);
      if (ok) wasDown = Boolean(held);
      return ok;
    },
    cast(feet) {
      if (phase !== 'idle') return false;
      camera.getWorldDirection(fwd);
      const yaw = Math.atan2(-fwd.x, -fwd.z);
      setupSkyAndArena(feet, yaw);
      phase = 'open';
      t = 0;
      bloomed = false;
      litConstellations = 0;
      openK = 0;
      fadeK = 0;
      nebulaPulse = 0.4;
      wakeTimer = 0.8;
      ambientTimer = 0.25;
      totalFired = 0;
      totalHits = 0;
      totalDmg = 0;
      helix.began = helix.hit = pillars.began = pillars.hit = false;
      helix.target = pillars.target = null;
      for (const h of homingStars) h.on = false;
      trailSlot = uploadedTrails = ringSlot = uploadedRings = 0;
      lastTrail = lastRing = clock;

      white = 0.24;
      shake = 0.42;
      fov = -5.5;
      say('open', C);
      return true;
    },
    hold(down) {
      if (phase === 'live' && down && !wasDown && hoveredKey) {
        clickWanted = true;
      }
      wasDown = Boolean(down);
    },
    cancel() {},
    clear() {
      if (phase !== 'idle') say('stop');
      phase = 'idle';
      t = 0;
      openK = 0;
      fadeK = 0;
      white = 0;
      shake = 0;
      fov = 0;
      shockP = 0;
      clickWanted = false;
      wasDown = false;
      hoveredKey = null;
      hudTip = '';
      for (const h of homingStars) h.on = false;
      trailSlot = uploadedTrails = ringSlot = uploadedRings = 0;
      lastTrail = lastRing = clock;
      hideAll();
    },
    update(dt, realDt, eye, held = false, feet = eye) {
      if (held) {
        dt = 0;
        realDt = 0;
      }
      clock += realDt;
      white = Math.max(0, white - realDt * 1.5);
      shake = Math.max(0, shake - realDt * 2.0);
      fov += (0 - fov) * Math.min(1, realDt * 3.2);
      nebulaPulse = Math.max(0, nebulaPulse - realDt * 0.9);
      if (shockP > 0) {
        shockR += realDt * 68;
        shockP = Math.max(0, shockP - realDt * 1.35);
      }

      if (phase === 'idle') {
        if (skyMesh.visible || nightOn || duskOn) hideAll();
        return;
      }

      t += realDt;
      if (phase === 'open') {
        if (!bloomed && t >= BLOOM_AT) {
          bloomed = true;
          say('bloom', C);
        }
        while (litConstellations < constellations.length && t >= igniteTime(litConstellations)) {
          const i = litConstellations++;
          say('ignite', constellations[i].centre, null, null, i);
        }
        openK = sstep(0, OPEN, t);
        fadeK = 0;
        if (t >= OPEN) {
          phase = 'live';
          t = 0;
          openK = 1;
        }
      } else if (phase === 'live') {
        openK = 1;
        fadeK = 0;
        if (t >= LIVE) {
          phase = 'fall';
          t = 0;
          say('end', C);
        }
      } else if (phase === 'fall') {
        openK = 1;
        fadeK = sstep(0, FALL, t);
        if (t >= FALL) {
          phase = 'idle';
          hideAll();
          return;
        }
      }

      const returnPhase = phase === 'fall' ? RETURN_LEAD + t : phase === 'live' ? t - LIVE + RETURN_LEAD : 0;
      const frontier = chart.uReturn.value;
      if (frontier.w <= 0) frontier.set(feet.x, feet.y, feet.z, 0);
      if (returnPhase > 0 && frontier.w === 0) say('wind', frontier);
      frontier.w = clamp(returnPhase / RETURN_SECONDS, 0, 1);
      if (frontier.w > 0) {
        const radiusNow = windRadius(frontier.w, 80);
        const edge = Math.floor(radiusNow * 0.5) * 2;
        if (edge > sweptGround) {
          ruin?.puff?.(frontier, sweptGround, edge, 9.5, 80);
          sweptGround = edge;
        }
        const grass = U.uShock?.value;
        if (grass && (grass.w <= 0 || grass.equals(grassWave))) {
          grassWave.set(frontier.x, frontier.z, radiusNow, 2.8 * sstep(0, 0.065, frontier.w) * (1 - sstep(50, 80, radiusNow)));
          grass.copy(grassWave);
        }
      }
      const envK = phase === 'open' ? sstep(0, BLOOM_AT, t) : 1 - sstep(0.26, 0.98, frontier.w);
      // (it is over the whole map: its night and its sky are wherever the eye goes)
      within += (1 - within) * Math.min(1, realDt * 6);
      grade = envK * within;
      night(envK * within);
      dusk(envK * within);
      if (realDt > 0) {
        if (bearer.distanceToSquared(feet) > 42 * 42) bearer.copy(feet);
        else bearer.lerp(feet, 1 - Math.exp(-7 * realDt));
      }
      chart.uBearer.value.set(bearer.x, bearer.y, bearer.z, phase === 'open' ? envK : 1);

      // Keep cosmic sky sphere centered on camera, scaled to SKY_R
      skyMesh.visible = true;
      skyMesh.position.copy(camera.position);
      skyMesh.scale.setScalar(SKY_R);
      skyUniforms.uTime.value = clock;
      skyUniforms.uOpen.value = envK === 0 ? 0 : phase === 'open' ? envK : 1;
      skyUniforms.uBloom.value = phase === 'open' ? sstep(BLOOM_AT, IGNITE_AT, t) : 1;
      skyUniforms.uPulse.value = nebulaPulse;

      refreshTargets();
      updateGreatStars(feet);
      updateButterfly(realDt);
      // (the lesser comets and the rings give way to the great stars and the wings they open)
      const wings = chart.uButterflyFx.value;
      const wingLight = wings.y * (1 - 0.66 * sstep(0.48, 0.88, wings.x));
      const greatLight = Math.max(chart.uHelixFx.value.y * 0.86, chart.uPillarsFx.value.z * sstep(0.2, 0.82, chart.uPillarsFx.value.x), wingLight);
      const starlight = (1 - 0.61 * Math.min(greatLight, 1)) * (1 - 0.54 * wingLight);
      updateConstellations(dt, eye, feet);
      updateHomingStars(dt);
      bendAtPillars();
      packBuffers(wingLight);

      starsMesh.visible = starGeo.instanceCount > 0;
      linesMesh.visible = lineGeo.instanceCount > 0;
      uploadPool(trailBuffers, uploadedTrails, trailSlot, MAX_TRAILS);
      uploadPool(ringBuffers, uploadedRings, ringSlot, MAX_RINGS);
      uploadedTrails = trailSlot; uploadedRings = ringSlot;
      trailGeo.instanceCount = Math.min(trailSlot, MAX_TRAILS);
      ringGeo.instanceCount = Math.min(ringSlot, MAX_RINGS);
      trailsMesh.visible = clock < lastTrail;
      ringsMesh.visible = clock < lastRing;
      starsMesh.material.uniforms.uTime.value = clock;
      linesMesh.material.uniforms.uTime.value = clock;
      trailsMesh.material.uniforms.uClock.value = clock;
      trailsMesh.material.uniforms.uTrailLight.value = starlight;
      ringsMesh.material.uniforms.uClock.value = clock;

      light.x = bearer.x;
      light.y = bearer.y + 14;
      light.z = bearer.z;
      light.r = radius * 1.4;
      light.power = 0.42 * envK * (1.0 + 0.4 * nebulaPulse);
      updateAir(starlight, wingLight);
    },
  };

  return api;
}
