// Per-instance light and occlusion. The same attributes exist on fragments
// so all opaque architecture can share a single shader program.
import { InstancedBufferAttribute } from 'three';
import { roomFrames, frameRoom } from './interior-light.js';
import { architectureAO } from './architecture-materials.js';

export function surfaceLight(geometry, n) {
  const low = new InstancedBufferAttribute(new Uint8Array(4 * n).fill(255), 4, true);
  const high = new InstancedBufferAttribute(new Uint8Array(4 * n).fill(255), 4, true);
  const glow = new InstancedBufferAttribute(new Float32Array(4 * n), 4);
  geometry.setAttribute('aAOLow', low);
  geometry.setAttribute('aAOHigh', high);
  geometry.setAttribute('aLantern', glow);
  return { low, high, glow, frames: roomFrames(geometry, n) };
}

const a = [1, 1, 1, 1],
  b = [1, 1, 1, 1];
export function paintAO(desc, model, attrs, i) {
  a.fill(1);
  b.fill(1);
  if (architectureAO(desc, model, a, b) === false) return;
  frameRoom(desc, attrs.frames, i);
  attrs.low.setXYZW(i, a[0], a[1], a[2], a[3]);
  attrs.high.setXYZW(i, b[0], b[1], b[2], b[3]);
}

// A lookup made once while constructing the map. We keep a second candidate
// for adjacent stalls, where removing one lantern should reveal the next.
// Each lamp owns just its affected vertices; no scene scan when one goes out.
const reach = 7;
// The architecture shader's lamp fade ends at r²=6.35. Include the rug pile.
const floorReach = Math.sqrt(6.35) + 0.03;
const cell = (x) => Math.floor(x / reach);
const key = (x, z) => x + 4096 * z;

function choose(binding) {
  const {
    first,
    second,
    attr,
    slot: { i },
  } = binding;
  const lamp = !first.owner.broken ? first : second && !second.owner.broken ? second : null;
  if (lamp) attr.setXYZW(i, lamp.x, lamp.y, lamp.z, 1);
  else attr.setXYZW(i, 0, 0, 0, 0);
}

export function createLanterns() {
  const grid = new Map();
  function add(desc, id) {
    if (!(desc.light ?? (desc.visualMat ?? desc.mat) === 'glow')) return;
    const { x, y, z } = desc,
      k = key(cell(x), cell(z));
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push({ id, x, y, z, owner: null, pendant: desc.pendant ? desc.room : null });
  }
  function link(resolve, world) {
    for (const lamps of grid.values())
      for (const lamp of lamps) {
        const { x, y, z } = lamp;
        lamp.owner = resolve(lamp.id);
        world.registerLamp?.({ x, y, z, parent: lamp.owner });
      }
  }
  function apply({ x, y, z, room, h, role, owner, mat }, attr, slot) {
    // Rank a kit house's flagstones and rugs from the top of their shared
    // foundation tile. The pendant can be nearest to the centre but too
    // high to light any of it, cutting off a candle at the next tile.
    const ground = room?.stairSide && owner?.role === 'floor' && owner.y < room.y &&
      (role === 'floor' || mat === 'kilim' || mat === 'windrose' || mat === 'blossom' || mat === 'fringe');
    if (ground) {
      x = owner.x;
      y = room.y;
      z = owner.z;
    }
    // Rank every section of a ceiling by the same hanging light. A desk
    // candle may be closer to a panel's centre but is out of range near
    // the seam. Its normal distance ranking still applies to furnishings.
    const overhead = room && h <= 0.31 && y > room.y + 2.92 &&
      (role === 'roof' || role === 'floor' || (role === 'trim' && (y < room.y + room.upper || y > room.y + room.eave - 0.64)));
    const a = cell(x),
      b = cell(z);
    let first = null,
      second = null,
      d1 = reach * reach,
      d2 = d1;
    for (let u = a - 1; u <= a + 1; u++)
      for (let v = b - 1; v <= b + 1; v++) {
        const lamps = grid.get(key(u, v));
        if (!lamps) continue;
        for (const lamp of lamps) {
          const dy = y - lamp.y;
          if (ground && Math.abs(dy) > floorReach) continue;
          const pendant = overhead && lamp.pendant === room && dy > 0.19 && dy < 0.96;
          const d = pendant ? -1 : (x - lamp.x) ** 2 + dy * dy + (z - lamp.z) ** 2;
          if (d < d1) {
            if (first?.owner !== lamp.owner) {
              second = first;
              d2 = d1;
            }
            first = lamp;
            d1 = d;
          } else if (d < d2 && first?.owner !== lamp.owner) {
            second = lamp;
            d2 = d;
          }
        }
      }
    if (!first) return;
    const binding = { first, second, attr, slot };
    (first.owner.lit ??= []).push(binding);
    if (second) (second.owner.lit ??= []).push(binding);
    choose(binding);
  }
  function refresh(p, dirty) {
    if (!p.lit) return;
    for (const binding of p.lit) {
      choose(binding);
      dirty.add(binding.attr);
    }
  }
  return {
    add,
    link,
    apply,
    refresh,
    clear() {
      grid.clear();
    },
  };
}
