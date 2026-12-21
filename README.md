---
kind: game
engine: three.js
---

# Small Magic

Explore Bellwater Vale, duel other wizards, challenge Hyperion and Erebus, or cast spells with a webcam.

### New in 2.22.1

Touch controls in Sandbox and Boss fights now use the spellbook’s gold medallions.
To cancel a spell while aiming, drag your casting thumb onto the **Cancel** banner
and release. Drag back off the banner to keep aiming.

### Mobile boss fights

On phones and tablets, open **Boss fights** to challenge Hyperion or Erebus by touch.
Each fight has its own spellbook and six shortcuts. Against Erebus, tap Guard to parry
or hold it to raise your shield. Drag while shielding to turn.

With Quality on Auto, the fight adjusts rendering to keep up with the action.
You can switch between touch and a controller during a fight. Duels still require a
controller or keyboard and mouse.

### Mobile Sandbox

On phones and tablets, choose **Sandbox** to play Bellwater Vale or Classic Meadow by touch.
Drag the stick to move, swipe to look and hold Cast to aim. Tap one of six shortcuts or open
the spellbook to choose a spell. Jump again in the air to dash up, or tap Drop to dash down.
Settings lets you change thumb placement, sensitivity and button size.

With Quality on Auto, Sandbox adjusts its rendering resolution and effects as you play.
Use a controller to switch to gamepad controls, then touch the screen to switch back.

### Bellwater Vale

Bellwater Vale is the default Sandbox. Follow the river from Copper Falls to the port of Saltwind,
explore eight destinations, bring down buildings and rewind the damage. Press **M** to travel.
On a controller, use **Xbox X** or **PlayStation Square**. Select **Classic Meadow** at the bottom
of the map to revisit the original world. Switching maps resets the world and keeps your spell keys and settings.

The title now looks out over Bellbridge. This update also improves automatic quality selection,
wizard shadows and the transition from title music to the sounds of the world.
See [Bellwater Sandbox](docs/bellwater-sandbox.md) for performance and destruction checks.

The duel supports friend matches, quick matches and practice against a rival. In Sandbox,
open the spellbook with Tab to choose from 24 spells. Reset with R to restore the world.

**The full game requires local assets.** Read [MISSING_ASSETS.md](MISSING_ASSETS.md) before building.
The licensed character files, animations and recordings stay out of Git.

## Playing

The duel:

| | Keyboard and mouse | Controller |
| --- | --- | --- |
| Move, aim | WASD, mouse | left stick, right stick |
| Jump, and again in the air | Space | bottom button |
| Dash: three, shown under your life, each back after a moment (upward with jump held) | Shift | right trigger |
| Ward | right button | left trigger |
| Vermilion (press or hold) | left button | right shoulder |
| Zeus's Spear (hold: you leap; let go to throw) | Q, or press the wheel | top of the four |
| Gaze (hold) | E | left shoulder |
| Cleave: taken up, then the left button draws its line: click, move, click to cut, or drag and let go | 1 (again: put away) | cross left, then right shoulder |
| Constellation: taken up, then the left button writes its circles: click, circle, click to fire, or drag and let go | 2 (again: put away) | cross up, then right shoulder |
| Change the view | V | press the right stick |
| Menu (the fight goes on against another player) | P | Start |

The sandbox:

| | Keyboard and mouse | Controller |
| --- | --- | --- |
| Move, look | WASD, mouse | left stick, right stick |
| Cast (hold for more) | left button | right trigger |
| Select a carried spell | 1 to 9 or the wheel | shoulders |
| The book of spells: every spell, and what each does | Tab opens it and it stays open. A click takes a spell up; Tab again, or a click off every spell, shuts it | the touchpad pressed (View on an Xbox pad) opens it and shuts it; the left stick or the d-pad steps from spell to spell; the bottom button takes one up, the right one shuts it |
| Put a spell on a key, or take up one that has no key yet | the right button held on a spell brings up the wheel of keys: flick to a key and let go, or press that key. A spell with no key asks which key as it is taken up | the left button of the four on a spell (or taking up one with no key) asks which key on the ribbons under the book: left and right choose, the bottom button is yes, the right one never mind |
| Turn a page of the book | the wheel, or a click at the foot of its list | d-pad left and right |
| Move a spell to another key, the book left open | hold the right button on it: the wheel of keys comes up round it, with what is on each key now. Flick to a key and let go. Or point at it and press that key | hold a trigger on it, push the right stick toward a key, let go of the trigger |
| Dash (upward with jump held) | Shift | right one of the four |
| Sprint, jump | Shift held on, Space | press the left stick, bottom button |
| The Cleave (spell 9) | click to stop time, then drag a line and let go; right button to put it away | right trigger, then right trigger held and the right stick; left trigger |
| Gather (key 8 as made) | face the sun and hold; let go and it falls | right trigger held; let go |
| Zenith (key 9 as made) | hold: a sun grows, then you are carried up; look where it should go and let go | right trigger held; aim with the right stick; let go |
| Purple (sandbox key 1 as made) | tap to fire, or hold to combine Red and Blue and release to fire | right trigger |
| Red (sandbox spellbook) | tap to fire, or hold to aim and release to throw the star | right trigger |
| The Gaze (in the book) | its mark lies on the ground where you point; press and hold, and the eyes open over it and stay open, the weight coming on in beats; let go and they shut; a quick press is one blow | right trigger held; let go |
| Zeus's Spear (key 2 as made) | press and hold: you leap and draw the spear back, and rune circles come on it one by one as it gathers; aim and let go to throw it; a quick press is a small one | right trigger held; aim with the right stick; let go |
| Nadir (in the book) | hold: power is gathered, then you go up past the clouds; look where to land and let go (or, let go on the way up, click again) | right trigger held; aim with the right stick; let go |
| Open or close the map | M | Xbox X or PlayStation Square |
| Reset the world | R | hold the top one of the four |
| Pause | P | Start |

What is shown on screen follows what was last used: the keys and mouse, or the controller's own marks. Menus work
with either. Two players need Patch (rooms are Patch's: `src/net.js`), so a match is tried there, on a version's
test link; locally the title offers practice and the sandbox.

Fire and wind are gathered while held and thrown when let go. Frost and growth pour for as long as they are held.
The explosion is held until it goes; the singularity stays open while held; the tornado follows where you aim.
Time: a press stops everything where it is (you walk on); held, time winds back and what was broken mends; a press
lets it go again from there.
The Settings menu on the title and pause screens lets you mute sound, adjust the volume and change mouse sensitivity. The game remembers your choices.

Settings also has Quality: auto, low, medium or high. It is how much of the world a machine is given to draw: the
picture's size and smoothing, how many of the trees' leaves and the blades of grass, how fine the shadows are and
how often they are made (`src/quality.js`). High is all of it. At auto, which is how it is made, the game finds the
measure for itself while it loads: it draws some frames at high, times them, and steps down while they take too
long (under a second on a slow machine). Where that gave less than high it says so once, small, as play begins.
It can be changed at any time, and changes at once. For looking into it the address can say: `?q=low`, `?q=medium`,
`?q=high`, and `?qv=leaves:0.5,shadow:2048` to set single things.

And Settings has Frame rate: shown, a small count of the frames in a second stands in the corner under the control hints. As made
it is hidden.

## For agents: read this before changing or publishing it

Read [MISSING_ASSETS.md](MISSING_ASSETS.md) first. The full build requires both Mixamo characters,
the wizard portrait, Hyperion’s three movements and 198 local audio files. The Sonniss fetch command
makes 156 cuts. The other 42 need separate preparation. Keep all of these files out of Git.
A full build prepares a smaller wizard from the same local export for mobile play. The generated
`dist/people/wizard-mobile.glb` stays inside the game build and out of Git.
Run `node build.mjs --check-assets` to check the full list. The guide also covers local previews and making the first portrait.

## Building and running

```sh
npm install
npm run build      # writes dist/, with the licence files and the list of recordings that are there
npm run serve      # serves dist/ at http://127.0.0.1:5550/
```

Node 20 or later. `dist/` is what is published: `index.html` at its top, every path relative, nothing from other hosts.

## How it is made

| Where | What |
| --- | --- |
| `src/main.js` | the page: loading, the title and its menus, the one clock, pause, what is drawn each frame |
| `src/duel.js`, `src/duel-hud.js`, `src/net.js` | the duel: its rules, both wizards and the rival's mind; what is shown of it; another player over Patch's rooms |
| `src/wizard.js`, `src/wall.js`, `src/stroke.js` | the figure and how his moves are mixed; the wall of stone; lightning |
| `src/menu.js`, `src/pads.js`, `src/music.js` | the menus, a controller's marks, the title's music, Gather's choir, Zenith's anthem and Doom's cue |
| `src/quality.js` | the measures of quality (low, medium, high) and what each is made of; `regrade` and `findGrade` in `src/main.js` change it and find it |
| `src/vale/` | Bellwater terrain, districts, travel map and destruction |
| `src/meadow/world.js`, `src/structures.js` | the meadow, its trees, and the hamlet built piece by piece; `world.dig`, `gash` and `cap` are the ground being dug, a ravine cut and a hilltop taken off; `world.slide` moves what was taken off, as blocks worked out by hand, not by the engine; grass rides them (`PLACE` in `src/grass.js`) |
| `src/spells.js` | casting; `blast.js`, `hole.js`, `twister.js`, `cleave.js`, `gather.js`, `zenith.js`, `doom.js`, `domain.js`, `nadir.js`, `giant.js` are the explosion, the singularity, the tornado, the Cleave, Gather, Zenith, Doom, the Shrine (pmar's: a dome that cuts all that stands in it, on a floor of black water), Nadir (whoever casts it goes up past the clouds and comes down as the blow), and the Colossus (a fourteenth spell, not finished: a giant who brings his staff down; only with `?colossus` in the address) |
| `src/time.js` | the spell of time: what is written down as the world runs, and how it is put back |
| `src/fire.js`, `src/flames.js`, `src/billows.js`, `src/fx.js` | fire that spreads, its flames, an explosion's billows, and every particle |
| `src/ruin.js`, `src/physics/`, `vendor/three-avbd` | destruction: what breaks, the engine that works it out, and what rests until it is touched; where the ground is dug its solid floor is laid again as tiles (`relay`), and sods and clods are thrown out as pieces (`heave`) |
| `src/sound.js` | all sound: spells, fire, footsteps, the place, and how it answers what is done to it |
| `src/staff.js`, `src/sigil.js`, `src/page.js`, `src/hud.js` | the staff, the rune circles, the finishing pass over the picture, and the spell bar |
| `src/book.js`, `src/notes.js`, `public/book/` | the book of spells: the notebook of the wizard who made them. On its left page his list of every spell there is, twenty to a page; on its right his study of the one pointed at (what it does, how it is cast, its own circle in ink, his drawing, and his margins); under it those the staff carries, on ribbons; in the list a carried spell has its key on its bead. The staff carries as many as there are keys (1 to 9), and each can be moved to another key. A spell is tied to a key by the wheel of keys, a paper wheel that comes up round it with the keys about it: to ask which key, when a spell that has none is taken up, or held up by the right button to move one. What it says plainly of a spell is written with the spell, in `SPELLS` (`src/spells.js`: `says`, `cast`), and so is which nine are carried (`bar`); what he scrawled is in `notes.js`; the book, his drawings (`study-<key>.webp`) and doodles are pictures, and his hand is a face (`DrSugiyama-Regular.ttf`). A spell with no drawing or notes yet has a clean page |

Address flags, for looking at one thing: `?sandbox`, `?bot=0..1` (the rival's skill), `?asleep` (he stands still),
`?rules=<name>` (`SETS` in `src/duel.js`), `?first` (first person), `?bare` (no recordings), `?nosound`, `?noruin` (nothing to break),
`?shot` (nothing drawn over the picture), `?capture` (no clock: `window.lab.step(dt, n)` advances it),
`?keys=8` (the staff has so many keys and no more) and `?leaf=4` (so many spells to a page of the book of spells): the
book as it is when there are more spells than keys, and more than a page of them, which there are not yet; not for players.

## Tools

All run the built page in a headless, muted browser that never takes the mouse (`CHROME` names the browser to use).

| | |
| --- | --- |
| `tools/cast.mjs` | casts spells with the clock stepped by hand, for stills and films; `--sound` puts the sound on the film |
| `tools/nadir-perf.mjs` | times a cast of Nadir frame by frame, and what each part of it costs |
| `tools/hear.mjs` | writes down what would be heard, with no sound card: a WAV, a picture of it, loudness by the second |
| `tools/gaps.mjs` | plays in real time and reports any frame slower than 30 ms, and any error |
| `tools/screens.mjs` | a still of each screen: loading, title, playing, paused |
| `tools/book-keys.mjs`, `tools/book-pad.mjs` | the book of spells, by the keys and mouse and by a pretend controller: that it opens and stays, steps or points from spell to spell, takes a spell up, asks which key for one that has none, moves a spell to another key (the wheel of keys; on a pad the ribbons), is put away by the menu, is kept shut by the Cleave, and keeps what is carried for the next visit |
| `tools/scene.mjs` | plays a list of casts and writes down every change of state (what fell, what broke): for checking a sequence, above all time wound back and let go. Needs `npm run serve` |
| `tools/firebench.mjs` | keeps one patch alight and takes stills from 45 m to inside it: where fire is judged. Needs `npm run serve` |
| `tools/sounds.mjs` | the recordings: `fetch`, `check`, `cut`, `list` |
| `tools/wizard.py`, `tools/portrait.mjs` | make the wizard's file from Mixamo's (Blender), and take his portrait |
| `tools/duel-check.mjs`, `rules-check.mjs`, `wall-check.mjs`, `move-check.mjs`, `pad-check.mjs` | play the duel by its rules, headless, and say what happened. Need `npm run serve` |
| `tools/rig.mjs`, `tools/duel-net-check.mjs` | two players on one PC, and a check of a whole match between them. Only for those with a checkout of Patch's own game host (`PATCH_REPO`) |

## Licence

The game is under the Patch licence (`LICENSE`): anyone may play, read and remix it on Patch, with credit, and nobody
may take it or a remix of it off Patch without leave. Versions up to 2.2.1 were published under MIT. Work by others
inside it keeps its own licence. What everything is and where it came from: `LICENCE-NOTES.md`. Credits: `public/CREDITS.md`.
