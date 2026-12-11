// Builds the block's demo into dist/ (index.html at the top) with the files it loads and their licences:
// `npm install`, then `npm run build`.
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SOUNDS } from './tools/sounds.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(here, 'dist');

// The boss's stand, walk and run are Mixamo's files, which are not in this repo (MISSING_ASSETS.md, Hyperion's moves).
// A build without them still runs, but Hyperion stands as he was made, arms out, and never walks or runs: 2.10.4 went
// out to players like that. So no build is made without them, unless it is asked for: `--no-boss-moves`.
const bossMoves = (dir) => {
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'moves.json'), 'utf8'));
  const files = new Map(list.groups.flatMap((g) => g.moves).filter((m) => m.file).map((m) => [m.id, m.file]));
  const WAY = 1; // (the walk the fight plays: src/titan-walk.js `WAY`)
  return [list.walks?.[WAY]?.idle, list.walks?.[WAY]?.walk, list.run?.id].map((id) => files.get(id)).filter(Boolean);
};
{
  const dir = path.join(here, 'public/boss/moves');
  const gone = fs.existsSync(path.join(dir, 'moves.json')) ? bossMoves(dir).filter((f) => !fs.existsSync(path.join(dir, f))) : [];
  if (gone.length && !process.argv.includes('--no-boss-moves')) {
    console.error(`\nNot built: Hyperion's moves are missing from public/boss/moves/:\n${gone.map((f) => `  ${f}`).join('\n')}\n`
      + 'Without them the boss stands still with his arms out and never walks or runs.\n'
      + 'They are Mixamo\'s and are not in this repo: MISSING_ASSETS.md, "Hyperion\'s moves", says how to get them.\n'
      + 'To build without them all the same (never for a release): node build.mjs --no-boss-moves\n');
    process.exit(1);
  }
  if (gone.length) console.warn(`Built without Hyperion's moves (${gone.join(', ')}): he will stand still. Not for a release.`);
}
// The recordings are not in this repo either (MISSING_ASSETS.md, The recordings). A build without them still runs, and
// whatever has no part made in code is silent: 2.10.20 went out to players without Blue's six, and Blue made no sound.
// So no build is made unless every one of them is there, unless it is asked for: `--no-recordings`.
// (BY_HAND: those tools/sounds.mjs does not make. A new sound goes in its list, or here.)
const BY_HAND = ['doomscream-cry', 'doomscream-drag', 'doomscream-fall', 'doomscream-soar',
  // Erebus's 38 (MISSING_ASSETS.md, Erebus, His recordings): the Chains, his blows, his beam's burn, his scream
  'nbburn', 'ncbite', 'ncfree', 'nchaul1', 'nchaul2', 'nchaul3', 'ncheavy', 'ncjingle1', 'ncjingle2', 'ncrattle', 'ncsnap', 'nhbodypunch', 'nhbodyslam', 'nhbonecrack', 'nhbonesnap', 'nhchop19', 'nhchop25', 'nhcleanstab', 'nhdagger',
  'nhdeeppunch', 'nhdisembowel', 'nhdistboom', 'nhdistimpact', 'nhheadexplode', 'nhhorrorstab', 'nhhugepunch', 'nhrip', 'nhscrewdriver', 'nhshovel', 'nhstabpunch', 'scare1', 'scare2', 'scare3', 'scare4', 'scare5', 'scare6', 'scare7', 'scare8'];
{
  const dir = path.join(here, 'public/audio');
  const need = [...SOUNDS.flatMap((s) => (s.steps ? Array.from({ length: s.steps }, (_, i) => `${s.id}${i + 1}`) : [s.id])), ...BY_HAND];
  const gone = need.filter((id) => !fs.existsSync(path.join(dir, `${id}.ogg`)));
  if (gone.length && !process.argv.includes('--no-recordings')) {
    console.error(`\nNot built: recordings are missing from public/audio/ (${gone.length} of the game's ${need.length}):\n  ${gone.join(', ')}\n`
      + 'Without them what they are the sound of is silent in the game.\n'
      + 'They are not in this repo: MISSING_ASSETS.md, "The recordings", says how to get them (node tools/sounds.mjs fetch).\n'
      + 'To build without them all the same (never for a release): node build.mjs --no-recordings\n');
    process.exit(1);
  }
  if (gone.length) console.warn(`Built without ${gone.length} recordings (${gone.join(', ')}): they will be silent. Not for a release.`);
}
execSync(`node "${path.join(here, 'node_modules/vite/bin/vite.js')}" build --config vite.config.mjs`, { cwd: here, stdio: 'inherit' });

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
