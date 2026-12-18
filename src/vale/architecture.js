// Bellwater buildings stand in a right-handed local frame. The street entrance
// looks down +Z. Positions describe centres of boxes unless a floor is named.
import { Euler, Quaternion } from 'three';
import { addFront, addGables, addInterior, palette } from './architecture-details.js';
import { tradeFor } from './architecture-shops.js';
import { trailIvy } from './architecture-ivy.js';
import { insideFront, insideSide } from './architecture-joinery.js';
import { upperGlass } from './room-glass.js';
import { dressRooms } from './rooms.js';
import { finishStreet } from './architecture-street.js';

const UPPER = 3.6,
  LOFT = 3.36,
  JOIST = 0.26,
  WALL = 0.26;

// A local coordinate system can build either a whole shop or a group of arches,
// lamps, etc. The supplied names survive batching, destruction and replication.
export function createArchitecture(ctx) {
  const box = (options) => ctx.destruction.add(options);
  function group({ id, x = 0, y = 0, z = 0, yaw = 0 }) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    let index = 0;
    function point(px = 0, py = 0, pz = 0) {
      return { x: x + c * px + s * pz, y: y + py, z: z - s * px + c * pz };
    }
    function place(spec) {
      const { name, yaw: localYaw = 0, quaternion, ...props } = spec;
      const part = {
        ...props,
        ...point(spec.x, spec.y, spec.z),
        id: spec.id ?? id + '/' + (name ?? index++),
        group: spec.group ?? id,
        yaw: yaw + localYaw,
      };
      if (quaternion) part.quaternion = new Quaternion().setFromEuler(new Euler(0, yaw, 0)).multiply(quaternion);
      return box(part);
    }
    return { id, x, y, z, yaw, point, box: place };
  }

  function house(options) {
    const {
      id,
      x,
      z,
      yaw = 0,
      w = 8,
      d = 10,
      y = ctx.world.ground(x, z) + 0.16,
      style = 'merchant',
      variant = 0,
      gallery = false,
      rearGallery = false,
    } = options;
    if (!(w >= 7 && d >= 8)) throw Error('House needs a 7 × 8 m footprint: ' + id);
    if (options.flatten !== false) ctx.world.flatten?.({ x, z, w, d, y: y - 0.16, yaw, blend: 1.45 });
    const { box: place, point } = group({ id, x, y, z, yaw });
    const tall = !['cabin', 'farm'].includes(style),
      eave = tall ? UPPER + LOFT : UPPER;
    const halfW = w / 2,
      halfD = d / 2,
      stairSide = variant % 2 ? -1 : 1;
    const trade = tradeFor(id, style, variant);
    const paint = palette(style, variant);
    const doors = [],
      loot = [],
      stairs = [];
    const extent = { id, style, variant, trade, x, z, y, yaw, w, d, eave, doors, loot, stairs };
    // Shared by all the pieces during batching. It is discarded once the
    // eight ambient corner values have been packed for each instance.
    const room = { x, y, z, c: Math.cos(yaw), s: Math.sin(yaw), yaw, halfW, halfD, eave, upper: UPPER, tall, stairSide };
    // Match the tiled footing in destruction-model. A broken tile takes the
    // rug or shop stock on that tile with it, even if a wall also touches it.
    const run = 5.28,
      stairWidth = 1.55,
      stairX = stairSide * (halfW - WALL - stairWidth / 2);
    const rim = stairWidth + WALL + 0.04;
    const nx = Math.ceil((w + 0.09) / 3),
      nz = Math.ceil((d + 0.09) / 3);
    const tw = (w + 0.09) / nx,
      td = (d + 0.09) / nz;
    const floorTile = (px, pz) => {
      const i = Math.floor(px / tw + nx / 2),
        j = Math.floor(pz / td + nz / 2);
      const middle = i === Math.floor(nx / 2) && j === Math.floor(nz / 2);
      return id + '/foundation' + (middle ? '' : '/tile-' + i + '-' + j);
    };
    const deckName = (px, pz) => {
      const row = stairSide * px < -1.5 ? 'side-deck' : 'upper';
      return row + (Math.abs(pz) < d / 4 ? '-inner' : '') + '-' + (pz < 0 ? -1 : 1);
    };
    const bearing = (px, pz) => {
      if (stairSide * px <= halfW - rim) return id + '/' + deckName(px, pz);
      if (Math.abs(pz) <= run / 2) return id + '/stair-rim';
      return id + (pz < 0 ? '/top-landing' : '/bottom-landing');
    };
    let decoration = 0;
    function add(name, role, x, y, z, w, h, d, color, mat = 'wood', other = {}) {
      if (role === 'prop' && Math.abs(x) < halfW && Math.abs(z) < halfD) {
        other = { parent: y >= UPPER ? bearing(x, z) : floorTile(x, z), ...other };
      } else if (tall && (role === 'wall' || role === 'pillar') && y > UPPER) {
        // A damaged façade must not hang from the roof once its floor is gone.
        other = { parent: bearing(x, z), ...other };
      }
      // Upper port walls are the same load-bearing partitions under a
      // different finish. Only the renderer ever sees the cladding.
      const skin = mat === 'plank' && (role === 'floor' || role === 'roof') ? 'decking'
        : other.foundation && mat === 'stone' ? 'flagstone'
        : paint.cladding && y > UPPER && mat === paint.upperMat && color === paint.upper ? paint.cladding : undefined;
      return place({ name, role, x, y, z, w, h, d, color, mat, visualMat: skin, room, ...other });
    }
    // A broken support takes its frame, cloth and trim with it. Decorative work
    // never becomes an invisible collider or an independent physics body.
    function trim(parent, x, y, z, w, h, d, color, mat = 'wood', other = {}) {
      if (ctx.headless) return;
      return add('detail-' + decoration++, 'trim', x, y, z, w, h, d, color, mat, { solid: false, parent, ...other });
    }
    const kit = {
      id,
      add,
      trim,
      paint,
      trade,
      w,
      d,
      tall,
      eave,
      upper: UPPER,
      wall: WALL,
      halfW,
      halfD,
      stairSide,
      style,
      variant,
    };
    const fronts = [];
    const rafters = [];
    const sideX = halfW - WALL / 2,
      endZ = halfD - WALL / 2;
    const base = add('foundation', 'floor', 0, -0.35, 0, w + 0.09, 0.7, d + 0.09, paint.stone, 'stone', { foundation: true });

    // Right- or left-handed stair up one long wall. The stairwell itself is
    // empty through the entire floor thickness, even on the shorter footprint.
    if (tall) {
      const deck = (name, px, pz, width, depth) =>
        add(name, 'floor', px, UPPER - JOIST / 2, pz, width, JOIST, depth, paint.floor, 'plank');
      for (const side of [-1, 1]) {
        // The covered crossing uses the front deck's stable /upper-1 ID.
        // Individual bays leave an irregular breach, not a missing half-house.
        // The centre bay spans both edges of the door on either handed plan.
        for (const inner of [true, false]) {
          const pz = (side * d * (inner ? 1 : 3)) / 8;
          const central = halfW - rim + 1.5,
            outer = halfW - 1.5;
          for (const [px, width, setback] of [
            [stairSide * (central / 2 - 1.5), central, 0],
            [-stairSide * (1.5 + outer / 2), outer, WALL / 2],
          ]) {
            const tile = deck(deckName(px, pz), px, pz, width, d / 4);
            const edge = pz - side * (d / 8 - 0.091);
            // On the bay across from the stairs, stop halfway into the
            // wall. Keep the joint with the centre bay exactly in place.
            const span = width - setback;
            const seat = px + stairSide * setback / 2;
            trim(tile, seat, UPPER - JOIST - 0.071, edge, span, 0.152, 0.178, paint.beam);
            trim(tile, seat, UPPER - 0.16, pz + side * (d / 8 - 0.018), span, 0.15, 0.052, paint.beam);
            if (inner && stairSide * px >= -1.5) rafters.push(tile);
          }
        }
        deck(
          side === -1 ? 'top-landing' : 'bottom-landing',
          stairSide * (halfW - rim / 2),
          (side * (d + run)) / 4,
          rim,
          (d - run) / 2
        );
      }
      add('stair-rim', 'wall', stairSide * sideX, UPPER - JOIST / 2, 0, WALL, JOIST, run, paint.beam, 'wood');
      // Two rises fit under the step-up tolerance even when running.
      const n = 16,
        rise = UPPER / n,
        tread = run / n;
      const incline = Math.atan2(UPPER, run);
      const railX = stairX - stairSide * (stairWidth / 2 - 0.045);
      stairs.push(point(stairX, 0, run / 2 + 0.6));
      for (let i = 0; i < n; i++) {
        const level = rise * (i + 1),
          line = run / 2 - tread * (i + 0.5);
        const treadID = add('step-' + i, 'stair', stairX, level - rise / 2, line, stairWidth, rise, tread, paint.floor, 'plank');
        if (i % 4 === 0 || i === n - 1) {
          const end = i === 0 || i === n - 1;
          const width = end ? 0.132 : 0.085;
          trim(treadID, railX, level + 0.37, line, width, end ? 0.976 : 0.79, width, paint.beam);
          const ferrule = style === 'port' ? '#846541' : '#c28c49';
          if (end) {
            trim(treadID, railX, level + 0.854, line, 0.176, 0.082, 0.178, paint.floor);
            trim(treadID, railX, level + 0.907, line, 0.112, 0.063, 0.113, ferrule, 'metal', { detail: 2 });
            trim(treadID, railX, level + 0.057, line, 0.179, 0.243, 0.176, paint.beam, 'wood', { detail: 2 });
          }
          trim(treadID, railX, level + 0.61, line, width + .026, 0.061, width + .026, ferrule, 'metal', { detail: 2 });
          const span = Math.min(4, n - i - 1);
          if (span) {
            const y = level + (rise * span) / 2,
              z = line - (tread * span) / 2,
              length = Math.hypot(rise, tread) * span;
            trim(treadID, railX, y + 0.78, z, 0.115, 0.102, length + 0.08, paint.floor, 'wood', { pitch: incline });
            trim(treadID, railX, y + 0.716, z, 0.104, 0.044, length + 0.05, paint.beam, 'wood', { pitch: incline, detail: 2 });
            trim(treadID, railX, y - 0.27, z, 0.105, 0.22, length + 0.06, paint.beam, 'wood', { pitch: incline });
          }
        }
        if (i % 3 === 0 || i === n - 1) stairs.push(point(stairX, level, line));
      }
      stairs.push(point(stairX, UPPER, -run / 2 - 0.6));
      loot.push(point(-1.1 * stairSide, UPPER, 0.65));
    }

    // Ground and upper storeys have a clear line of sight through the centre.
    // The sills stop feet; the opening above them passes spells and a jumping player.
    for (let floor = 0; floor <= (tall ? 1 : 0); floor++) {
      const bottom = floor * UPPER,
        top = floor ? eave : UPPER,
        height = top - bottom - JOIST;
      const facade = floor ? paint.upper : paint.lower;
      const material = floor ? paint.upperMat : paint.lowerMat;
      for (const face of [1, -1]) {
        const prefix = (floor ? 'loft' : 'ground') + (face > 0 ? '-front' : '-back');
        const fz = face * endZ,
          open = !floor || (face > 0 ? gallery : rearGallery);
        const wide = !floor && face === 1 && w >= 7.8 && (trade === 'bread' || trade === 'ale');
        const halfDoor = open ? (wide ? 1.37 : 1.2) : 0.84;
        const sill = floor ? 0.71 : 0.92,
          head = 2.44;
        const headers = [],
          jambs = {};
        const headerSection = (name, px, width) => {
          const tag = add(name, 'wall', px, bottom + (height + 2.62) / 2, fz, width, height - 2.62, WALL, facade, material);
          headers.push({ id: tag, x: px, width });
          return tag;
        };
        const header = headerSection(prefix + '-header', 0, 2 * halfDoor);
        const a = { ...kit, bottom, top, floor, face, prefix, open, header, headers, jambs, halfDoor, sill, head, windows: [] };
        if (open) {
          const P = { ...point(0, bottom, face * halfD), dx: face * Math.sin(yaw), dz: face * Math.cos(yaw) };
          if (floor) extent[face === 1 ? 'gallery' : 'rearGallery'] = P;
          else doors.push(P);
        } else {
          const sillID = add(prefix + '-escape', 'wall', 0, bottom + sill / 2, fz, 2 * halfDoor, sill, WALL, facade, material);
          a.windows.push({ x: 0, width: halfDoor * 2, id: sillID, centre: true });
        }
        for (const k of [-1, 1]) {
          const end = prefix + (k < 0 ? '-w' : '-e');
          const xw = (halfDoor + halfW) / 2;
          const width = Math.min(1.54, halfW - halfDoor - 0.9);
          const flankW = (halfW - halfDoor - width) / 2;
          const sideHeader = headerSection(end + '-header', k * xw, halfW - halfDoor);
          jambs[k] = add(
            end + '-inner',
            'wall',
            k * (halfDoor + flankW / 2),
            bottom + 1.31,
            fz,
            flankW,
            2.62,
            WALL,
            facade,
            material
          );
          const pier = add(
            end + '-outer',
            'pillar',
            k * (halfW - flankW / 2),
            bottom + 1.31,
            fz,
            flankW,
            2.62,
            WALL,
            facade,
            material
          );
          const bay = style === 'merchant' && floor && face === 1 && k === stairSide && variant % 3 !== 2;
          const extension = bay ? 0.62 : 0;
          const sillID = add(
            end + '-sill',
            'wall',
            k * xw,
            bottom + sill / 2,
            fz + extension / 2,
            width,
            sill,
            WALL + extension,
            bay ? paint.floor : facade,
            bay ? 'panel' : material
          );
          const lintel = add(
            end + '-lintel',
            'wall',
            k * xw,
            bottom + (head + 2.62) / 2,
            fz,
            width,
            2.62 - head,
            WALL,
            facade,
            material
          );
          // One sealed pane and one open firing lane on each face. A direct
          // hit removes real glass from both the raycast and the silhouette.
          const glazed = k === face * stairSide;
          let pane;
          if (glazed) {
            const paneTop = bay ? 2.3 : head;
            pane = add(
              end + '-pane',
              'glass',
              k * xw,
              bottom + (sill + paneTop) / 2,
              bay ? halfD + 0.57 : fz,
              width,
              paneTop - sill,
              0.085,
              paint.pane,
              'leaded',
              {
                strength: 0.34, parent: sillID,
                visualMat: floor && !bay ? upperGlass(style, trade, variant, face > 0) : undefined,
              }
            );
            if (bay)
              for (const side of [-1, 1])
                trim(
                  pane,
                  k * xw + side * (width / 2 - 0.05),
                  bottom + (sill + paneTop) / 2,
                  halfD + 0.24,
                  0.079,
                  paneTop - sill,
                  0.61,
                  paint.pane,
                  'leaded'
                );
          }
          a.windows.push({ x: k * xw, width, id: sillID, pier, bay, glazed, pane, sideHeader, lintel });
        }
        addFront(a);
        if (!ctx.headless) insideFront(a);
        if (face === 1) fronts.push(a);
      }

      // An extra pair of open windows looks across the lane. The stair wall
      // stays whole so a side entrance can't lead straight into a stair tread.
      for (const side of [-1, 1]) {
        const sx = side * sideX,
          l = d - 2 * WALL,
          bay = 1.86,
          outer = (l - bay) / 2;
        const end = 'side-' + floor + '-' + side;
        for (const edge of [-1, 1]) {
          const panel = add(
            end + '-' + edge,
            'wall',
            sx,
            bottom + height / 2,
            (edge * (l + bay)) / 4,
            WALL,
            height,
            outer,
            facade,
            material
          );
          const u = side * (halfW + 0.015),
            pz = (edge * (l + bay)) / 4;
          trim(panel, side * (halfW - WALL), bottom + 0.057, pz, 0.151, 0.19, outer, paint.beam);
          trim(panel, u, bottom + 1.7, pz, 0.08, 1.32, 1.06, paint.beam);
          trim(panel, u + side * 0.05, bottom + 1.7, pz, 0.035, 1.13, 0.88, edge === 1 ? paint.pane : '#5681a0', 'leaded');
          trim(panel, u, bottom + 1.01, pz, 0.36, 0.115, 1.38, paint.trim, 'stone');
          trim(panel, u, bottom + 2.412, pz, 0.225, 0.136, 1.29, paint.trim, 'stone', { detail: 2 });
          const direction = (side * Math.PI) / 2;
          if (style === 'merchant') {
            if (!floor) trim(panel, sx, bottom + 0.195, pz, 0.37, 0.417, outer, paint.stone, 'stone');
            const foliage = floor && side * edge === stairSide;
            if (foliage) {
              trim(panel, side * (halfW + 0.131), bottom + 0.846, pz, 0.34, 0.236, 1.16, paint.floor, 'plank');
              trailIvy(trim, panel, side * (halfW + 0.268), bottom + 1.13, pz, 1.13, 0.94, direction);
            }
            // Alternating closed shutters on the alley-facing windows.
            if (!foliage && (edge < 0 || floor)) {
              for (const k of [-1, 1])
                trim(panel, side * (halfW + 0.079), bottom + 1.683, pz + k * 0.771, 0.073, 1.231, 0.384, paint.awning, 'panel');
            }
          } else if (style === 'academy') {
            trim(
              panel,
              side * (halfW + 0.075),
              bottom + 1.681,
              pz + edge * (outer / 2 - 0.241),
              0.305,
              3.41,
              0.377,
              paint.trim,
              'stone'
            );
            for (const k of [-1, 1])
              trim(panel, u, bottom + 2.674, pz + k * 0.277, 0.264, 0.126, 0.884, paint.trim, 'stone', { pitch: k * 0.782 });
          } else if (style === 'port' && floor) {
            trim(panel, u, bottom + 1.49, pz - edge * 1.075, 0.186, 3.28, 0.163, paint.beam, 'wood', { pitch: -edge * 0.265 });
          }
          if (!tall || floor || side !== stairSide) {
            // Interior wainscoting along the long walls.
            const inside = side * (halfW - WALL - 0.035);
            trim(panel, inside, bottom + 0.34, pz, 0.075, 0.68, outer, paint.floor, 'panel');
            trim(panel, inside, bottom + 0.72, pz, 0.14, 0.077, outer, paint.beam, 'wood', { detail: 2 });
          }
          if (style === 'port' && floor) trim(panel, u, bottom + height / 2, pz + edge * 1.16, 0.15, height, 0.17, paint.beam);
        }
        const shut = tall && stairSide === side;
        const sill = shut ? height : 0.88;
        const baseID = add(end + '-sill', 'wall', sx, bottom + sill / 2, 0, WALL, sill, bay, facade, material);
        trim(baseID, side * (halfW - WALL), bottom + 0.057, 0, 0.151, 0.19, bay, paint.beam);
        if (style === 'merchant' && !floor) trim(baseID, sx, bottom + 0.195, 0, 0.37, 0.417, bay, paint.stone, 'stone');
        if (shut) {
          trim(baseID, sx, bottom + height - 0.126, 0, 0.387, 0.181, bay, paint.trim, 'stone');
          if (floor && style === 'merchant')
            trailIvy(
              trim,
              baseID,
              side * (halfW + 0.107),
              bottom + height - 0.139,
              0.25 * stairSide,
              1.35,
              1.72,
              (side * Math.PI) / 2,
              '#54713f'
            );
        }
        if (!shut) {
          add(end + '-lintel', 'wall', sx, bottom + (height + 2.42) / 2, 0, WALL, height - 2.42, bay, facade, material);
          trim(baseID, sx, bottom + sill, 0, 0.43, 0.11, bay + 0.2, paint.trim, 'stone');
          if (!ctx.headless) insideSide(kit, side, floor, bottom, bay);
        }
      }
    }

    // Lids stop spells and carry the shallow attic. Roof panels are separate
    // so losing a section changes the skyline without erasing the whole house.
    const ceiling = [],
      attic = new Map();
    for (const k of [-1, 1])
      for (const end of [-1, 1]) {
        const suffix = (end > 0 ? 'front' : 'back') + (k < 0 ? '-w' : '-e');
        const supports = [
          id + '/' + (tall ? 'loft-' : 'ground-') + suffix + '-header',
          id + '/side-' + (tall ? 1 : 0) + '-' + k + '-' + end,
        ];
        const beam = add(
          (end > 0 ? 'ceiling-' : 'ceiling-back-') + k,
          'roof',
          (k * w) / 4,
          eave - JOIST / 2,
          (end * d) / 4,
          w / 2,
          JOIST,
          d / 2,
          paint.floor,
          'plank',
          { supports }
        );
        attic.set(k + 2 * end, beam);
        if (end > 0) ceiling.push(beam);
        // Seat the joist ends inside the wall so they never flash through
        // the external plaster. The two halves still meet at the centre.
        const span = w / 2 - WALL / 2;
        trim(beam, (k * span) / 2, eave - JOIST - 0.08, (end * d) / 4, span, 0.18, 0.19, paint.beam);
      }
    const roof = addGables({ ...kit, atticAt: (k, end) => attic.get(k + 2 * end) });
    addInterior({
      ...kit,
      base,
      rafters,
      ceiling,
      rug: { z: nz % 2 ? 0 : td / 2, depth: Math.min(2.33, td - 0.16), width: Math.min(2.12, tw - 0.14) },
    });
    if (!ctx.headless) finishStreet(kit, roof, fronts);
    // District-specific trim is added last, so it cannot renumber the
    // shared kit or alter any of its navigation and support attachments.
    if (!ctx.headless) {
      const house = { ...kit, point, yaw, x, y, z, quality: ctx.quality, roof, base, rafters, ceiling, floorTile, bearing };
      ctx.decorateHouse?.(house);
      dressRooms(house);
    }
    loot.push(point(-stairSide * 1.05, 0, -0.95));
    return extent;
  }
  return { box, group, house };
}
