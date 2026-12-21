// Builds the block's demo into dist/ (index.html at the top) with the files it loads and their licences:
// `npm install`, then `npm run build`.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUNDS } from './tools/sounds.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
// Keep local playtests out of the release folder.
const mobilePreview = process.argv.includes('--mobile-preview');
const dist = path.join(here, mobilePreview ? 'shots/mobile-dist' : 'dist');

const bossMoves = (dir) => {
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'moves.json'), 'utf8'));
  const files = new Map(list.groups.flatMap((g) => g.moves).filter((m) => m.file).map((m) => [m.id, m.file]));
  const WAY = 1; // (the walk the fight plays: src/titan-walk.js `WAY`)
  return [list.walks?.[WAY]?.idle, list.walks?.[WAY]?.walk, list.run?.id].map((id) => files.get(id)).filter(Boolean);
};
// The licensed recordings are excluded from source control (MISSING_ASSETS.md, The recordings). A build without them still runs, and
// whatever has no part made in code is silent: 2.10.20 went out to players without Blue's six, and Blue made no sound.
// So no build is made unless every one of them is there, unless it is asked for: `--no-recordings`.
// (BY_HAND: those tools/sounds.mjs does not make. A new sound goes in its list, or here.)
const BY_HAND = ['doomscream-cry', 'doomscream-drag', 'doomscream-fall', 'doomscream-soar',
  // Erebus's 38 (MISSING_ASSETS.md, Erebus, His recordings): the Chains, his blows, his beam's burn, his scream
  'nbburn', 'ncbite', 'ncfree', 'nchaul1', 'nchaul2', 'nchaul3', 'ncheavy', 'ncjingle1', 'ncjingle2', 'ncrattle', 'ncsnap', 'nhbodypunch', 'nhbodyslam', 'nhbonecrack', 'nhbonesnap', 'nhchop19', 'nhchop25', 'nhcleanstab', 'nhdagger',
  'nhdeeppunch', 'nhdisembowel', 'nhdistboom', 'nhdistimpact', 'nhheadexplode', 'nhhorrorstab', 'nhhugepunch', 'nhrip', 'nhscrewdriver', 'nhshovel', 'nhstabpunch', 'scare1', 'scare2', 'scare3', 'scare4', 'scare5', 'scare6', 'scare7', 'scare8'];

// The files that cannot travel with the source. Check before Vite replaces dist.
// A local preview can deliberately omit a group. Never publish one of those builds.
const problems = [];
const needed = (file, check, skip) => {
  try {
    const bytes = fs.readFileSync(path.join(here, 'public', file));
    if (!check(bytes)) throw Error('invalid file');
  } catch (e) {
    const message = 'public/' + file + ': ' + (e.code === 'ENOENT' ? 'missing' : e.message);
    if (skip) console.warn('Local preview only: ' + message);
    else problems.push(message);
  }
};
const starts = (magic) => (b) => b.toString('ascii', 0, magic.length) === magic;
const preview = (flag) => process.argv.includes(flag) && !process.argv.includes('--check-assets');
needed('music/purple.ogg', starts('OggS'));
needed('music/agnus-dei-x.ogg', starts('OggS'));
for (const file of ['ui/purple.webp', 'book/study-purple.webp', 'ui/rift.webp', 'book/study-rift.webp']) {
  needed(file, (b) => starts('RIFF')(b) && b.toString('ascii', 8, 12) === 'WEBP');
}
const wizard = ['standing 1h magic attack 01', 'standing 2h magic attack 01', 'standing block idle', 'standing idle', 'standing jump running', 'standing react death backward', 'standing react small from front', 'standing run back', 'standing run forward', 'standing run left', 'standing run right', 'standing sprint forward', 'standing walk back', 'standing walk forward', 'standing walk left', 'standing walk right'];
const beast = ['beast crawl', 'beast creep', 'beast run', 'beast leap', 'beast swipe', 'beast punch', 'beast roar', 'beast scream', 'beast idle'];
let wizardSource;
for (const id of ['wizard', 'brute']) {
  const required = id === 'wizard' ? wizard : [...wizard, ...beast];
  function checkClips(names) {
    const missing = required.filter((name) => !names.includes(name));
    if (missing.length) throw Error('missing animations: ' + missing.join(', '));
    return true;
  }
  needed('people/' + id + '.glb', (b) => {
    if (!starts('glTF')(b) || b.readUInt32LE(8) !== b.length) return false;
    const gltf = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
    if (!gltf.meshes?.length) return false;
    checkClips(gltf.animations.map((a) => a.name));
    if (id === 'wizard') wizardSource = b;
    return true;
  }, preview('--no-people'));
  needed('people/' + id + '.json', (b) => {
    const { clips } = JSON.parse(b);
    return checkClips(Object.keys(clips).filter((k) => clips[k].frames > 0));
  }, preview('--no-people'));
}
needed('people/portrait.webp', (b) => starts('RIFF')(b) && b.toString('ascii', 8, 12) === 'WEBP', preview('--no-people') || preview('--no-portrait'));
const moves = bossMoves(path.join(here, 'public/boss/moves'));
if (new Set(moves).size !== 3) throw Error('Expected stand, walk and run in public/boss/moves/moves.json');
for (const f of moves) needed('boss/moves/' + f, starts('Kaydara FBX Binary'), preview('--no-boss-moves'));
const automatic = SOUNDS.flatMap((s) => s.steps ? Array.from({ length: s.steps }, (_, i) => s.id + (i + 1)) : [s.id]);
const included = ['nrdeath', 'nrgrow', 'nrhunt1', 'nrhunt2', 'nrmid'];
for (const id of [...automatic, ...BY_HAND, ...included]) needed('audio/' + id + '.ogg', starts('OggS'), preview('--no-recordings'));
if (problems.length) {
  console.error('Not built. See MISSING_ASSETS.md for Mixamo, Sonniss and manual files.\n' + problems.join('\n'));
  process.exit(1);
}
if (process.argv.includes('--check-assets')) {
  console.log('Checked both characters, their animations, portrait, Hyperion and ' + (automatic.length + BY_HAND.length + included.length) + ' audio files.');
  process.exit(0);
}
// Generate only from the checked local Mixamo export. An incomplete preview
// or unsupported export must never request a missing compact variant.
const compactWizard = wizardSource && (await import('./tools/mobile-wizard.mjs')).buildMobileWizard(wizardSource);
execSync(`node "${path.join(here, 'node_modules/vite/bin/vite.js')}" build --config vite.config.mjs${mobilePreview ? ' --outDir shots/mobile-dist' : ''}`, {
  cwd: here, stdio: 'inherit',
  env: { ...process.env, VITE_MOBILE_WIZARD: compactWizard ? '1' : '0' },
});
if (compactWizard) fs.writeFileSync(path.join(dist, 'people/wizard-mobile.glb'), compactWizard);

const put = (from, to) => fs.cpSync(path.join(here, from), path.join(dist, to), { recursive: true });
put('LICENSE', 'LICENSE.txt');
// which recordings are there for the page to ask for (none, in a copy of this repo: see MISSING_ASSETS.md)
const audio = path.join(dist, 'audio');
fs.mkdirSync(audio, { recursive: true });
fs.writeFileSync(path.join(audio, 'manifest.json'), `${JSON.stringify(fs.readdirSync(audio).filter((f) => f.endsWith('.ogg')).map((f) => f.slice(0, -4)).sort())}\n`);
put('LICENCE-NOTES.md', 'LICENCE-NOTES.md');
// hand casting (src/hands.js): the tracker's own program, from the library as installed (its two models are in public/hands)
put('node_modules/@mediapipe/tasks-vision/wasm', 'hands/wasm');
// the destruction engine's own licence and the notices of what it is built on
put('vendor/three-avbd/LICENSE', 'LICENSE-three-avbd.txt');
put('vendor/three-avbd/THIRD_PARTY_NOTICES.md', 'THIRD_PARTY_NOTICES.md');
// the duel's scorekeeper (server/room.js), which Patch runs in every room of a release that carries it
put('server', 'server');

// the boss's moves: of Mixamo's files, only those the fight plays go out with the game (his stand, his walk, his
// run; the walk is src/titan-walk.js `WAY`). The rest are for the bench (`?moves`), and stay here; `--bench` keeps them all in the build.
const movesDir = path.join(dist, 'boss/moves');
if (!process.argv.includes('--bench') && fs.existsSync(path.join(movesDir, 'moves.json'))) {
  const keep = new Set(bossMoves(movesDir));
  for (const f of fs.readdirSync(movesDir)) if (f.endsWith('.fbx') && !keep.has(f)) fs.rmSync(path.join(movesDir, f));
}

let bytes = 0;
const walk = (dir) => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else bytes += fs.statSync(p).size;
  }
};
walk(dist);
console.log(`dist: ${(bytes / 1048576).toFixed(1)} MB`);
