// The Patch room roster has names, while getPlayer supplies only our own
// portrait. Share its Patch picture path once on our seat, never in combat
// snapshots. Never let a room member choose an arbitrary image URL.
const picturePath = /^(?:\/_patch\/v1\/pictures\/|https:\/\/)(cdn(?:-staging)?\.patch\.gg)\/(pictures\/(?:sha256\/[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{64}|levels\/[0-9a-f]{2}\/[0-9a-f]{2}\/[0-9a-f]{64}\/[0-9]{1,5}\.webp))$/;
export function patchPicture(value) {
  const match = typeof value === 'string' && picturePath.exec(value);
  return match ? '/_patch/v1/pictures/' + match[1] + '/' + match[2] : '';
}

export function watchPortraits(room, patch, portraits) {
  let closed = false, own = '';
  const read = p => {
    const path = !p.guest && p.handle && (p.id === room.me.id && own ||
      patchPicture(p.picture) || patchPicture(p.data?.portrait));
    if (path) portraits.set(p.id, path);
    else portraits.delete(p.id);
  };
  function refresh() {
    portraits.clear();
    for (const p of room.players) read(p);
  }
  const off = [
    room.on('join',read), room.on('player',read),
    room.on('leave',p => portraits.delete(p.id)),
    room.on('status',state => { if (state === 'connected') refresh(); }),
  ];
  refresh();

  async function share() {
    if (room.me.guest || !room.me.handle) return;
    const player = await patch.getPlayer?.();
    if (closed || player?.id !== room.me.id || room.status === 'closed') return;
    own = patchPicture(player.picture);
    if (!own) return;
    portraits.set(room.me.id, own);
    if (room.me.data?.portrait !== own) room.setMyData?.({ ...room.me.data, portrait:own });
  }
  // Missing seat support and a delayed profile must never delay joining.
  share().catch(() => {});
  return () => {
    closed = true;
    for (const unsubscribe of off) unsubscribe?.();
    portraits.clear();
  };
}
