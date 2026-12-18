// Contact snapshot in physics coordinates (z up). Keep iteration order and
// leave random draws to the live scene so trees and debris consume them in order.
export function bankForces(pos, sizes, { x: ox, y: oy, z: oz }, { x: fx, z: fz }, only = -1) {
  const width = 11 / 3;
  const bins = Array.from({ length: 27 }, () => []);
  for (let k = 0; k < pos.length / 3; k++) {
    const x = pos[3 * k] - ox,
      y = pos[3 * k + 1] + oz;
    const d = x * fx - y * fz;
    if (!(d >= 5 && d < 7.5 + 27 * width)) continue;
    let i = Math.max(0, Math.floor((d - 7.5) / width));
    if (i && d < 7.5 + i * width) i--;
    if (d >= 7.5 + (i + 1) * width) i++;
    if (only >= 0 && i !== only) continue;
    const side = -x * fz - y * fx,
      span = Math.min(46, 9 + d * 0.95);
    if (Math.abs(side) > span) continue;
    const weight = 1 - (0.45 * Math.abs(side)) / span;
    const a = sizes[k * 3],
      b = sizes[k * 3 + 1],
      c = sizes[k * 3 + 2];
    const scatter = Math.min(1, 0.39 / Math.cbrt(0.01 + a * b * c));
    const height = Math.min(13, Math.max(0, pos[k * 3 + 2] - oy));
    bins[i].push(
      k,
      -Math.sign(side) * Math.min(32, Math.abs(side) * 1.34) * weight,
      0.67 + 0.066 * height,
      4.7 + Math.sin(0.28 * d + 0.16 * side) * 2.2,
      scatter,
      0.22 * height,
      weight,
      Math.min(1, (a + b + c) * 0.26),
    );
  }
  return bins;
}
