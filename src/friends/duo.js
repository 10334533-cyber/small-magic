// Health and the two shield dials belong to the room host. The guest only
// submits controls. Timers use simulation time so a slow frame cannot skip a KO.
export const LIFE = 150, DIAL = 30, WARD = DIAL * 2;
const fresh = () => ({ hp: LIFE, ward: WARD, guard: false, down: 0, safe: 0, charge: 0, bound: 0 });
export function createDuo(notify) {
  const seats = [fresh(), fresh()];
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
  function protect(i, requested) {
    const s = seats[i];
    const next = Boolean(on && requested && s.hp && s.ward && !s.bound);
    if (s.guard === next) return;
    s.guard = next;
    publish();
  }
  function strike(i, amount, frontal, push, bind = false) {
    const s = seats[i];
    if (!on || !s.hp || s.safe || !Number.isFinite(amount) || amount <= 0) return false;
    amount = Math.round(amount);
    const absorbed = s.guard && frontal ? Math.min(s.ward, amount) : 0;
    if (absorbed) {
      s.ward -= absorbed;
      s.charge = 3;
      if (!s.ward) s.guard = false;
    }
    const loss = Math.min(s.hp, amount - absorbed);
    s.hp -= loss;
    if (!s.hp) {
      s.down = 2.4;
      s.guard = false;
      s.bound = 0;
    } else if (bind && !absorbed && !s.bound) {
      s.bound = 5;
      s.guard = false;
    }
    publish({ i, loss, absorbed, push: loss && !s.bound ? push : null, bind: bind && !absorbed && !!s.hp });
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
      s.bound = Math.max(0, s.bound - dt);
      s.charge = Math.max(0, s.charge - dt);
      if (!s.charge && !s.guard && s.ward < WARD) {
        s.ward = WARD;
        dirty = true;
      }
    }
    if (dirty || since >= .2) publish();
  }
  return { seats, set, tick, protect, strike, get on() { return on; } };
}
