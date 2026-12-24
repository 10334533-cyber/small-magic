// Health and the seven Great Shield dials belong to the room host. The guest only
// submits controls. Timers use simulation time so a slow frame cannot skip a KO.
export const LIFE = 150, DIAL = 12, LAYERS = 7, WARD = DIAL * LAYERS;
export const RECHARGE = 3, REFILL = .8, RECOVERY = .6, RETURN_MAX = 30;
const fresh = () => ({ hp: LIFE, ward: WARD, guard: false, down: 0, safe: 0, charge: 0, bound: 0, stored: 0, recovery: 0, chill: 0 });

// The energy a hit removes from the dials can differ from its damage to a wizard.
// A remnant of the last dial is enough to stop a binding, but Purple destroys
// every layer in its path without losing any of its punch.
function block(ward, amount, bind, key) {
  if (key === 'purple') return { spent: ward, absorbed: 0 };
  if (bind) return { spent: Math.min(ward, DIAL), absorbed: amount };
  const cost = key === 'vermilion' || key === 'frost' ? Math.ceil(amount * .5) : amount;
  const spent = Math.min(ward, cost);
  return { spent, absorbed: Math.floor(amount * spent / cost) };
}

export const SEATS = 4;

// Keep the wire slots stable through a departure in the middle of the list.
// A replacement starts fresh without resetting the players still in the room.
export function createDuo(notify) {
  const seats = Array.from({ length: SEATS }, fresh);
  let on = false, since = 0;

  function publish(event) {
    since = 0;
    notify({ on, seats: seats.map(s => ({ ...s })), event });
  }
  function set(active) {
    on = active;
    for (const s of seats) Object.assign(s, fresh());
    publish({ reset: true });
  }
  function clear(i) {
    Object.assign(seats[i], fresh());
  }
  function protect(i, requested, released = false) {
    const s = seats[i];
    const next = Boolean(on && requested && s.hp && s.ward && !s.bound && !s.recovery);
    if (s.guard === next) return;
    s.guard = next;
    // Only an intentional release throws the remaining dials. Pausing, a
    // knockout or a broken shield must never auto-aim a free counter.
    const back = !next && released ? Math.ceil(s.stored / 2) : 0;
    s.stored = 0;
    if (back) s.recovery = RECOVERY;
    publish(back ? { i, back } : undefined);
  }
  function strike(i, amount, frontal, push, bind = false, key, by) {
    const s = seats[i];
    if (!on || !s.hp || s.safe || !Number.isFinite(amount) || amount <= 0) return false;
    amount = Math.round(amount);
    if (!amount) return false;
    const { spent, absorbed } = s.guard && frontal ? block(s.ward, amount, bind, key) : { spent: 0, absorbed: 0 };
    if (spent) {
      s.ward -= spent;
      s.charge = RECHARGE;
      // A return can itself be stopped, but cannot fuel another return.
      if (key !== 'counter') s.stored = Math.min(RETURN_MAX * 2, s.stored + absorbed);
      if (!s.ward) s.guard = false;
    }
    const loss = Math.min(s.hp, amount - absorbed);
    s.hp -= loss;
    if (loss && key === 'frost') s.chill = .75;
    const caught = Boolean(bind && !absorbed && !s.bound && s.hp);
    if (!s.hp) {
      s.down = 2.4;
      s.guard = false;
      s.bound = 0;
    } else if (caught) {
      s.bound = 5;
      s.guard = false;
    }
    if (!s.guard) s.stored = 0;
    // Red and Wind push against even an intact shield.
    const force = !s.hp || s.bound ? 0 : loss ? 1 : key === 'red' ? .45 : key === 'wind' ? .3 : 0;
    publish({ i, by, loss, absorbed, push: force && push ? push.map(v => v * force) : null,
      bind: caught, counterHit: key === 'counter' });
    return true;
  }
  function mend(i, by) {
    const s = seats[i];
    if (!on || i === by || !s.hp || !seats[by]?.hp || (s.hp === LIFE && !s.chill)) return false;
    const healed = Math.min(LIFE - s.hp, 6);
    s.hp += healed;
    s.chill = 0;
    publish({ i, by, healed });
    return true;
  }
  function tick(dt) {
    if (!on) return;
    since += dt;
    let dirty = false;
    for (const [i, s] of seats.entries()) {
      if (s.down) {
        s.down = Math.max(0, s.down - dt);
        if (!s.down) {
          Object.assign(s, fresh(), { safe: 2 });
          publish({ i, spawn: true });
        }
        continue;
      }
      s.safe = Math.max(0, s.safe - dt);
      s.chill = Math.max(0, s.chill - dt);
      s.bound = Math.max(0, s.bound - dt);
      s.recovery = Math.max(0, s.recovery - dt);
      if (!s.guard && s.ward < WARD) {
        s.charge -= dt;
        // A long frame can span more than one dial. Preserve the remainder.
        while (s.charge <= 1e-9 && s.ward < WARD) {
          s.ward = Math.min(WARD, s.ward + DIAL);
          s.charge = s.ward === WARD ? 0 : s.charge + REFILL;
          dirty = true;
        }
      }
    }
    if (dirty || since >= .2) publish();
  }
  return { seats, set, tick, protect, strike, mend, clear, sync: () => publish(), get on() { return on; } };
}
