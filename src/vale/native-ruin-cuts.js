// Time only takes a snapshot when an edit changes a cut plane. Geometry
// and body positions stay in their original buffers. The second half is a
// relative pose, so it still follows its neighbour during rewind.
export function createCutHistory(mesh, n, halves) {
  const { aCut: cut, aClip: clip, aLook: look, aRound: round, aTint: tint } = mesh.geometry.attributes;
  let state = null,
    cutVersion = -1,
    clipVersion = -1;
  function remember() {
    cutVersion = cut.version;
    clipVersion = clip.version;
    return state;
  }
  function cuts() {
    if (cutVersion === cut.version && clipVersion === clip.version) return state;
    const slots = [];
    for (let k = 0; k < n + halves.length; k++) {
      const j = k * 4,
        c = cut.array,
        p = clip.array;
      if (c[j] || c[j + 1] || c[j + 2] || p[j] || p[j + 1] || p[j + 2]) slots.push(k);
    }
    if (!slots.length && !halves.length) {
      state = null;
      return remember();
    }
    const planes = new Float32Array(slots.length * 14),
      splits = new Float32Array(halves.length * 9);
    for (let i = 0; i < slots.length; i++) {
      const k = slots[i],
        offset = i * 14;
      planes[offset] = k;
      for (let a = 0; a < 4; a++) {
        planes[offset + 1 + a] = cut.array[k * 4 + a];
        planes[offset + 5 + a] = clip.array[k * 4 + a];
      }
      planes[offset + 9] = look.array[k];
      planes[offset + 10] = round.array[k];
      for (let a = 0; a < 3; a++) planes[offset + 11 + a] = tint.array[k * 3 + a];
    }
    for (let i = 0; i < halves.length; i++) {
      const h = halves[i],
        o = i * 9;
      splits[o] = h.src;
      splits[o + 1] = h.host;
      splits.set(h.rp, o + 2);
      splits.set(h.rq, o + 5);
    }
    state = { planes, splits, bytes: planes.byteLength + splits.byteLength + 96 };
    return remember();
  }
  function setCuts(target) {
    if (state === target && cutVersion === cut.version && clipVersion === clip.version) return;
    cut.array.fill(0);
    clip.array.fill(0);
    halves.length = 0;
    if (target) {
      const { planes, splits } = target;
      for (let o = 0; o < planes.length; o += 14) {
        const k = planes[o];
        for (let a = 0; a < 4; a++) {
          cut.array[k * 4 + a] = planes[o + 1 + a];
          clip.array[k * 4 + a] = planes[o + 5 + a];
        }
        look.array[k] = planes[o + 9];
        round.array[k] = planes[o + 10];
        for (let a = 0; a < 3; a++) tint.array[k * 3 + a] = planes[o + 11 + a];
      }
      for (let o = 0; o < splits.length; o += 9)
        halves.push({
          src: splits[o],
          host: splits[o + 1],
          rp: Array.from(splits.subarray(o + 2, o + 5)),
          rq: Array.from(splits.subarray(o + 5, o + 9)),
        });
    }
    mesh.count = n + halves.length;
    cut.needsUpdate = clip.needsUpdate = look.needsUpdate = round.needsUpdate = tint.needsUpdate = true;
    state = target;
    remember();
  }
  return { cuts, setCuts };
}
