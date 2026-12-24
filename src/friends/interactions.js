import { createClashes } from './clash.js';
import { createFusion } from './fusion.js';
import { createFirewind } from './firewind.js';

// Every controller owns one set of callbacks, even if all three friends
// can interact with it. Slot indices stay stable through joins and leaves.
export function createInteractions(options) {
  const { seats, mine, active, ready = () => true } = options;
  const kits = Array.from(seats, seat => seat?.kit ?? null);
  const shared = { ...options, kits, active: i => !!kits[i] && ready() && (i === mine || active(i)) };
  const clashes = createClashes(shared);
  const fusion = createFusion(shared);
  const firewind = createFirewind(shared);
  const systems = [fusion, clashes, firewind];

  return {
    clashes, fusion, firewind,
    attach(i) {
      kits[i] = seats[i]?.kit ?? null;
      for (const system of systems) system.attach(i);
    },
    tick(dt) { for (const system of systems) system.tick(dt); },
    receive(m) {
      if (m.op === 'clash') return clashes.receive(m);
      if (m.op === 'fusion') return fusion.receive(m);
      if (m.op === 'firewind') return firewind.receive(m);
    },
    reset() { for (const system of systems) system.reset(); },
    dispose() { for (const system of systems) system.dispose(); },
  };
}
