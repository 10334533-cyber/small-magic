// One AVBD world for architecture, vegetation, terrain and spells. Only
// physical owners get a body. A house's decoration follows those bodies
// through the existing instanced Bellwater draws.
import { createNativeBanks } from './native-banks.js';
import { createNativeGround } from './native-ruin-ground.js';
import { createPhysicsPlan } from './physics-plan.js';
import { appendRuinPools } from './native-ruin-pools.js';
import { createNativeBinding } from './native-ruin-pose.js';
import { createExtraIndex } from './native-ruin-query.js';

export function prepareNativePlan(ctx) {
  const plan = appendRuinPools(createPhysicsPlan(ctx), ctx);
  const { builder, pieceById, idByPiece } = plan;
  if (!pieceById.size || pieceById.size !== ctx.destruction.parts.size) {
    throw new Error(
      'Incomplete Bellwater physics plan (' + pieceById.size + ' of ' + ctx.destruction.parts.size + ' owners)',
    );
  }
  let count = 0,
    landCount = 0;
  for (const p of builder.pieces) {
    if (p.role === 'ground' && p.mat === 'ground') landCount++;
    if (!p.fixed || p.role === 'tree' || p.role.endsWith('-root')) count++;
    if (idByPiece[p.id] != null && pieceById.get(idByPiece[p.id]) !== p.id) {
      throw new Error('Invalid Bellwater body reference at ' + p.id);
    }
  }
  // Time stores the render indices as Uint16. Fixed terrain and welds
  // don't need entries in its history.
  if (count > 65536) throw new RangeError('Time supports 65536 tracked bodies, got ' + count);
  plan.bind = (data) => {
    plan.banks = createNativeBanks(ctx, plan);
    return createNativeBinding(ctx, plan, data);
  };
  plan.tracked = count;
  plan.createGround = createNativeGround;
  plan.indexImpactWake = indexImpactWake;
  plan.createExtraIndex = createExtraIndex;
  plan.tileCapacity = Math.max(4096, landCount + 512);
  return plan;
}

// A flying block can wake the whole structure it approaches. Its radius
// is constant, so expand each sleeping footprint once at hold/reset. Keep
// insertion order and test the full 3D bounds at the original call site.
export function indexImpactWake(groups, radius) {
  const cells = new Map(),
    empty = [];
  const pad = radius + 1e-5; // Keep either side of a floating-point seam.
  for (const group of groups) {
    const x0 = Math.floor((group.lo[0] - pad) / 16);
    const x1 = Math.floor((group.hi[0] + pad) / 16);
    const y0 = Math.floor((group.lo[1] - pad) / 16);
    const y1 = Math.floor((group.hi[1] + pad) / 16);
    // A malformed or unusually stretched island should cost no more than
    // the existing linear scan. Returning null requests that fallback.
    if (!(x0 >= -32768 && x1 < 32768 && y0 >= -32768 && y1 < 32768 && (x1 - x0 + 1) * (y1 - y0 + 1) <= 256)) return null;
    for (let x = x0; x <= x1; x++)
      for (let y = y0; y <= y1; y++) {
        const key = x * 65536 + y,
          row = cells.get(key);
        if (row) row.push(group);
        else cells.set(key, [group]);
      }
  }
  return (x, y) => cells.get(Math.floor(x / 16) * 65536 + Math.floor(y / 16)) ?? empty;
}

// The native solver allocates two 64-byte contact and two 32-byte manifold
// buffers. A fixed ground body will never collide with another fixed body.
// Budget collapse contacts against moving pieces, including every trunk.
export function capacityFor(plan, max, limit) {
  const reserve = Math.min(max, plan.tracked + 2048);
  const contacts = Math.max(4 * max, 40 * reserve);
  const pairs = Math.max(4 * max, 12 * reserve);
  const manifolds = Math.max(max, 8 * reserve);
  const bytes = contacts * 128 + pairs * 8 + manifolds * 64;
  if (Math.max(contacts * 64, pairs * 8, manifolds * 32, max * 160) > limit) {
    throw new RangeError(
      'Native ruin needs a larger storage buffer for ' + max + ' bodies (' + limit + ' bytes available per binding)',
    );
  }
  return {
    contacts,
    pairs,
    manifolds,
    bytes,
    max,
    tileCapacity: plan.tileCapacity,
    tracked: plan.tracked,
    welds: plan.builder.welds.length,
  };
}

// WebGPU setup is asynchronous. A failed allocation may otherwise leave
// the physics waiting for unreadable joint buffers until the load times out.
export async function startNative(plan, ctx, device, max, setup) {
  const budget = capacityFor(plan, max, Math.min(device.limits.maxBufferSize, device.limits.maxStorageBufferBindingSize));
  ctx.nativeBudget = budget;
  let lost, errors;
  device.lost.then((reason) => {
    lost = new Error('WebGPU device lost: ' + (reason?.message || reason?.reason || 'unknown reason'));
    if (reason?.reason !== 'destroyed') {
      ctx.nativeError = lost.message;
      console.error('[Bellwater] Native destruction stopped', lost);
    }
  });
  device.pushErrorScope('out-of-memory');
  device.pushErrorScope('validation');
  try {
    await setup(budget, () => {
      if (lost) throw lost;
    });
    await device.queue.onSubmittedWorkDone();
  } finally {
    errors = await Promise.all([device.popErrorScope(), device.popErrorScope()]);
  }
  if (lost) throw lost;
  for (const e of errors) if (e) throw new Error('WebGPU ' + e.constructor.name + ' for ' + max + ' bodies: ' + e.message);
}
