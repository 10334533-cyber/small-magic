// How much of the meadow a machine is given.
//
// The meadow is seven million triangles a frame before a spell is cast: half a million leaves, each drawn again for
// the shadows, three quarters of a million blades of grass, and a picture half as big again as the screen's own
// points. A strong graphics card does not notice. One built into a laptop's processor takes sixty milliseconds a
// frame over it. So there are three measures of it: `high` is all of it, as it has always been; `medium` and `low`
// have a smaller picture, fewer leaves (each a little bigger, so a crown is as full), shadows that are coarser and
// made less often, and less grass (each blade a little wider). `lowest` is low, and the boss fight with no buildings:
// what he and the spells do to them is the most a slow card is asked for there.
//
// Manual settings and URL overrides take precedence. A slow result from a
// different scene must never limit this one.
const SETS = {
  // Mobile Auto and desktop Performance in Sandbox and boss fights.
  // The frame budget scales the scene separately from the interface.
  performance: { ratio: 1.25, scale: 1, samples: 0, leaves: 0.18, leafSize: 1.6, leafShadow: 0, shadow: 512, shadowEvery: 4, grass: 0.16, grassWide: 1.65, buildings: 1 },
  // ratio: the most points of picture to a point of screen; scale: of that, how much is drawn (the rest is stretched);
  // samples: how many times each point of the picture is sampled, for smooth edges (the leaves' edges are made of it);
  // leaves: how many of the leaves; leafSize: how much bigger each is; leafShadow: whether they cast shadows;
  // shadow: the shadow map, points across; shadowEvery: it is made every so many frames;
  // grass: how many of the blades and flowers; grassWide: how much wider each blade;
  // buildings: whether the boss fight has its buildings.
  high: { ratio: 1.5, scale: 1, samples: 4, leaves: 1, leafSize: 1, leafShadow: 1, shadow: 4096, shadowEvery: 1, grass: 1, grassWide: 1, buildings: 1 },
  medium: { ratio: 1, scale: 1, samples: 4, leaves: 0.45, leafSize: 1.3, leafShadow: 1, shadow: 2048, shadowEvery: 2, grass: 0.5, grassWide: 1.35, buildings: 1 },
  low: { ratio: 1, scale: 0.75, samples: 2, leaves: 0.3, leafSize: 1.5, leafShadow: 1, shadow: 1024, shadowEvery: 3, grass: 0.3, grassWide: 1.6, buildings: 1 },
  lowest: { ratio: 1, scale: 0.75, samples: 2, leaves: 0.3, leafSize: 1.5, leafShadow: 1, shadow: 1024, shadowEvery: 3, grass: 0.3, grassWide: 1.6, buildings: 0 },
  // (and where the boss fight is slow even so: a smaller picture with no smoothing, and a third of lowest's leaves and grass. A slow card is held back by how many
  // points of picture it draws, so the size of the picture is most of what this saves. It is said as `lowest`.)
  'lowest-small': { ratio: 1, scale: 0.55, samples: 0, leaves: 0.1, leafSize: 1.5, leafShadow: 1, shadow: 1024, shadowEvery: 3, grass: 0.1, grassWide: 1.6, buildings: 0, says: 'lowest' },
};

/** The measures, from most to least. */
export const GRADES = ['high', 'medium', 'low', 'lowest', 'lowest-small'];
/** Those Settings offers (the least is only found, where a machine needs it, or asked for in the address). */
export const CHOICES = ['high', 'medium', 'low'];
// Performance uses different geometry and shaders from the live-switchable
// grades. Auto selects it at scene load, outside the live regrade ladder.
export const qualityChoices = (performance) => ['auto', ...(performance ? ['performance'] : []), ...CHOICES.slice().reverse()];
/** What a measure is made of. */
export const gradeNamed = (name) => ({ name, says: name, ...(SETS[name] ?? SETS.high) });

// On high-end desktop cards judge real play instead of blocking on a cold
// driver readback. Keep memory limits, mobile parts and unknown renderers on
// the measured path. This only changes the starting point, never manual tiers.
export function preferLiveFrames(card, memory) {
  if (memory <= 4 || /laptop|mobile|max-q/i.test(card)) return false;
  return /\bRTX (?:30[89]0|[45]0[789]0)|\bRX (?:6[89]00|7[89]00|90[7-9]0)/i.test(card);
}

export function qualityOf(q, wanted = 'auto', found = null) {
  const asked = SETS[q.get('q')] ? q.get('q') : null, name = asked ?? (SETS[wanted] ? wanted : SETS[found] ? found : 'high');
  const set = { ...gradeNamed(name), auto: !asked && !q.has('qv') && !SETS[wanted], fixed: Boolean(asked) || q.has('qv') };
  for (const pair of (q.get('qv') ?? '').split(',')) {
    const [k, v] = pair.split(':');
    if (k in SETS.high && v !== undefined && Number.isFinite(Number(v))) { set[k] = Number(v); set.name = `${name}*`; }
  }
  return set;
}
