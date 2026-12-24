// One owner per finger, assigned on contact. The look finger can cross the
// buttons and the casting thumb can aim anywhere, including off the button.
export function createTouch(canvas, { onCancel, dashState, guard, friends, ...settings } = {}) {
  const root = document.createElement('div');
  root.id = 'touch-play';
  root.hidden = true;
  root.innerHTML = `
    <div id="touch-stick" aria-hidden="true"><i></i></div>
    <div class="touch-actions">
      <button type="button" id="touch-dash" aria-label="Dash"></button>
      <button type="button" id="touch-jump" aria-label="Jump"></button>
      <button type="button" id="touch-drop" aria-label="Drop" hidden></button>
      <button type="button" id="touch-cast" aria-label="Cast spell. Drag to aim">
        <svg viewBox="0 0 100 100">
          <path d="M50 14Q53 38 74 41 53 44 50 67 47 44 26 41 47 38 50 14ZM67 18l2.4 6.6L76 27l-6.6 2.4L67 36l-2.4-6.6L58 27l6.6-2.4ZM31 48l1.9 5.1L38 55l-5.1 1.9L31 62l-1.9-5.1L24 55l5.1-1.9Z"/>
          <circle class="charge" cx="50" cy="50" r="48" fill="none" stroke="#ffe398" stroke-width="3" pathLength="100" stroke-dasharray="100" stroke-dashoffset="100" transform="rotate(-90 50 50)"/>
        </svg>
        <span>Cast</span>
      </button>
      <div class="touch-cancel" aria-hidden="true">
        <svg viewBox="0 0 40 40"><path d="M10 10 30 30 M10 30 30 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>
        <span>Cancel</span>
      </div>
    </div>`;
  // Erebus reads the same press as a parry first, then a shield if held.
  let guardButton, guardLabel, guardText, layers = -1, raised = false, parrying = false;
  let guardHeld = false, guardTap = false, guarding = false, guardCancelled = false;
  let greatButton, greatLabel, greatTap = false;
  if (guard || friends) {
    root.classList.toggle('with-guard', !!guard);
    guardButton = document.createElement('button');
    guardButton.type = 'button';
    guardButton.id = 'touch-guard';
    guardButton.hidden = !guard;
    guardButton.setAttribute('aria-label', friends
      ? 'Hold for Great Shield. Drag to aim. Release to counter'
      : 'Tap to parry. Hold to shield. Drag to turn');
    guardButton.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 3Q27 8 34 8C34 24 31 29 20 37C9 29 6 24 6 8Q13 8 20 3Z" fill="none" stroke="currentColor" stroke-width="2.5"/>
      </svg><b></b><span>Guard</span>`;
    guardLabel = guardButton.querySelector('b');
    guardText = guardButton.querySelector('span');
    root.querySelector('.touch-actions').append(guardButton);
  }
  if (friends) {
    greatButton = document.createElement('button');
    greatButton.type = 'button';
    greatButton.id = 'touch-great';
    greatButton.hidden = true;
    greatButton.setAttribute('aria-label', 'Cast Great Constellation');
    greatButton.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">
      <path d="M20 1Q22 16 36 19Q22 21 20 37Q18 21 4 19Q18 16 20 1M7 4L9 8L13 10L9 12L7 16L5 12L1 10L5 8ZM33 24L35 28L39 30L35 32L33 36L31 32L27 30L31 28Z"/>
      </svg><b></b><span>Great</span>`;
    greatLabel = greatButton.querySelector('b');
    root.querySelector('.touch-actions').append(greatButton);
  }
  document.body.append(root);

  const stick = root.querySelector('#touch-stick'), nub = stick.querySelector('i');
  const cast = root.querySelector('#touch-cast'), jump = root.querySelector('#touch-jump');
  const downButton = root.querySelector('#touch-drop');
  const charge = root.querySelector('.charge'), cancelTarget = root.querySelector('.touch-cancel');
  const fingers = new Map(), castEdges = [];
  const controller = new AbortController(), options = { signal: controller.signal };
  let active = false, leftHanded = false, sensitivity = 1, size = 1;
  let dx = 0, dy = 0, moveX = 0, moveY = 0, sprint = false, airborne = false;
  let dash = false, leap = false, drop = false, held = false, casting = false;
  let recovering = false;
  let overCancel = false, lastCharge = 0;

  function setCharge(value) {
    const n = Math.round(Math.min(1, Math.max(0, value || 0)) * 100);
    if (n !== lastCharge) charge.setAttribute('stroke-dashoffset', String(100 - n));
    lastCharge = n;
  }
  function releaseStick() {
    moveX = moveY = 0;
    sprint = false;
    stick.classList.remove('held', 'running');
    stick.style.transform = nub.style.transform = '';
  }
  function releaseCast(cancelled) {
    cast.classList.remove('held');
    root.classList.remove('casting', 'cancelling');
    overCancel = false;
    if (cancelled) {
      const notify = casting || castEdges.length;
      castEdges.length = 0;
      casting = false;
      setCharge(0);
      if (notify) onCancel?.();
    } else castEdges.push(false);
  }
  function cancel() {
    dx = dy = 0;
    held = leap = drop = dash = false;
    // Device handoff, pause and lost pointer capture can all stop touch
    // polling. Notify the room even when there won't be another touch read.
    if (friends && (guardHeld || guarding)) guardCancelled = true;
    guardHeld = guardTap = guarding = greatTap = false;
    downButton.classList.remove('queued');
    for (const [id, finger] of fingers) {
      finger.el.classList.remove('held');
      if (finger.el.hasPointerCapture(id)) finger.el.releasePointerCapture(id);
    }
    fingers.clear();
    releaseStick();
    releaseCast(true);
  }
  function configure(next) {
    if (Number.isFinite(next.sensitivity)) sensitivity = Math.min(3, Math.max(.1, next.sensitivity));
    if (Number.isFinite(next.size)) size = Math.min(1.4, Math.max(.8, next.size));
    if (next.leftHanded !== undefined) leftHanded = !!next.leftHanded;
    root.style.setProperty('--touch-size', size);
    root.classList.toggle('left-handed', leftHanded);
  }
  function setActive(enabled) {
    if (active === enabled) return;
    active = enabled;
    root.hidden = !active;
    // Pinch can start on two different UI layers. Their shared ancestor
    // must already disallow browser gestures before the first contact.
    document.documentElement.classList.toggle('touch-playing', active);
    canvas.classList.toggle('touch-aim', active);
    if (!active) cancel();
  }

  function down(e) {
    if (!active || (e.pointerType !== 'touch' && e.pointerType !== 'pen')) return;
    e.preventDefault();
    const el = e.currentTarget, x = e.clientX, y = e.clientY;
    const onStickSide = (leftHanded ? innerWidth - x : x) < innerWidth * .42;
    const action = el === canvas ? (onStickSide ? 'move' : 'look') : el.id.slice(6);
    if (friends && (action === 'cast' || action === 'great') && (guardHeld || guardTap)) return;
    for (const f of fingers.values()) if (f.action === action) return;
    const f = { action, el, x, y };
    fingers.set(e.pointerId, f);
    el.setPointerCapture(e.pointerId);
    if (el !== canvas) el.classList.add('held');
    if (action === 'move') {
      f.radius = stick.offsetWidth * .36;
      stick.classList.add('held');
      stick.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%)`;
    } else if (action === 'cast') {
      castEdges.push(true);
      root.classList.add('casting');
      const rect = cancelTarget.getBoundingClientRect();
      f.cancelX = rect.left + rect.width / 2;
      f.cancelY = rect.top + rect.height / 2;
      // The scroll is wide. Keep its full width and at least 44px of thumb room.
      f.cancelHalfW = rect.width / 2;
      f.cancelHalfH = Math.max(22, rect.height / 2);
    } else if (action === 'jump') {
      held = leap = true;
    } else if (action === 'guard') guardHeld = guardTap = true;
    else if (action === 'great') greatTap = true;
    else if (action === 'dash') dash = true;
    else if (action === 'drop' && airborne) drop = true;
  }

  function move(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    const x = e.clientX, y = e.clientY, a = x - f.x, b = y - f.y;
    if (f.action === 'move') {
      const d = Math.hypot(a, b), mag = d / f.radius;
      // Inner dead zone, then analog walk, with hysteresis at the sprint rim.
      const gain = Math.min(1, Math.max(0, (mag - .12) / .68)) / (d || 1);
      moveX = a * gain;
      moveY = -b * gain;
      const fast = mag > (sprint ? .86 : 1.04);
      if (fast !== sprint) stick.classList.toggle('running', fast);
      sprint = fast;
      const ratio = 1 / Math.max(mag, 1);
      nub.style.transform = `translate3d(${a * ratio}px,${b * ratio}px,0)`;
    } else if (f.action === 'cast' || f.action === 'look' || f.action === 'guard') {
      if (f.action === 'cast') {
        const inside = Math.abs(x - f.cancelX) <= f.cancelHalfW && Math.abs(y - f.cancelY) <= f.cancelHalfH;
        if (inside !== overCancel) root.classList.toggle('cancelling', inside);
        overCancel = inside;
        // Do not move the crosshair on incidental thumb jitter during a tap.
        if (!f.aiming && a * a + b * b < 9) return;
        f.aiming = true;
      }
      f.x = x;
      f.y = y;
      dx += a; dy += b;
    }
  }
  function up(e) {
    const f = fingers.get(e.pointerId);
    if (!f) return;
    move(e);
    fingers.delete(e.pointerId);
    if (f.el !== canvas) f.el.classList.remove('held');
    if (f.action === 'cast') releaseCast(overCancel);
    if (f.action === 'move') releaseStick();
    if (f.action === 'jump') held = false;
    if (f.action === 'guard') guardHeld = false;
  }
  function lost(e) { if (fingers.has(e.pointerId)) cancel(); }
  for (const el of [canvas, ...root.querySelectorAll('button')]) {
    el.addEventListener('pointerdown', down, options);
    el.addEventListener('pointermove', move, options);
    el.addEventListener('pointerup', up, options);
    el.addEventListener('pointercancel', lost, options);
    el.addEventListener('lostpointercapture', lost, options);
    el.addEventListener('contextmenu', e => { if (active) e.preventDefault(); }, options);
  }
  for (const type of ['blur', 'pagehide', 'resize', 'orientationchange']) window.addEventListener(type, cancel, options);
  document.addEventListener('visibilitychange', cancel, options);
  configure(settings);

  function paintGuard(n, up, charged) {
    if (n !== layers) guardLabel.textContent = String(layers = n);
    if (up !== raised) guardButton.classList.toggle('raised', raised = up);
    if (charged !== parrying) {
      guardButton.classList.toggle('parrying', parrying = charged);
      if (friends) guardText.textContent = charged ? 'Return' : 'Guard';
    }
  }
  function readFriends(s) {
    // The guest gets a real sparring session only after receiving a seat.
    const spar = friends.spar;
    const mine = spar.on && spar.health[spar.mine];
    const great = friends.constellation();
    if (guardButton.hidden !== !mine || greatButton.hidden !== !great) {
      guardButton.hidden = !mine;
      greatButton.hidden = !great;
      root.classList.toggle('with-guard', !!mine || great);
    }
    if (mine) paintGuard(spar.layers, mine.guard, mine.stored > 0);
    else guarding = guardHeld = false;
    s.strafe = guarding;
    s.great = great && greatTap;
    greatTap = false;
    if (great) {
      const wait = Math.ceil(Math.max(friends.spells.waits.great, friends.spells.cooldown));
      const label = wait > 0 ? String(wait) : '';
      if (greatLabel.textContent !== label) {
        greatLabel.textContent = label;
        greatButton.classList.toggle('waiting', !!label);
      }
    }
  }

  function read(s, inAir) {
    if (airborne !== inAir) {
      airborne = inAir;
      jump.classList.toggle('aloft', airborne);
      jump.setAttribute('aria-label', airborne ? 'Dash up' : 'Jump');
      downButton.hidden = !airborne;
    }
    const hop = dashState?.();
    const busy = hop?.t > 0;
    const cooldown = busy || hop?.wait > 0 || hop?.left < 1;
    if (guardButton) {
      // Latch a short press through one simulation tick, even below 30 fps.
      guarding = guardHeld || guardTap;
      guardTap = false;
      if (friends) readFriends(s);
      else paintGuard(guard.up ? guard.n : Math.floor(guard.have + 1e-6), guard.up, guard.win > 0);
    }
    if (recovering !== cooldown) {
      recovering = cooldown;
      root.classList.toggle('recovering', recovering);
    }
    s.device = 'touch';
    s.move.x = moveX; s.move.y = moveY;
    s.sprint = sprint; s.walk = false;
    const radians = sensitivity * 2.55 / Math.min(680, Math.max(300, Math.min(innerWidth, innerHeight)));
    s.look.x = dx * radians; s.look.y = dy * radians;
    dx = dy = 0;
    // Use the current physics frame, even for a second tap just after takeoff.
    // The shared dash code reads jumpHeld to choose the upward trajectory.
    const rise = leap && inAir;
    s.jump = leap && !inAir;
    s.dash = dash || rise;
    s.jumpHeld = s.dash ? rise : held || leap;
    leap = dash = false;
    // A drop pressed during a rising or horizontal dash fires once it ends.
    // Do not chain drops, or carry one through landing or an interruption.
    if (drop && (!inAir || (busy && hop.up < 0))) drop = false;
    s.drop = drop && !busy;
    if (s.drop) drop = false;
    if (downButton.classList.contains('queued') !== drop) downButton.classList.toggle('queued', drop);
    // Consume a single edge per simulation frame so even a whole tap between
    // frames makes it through the existing press/hold/release spell machinery.
    const edge = castEdges.shift();
    if (edge !== undefined) casting = edge;
    s.cast = casting;
    s.castPressed = edge === true;
    s.castReleased = edge === false;
    s.any = fingers.size > 0 || edge !== undefined || s.dash || s.jump || s.drop || !!s.great;
    return s;
  }

  return {
    get active() { return active; },
    get guarding() { return guarding; },
    takeGuardCancel() {
      const cancelled = guardCancelled;
      guardCancelled = false;
      return cancelled;
    },
    get casting() { return casting || castEdges.length > 0; },
    setActive, configure, cancel, setCharge, read,
    destroy() { setActive(false); controller.abort(); root.remove(); },
  };
}
