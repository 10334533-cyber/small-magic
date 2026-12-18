// Dry river beds outlive the spell. Record just the first previous byte per changed one-metre cell.
// Sampling the texture version is cheap on frames without water edits.
export function surfaceHistory(world) {
  const map = world.boilTex, pixels = map?.image?.data;
  if (!pixels) return null;
  const before = pixels.slice();
  let version = map.version;
  return {
    note(e, forgetting) {
      if (map.version === version) return false;
      version = map.version;
      if (forgetting) {
        before.set(pixels);
        return false;
      }
      const edits = [];
      for (let k = 0; k < pixels.length; k++) {
        if (pixels[k] === before[k]) continue;
        edits.push(k * 256 + before[k]);
        before[k] = pixels[k];
      }
      if (!edits.length) return false;
      e.boiled = Uint32Array.from(edits);
      e.size += e.boiled.byteLength;
      return true;
    },
    undo(e) {
      if (!e.boiled) return;
      for (const v of e.boiled) pixels[v >>> 8] = before[v >>> 8] = v & 255;
      map.needsUpdate = true;
      version = map.version;
    },
  };
}
