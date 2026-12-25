import test from 'node:test';
import assert from 'node:assert/strict';
import { patchPicture, watchPortraits } from '../src/coop/portraits.js';

const file = 'cdn.patch.gg/pictures/sha256/af/af/' + 'af'.repeat(32);
const path = '/_patch/v1/pictures/' + file;
const own = { id:'one', handle:'rowan', name:'Rowan', data:{ kept:1 } };
const peer = { id:'two', handle:'ember', name:'Ember', data:{ portrait:path } };
const guest = { id:'three', guest:true, handle:null, name:'Guest 4821', data:{ portrait:path } };
function fixture() {
  const events = new Map();
  const sent = [], photos = new Map();
  const room = {
    me:own, players:[own,peer,guest], status:'connected',
    on(type, cb) { events.set(type,cb); return () => events.delete(type); },
    setMyData(data) { sent.push(data); },
  };
  return {room,sent,photos,events};
}
test('only canonical Patch images can appear in a medallion', () => {
  assert.equal(patchPicture(path),path);
  assert.equal(patchPicture('https://'+file),path);
  const level=path.replace('cdn.','cdn-staging.').replace('sha256','levels')+'/128.webp';
  assert.equal(patchPicture(level),level);
  for (const invalid of [null, {}, 1, '/ui/logo.webp', 'data:image/png,test', 'https://example.org/'+file,
    path+'?a', path+'#b', path+'/../../index.html', 'http://'+file, '']) assert.equal(patchPicture(invalid),'');
});
test('send our own photo once, ignore guest data and clear stale pictures across seat changes', async () => {
  const { room, sent, photos, events }=fixture();
  const stop=watchPortraits(room,{ getPlayer:async()=>({...own,picture:path}) },photos);
  await Promise.resolve();
  assert.deepEqual(sent,[{kept:1,portrait:path}]);
  assert.deepEqual([...photos.keys()].sort(),['one','two']);
  events.get('leave')(peer);
  assert(!photos.has(peer.id));
  events.get('join')({...peer,data:null});
  assert(!photos.has(peer.id));
  events.get('player')(peer);
  assert.equal(photos.get(peer.id),path);
  events.get('player')({...peer,data:{portrait:'https://example.org/photo'}});
  assert(!photos.has(peer.id));
  events.get('status')('connected');
  assert.equal(photos.get(peer.id),path);
  assert.equal(sent.length,1);
  stop();
  assert.equal(events.size,0);
  assert.equal(photos.size,0);
});
test('a guest or a changed login cannot publish a picture on another seat', async () => {
  for (const player of [null, {...peer,picture:path}]) {
    const {room,sent,photos}=fixture();
    const stop=watchPortraits(room,{getPlayer:async()=>player},photos);
    await Promise.resolve();
    assert.equal(sent.length,0);
    assert(!photos.has(own.id));
    stop();
  }
});
test('delayed player callback after leaving cannot update or restore the old lobby', async () => {
  const {room,sent,photos}=fixture();
  const stop=watchPortraits(room,{getPlayer:async()=>({...own,picture:path})},photos);
  stop();
  await Promise.resolve();
  assert.equal(sent.length,0);
  assert.equal(photos.size,0);
});
