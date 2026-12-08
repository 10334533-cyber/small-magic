const layers = new WeakMap();

export function setDusk(air, key, r, g = r, b = r) {
  const m = air?.uniforms?.uDuskMul?.value;
  if (!m) return;
  let map = layers.get(air);
  if (!map) { map = new Map(); layers.set(air, map); }
  const ok = Number.isFinite(r) && Number.isFinite(g) && Number.isFinite(b);
  if (!ok || (r >= 0.999 && g >= 0.999 && b >= 0.999)) map.delete(key);
  else map.set(key, [Math.max(0.02, Math.min(1, r)), Math.max(0.02, Math.min(1, g)), Math.max(0.02, Math.min(1, b))]);
  let rr = 1, gg = 1, bb = 1;
  for (const c of map.values()) { rr *= c[0]; gg *= c[1]; bb *= c[2]; }
  m.setRGB(rr, gg, bb);
}

export function clearDusk(air) {
  layers.get(air)?.clear();
  const m = air?.uniforms?.uDuskMul?.value;
  if (m) m.setRGB(1, 1, 1);
}
