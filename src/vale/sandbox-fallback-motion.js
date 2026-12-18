// A bounded presentation pool for spells that carry pieces rather than
// blasting them apart. The Bellwater model remains authoritative for every
// ray, floor and contact. A loose chip never stops the player or a spell.
import {
  BoxGeometry, Color, DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh,
  Matrix4, Quaternion, Vector3,
} from 'three';
import { createArchitectureMaterial, materialID } from './architecture-materials.js';
import { surfaceLight } from './destruction-light.js';

const spin = new Quaternion(), pose = new Matrix4();
const clamp = (t) => Math.min(1, Math.max(0, t));
const TAU = Math.PI * 2;

export function fallbackMotion(ctx) {
  let material, chips, lifted = false, reuse = 0;
  const live = [];
  const limit = () => ctx.quality === 'low' ? 96 : ctx.quality === 'high' ? 384 : 204;
  // Same shader and light attributes as the existing debris. No buffer,
  // material or draw is needed until a spell actually uses it.
  function batch(geometry, capacity, name) {
    if (ctx.headless || !ctx.scene || !ctx.air) return null;
    material ??= createArchitectureMaterial(ctx);
    const mesh = new InstancedMesh(geometry, material, capacity);
    const sizes = new InstancedBufferAttribute(new Float32Array(4 * capacity), 4);
    const types = new InstancedBufferAttribute(new Float32Array(capacity), 1);
    surfaceLight(geometry, capacity);
    geometry.setAttribute('aScale', sizes);
    geometry.setAttribute('aMat', types);
    mesh.name = 'Bellwater — ' + name;
    mesh.visible = mesh.frustumCulled = false;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.setColorAt(0, new Color());
    const streams = [sizes, types, mesh.instanceMatrix, mesh.instanceColor];
    for (const attr of streams) attr.setUsage(DynamicDrawUsage);
    ctx.scene.add(mesh);
    return {
      put(i, p, q, size, color, mat) {
        mesh.setMatrixAt(i, pose.compose(p, q, size));
        mesh.setColorAt(i, color);
        sizes.setXYZW(i, size.x, size.y, size.z, 0.014);
        types.setX(i, typeof mat === 'number' ? mat : materialID(mat));
      },
      show(count) {
        mesh.visible = count > 0;
        mesh.count = count;
        if (count) for (const attr of streams) {
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, count * attr.itemSize);
          attr.needsUpdate = true;
        }
      },
      dispose() {
        mesh.removeFromParent();
        mesh.dispose();
        geometry.dispose();
      },
    };
  }
  function take(p, kind) {
    if (p.hidden) return null;
    let slot = live.length;
    if (slot >= limit()) {
      // A second cast can reclaim old thrown pieces, without evicting
      // anything another active spell still holds.
      if (!kind) return null;
      while (reuse < live.length && live[reuse].kind) reuse++;
      if (reuse >= live.length) return null;
      slot = reuse++;
    }
    const rand = Math.random;
    const from = new Vector3(p.x, p.y, p.z);
    const q = p.quaternion ? new Quaternion().fromArray(p.quaternion) : new Quaternion();
    const size = new Vector3(p.w, p.h, p.d);
    const edge = kind === 'press' || kind === 'cut' ? 4.4 : 2.5;
    size.multiplyScalar(Math.min(1, edge / Math.max(p.w, p.h, p.d)));
    const piece = {
      p: from.clone(), from, size, q, q0: q.clone(), v: new Vector3(),
      axis: new Vector3(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize(),
      color: p.color ?? new Color(p.mat === 'wood' ? 0x855133 : 0xb0a48c), mat: p.mat,
      kind, t: 0, age: 0, bounces: 0, angle: rand() * TAU,
      spin: 1.4 + rand() * 3.7, factor: rand(), updated: true,
    };
    live[slot] = piece;
    return piece;
  }
  function free(b) {
    b.kind = '';
    b.age = 0;
    b.v.clampLength(0, 48);
    b.v.y = Math.max(-12, Math.min(18, b.v.y));
  }
  function launch(c, speed, kind, keep = 1) {
    for (const b of live) {
      if (b.kind !== kind) continue;
      if (Math.random() > keep) { b.dead = true; continue; }
      b.v.set(b.p.x - c.x, 0, b.p.z - c.z);
      if (b.v.lengthSq() < 0.01) b.v.set(Math.cos(b.angle), 0, Math.sin(b.angle));
      b.v.setLength(speed * (0.6 + b.factor * 0.8));
      b.v.y = speed * (0.15 + 0.36 * b.factor);
      free(b);
    }
  }
  function move(b, target, dt) {
    if (dt > 0) b.v.subVectors(target, b.p).multiplyScalar(1 / dt);
    b.p.copy(target);
    b.q.setFromAxisAngle(b.axis, b.spin * b.t).multiply(b.q0);
    b.updated = true;
  }
  function hang(dt) {
    let n = 0;
    for (const b of live) {
      if (b.kind !== 'cut') continue;
      n++;
      if (lifted) continue;
      b.t += dt;
      const ease = 1 - (1 - clamp(b.t / 0.2)) ** 3;
      b.p.copy(b.from).addScaledVector(b.slide, ease).addScaledVector(b.lift, ease);
      if (b.t >= 1) free(b);
    }
    lifted = true;
    return n;
  }
  function update(dt) {
    reuse = 0;
    if (!live.length) {
      lifted = false;
      chips?.show(0);
      return;
    }
    // Some spells advance on real time during their own slow motion.
    // Only advance here if the spell did not already do so this frame.
    if (dt > 0 && !lifted) hang(dt);
    lifted = false;
    const max = limit();
    let n = 0;
    for (const b of live) {
      if (b.dead || n >= max) continue;
      if (dt > 0) {
        if (b.kind && b.kind !== 'cut') {
          b.idle = b.updated ? 0 : (b.idle ?? 0) + dt;
          b.updated = false;
          // A cancelled spell cannot leave its pieces hanging forever.
          if (b.idle > 0.55) free(b);
        }
        if (!b.kind) {
          b.age += dt;
          if (b.age >= 5) continue;
          b.v.y -= dt * 19.6;
          b.p.addScaledVector(b.v, dt);
          b.q.premultiply(spin.setFromAxisAngle(b.axis, b.spin * dt));
          const floor = ctx.world.ground(b.p.x, b.p.z);
          if (b.p.y < floor + 0.1 && b.v.y <= 0) {
            if (b.bounces++ || b.v.y > -2.2) continue;
            b.p.y = floor + 0.1;
            b.v.multiplyScalar(0.54);
            b.v.y *= -0.47;
          }
        }
      }
      live[n++] = b;
    }
    live.length = n;
    if (n && ctx.scene && ctx.air && !ctx.headless) chips ??= batch(new BoxGeometry(), 384, 'spell fragments');
    if (!chips) return;
    for (let i = 0; i < n; i++) {
      const b = live[i];
      chips.put(i, b.p, b.q, b.size, b.color, b.mat);
    }
    chips.show(n);
  }
  function clear() {
    reuse = 0;
    live.length = 0;
    lifted = false;
    chips?.show(0);
  }
  // A piece held during rewind has no owner on release. Let it fall with
  // its recorded velocity, just like a thrown piece.
  function restore(n, read) {
    live.length = Math.min(n, limit());
    for (let i = 0; i < live.length; i++) {
      const item = live[i] ??= {
        p: new Vector3(), q: new Quaternion(), axis: new Vector3(), v: new Vector3(),
        color: new Color(), size: new Vector3(), kind: '',
      };
      read(item, i);
    }
  }
  return {
    live, batch, take, move, free, launch, hang, update, clear, restore, limit,
    get held() {
      let n = 0;
      for (const b of live) if (b.kind && !b.dead) n++;
      return n;
    },
    dispose() {
      clear();
      chips?.dispose();
      material?.dispose();
    },
  };
}
