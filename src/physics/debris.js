// Equivalent to Matrix4.compose followed by the meadow's -π/2 X rotation.
// Keep the cosine residue and round only on writing the Float32 instance data.
const c = Math.cos(-Math.PI / 2);
export function pieceMatrix(out, offset, x, y, z, qx, qy, qz, qw, size) {
  const dx = qx + qx, dy = qy + qy, dz = qz + qz;
  const xx = qx * dx, xy = qx * dy, xz = qx * dz;
  const yy = qy * dy, yz = qy * dz, zz = qz * dz;
  const wx = qw * dx, wy = qw * dy, wz = qw * dz;
  const sx = size[0], sy = size[1], sz = size[2];
  column(out, offset, (1 - (yy + zz)) * sx, (xy + wz) * sx, (xz - wy) * sx, 0);
  column(out, offset + 4, (xy - wz) * sy, (1 - (xx + zz)) * sy, (yz + wx) * sy, 0);
  column(out, offset + 8, (xz + wy) * sz, (yz - wx) * sz, (1 - (xx + yy)) * sz, 0);
  column(out, offset + 12, x, y, z, 1);
}
function column(out, offset, x, y, z, w) {
  out[offset] = x + 0;
  out[offset + 1] = c * y + z + 0;
  out[offset + 2] = -y + c * z + 0;
  out[offset + 3] = w;
}
