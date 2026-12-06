// Your own figure, seen from behind (V): a wandering sorcerer, made in Blender (tools/mage-model.py →
// public/models/mage.bin, and his staff beside it), stood up as Sister Lize is (lize-body.js) and moved here.
//
// He has no recorded moves: he is posed a frame at a time from where you are and what you are doing. His feet step
// under him as far as you go, the way you go; he leans into a run; his left arm swings; his right holds his staff
// upright before him, brings it up and forward as a spell gathers, and throws it out as the spell goes; in the air
// his feet hang and his arms come out. What swings of itself (his robe below the belt, his cloak, the end of his
// wrap, the point of his hood) is thrown about by all that, falls, and comes back to how it hangs.
//
// And what is done to him shows on him: struck, he is thrown back along the blow, a little for a light one, all of him
// staggered for a heavy one, laid out in the air when it lifts him; felled, he goes over along the last blow and lies
// till he is given back, and gets up; held, the hold comes on and goes off over a moment, he breathes and his legs
// swing under him, and he is as whoever holds him says (danced with, his hand in theirs; laid back over an arm; wrung;
// thrown; pierced; bitten, his head away); come down hard from a hold, he lands on a knee, or lies, and gets up.
//
// He has what main.js asks of the figure it stands behind (figure.js): body, held.heart, held.hand, drive, update.
import * as THREE from 'three';
import { loadBody } from './lize-body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp, TAU = Math.PI * 2;
const smooth = (x, a, b) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// (a mix that gives `b` itself at 1 and `a` itself at 0, so that a part switched off is the old to the last digit)
const mix = (a, b, k) => (k >= 1 ? b : k <= 0 ? a : a + (b - a) * k);
const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
const PALE = new THREE.Color(0.56, 0.82, 1.0);
/** Held by something: how far over his feet the middle of him is, that he is turned about (m). */
const HELD_AT = 1.0;
// (how he answers what is done to him, each with the value that gives back how he was before it, written after it:
// "remet" is one of these)
//   FALL        felled, he goes over along the way of the last blow, lies, and is up over UP_FOR s when given back
//               (false: he stands through it)
//   FLINCH      struck, his body answers the blow's way and how hard it was; a heavy one staggers him, one that lifts
//               him lays him out in the air (0: nothing)
//   HELD_EASE   s the held pose takes to come on and to go off, his hand going up out and round past his shoulder and
//               not through it, so that his elbow does not turn over (0: at once)
//   HELD_ALIVE  while held: breath, the free hand never still, the legs trailing behind how he is swung (0: one pose)
//   HELD_KINDS  what whoever holds him says of the hold is shown (`carried.kind`, `.hand`, `.dip`, `.jolt`, `.side`);
//               those who say nothing have the one pose as before (false: one pose for every hold)
//   LAND        come down from a hold or thrown, he lands on a knee, or lies when he was thrown down (`carried.land`),
//               and gets up (false: on his feet)
//   STAFF_HELD  in a hold his staff is kept along his body (false: trailed out level behind him)
const FALL = true, FLINCH = 1, HELD_EASE = 0.2, HELD_ALIVE = 1, HELD_KINDS = true, LAND = true, STAFF_HELD = true;
// (how long he takes to get up; how far over he lies; the point he goes over about, over his feet (m))
const UP_FOR = 0.6, LIE = 1.5, LIE_AT = 0.14;
const UP = V(0, 1, 0);

export async function createMageFigure({ scene, air, dye = null, light = null }) {
  // (his cloak and robe hang looser than her veil, and his legs keep both out of them)
  const body = await loadBody({ air, dye, url: './models/mage.bin', face: null, held: './models/mage-staff.bin', scale: 1, legs: 'skirt cape',
    tune: { cape: { stiffness: 0.42, gravity: 0.95, drag: 0.5 }, skirt: { stiffness: 0.5, gravity: 0.85 }, hair: { stiffness: 0.4, gravity: 0.9, drag: 0.4 } } });
  if (!body.bident) throw new Error('his staff is not here');
  const fig = new THREE.Group(), staff = body.bident.mesh, TIP = body.bident.tip;
  body.root.visible = true; staff.visible = true; fig.add(body.root, staff); fig.visible = false; scene.add(fig);
  const ANKLE = body.ankle;

  // ---- where you are and what you are doing (drive); and how he is, eased toward what that asks ----
  const s = { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0, grounded: true, circle: 0, kick: 0, dash: 0 };
  const at = V(), fwd = V(), left = V(), dirW = V(), palm = V(), heart = V(0, 1.9, 0), footL = V(), footR = V(), tmp = V(), qYaw = new THREE.Quaternion(), colour = new THREE.Color();
  let dashK = 0;
  let gait = 0, raise = 0, kick = 0, air_ = 0, run = 0, moving = 0, breath = 0, landed = 0, wasGrounded = true, shown = false, reachT = null, vy = 0, lastY = 0;
  // (what is asked of him each frame, and what he is drawn as: each number eased to its want)
  const P = { hipsY: 0, hipsZ: 0, chest: 0, chestYaw: 0, head: 0, headYaw: 0, headRoll: 0, rx: -0.26, ry: 1.2, rz: 0.22, lx: 0.25, ly: 0.9, lz: 0.02, sx: 0.06, sy: 1, sz: 0.12 }, W = { ...P };
  // ---- what is done to him: struck (a spring that tips him along the blow), felled or laid down, held, come down ----
  const gL = V(), gR = V(), tipWay = V(0, 0, -1), fellWay = V(0, 0, -1), axis = V(), hisAxis = V(), axisWas = V(0, 1, 0), trail = V(), handLocal = V(), rootP = V();
  const qSelf = new THREE.Quaternion(), qTip = new THREE.Quaternion(), qRoot = new THREE.Quaternion(), qInv = new THREE.Quaternion(), leanWas = new THREE.Quaternion();
  let struckWas = 0, vxWas = 0, vzWas = 0, vyWas = 0, tipX = 0, tipV = 0, snapX = 0, snapV = 0, snapFwd = 0, snapSide = 0, thrownK = 0, stepK = 0, stepV = 0, stepFoot = 0;
  // (laid out by a blow: how long he has flown so, whether he has taken himself out of it, the time since the last blow)
  let thrownAloft = 0, thrownOff = false, sinceBlow = 9;
  // (out of a knee or off the ground at a run: how far he is roused out of it; his speed the frame before)
  let rouse = 0, speedWas = 0;
  let landSeen = false, poseK = 0, fellP = 0, downWas = false, lieT = 0, fellYaw = 0, yawUsed = 0, piv = HELD_AT, hadLean = false, lastLand = '', sinceCarry = 9, landK = 0, landFrom = 0;
  const dbg = {};
  let hk = 0, held = 0, hb = 0, handK = 0, dipK = 0, joltK = 0, kindW = { hung: 1 };

  /** The held pose of each kind, as he faces (the free arm, the staff arm, the staff's way, how he is bent). */
  const HELD = {
    // (as before: back arched, his free arm up over his head to what has him, his staff trailed)
    hung: { chest: -16, chestYaw: 0, head: -18, headYaw: 0, headRoll: 0, lx: 0.13, ly: 1.78, lz: 0.08, rx: -0.34, ry: 1.02, rz: -0.06, sx: -0.2, sy: 0.55, sz: -0.8, hipsY: 0 },
    // (danced with: upright and a little back from her, looking at her; his free hand in hers (`hand`), his staff at his side)
    dance: { chest: -7, chestYaw: 8, head: -8, headYaw: 6, headRoll: -4, lx: 0.3, ly: 1.42, lz: 0.42, rx: -0.36, ry: 1.12, rz: 0.16, sx: -0.12, sy: 1, sz: 0.02, hipsY: -0.03 },
    // (laid back over her arm: arched from the waist, his head thrown back, his throat to her; his staff arm let fall)
    dip: { chest: -30, chestYaw: 6, head: -32, headYaw: 10, headRoll: -10, lx: 0.3, ly: 1.5, lz: 0.38, rx: -0.5, ry: 0.86, rz: -0.12, sx: -0.45, sy: 0.25, sz: -0.4, hipsY: -0.05 },
    // (thrown: flung open, his head back, the staff out from him)
    thrown: { chest: -20, chestYaw: -6, head: -20, headYaw: 0, headRoll: 6, lx: 0.52, ly: 1.56, lz: 0.22, rx: -0.56, ry: 1.36, rz: 0.12, sx: -0.5, sy: 0.6, sz: 0.15, hipsY: 0 },
    // (wrung: curled on what crushes his middle, both hands at it, his head down to it)
    wrung: { chest: 14, chestYaw: -8, head: 10, headYaw: 0, headRoll: 6, lx: 0.2, ly: 1.04, lz: 0.26, rx: -0.2, ry: 1.06, rz: 0.26, sx: -0.65, sy: 0.45, sz: 0.3, hipsY: -0.04 },
    // (held by what winds about him: leaning against it, his hands at the coil over his chest, his head up and straining)
    strain: { chest: 6, chestYaw: 10, head: -10, headYaw: -8, headRoll: 4, lx: 0.12, ly: 1.34, lz: 0.26, rx: -0.14, ry: 1.3, rz: 0.26, sx: -0.6, sy: 0.55, sz: 0.25, hipsY: -0.06 },
    // (bitten: his head away from her mouth (`side`), his free hand up to it, his back arched)
    bitten: { chest: -12, chestYaw: -8, head: -6, headYaw: 18, headRoll: 26, lx: 0.08, ly: 1.46, lz: 0.2, rx: -0.4, ry: 0.98, rz: 0.08, sx: -0.2, sy: 1, sz: -0.05, hipsY: -0.08 },
  };
  HELD.pierced = HELD.thrown;
  // (in which holds his feet stay on the ground under him)
  const PLANT = { strain: 1, bitten: 1, dance: 0.6 };
  // (his feet in each kind of hold, as he faces, from where they hang (m): [left x, y, z, right x, y, z])
  const FEET = { hung: [0, 0, 0, 0, 0, 0], dance: [0.02, -0.02, 0.06, -0.02, 0.06, -0.12], dip: [0.02, 0.2, 0.2, -0.04, 0.02, -0.1], thrown: [0.12, 0.08, 0.08, -0.12, 0.0, -0.12], pierced: [0.12, 0.08, 0.08, -0.12, 0.0, -0.12], wrung: [0.02, 0.18, 0.12, -0.02, 0.05, -0.05], strain: [0.04, 0.02, 0.18, -0.04, 0.0, -0.1], bitten: [0.02, 0.06, 0.08, -0.02, 0.0, -0.06] };
  // (lying: how he is laid, arms loose out from him, one knee up)
  const LYING = { chest: -6, chestYaw: 0, head: -10, headYaw: 14, headRoll: 10, lx: 0.56, ly: 1.28, lz: -0.06, rx: -0.54, ry: 1.18, rz: 0.06, sx: -0.6, sy: 0.4, sz: -0.12, hipsY: 0 };
  const LYING_FEET = [0.14, 0.32, 0.12, -0.16, 0.0, -0.02];
  // (how far down on the knee, from how long since he came down: nothing at the touch, deepest a fifth of a second on, up by the end)
  const kneeK = () => { const u = 1 - landK; return u < 0.3 ? smooth(u, 0, 0.3) : 1 - smooth(u, 0.45, 1); };

  const api = {
    /** What is shown or not (only from behind). */
    body: fig,
    /** Where a spell leaves him: his staff's crystal, in the world; and his free hand. */
    held: { heart(out) { return out.copy(heart); }, hand(out) { return body.palmAt('L', out); } },
    /**
     * Where you are and what you are doing: { x, y, z, yaw, vx, vz, grounded, circle, kick, colour, power }; and what
     * has been done to you: `felled` (lying, felled), `struck` (how hard you were last struck, 0 to 1,
     * fading: its rising is a blow, its way read from how you were thrown).
     * `carried`: { lean } when something has hold of you and you lie as it has you: all of you turned so (a
     * quaternion, in the world) about your middle; your free arm up to what has you, your legs trailing. It may also
     * say `kind` ('dance', 'dip', 'thrown', 'pierced', 'wrung', 'strain', 'bitten'), `hand` (a point in the world your
     * free hand is put on), `dip` (0 to 1, laid back), `jolt` (0 to 1, just struck through), `side` (+1: what bites
     * you is at your left), `land` ('lie': you were thrown down).
     */
    drive(o) {
      Object.assign(s, o);
      if (o.colour) colour.set(o.colour).multiplyScalar(0.55 + 0.5 * Math.min(2, o.power ?? 1)); else colour.copy(light ?? PALE);
      body.own.uLight.value.copy(colour);
    },
    /** His hand on space it has grabbed (sky.js): his free arm out to it, the next time he is posed. */
    reach(target, u) { reachT = { target, u }; },
    sheathe() {},
    /** (for trying it: how he is answering what is done to him) */
    get debug() { return { ...dbg, kinds: { ...kindW }, fellP, landK, thrownK, thrownOff, tipX, rouse, hipsY: P.hipsY }; },
    update(dt = 1 / 60) {
      // (what is counted in time stands still in a frame of no time: `td`; the springs keep their old floor)
      const td = dt > 0 ? clamp(dt, 1 / 240, 1 / 15) : 0;
      dt = clamp(dt, 1 / 240, 1 / 15);
      if (!shown) { shown = true; body.settle(); lastY = s.y; }
      at.set(s.x, s.y, s.z); fwd.set(Math.sin(s.yaw), 0, Math.cos(s.yaw)); left.set(fwd.z, 0, -fwd.x);
      const speed = Math.hypot(s.vx, s.vz), lz = s.vx * fwd.x + s.vz * fwd.z, lx = s.vx * left.x + s.vz * left.z;
      vy = (s.y - lastY) / dt; lastY = s.y; breath += dt;
      run += (Math.min(1, speed / 7.5) - run) * Math.min(1, dt * 8); moving += (smooth(speed, 0.25, 1.4) - moving) * Math.min(1, dt * 10);
      dashK += ((s.dash ? 1 : 0) - dashK) * Math.min(1, dt * (s.dash ? 22 : 9));
      air_ += ((s.grounded && !s.dash ? 0 : 1) - air_) * Math.min(1, dt * (s.grounded && !s.dash ? 14 : s.dash ? 20 : 8));
      raise += (Math.min(1, (s.circle ?? 0) * 1.2 + (s.kick ?? 0) * 0.6) - raise) * Math.min(1, dt * 12); kick += ((s.kick ?? 0) - kick) * Math.min(1, dt * 18);
      const touched = s.grounded && !wasGrounded;
      if (s.grounded && !wasGrounded) landed = 1; wasGrounded = s.grounded; landed = Math.max(0, landed - dt * 4);
      // (his step: as long as he goes fast, the way he goes; one foot down while the other comes through)
      const cyc = lerp(1.35, 2.7, run), half = cyc * 0.2 * moving;
      gait = (gait + (speed * dt) / cyc) % 1;
      const dx = speed > 0.2 ? lx / speed : 0, dz = speed > 0.2 ? lz / speed : 1;
      const foot = (k, out) => {
        const ph = (gait + k * 0.5) % 1, sx = k ? -1 : 1;
        let along, lift, pitch = 0;
        if (ph < 0.5) { along = lerp(half, -half, ph / 0.5); lift = 0; pitch = -8 * moving * (ph / 0.5); }
        else { const u = (ph - 0.5) / 0.5; along = lerp(-half, half, u * u * (3 - 2 * u)); lift = Math.sin(Math.PI * u) * (0.06 + 0.13 * run) * moving; pitch = 22 * moving * Math.cos(Math.PI * u); }
        // (in the air his feet hang, one before the other; going up they are drawn under him)
        const hangA = k ? -0.14 : 0.1, hangL = (k ? 0.1 : 0.22) + 0.12 * smooth(vy, 0, 6);
        along = lerp(along, hangA, air_); lift = lerp(lift, hangL, air_); pitch = lerp(pitch, 28, air_);
        out.copy(at).addScaledVector(left, sx * 0.085 + dx * along).addScaledVector(fwd, dz * along + 0.015).setY(at.y + ANKLE + lift);
        return pitch;
      };
      let pitchL = foot(0, footL), pitchR = foot(1, footR);
      const pitchL0 = pitchL, pitchR0 = pitchR;
      const car = s.carried ?? null, carLean = car?.lean ?? null;
      const kinds = HELD_KINDS && car;

      // ---- struck: the blow read from his struck rising and how he was thrown, its way and weight ----
      if (td > 0) {
        const st = s.struck ?? 0, dvyNow = vy - vyWas;
        sinceBlow += td;
        if (FLINCH && st > struckWas + 0.04) {
          sinceBlow = 0;
          const dvx = s.vx - vxWas, dvz = s.vz - vzWas, dvh = Math.hypot(dvx, dvz), dvy = vy - vyWas, push = Math.max(0, (st - 0.3) * 30);
          const w = clamp(0.3 + Math.max(push, dvh) / 13, 0.3, 1.25) * FLINCH;
          if (dvh > 1.2) tmp.set(dvx / dvh, 0, dvz / dvh); else tmp.copy(fwd).multiplyScalar(-1);
          // (a second blow before the first is done adds its way to it)
          tipWay.multiplyScalar(Math.max(0, tipX)).addScaledVector(tmp, w).setY(0); if (tipWay.lengthSq() < 1e-6) tipWay.copy(tmp); tipWay.normalize();
          tipV += 7.2 * w; snapV += 15 * w; snapFwd = tmp.dot(fwd); snapSide = tmp.dot(left);
          if ((dvy > 2 || (!s.grounded && vy > 1.5)) && w > 0.55) { thrownK = Math.max(thrownK, 0.01); thrownOff = false; thrownAloft = 0; }
          if (s.grounded && w > 0.7) { stepV += 9 * w; stepFoot = tmp.dot(left) > 0 ? 0 : 1; }
        }
        struckWas = st; vxWas = s.vx; vzWas = s.vz; vyWas = vy;
        // (the springs: over a little and back, in about half a second)
        tipV += (-100 * tipX - 10 * tipV) * td; tipX += tipV * td;
        snapV += (-260 * snapX - 18 * snapV) * td; snapX += snapV * td;
        stepV += (-140 * stepK - 16 * stepV) * td; stepK += stepV * td;
        // (lifted by it: laid out in the air while he flies, and down on a knee as he lands; but he takes himself out of
        // it in the air as soon as he does anything of his own there: a dash or its glide, a jump made in the air (his
        // rising all at once with no blow), a spell raised, or a second gone by aloft (as on Zenith's sun), and is not
        // laid out again until another blow lifts him)
        if (thrownK > 0) {
          if (!s.grounded && !car) thrownAloft += td;
          if (!s.grounded && (s.dash || raise > 0.3 || thrownAloft > 1 || (dvyNow > 1 && sinceBlow > 0.15))) thrownOff = true;
          if (!s.grounded && !thrownOff) { if (!car) thrownK = Math.min(1, thrownK + td * 7); }
          else thrownK = Math.max(0, thrownK - td * (s.grounded ? 6 : 8));
          if (thrownK <= 0) { thrownOff = false; thrownAloft = 0; }
        }
        sinceCarry = car ? 0 : sinceCarry + td;
        // (what he is to come down as, said once by a hold: kept till he is down)
        if (car?.land && !landSeen) { lastLand = car.land; landSeen = true; } if (!car) landSeen = false;
      }
      // (while held a blow's tip is half as much, and is let out to all of it over the moment the hold goes off)
      const tipAng = Math.max(clamp(tipX, -0.3, 0.9) * (1 - 0.5 * held), thrownK * 0.95);

      // ---- felled, or laid down after being thrown down: over along the way he was going, lying, and up again ----
      if (td > 0 && LAND) {
        // (thrown down: he lies as soon as he is on the ground, whether he came to it or was set on it; otherwise, come
        // down from a hold or a blow that lifted him, on a knee)
        if (lastLand === 'lie' && s.grounded && (touched || car) && sinceCarry < 0.9 && lieT <= 0) { lieT = 0.55; lastLand = ''; }
        else if (touched && lastLand !== 'lie' && (sinceCarry < 0.9 || thrownK > 0.3)) { landK = 1; landFrom = thrownK; }
      }
      // (he runs out of a knee, of lying, of getting up: his speed over 2.5 and growing, as no throw's slide does when it
      // dies away on the ground; roused, each of them is let go in about a tenth of a second and his body springs up to
      // stand and run, where they went on at their own pace and he slid along on a knee or a crouch)
      const goes = (LAND || FALL) && td > 0 && s.grounded && speed > 2.5 && speed > speedWas + 1e-3;
      if (td > 0) { speedWas = speed; rouse = goes && (landK > 0 || fellP > 0 || lieT > 0) ? Math.min(1, rouse + td * 20) : Math.max(0, rouse - td * 4); }
      if (lieT > 0) { lieT -= td; if ((lieT < 0.35 || rouse > 0.5) && speed > 2.5) lieT = 0; }
      const down = Boolean((FALL && s.felled) || lieT > 0), selfDown = down && (lieT > 0 || !car);
      if (selfDown && !downWas) {
        // (from how he was last laid, if he was: so that a hold's lean or a blow's goes straight on into the fall)
        const ang = hadLean ? 2 * Math.acos(Math.min(1, Math.abs(leanWas.w))) : 0;
        if (ang > 0.15) { hisAxis.set(0, 1, 0).applyQuaternion(leanWas).setY(0); if (hisAxis.lengthSq() > 1e-6) fellWay.copy(hisAxis.normalize()); else fellWay.copy(tipWay); }
        else fellWay.copy(tipX > 0.02 || thrownK > 0 ? tipWay : tmp.copy(fwd).multiplyScalar(-1));
        fellP = Math.max(fellP, Math.sqrt(clamp(ang / LIE, 0, 1)));
        // (felled where he stood, he is turned by the blow to fall on his back; laid down from a hold, as he was)
        fellYaw = s.felled && ang <= 0.15 ? Math.atan2(-fellWay.x, -fellWay.z) : yawUsed;
      }
      downWas = selfDown;
      if (td > 0) {
        if (selfDown) fellP = Math.min(1, fellP + td / 0.5);
        else fellP = Math.max(0, fellP - td / lerp(UP_FOR, 0.15, rouse));
      }
      // (going over: slow and then all at once; getting up: the other way, through a crouch)
      const fallK = down ? fellP * fellP : smooth(fellP, 0, 1), rising = !down && fellP > 0 ? Math.sin(Math.PI * fellP) : 0;
      // (how far into lying his limbs are: a moment behind how far over he is, so that laid down from a hold they go over to it)
      if (td > 0) poseK += (fallK - poseK) * Math.min(1, td * 8); else if (!fellP) poseK = 0;
      if (fellP > 0) { const wy = smooth(fellP * 1.6, 0, 1); yawUsed = wy >= 1 ? fellYaw : s.yaw + wrap(fellYaw - s.yaw) * wy; } else yawUsed = s.yaw;
      if (yawUsed !== s.yaw) { fwd.set(Math.sin(yawUsed), 0, Math.cos(yawUsed)); left.set(fwd.z, 0, -fwd.x); }

      // ---- the lean he is drawn with: what holds him; else how he is felled, or tipped by a blow ----
      // (laid down after a hold he was thrown down by goes before that hold's last lean; felled while held, the hold goes first)
      let lean = lieT > 0 ? null : carLean, pivot = HELD_AT;
      if (!lean && (fallK > 0.0005 || Math.abs(tipAng) > 0.002)) {
        const fall = fallK > 0.0005, ang = fall ? Math.max(fallK * LIE, tipAng) : tipAng, way = fall ? fellWay : tipWay;
        axis.set(way.z, 0, -way.x).normalize(); qSelf.setFromAxisAngle(axis, ang); lean = qSelf;
        pivot = fall ? LIE_AT : 0.3;
      }
      const byHold = Boolean(lean && lean === carLean); dbg.byHold = byHold; dbg.lieT = lieT; dbg.held = held;
      if (byHold && FLINCH && Math.abs(tipX) > 0.01) {
        // (struck while held: a jolt along the blow on top of how he is held)
        axis.set(tipWay.z, 0, -tipWay.x).normalize(); qTip.setFromAxisAngle(axis, clamp(tipX, -0.3, 0.9) * (1 - 0.5 * held)); qSelf.copy(qTip).multiply(carLean); lean = qSelf;
      }
      // (the point he is turned about goes over to where it is wanted, so that a lying body set down from a hold drops to the ground)
      if (!byHold) { if (td > 0) piv += (pivot - piv) * Math.min(1, td * 9); } else piv = HELD_AT;
      if (lean && !byHold) pivot = piv;
      hadLean = Boolean(lean); if (lean) leanWas.copy(lean);

      // ---- held: how far into the held pose he is, and which ----
      if (td > 0) {
        hk = HELD_EASE ? clamp(hk + (carLean ? td : -td) / HELD_EASE, 0, 1) : carLean ? 1 : 0;
        hb += td;
        const kd = kinds ? car.kind ?? 'hung' : 'hung', ks = HELD[kd] ? kd : 'hung';
        // (one kind of hold goes over to the next over a sixth of a second)
        for (const kk in kindW) if (kk !== ks) kindW[kk] = Math.max(0, kindW[kk] - td * 6);
        kindW[ks] = Math.min(1, (kindW[ks] ?? 0) + td * 6 + (HELD_EASE ? 0 : 1));
        handK = clamp(handK + (kinds && car.hand ? td : -td) * 5, 0, 1);
        dipK += ((kinds ? car.dip ?? (ks === 'dip' ? 1 : 0) : 0) - dipK) * Math.min(1, td * 10);
        joltK = Math.max(kinds ? car.jolt ?? 0 : 0, joltK - td * 5);
      } else if (!HELD_EASE) hk = carLean ? 1 : 0;
      held = HELD_EASE ? hk * hk * (3 - 2 * hk) : hk;

      if (byHold) {
        // (held: his feet are under him as he is turned, not under where he is; his legs all but straight, one a little before the other)
        const fe = [0, 0, 0, 0, 0, 0]; gL.copy(footL); gR.copy(footR);
        if (HELD_KINDS) { let tw = 0; for (const kk in kindW) { const wk = kindW[kk]; if (!wk) continue; tw += wk; const f = FEET[kk] ?? FEET.hung; for (let i = 0; i < 6; i++) fe[i] += f[i] * wk; } if (tw > 0) for (let i = 0; i < 6; i++) fe[i] *= held / tw; }
        if (HELD_ALIVE && held > 0) {
          // (his legs swing under him: a slow scissor, kicking when he is wrung, and late behind how he is swung)
          const a = HELD_ALIVE * held, kick2 = (kindW.wrung ?? 0) + 0.5 * (kindW.strain ?? 0);
          const sc = 0.05 * Math.sin(hb * 2.1) + 0.11 * kick2 * Math.sin(hb * 7.3);
          fe[2] += a * sc; fe[5] -= a * sc; fe[1] += a * 0.04 * kick2 * Math.max(0, Math.sin(hb * 7.3 + 1)); fe[4] += a * 0.04 * kick2 * Math.max(0, -Math.sin(hb * 7.3 + 1));
        }
        hisAxis.set(0, 1, 0).applyQuaternion(lean);
        if (td > 0) { tmp.copy(hisAxis).sub(axisWas).multiplyScalar(1 / td); trail.lerp(tmp, Math.min(1, td * 6)); }
        axisWas.copy(hisAxis);
        const tr = HELD_ALIVE ? Math.min(0.28, trail.length() * 0.06) : 0;
        for (const [k, out] of [[0, footL], [1, footR]]) {
          const o = k * 3;
          out.set(0, 0, 0).addScaledVector(left, (k ? -1 : 1) * 0.1 + fe[o]).addScaledVector(fwd, (k ? -0.14 : 0.1) + fe[o + 2]).setY(ANKLE + (k ? 0.04 : 0.14) + fe[o + 1] - HELD_AT).applyQuaternion(lean).add(at).setY(out.y + HELD_AT);
          if (tr > 0) out.addScaledVector(trail, -tr / Math.max(1e-6, trail.length()));
        }
        pitchL = pitchR = 30;
        if (HELD_KINDS && held > 0) {
          // (held where he stands (pulled back by what binds him, danced with, bitten): his feet stay on the ground under him, and his body leans from them)
          let tw = 0, pw = 0; for (const kk in kindW) { const wk = kindW[kk]; if (!wk) continue; tw += wk; pw += wk * (PLANT[kk] ?? 0) * (kk === 'dance' ? 1 - dipK : 1); }
          pw = tw > 0 ? (pw / tw) * held : 0; dbg.pw = pw;
          if (pw > 0) { footL.lerp(gL, pw); footR.lerp(gR, pw); pitchL = lerp(30, pitchL0, pw); pitchR = lerp(30, pitchR0, pw); }
        }
      } else {
        if (lean && fallK > 0.0005) {
          // (felled or laid down: his feet go up off the ground with him as he goes over, and lie where his legs lie)
          const fk = smooth(fallK * 1.5, 0, 1);
          for (const [k, out] of [[0, footL], [1, footR]]) {
            const o = k * 3, pk = smooth(poseK, 0, 1); tmp.set(0, 0, 0).addScaledVector(left, (k ? -1 : 1) * 0.1 + LYING_FEET[o] * pk).addScaledVector(fwd, (k ? -0.06 : 0.06) + LYING_FEET[o + 2] * pk).setY(ANKLE + (k ? 0.04 : 0.14) * (1 - pk) + LYING_FEET[o + 1] * pk - pivot).applyQuaternion(lean).add(at).setY(tmp.y + pivot);
            out.lerp(tmp, fk);
          }
          pitchL = lerp(pitchL, 10, fk); pitchR = lerp(pitchR, -20, fk);
        }
        // (a heavy blow takes a step back along it)
        if (FLINCH && Math.abs(stepK) > 0.002) (stepFoot ? footR : footL).addScaledVector(tipWay, 0.34 * clamp(stepK, -0.4, 1));
        // (down on a knee: the one foot back, the other before him)
        if (LAND && landK > 0) { const kn = kneeK() * (1 - rouse); footR.addScaledVector(fwd, -0.32 * kn); footL.addScaledVector(fwd, 0.12 * kn); pitchR = lerp(pitchR, 40, kn); }
      }
      if (td > 0) landK = Math.max(0, landK - td / lerp(0.62, 0.1, rouse));

      const step = Math.sin(gait * TAU * 2), swing = Math.sin(gait * TAU);
      // ---- how he stands: lower and forward as he runs, sunk as he lands, back in the air ----
      W.hipsY = -0.02 - 0.035 * moving * Math.abs(step) * (0.5 + 0.5 * run) - 0.1 * landed - 0.03 * raise + 0.004 * Math.sin(breath * 1.7);
      W.hipsZ = 0.02 * run + 0.06 * dashK; W.hipsY -= 0.07 * dashK;
      W.chest = 4 + 13 * run + 5 * raise - 9 * air_ * smooth(vy, -2, 6) + 12 * landed + 0.8 * Math.sin(breath * 1.7);
      W.chest += 24 * dashK;
      W.chestYaw = -7 * moving * swing * (1 - dashK) - 10 * raise - 16 * kick;
      W.head = 5 - 6 * raise - 8 * run + 10 * air_ * smooth(-vy, 0, 8);
      // (his right hand on his staff, before him: brought up and forward as a spell gathers, thrown out as it goes)
      W.rx = -0.26 + 0.05 * raise; W.ry = 1.2 + 0.2 * raise + 0.05 * kick + 0.015 * moving * step + 0.06 * air_; W.rz = 0.22 + 0.2 * raise + 0.2 * kick + 0.05 * run;
      W.sx = 0.06 - 0.06 * raise; W.sy = 1; W.sz = 0.1 + 0.16 * run + 0.5 * raise + 0.55 * kick - 0.2 * air_ * smooth(vy, 0, 6);
      // (his left arm: it hangs and swings as he goes; out a little in the air; forward, open, as a spell gathers)
      W.lx = 0.25 + 0.12 * air_ - 0.03 * raise; W.ly = 0.9 + 0.2 * air_ + 0.36 * raise; W.lz = 0.02 + 0.2 * moving * swing * (0.5 + 0.5 * run) + 0.34 * raise;
      W.lz -= 0.3 * dashK; W.ly -= 0.1 * dashK * air_; W.lx += 0.06 * dashK; W.rz += 0.06 * dashK; W.sz += 0.3 * dashK; W.head -= 14 * dashK;
      W.headYaw = 0; W.headRoll = 0;
      // (struck: his chest thrown along the blow and his head after it, the staff arm out, the free arm up before him)
      if (FLINCH && Math.abs(snapX) > 0.002) {
        const sn = clamp(snapX, -0.5, 1.2);
        W.chest += 30 * sn * snapFwd; W.chestYaw += 26 * sn * snapSide; W.head += 22 * sn * snapFwd - 6 * sn; W.headRoll += 14 * sn * snapSide;
        W.lx += 0.12 * sn; W.ly += 0.32 * sn; W.lz += 0.22 * sn; W.rx -= 0.16 * sn; W.ry += 0.1 * sn; W.sx -= 0.25 * sn; W.sz -= 0.2 * sn;
      }
      // (lifted by a blow: laid out along it while he flies)
      if (thrownK > 0) { const h2 = HELD.thrown; for (const key of ['chest', 'head', 'lx', 'ly', 'lz', 'rx', 'ry', 'rz', 'sx', 'sy', 'sz']) W[key] = mix(W[key], h2[key], thrownK * 0.8); }
      // (down on a knee: bowed over it, his free hand to the ground)
      if (LAND && landK > 0) { const kk = kneeK() * (1 - rouse); W.hipsY -= 0.34 * kk; W.chest += 24 * kk; W.head -= 10 * kk; W.lx = mix(W.lx, 0.3, kk); W.ly = mix(W.ly, 0.42, kk); W.lz = mix(W.lz, 0.42, kk); W.sz += 0.2 * kk; }
      // (held: his back arched, his free arm up over his head to what has him, his staff trailed; or as whoever holds him says)
      if (held > 0 || carLean) {
        const H = HELD.hung, Hw = {};
        if (HELD_KINDS) {
          let tw = 0; for (const key in H) Hw[key] = 0;
          // (bitten: his head away from the side she bites at)
          const sd = car?.side === -1 ? -1 : 1;
          for (const kk in kindW) { const wk = kindW[kk]; if (!wk || !HELD[kk]) continue; tw += wk; for (const key in H) Hw[key] += HELD[kk][key] * wk * (kk === 'bitten' && sd < 0 && (key === 'headRoll' || key === 'headYaw' || key === 'chestYaw') ? -1 : 1); }
          if (tw > 0) for (const key in H) Hw[key] /= tw; else Object.assign(Hw, H);
          // (danced with, and laid back as far as she says; struck through, jolted)
          if (dipK > 0.002) for (const key in H) Hw[key] = mix(Hw[key], HELD.dip[key], dipK);
          if (joltK > 0.002) { Hw.chest -= 16 * joltK; Hw.head -= 18 * joltK; Hw.lx += 0.14 * joltK; Hw.ly += 0.16 * joltK; Hw.rx -= 0.12 * joltK; Hw.ry += 0.14 * joltK; }
        } else Object.assign(Hw, H);
        if (STAFF_HELD && !(HELD_KINDS && kindW.hung < 0.5 && car?.kind)) { Hw.sx = -0.12; Hw.sy = 1; Hw.sz = -0.14; }
        if (HELD_ALIVE) {
          // (alive while held: he breathes hard, his head and his free hand never still)
          const a = HELD_ALIVE;
          Hw.chest += a * 2.6 * Math.sin(hb * 2.7); Hw.head += a * 4 * Math.sin(hb * 1.3 + 0.6); Hw.headYaw += a * 5 * Math.sin(hb * 0.9 + 2);
          Hw.lx += a * 0.05 * Math.sin(hb * 1.7) * (1 - handK); Hw.ly += a * 0.07 * Math.sin(hb * 2.3 + 1) * (1 - handK); Hw.lz += a * 0.05 * Math.sin(hb * 1.4 + 2) * (1 - handK);
          Hw.ry += a * 0.04 * Math.sin(hb * 1.9 + 0.4); Hw.rz += a * 0.04 * Math.sin(hb * 1.5 + 3);
        }
        Hw.hipsY = Hw.hipsY ?? 0;
        for (const key in H) W[key] = mix(W[key], Hw[key], held);
        // (on its way up his hand goes out and round, before him, not up through his shoulder)
        if (HELD_EASE && held > 0 && held < 1) { const b2 = 4 * held * (1 - held); W.lx += 0.3 * b2; W.lz += 0.26 * b2; }
      }
      // (lying: arms loose out from him; getting up, through a crouch)
      if (fallK > 0.0005 && !byHold) for (const key in LYING) W[key] = mix(W[key], LYING[key], smooth(poseK, 0.2, 1));
      if (rising > 0) { const rr = rising * (1 - rouse); W.hipsY -= 0.3 * rr; W.chest += 26 * rr; W.lx = mix(W.lx, 0.3, rr); W.ly = mix(W.ly, 0.5, rr); W.lz = mix(W.lz, 0.4, rr); }
      // (roused out of a knee or getting up, he springs to it: stiffer while it lasts)
      const k = Math.min(1, dt * (13 + 12 * dashK + 26 * rouse)); for (const key in P) P[key] += (W[key] - P[key]) * k;
      const b3 = HELD_EASE && held > 0 && held < 1 ? 4 * held * (1 - held) : 0;
      const armL = { at: [P.lx, P.ly, P.lz], bend: b3 > 0 ? [1 - 0.5 * b3, -0.3 - 0.7 * b3, -1 + 0.8 * b3] : [1, -0.3, -1] };
      if (handK > 0 && lean && car?.hand) {
        // (his hand in whoever holds him: the point they say, every frame, in him as he is turned)
        qYaw.setFromAxisAngle(UP, yawUsed); qRoot.copy(lean).multiply(qYaw); qInv.copy(qRoot).invert();
        rootP.set(0, pivot, 0).applyQuaternion(lean); rootP.set(at.x - rootP.x, at.y + pivot - rootP.y, at.z - rootP.z);
        handLocal.copy(car.hand).sub(rootP).applyQuaternion(qInv);
        const hk2 = handK * handK * (3 - 2 * handK) * held;
        armL.at = [mix(P.lx, handLocal.x, hk2), mix(P.ly, handLocal.y, hk2), mix(P.lz, handLocal.z, hk2)]; armL.bend = [0.7, -1, -0.2];
      }
      if (reachT) {
        // (his free hand out to what he has hold of)
        tmp.copy(reachT.target).sub(at); const rx2 = tmp.dot(left), rz2 = tmp.dot(fwd), l = Math.hypot(rx2, tmp.y - 1.4, rz2) || 1, far = 0.52;
        armL.at = [0.17 + (rx2 / l) * far, 1.4 + ((tmp.y - 1.4) / l) * far, (rz2 / l) * far]; reachT = null;
      }
      body.pose({ dt, at, yaw: yawUsed, lean, pivot, hips: [0, P.hipsY, P.hipsZ], hipTurn: [P.chest * 0.25, P.chestYaw * 0.3, 0], spine: [P.chest * 0.3, P.chestYaw * 0.3, 0], chest: [P.chest * 0.45, P.chestYaw * 0.4, 0],
        neck: [P.head * 0.4 - P.chest * 0.3, -P.chestYaw * 0.4 + P.headYaw * 0.4, P.headRoll * 0.4], head: [P.head * 0.6 - P.chest * 0.3, -P.chestYaw * 0.4 + P.headYaw * 0.6, P.headRoll * 0.6],
        armR: { at: [P.rx, P.ry, P.rz], bend: [-1, -0.5, -0.7] }, armL,
        legL: { at: footL, bend: [0.1, 0, 1], pitch: pitchL }, legR: { at: footR, bend: [-0.1, 0, 1], pitch: pitchR } });
      // ---- his staff: in his right hand, his hand closed round the way it stands; its crystal where a spell leaves ----
      dirW.set(0, 0, 0).addScaledVector(left, P.sx).addScaledVector(UP, P.sy).addScaledVector(fwd, P.sz).normalize(); if (lean) dirW.applyQuaternion(lean);
      body.hand('R', 'grip', dirW, palm);
      staff.position.copy(palm); staff.quaternion.setFromUnitVectors(UP, dirW).multiply(qYaw.setFromAxisAngle(UP, yawUsed));
      heart.copy(palm).addScaledVector(dirW, TIP);
    },
  };
  return api;
}
