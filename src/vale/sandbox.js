// The sandbox has one practising wizard. Bring him along on a map visit,
// using the live terrain, surviving decks and wall openings at the destination.
import { createPlacement } from './gameplay.js';

export function setupSandbox(ctx, { drill, other, onTravel }) {
  const { world, walker, q } = ctx;
  const { legal, surface, sight } = createPlacement(world);
  function placeTarget() {
    if (!other) return;
    const feet = walker.feet;
    let target;
    for (const distance of [8, 6, 10, 4, 12, 16, 20]) {
      for (const turn of [-.19, .19, 0, -.42, .42, -.8, .8, -1.4, 1.4, 2, -2, Math.PI]) {
        const a = walker.yaw + turn;
        const p = surface(feet.x + distance * Math.sin(a), feet.z + distance * Math.cos(a));
        // Upstairs, use the deck on this level if it still exists.
        p.y = world.walk(p.x, p.z, Math.min(feet.y + .35, Math.max(feet.y, p.y)));
        if (!legal(p, false) || (world.ceiling(p.x, p.z, p.y) ?? Infinity) < p.y + 1.92) continue;
        if (distance < 12 && !sight(feet, p)) continue;
        target = p;
        break;
      }
      if (target) break;
    }
    // A completely demolished arrival can have no standing room nearby.
    // Keep him at his previous spot rather than put him inside a wall.
    if (!target) return;
    const yaw = Math.atan2(feet.x - target.x, feet.z - target.z);
    ctx.restoreTarget = () => {
      const restored = target.clone();
      restored.y = world.walk(target.x, target.z, target.y);
      other.place(target.x, target.z, yaw);
      other.body.position.y = restored.y;
      drill?.place(restored);
    };
    ctx.restoreTarget();
  }

  ctx.onTravel = () => {
    onTravel();
    ctx.resetCamera();
  };
  ctx.afterTravel = placeTarget;
  const view = q.get('view') ?? (ctx.startSite === 'bellbridge' ? 'merchant' : '');
  if (!ctx.travel(ctx.startSite, view)) ctx.travel('bellbridge');
}
