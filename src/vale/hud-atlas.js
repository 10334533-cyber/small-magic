// The terrain, paths and sites on both maps come from the world definition.
// These decorations are ink on the page, never a source of gameplay state.
import { BOUNDS, BROOK, COAST, CROSSINGS, FORDS, RIVER, ROADS, SITES, SOUTH } from './layout.js';

export const chart = [...Object.values(SITES), ...Object.values(SOUTH)];
export const keys = '12345678ABC';
export const width = BOUNDS.x1 - BOUNDS.x0,
  height = BOUNDS.z1 - BOUNDS.z0;
export const xAt = (x) => x - BOUNDS.x0,
  zAt = (z) => z - BOUNDS.z0;
const tau = Math.PI * 2;

function stroke(ctx, points, size, colour) {
  ctx.beginPath();
  for (const p of points) ctx.lineTo(p[0], p[1]);
  ctx.strokeStyle = colour;
  ctx.lineWidth = size;
  ctx.stroke();
}

export function circle(ctx, x, y, r, colour, border, lineWidth = 1) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, tau);
  if (colour) {
    ctx.fillStyle = colour;
    ctx.fill();
  }
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

function area(ctx, fill, vertices) {
  ctx.beginPath();
  for (const point of vertices) ctx.lineTo(...point);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

// Bake a modest relief raster from actual altitude and slope. This is cached for
// the whole round. Dark areas face away from the northwest light on the chart.
function relief(world) {
  const layer = document.createElement('canvas');
  const w = (layer.width = width / 4),
    h = (layer.height = height / 4);
  const ctx = layer.getContext('2d'),
    px = ctx.createImageData(w, h),
    v = px.data;
  const row = new Float32Array(w);
  for (let j = 0; j < h; j++) {
    let last = 0;
    for (let i = 0; i < w; i++) {
      const x = i * 4 + BOUNDS.x0 + 2,
        z = j * 4 + BOUNDS.z0 + 2,
        y = world.ground(x, z);
      const slope = Math.min(48, Math.max(-48, ((i ? y - last : 0) + (j ? y - row[i] : 0)) * 8));
      last = row[i] = y;
      const k = 4 * (j * w + i);
      const rise = Math.min(1, Math.max(0, (y - 10) / 32));
      const field = Math.max(0, 1 - ((x + 208) / 153) ** 2 - ((z - 68) / 137) ** 2);
      v[k] = 159 - 39 * rise + 42 * field + slope;
      v[k + 1] = 184 - 44 * rise - 7 * field + slope;
      v[k + 2] = 106 + 7 * rise - 26 * field + slope;
      v[k + 3] = 255;
    }
  }
  ctx.putImageData(px, 0, 0);
  return layer;
}

export function paintAtlas(world) {
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const c = canvas.getContext('2d', { alpha: false });
  c.scale(scale, scale);
  c.translate(-BOUNDS.x0, -BOUNDS.z0);
  c.lineJoin = c.lineCap = 'round';
  // A private seed keeps drawing from changing the loot or the course of a round.
  let seed = 215;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const sea = c.createLinearGradient(100, 0, 250, 290);
  sea.addColorStop(0, '#539c9d');
  sea.addColorStop(1, '#2d626e');
  c.fillStyle = sea;
  c.fillRect(BOUNDS.x0, BOUNDS.z0, width, height);
  for (let i = 0; i < 580; i++) {
    const x = rnd() * width + BOUNDS.x0,
      z = rnd() * height + BOUNDS.z0;
    stroke(
      c,
      [
        [x, z],
        [x + 1 + rnd() * 4, z],
      ],
      0.65,
      '#c6edcd46',
    );
  }
  stroke(c, COAST, 21, '#79c5b4a0');
  stroke(c, COAST, 12, '#88cabb');
  stroke(c, COAST, 5, '#eed69c');
  c.save();
  c.beginPath();
  c.moveTo(BOUNDS.x1 + 140, BOUNDS.z0 - 140);
  for (const pt of COAST) c.lineTo(...pt);
  c.lineTo(BOUNDS.x0 - 140, BOUNDS.z0 - 140);
  c.closePath();
  c.clip();
  c.drawImage(relief(world), BOUNDS.x0, BOUNDS.z0, width, height);
  // Actual trunks keep the orchards, clearings and sight lines in step with the
  // gameplay layout. This chart records the valley as it stood at round start.
  for (const tree of world.trees ?? []) {
    if (!tree) continue;
    const { x, z, r, h } = tree;
    if (tree.kind === 'pine') {
      const l = h * 0.62;
      area(c, '#33574e46', [
        [x - r, z + 1],
        [x + r * 1.7, z + 1],
        [x + r, z - 2],
      ]);
      area(c, '#295548', [
        [x - r, z],
        [x, z - l],
        [x + r, z],
      ]);
      area(c, h > 14 ? '#528058' : '#729552', [
        [x - r, z],
        [x, z - l],
        [x, z - 1],
      ]);
    } else {
      circle(c, x + 0.4, z + 0.6, r * 0.98, '#2446357a');
      circle(c, x, z - 0.7, r * 0.89, h > 7 ? '#46704d' : '#718744');
      circle(c, x - r * 0.23, z - r * 0.46, r * 0.64, h > 7 ? '#6d9253' : '#9aac51');
    }
  }
  for (let i = 0; i < 37; i++) {
    const x = -340 + i * 19,
      z = -250 + (rnd() - 0.5) * 33,
      r = 14 + rnd() * 19;
    area(c, '#536c68', [
      [x - r, z],
      [x, z - r * 1.5],
      [x + r, z],
    ]);
    area(c, '#8ba194', [
      [x - r, z],
      [x, z - r * 1.5],
      [x - r * 0.25, z],
    ]);
    area(c, '#f1edd5', [
      [x - r * 0.52, z - r * 0.71],
      [x, z - r * 1.5],
      [x + r * 0.48, z - r * 0.78],
      [x + r * 0.18, z - r * 0.9],
      [x - r * 0.07, z - r * 0.65],
      [x - r * 0.15, z - r * 0.84],
    ]);
  }
  for (const pts of [RIVER, BROOK]) {
    const w = pts === RIVER ? 13 : 5;
    stroke(c, pts, w + 3, '#5e916b');
    stroke(c, pts, w, '#498c95');
    stroke(c, pts, w * 0.7, '#79beba');
  }
  ROADS.forEach((pts, i) => {
    const path = i >= 8;
    if (path) c.setLineDash([2, 4]);
    if (!path) stroke(c, pts, 4.7, '#97744b');
    stroke(c, pts, path ? 2.2 : 3, i === 2 ? '#ffc361' : '#ffda9b');
    c.setLineDash([]);
  });
  const decks = world.vale?.roads?.bridges ?? CROSSINGS;
  for (const { x, z, dx, dz, length, brook } of decks) {
    const len = length ?? (brook ? 12 : 24);
    c.save();
    c.translate(x, z);
    c.rotate(Math.atan2(dz, dx));
    c.fillStyle = '#795339';
    c.fillRect(-len * 0.5, -3, len, 6);
    c.fillStyle = '#c49568';
    c.fillRect(-len * 0.5, -1.9, len, 3.8);
    c.restore();
  }
  for (const f of FORDS) {
    const line = f.brook ? BROOK : RIVER;
    let dist = Infinity,
      a = 0;
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j],
        d = (x - f.x) ** 2 + (z - f.z) ** 2;
      if (d < dist) {
        a = Math.atan2(z - line[j - 1][1], x - line[j - 1][0]) + Math.PI / 2;
        dist = d;
      }
    }
    const steps = f.brook ? 2 : 4;
    for (let i = -steps; i <= steps; i++)
      circle(c, f.x + 2.1 * i * Math.cos(a), f.z + 2.1 * i * Math.sin(a), 0.81, '#ffecaf');
  }
  for (const { x, z, yaw = 0, w, d, site } of world.vale?.buildings?.lots ?? []) {
    c.save();
    c.translate(x, z);
    c.rotate(-yaw);
    c.fillStyle = '#263f33a8';
    c.fillRect(-w / 2 + 1, -d / 2 + 2, w, d);
    c.fillStyle = site === 'academy' ? '#464b73' : '#9b4c35';
    c.fillRect(-w / 2, -d / 2, w, d);
    c.fillStyle = site === 'academy' ? '#7482a6' : '#d4854d';
    c.fillRect(-w / 2, -d / 2, w * 0.5, d);
    stroke(
      c,
      [
        [0, -d / 2],
        [0, d / 2],
      ],
      0.65,
      '#f5d29a',
    );
    c.restore();
  }
  // Fine paper grain, baked once. No live noise pass.
  for (let i = 0; i < 6000; i++) {
    c.fillStyle = i % 2 ? '#16251f17' : '#fef2ce29';
    c.fillRect(rnd() * width + BOUNDS.x0, rnd() * height + BOUNDS.z0, 1, 1);
  }
  c.restore();
  return canvas;
}
