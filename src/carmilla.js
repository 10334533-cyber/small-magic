// Carmilla of the Crimson Court: called into the meadow as the others are, and as much against them.
//
// A countess of the old blood, tall and still: pale gold hair to her hips under a low crown of black iron thorns, red
// eyes, a white cape with its hem gone crimson, her forearms and her hands red to the elbow. She does not hurry. She
// goes over the grass as over a floor, one hand at her waist; what she does, she does as a dance is done, and
// when she is struck at she is not there: she goes to mist and stands somewhere else.
//
// Held, the words are said, a line at a time, and the last is her name. Hold on, and the eye is taken: the ground
// ahead darkens and is wet, a round of it; she is lifted out of it, her arms crossed on her breast, her head bowed.
// She lifts her head and opens her eyes. "Kneel." Her arms are thrown open, and what was round her goes up as bats.
//
// As she is first, she fights with her hands and with what she has drunk:
//   near    her claws, as a waltz: one, two, and a turn all the way round (a ring on the ground says how far);
//   with a partner: one of her court comes to her out of mist, masked; she gives him her hand, and they turn across
//           the ground at whoever she is against, round and round, a ring going with them; then he turns her out of
//           his hand at them, and is mist;
//   mid     a lunge, a blade of blood in her hand, down a lane marked on the ground;
//   far     needles of blood hung over her shoulder and thrown one after another; or she lifts her hand and it
//           rains: marks about them, and a spear falls on each;
//   struck  hard, she goes to mist, and is beside them or behind.
// Brought to half she is not brought lower: the Crimson Court. Her life is made more, and the night comes down and
// stays until she is brought down. A red moon; the day all but out; rose petals falling out of the sky. Where they
// stand is a ballroom's floor now, a great round of it: dark wood, laid in chevrons, polished, a thin line of gold
// round its rim and a rose drawn fine in gold at its heart, nothing more; the grass under it is gone for as long. On the floor, dancers everywhere, turning; and one light, from over them, on whoever she is
// against, that goes where they go. Round the floor, outside it, her court sits and watches: rows of them, each row
// higher than the one before it, hooded and masked; they clap, some stand when a blow lands, and they throw roses
// onto the floor. Nobody goes among them: the floor is where it is fought. From here she is two things, turn about.
//   Among them. She is mist, and is one of the dancers (as in her hall: its eyes red now and again). One of them near
//     whoever she is against stops, draws, its eyes alight; a round is marked under them (it follows, and stops); and
//     the cloak is thrown off, bats, and it is she, there, plainly, a breath before she strikes: a lunge down a lane
//     told at that moment, or, close, her claws all the way round. Then her curtsey: when she is to be struck. And
//     the waltz with a partner; and her bite.
//   Aloft. She goes over backward, heels over head, away from them; wings open from her back, a bat's, and she
//     hangs in the air on them; and the cup is in her hand. What is in it stands out of it in streams and does as she
//     wills: they lash on marked rounds, they go as spears down a marked lane, needles, the rain. Two or three of
//     these; then she draws it all about her, a ball of it with her in it; and out of the ball go streams of it, one
//     after another, a way apart, each turning after whoever she is against as it flies. Then it breaks, and she
//     comes down.
// The cup is hers only aloft: on the ground her hands are empty, or hold a blade drawn out of nothing.
// The waltz. As she is first: she holds out an arm, and one of her court is there at the end of it, drawn in by the
// hand to dance with her. As the Court: she takes a pair of her dancers as they dance, drinks one of them, and
// dances with the one that is left. They turn across the floor at whoever she is against, in three time, rising
// and falling, she once round under his hand. If it touches them: she puts them from her with one arm; turns on
// her partner, her mouth at his throat, and is mended by him; casts what is left of him aside; and comes for them.
// Then it is her dance: close, her arm round them and their hand held high in hers, she over them and they bent
// back, twice round, and in the middle of it she lays them back over her arm, her mouth near their throat. Then
// she throws them up, the eye drawn back to take it all in, and what she has drunk goes through them from every
// side as they hang there.
//
// And her own: the Masquerade. "Shall we dance?" A hall is raised about them, and there is no way out of it: a round
// room, columns and tall windows with a red moon in one of them, crimson hangings, a dome, lights hung from it; the
// ground in it a floor, a rose inlaid at its heart; and on it a court of dancers, hooded, cloaked in crimson and in
// midnight, each in a pale mask, in pairs, turning as they go round. It is shown as a film shows it, black bars
// over and under: the hall going up; she, close, curtseying, lifting a mask to her face; she turning into the
// dance, and gone into one of them; the floor, all of them alike. Then the eye is given back. From among them she
// comes at whoever she is against: the dancer that is she draws a blade, its eyes red; a lane is marked; she is
// herself for the length of a lunge and a curtsey; and then she is another of them. The others draw on them too as
// they pass. A dancer struck is mist and bats, and there is one fewer to look among. She, struck among them, is
// found: her mask breaks, every dancer goes up at once, and she kneels a while, open. Not found, the dance ends of
// itself, and she is mended by it.
//
// Against another in the meadow she does all but the Masquerade (it is for whoever plays). Brought down, she kneels,
// looks up once, and is bats.
import * as THREE from 'three';
import { onlyShown } from './cull.js';
import { loadBody } from './lize-body.js';
import { createStatus, hostile, reachOf, segReachOf } from './entities.js';
import { AIR } from './air.js';
import { flow, makePose, copyPose, mixPose, easeSnap, turnToward, lagged, smooth01, makePassage, passageBegin, passageFrame, makeAuthored, authoredBegin, authoredFrame, authoredEnd, authoredOn } from './motion.js';
import { PLACE } from './place.js';
import { createGashes } from './gashes.js';
import { createFeet } from './feet.js';
import { createDancers } from './carmilla-dancers.js';
import { createWatchers } from './carmilla-watchers.js';

// ---- art: her dancers and those who watch her Court. 1: each dancer a person in dress, masked, made in Blender
// (tools/carmilla-dancer-model.py -> public/models/carmilla-dancer.bin), drawn by src/carmilla-dancers.js with the
// same numbers a dancer is given here; 2: and the Court's watchers modelled of the same cloth, sat three ways, posed
// in their shader (-> public/models/carmilla-watcher.bin, src/carmilla-watchers.js); 0: the cones with a ball for a
// head and the watchers of a lathe and a disc, made below as they were. "Remet" is this one line ----
const DANCER_ROUND = 2;
import { createHall, HALL_ANCHORS } from './carmilla-hall.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const TAU = Math.PI * 2, clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp;
const ease = (u) => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const smooth = (x, a, b) => THREE.MathUtils.smoothstep(x, a, b);
const wrap = (a) => a - Math.round(a / TAU) * TAU;
const rnd = (s = 1) => (Math.random() - 0.5) * 2 * s;
const put3 = (v, x, y, z) => { v[0] = x; v[1] = y; v[2] = z; };
const UP = V(0, 1, 0), ZED = V(0, 0, 1);

// (how tall she stands, m; her life; how far ahead of whoever calls her she comes)
const S = 1.08, TALL = 1.86, ANKLE = 0.105, LIFE = 21600, AHEAD = 12;
/** How much of what each of her blows is written to take it takes: three times (asked for, with her life twice what it was). Every blow of hers goes by `deal`, or says it for itself where she has someone in her hold. */
const MIGHT = 3;
// Her claws leave three gashes of blood in the air along the way her hand went (gashes.js); false: as they were, none.
const CLAW_BLOOD = true;
// (how much further out from her middle than her fingers' ends the gashes are drawn: the arc her claws cut, made great)
const CLAW_REACH = 1.6;
// (brought to half, her life is made so many times what it was)
const SECOND = 2.5;
const WORDS = ['The court is in session…', '…and its lady is thirsty.', 'Carmilla'];
const SAID = [0.35, 1.2, 2.0], COMMIT = 2.4;
// (her coming, s after the last word: the ground wet; she is lifted; her eyes; the word; her arms open; she stands; the eye given back)
const BEAT = { pool: 1.3, rise: 1.45, risen: 3.4, eyes: 4.2, word: 5.1, burst: 5.9, pose: 6.5, free: 7.5 };
// (how fast she comes on between one thing and the next: as she is first, as fast as Lize runs; as the Court, faster)
const GRAV = 26, WALK = 7.5, GLIDE = 8.4, ORB_TIMES = 3;
// (how her claws and her lunge go, and how one thing of hers gives way to the next: "inspire toi du dernier boss du
// parent pour la fluidité des attaques", 2026-12-05. Each has a value that puts that part back as it was before,
// written after it: "remet" is one of these lines.)
//   KEYED      her claws and her lunge posed along curves through keys, the stroke an arc going on past where it strikes
//              ({ claws: false, lunge: false }: one pose a stage, reached by the springs, as before)
//   HANDOFF    s over which what she was doing is handed to what follows it: [between two things, between two beats of
//              one] ([0, 0]: at once)
//   SNAP_UP, SNAP_DOWN  s over which the springs stiffen and soften across a change; at once in a blow (0, 0)
//   LOOKAHEAD  how much of a recovery leans toward the tell of the next of a string, when there is one (0)
//   TRAVEL     the lunge's end eased over its last frames, to the same ground: { frames, end speed m/s } ('old': 34 to
//              5.1 m/s in one frame)
//   TURN_MOST  degrees a second her body may turn in her lunge, begun gently over TURN_IN s, her head and chest round
//              first and her hips after; where she aims is not changed by it (Infinity, 0)
//   LUNGE_PAST whoever her lunge strikes is thrown off her line, and she goes on past them (false: driven along it with her)
//   OPEN_ARMS  her arms opened in her coming one after the other, each its own way, still moving (false: mirrored, held)
//   RAKE       the first stroke of her claws a rake from over her head down to near the ground before her, she bowed
//              over it (false: it crosses in front of her as the second does)
const KEYED = { claws: true, lunge: true }, HANDOFF = [0.12, 0.06], SNAP_UP = 0.04, SNAP_DOWN = 0.08, LOOKAHEAD = 1;
const TRAVEL = { frames: 5, end: 11.4 }, TURN_MOST = 720, TURN_IN = 0.08, LUNGE_PAST = true, OPEN_ARMS = true, RAKE = true;
// (what is never handed over nor softened: her paired things, whose held poses were set to the centimetre; and, by
// thing, the stage that is a blow, which must stay a whip)
const PAIRED = new Set(['waltz', 'bite', 'snare', 'masquerade']), STRIKE = { claws: 'cut', lunge: 'go', dive: 'go' };
// (her passages: "ajoute des animations de transition en général, pour fluidifier les animations", 2026-12-06. Each has
// a value that puts the old back, written after it.)
//   PASSAGE      what one thing of hers ends in carried to what follows along a passage (src/motion.js `passage`): hips
//                first, chest after, hands last, head ahead, her weight settled at its middle, an elbow carried round
//                and never through; as long as her hands have far to go, between `least` and `most` s; in place of
//                HANDOFF's fade, over the same frames that follow (none added) and never into a blow nor a paired thing
//                (null: HANDOFF as before)
//   PASSAGE_BEAT the same between two beats of one thing (her claws, her lunge) (null: HANDOFF[1] as before)
//   PASSAGE_HIT  the same into her flinch or her stumble, short and with no hand left behind, so a blow of theirs is
//                answered at once ("plus de force derriere les coups") (null: PASSAGE)
//   THROW_DONE   the snare's throw carried through: her claw swung forward through the moment they are let go and on
//                down to her ease along keys, inside the reel's last tenth and the 0.4 s after (false: one frame at 46)
//   TAKEOFF_KEYS her arms carried from her crouch up over her head along keys as she leaves the ground, each on its own,
//                the left a breath behind the right, the elbows turned out and back as the hands go over, into what
//                BODY.takeoff has them do (false: BODY.takeoff's flip from its first frame, at 24)
const PASSAGE = { least: 0.12, most: 0.15, per: 0.16, settle: 0.035, lag: { hips: 0, hipTurn: 0, spine: 0.08, chest: 0.15, neck: 0.05, head: -0.2, armL: 0.3, armR: 0.3 } };
const PASSAGE_BEAT = { least: 0.06, most: 0.06, per: 0.08, settle: 0, lag: { hips: 0, hipTurn: 0, spine: 0.05, chest: 0.1, neck: 0.05, head: -0.2, armL: 0.2, armR: 0.2 } };
const PASSAGE_HIT = { least: 0.06, most: 0.1, per: 0.06, settle: 0, lag: { hips: 0, hipTurn: 0, spine: 0, chest: 0, neck: 0, head: 0, armL: 0, armR: 0 } }, HIT_KINDS = new Set(['flinch', 'stumble']);
const THROW_DONE = true, TAKEOFF_KEYS = true;
// (AIR-M2: in her flip, her left hand is carried up and over her head this far out to her side at the middle of its way up, so
// that it never passes close in front of her shoulder, where the elbow folded tight and her forearm turned over 105 degrees
// in one frame (0: up in front of her shoulder, as before))
const TAKEOFF_WIDE = 0.3;
// (the snare's throw, her right claw: through the reel's last 0.1 s and into 'done'; the way of its elbow)
const THROW_REEL = [[0, [-0.5, 1.5, -0.3]], [0.7, [-0.5, 1.5, -0.3]], [0.86, [-0.38, 1.44, 0.16]], [1, [-0.2, 1.32, 0.56]]];
const THROW_DONE_AT = [[0, [-0.2, 1.32, 0.56]], [0.06, [-0.1, 1.2, 0.8]], [0.16, [-0.16, 1.04, 0.62]], [0.36, [-0.34, 0.92, 0.18]]];
const THROW_BEND = [[0, [-1, 0.2, -0.6]], [0.5, [-1, -0.05, -0.25]], [1, [-1, -0.3, 0.1]]], THROW_DONE_BEND = [[0, [-1, -0.3, 0.1]], [0.36, [-1, -0.4, -0.5]]];
// (taking off: each hand on its own keys over the flip's first 0.2 s, x as that arm stands (no mirror): from where her
// crouch left it (the first key, taken as she leaves the ground) back past her hip and up over her head; the elbow out
// and back as it goes over; laid on what BODY.takeoff writes, which has the last word by 0.2 s)
const TAKEOFF_ARM_R = [[0, [-0.4, 0.83, -0.27]], [0.4, [-0.36, 1.05, -0.36]], [0.75, [-0.32, 1.5, -0.32]], [1, [-0.3, 1.75, -0.26]]], TAKEOFF_BEND_R = [[0, [-1, -0.2, -0.6]], [0.5, [-1, 0.05, -0.75]], [1, [-1, 0.3, -0.5]]];
const TAKEOFF_ARM_L = [[0, [0.3, 0.93, -0.08]], [0.4, [0.29, 1.12, -0.12]], [0.75, [0.27, 1.45, -0.16]], [1, [0.26, 1.65, -0.14]]], TAKEOFF_BEND_L = [[0, [1, -0.3, -0.5]], [0.5, [1, 0, -0.8]], [1, [1, 0.3, -0.5]]];
// (her lunge going past: how hard whoever it strikes is thrown off her line, and along it; how far past them she ends)
const PAST_SIDE = 9, PAST_ALONG = 4, PAST_GAP = 0.8;
// ---- D: her whole body in what she throws, and in what is done to her ("y a beaucoup de tpose … les animations doivent
// être bien fluides, et même pendant son moveset", 2026-12-04; "elle bouge trop comme une poupée", 2026-12-02). No clock
// of any of it is moved: every stage begins, every throw leaves and every aim stops on the frame it did. Each with the
// value that puts it back as it was, after it.
//   BODY        by thing, the whole of her in it: the wind-up turned away from them and the throwing side lifted, the throw
//               going through her (hips, chest, shoulder, hand, her head first on them), the other arm against it, a follow
//               past it, each needle of a volley a beat of her; her lashes conducted, her spout a held line that breathes
//               and tightens to each jet; curled in her ball, alive; her arms raised unevenly into the Court; her dive a
//               gather that tightens to the going; her takeoff's arms each their own (each false: the old poses, one arm
//               working and the rest of her standing, kept beside)
//   REACH_BODY  aloft, how much of the angle down to them her body is bent by as she throws or swoops at them (0)
//   FLINCH_OVER struck (her flinch) or tripped (her stumble): what she was doing kept and let go over its seconds, the blow
//               laid over it, with a step of her body, her head thrown, the struck side giving (false: the flinch's pose
//               alone, a nod; what she was doing handed over in 0.12 s)
//   ALIVE_HELD  how much louder what is alive in her is where what she does holds still a while: breath, her hands'
//               drift, her head on them (0)
//   DIVE_PAST   her dive goes through: whoever it takes is dealt one blow that throws them off her line to their side, and
//               she goes on past them (false: driven along it with her, and she comes down on them)
//   DIVE_EASE   the dive's end and the takeoff's flip eased over their last frames to the same ground: { frames, end speed
//               m/s, more drag in the dive's rise, more drag in the takeoff's rise } ('old': ×0.2 and ×0.3 in one frame)
//   ORB_KEPT    her ball's melt kept on it to the end of her act (false: it springs back to six times its melted size as she
//               falls, stance setting the melt to nothing)
const BODY = { needles: true, rain: true, lash: true, spout: true, orb: true, court: true, dive: true, takeoff: true };
const REACH_BODY = 0.7, FLINCH_OVER = true, ALIVE_HELD = 1.5, DIVE_PAST = true, DIVE_EASE = { frames: 5, end: 11, up: 0.4, rise: 4.6 }, ORB_KEPT = true;
// (and with them, two more stages that are a whip, never eased into: her needles' throw; her flinch, the blow laid over at once)
if (BODY.needles) STRIKE.needles = 'throw';
if (FLINCH_OVER) STRIKE.flinch = 'struck';
// ---- SEEN: her whole body in what she casts and in her lunge's coil, large enough to be read from whoever plays at 9 to
// 13 m, and passages of her own between the things she strings most ("je vois pas trop la diff entre les deux takeoff",
// 2026-12-06, of a smoothing of a few degrees; "inspire toi du dernier boss du parent pour la fluidité des attaques",
// 2026-12-05). No clock of any of it is moved: every stage begins, every throw leaves, every aim stops and every blow is
// judged on the frame it did, and from where she stood; what steps is her legs only, under a root that does not move.
// Each false puts that part back as it was (BODY's, D's):
//   needles   she winds away from them with all of her: a step back of the foot under her throwing hand, down into
//             her knees, her hips back and turned away, her back arched and leant over that side, the hand drawn up
//             behind her shoulder, the other out before her at them; the throw from her legs through hips, chest,
//             shoulder, hand, one after the other, she leaning the other way; on past it, low across her, and the
//             back foot stepped through after it (on the ground; aloft as D has it)
//   rain      she gathers low, arms crossed before her, a foot stepped out wide; rises, her right arm swept out and up
//             over her in a great arc, the left out low the other way, leant from it, still rising as she calls; and
//             at the call cuts it down across her, bowed deep
//   lash      a foot set back and out, her head going with each fall; all the rest as D's (her chest, spine, hips, how far
//             she is sunk, both hands), to the millimetre, for what is in her cup goes out of it from there ("la lethalité …
//             tel quel"); her lashes' falls and her snare are found to change by a frame with the smallest difference in
//             what came before them, as they do on main from one load to the next, and every part of SEEN takes its share
//   spout     the back foot stepped back and out, her free arm drawn back behind her hip, her head on them; all that carries
//             her cup as D's, to the millimetre, for the jet's harm goes out from it
//   coil      her lunge's coil deeper: the back foot stepped back, hips back and low, chest wound round and bowed over
//             her front knee, the blade drawn far behind her hip, the other hand out at them; the dart, the flourish
//             and the lean before it begun from there
//   passages  her own passages over the next thing's tell where she strings them most (SEEN_PASS): the weight carried
//             over and settled, the turn's momentum carried on before it winds back, each hand out round an arc
const SEEN = { needles: true, rain: true, lash: true, spout: true, coil: true, passages: true };
// (her lunge's coil, SEEN.coil: where the blade hand is drawn to, and the other; its elbow; how far down, how far round)
const COIL_R = [-0.5, 1.0, -0.36], COIL_L = [0.08, 1.36, 0.5], COIL_RB = [-0.6, -1, -0.2], COIL = { sunk: 0.3, chest: [16, -50, 14], hipTurn: -26, head: [-10, 60, -8], hips: [-0.08, -0.1], spine: 6 };
// (and where her feet stand in it, as she faces, [left, right], m: the right stepped back)
const COIL_FEET = [[0.11, 0.08], [-0.15, -0.42]];
const LUNGE_GO_R_SEEN = [[0, COIL_R], [0.35, [-0.54, 1.2, 0.06]], [0.7, [-0.26, 1.34, 0.62]], [1, [-0.08, 1.32, 0.9]]];
const LUNGE_GO_L_SEEN = [[0, COIL_L], [0.4, [0.4, 1.26, 0.14]], [1, [0.3, 1.1, -0.4]]];
const LUNGE_GO_RB_SEEN = [[0, COIL_RB], [0.35, [-0.4, -1, 0.1]], [1, [-1, -0.3, 0.1]]];
const LUNGE_TURN_R_SEEN = [[0, [-0.08, 1.32, 0.9]], [0.45, [-0.54, 1.38, 0.3]], [1, [-0.48, 1.04, -0.3]]];
const LUNGE_TURN_L_SEEN = [[0, [0.3, 1.1, -0.4]], [0.45, [0.46, 1.2, 0.08]], [0.75, [0.26, 1.32, 0.42]], [1, [0.1, 1.36, 0.48]]];
// (SEEN.needles, on the ground: the throwing hand, x toward its own side, from drawn back behind her shoulder up over it and
// down before her at them; where the follow carries it, low across her to her other hip; the other hand out before her at
// them, then swept back past her hip; her feet [throwing side, other] as she winds, and as the back one steps through)
const NEEDLE_WIND_SEEN = [0.4, 1.72, -0.2], NEEDLE_THROW_SEEN = [[0, NEEDLE_WIND_SEEN], [0.3, [0.32, 1.8, 0.02]], [0.65, [0.12, 1.56, 0.42]], [1, [-0.04, 1.3, 0.6]]];
const NEEDLE_FOLLOW_SEEN = [-0.3, 0.9, 0.38], NEEDLE_SIGHT = [-0.4, 1.18, 0.42], NEEDLE_BACK = [-0.34, 1.02, -0.26];
const NEEDLE_FEET = [[0.24, -0.33], [-0.08, 0.06]], NEEDLE_FEET_THROUGH = [[0.1, 0.14], [-0.08, 0.06]];
// (SEEN.rain: her right hand along its arc, in shares of the 0.7 s it calls them: crossed low before her, out at her side,
// up over her head; the left the other way, low and out behind; her feet, the right stepped out wide)
const RAIN_R = [[0, [0.1, 0.95, 0.3]], [0.3, [0.12, 0.92, 0.32]], [0.5, [-0.52, 1.28, 0.2]], [0.68, [-0.46, 1.72, 0.12]], [0.85, [-0.36, 1.86, 0.1]], [1, [-0.34, 1.86, 0.12]]];
const RAIN_L = [[0, [-0.06, 0.98, 0.3]], [0.3, [-0.04, 0.98, 0.3]], [0.6, [0.5, 0.98, -0.04]], [1, [0.5, 1.02, -0.14]]];
const RAIN_FEET = [[0.1, 0.02], [-0.5, -0.08]];
// (SEEN.lash and SEEN.spout: her feet, the right set back and out, no further than her legs reach with her hips as D's
// keep them (her cup's shoulder may not move, see SEEN); the free hand in the spout drawn back behind her hip)
const LASH_FEET = [[0.12, 0.04], [-0.17, -0.05]], SPOUT_FEET = [[0.1, 0.05], [-0.15, -0.07]], SPOUT_BACK = [-0.46, 1.08, -0.3];
// (SEEN.passages: by `last>next` ('*' standing a while), what is added over the next thing's tell; see src/motion.js
// `authoredFrame`. Each list begins and ends at nought. long, s: within the tell; never into a blow)
const SEEN_PASS = {
  // (out of her claws' whole turn into the coil: the turn carried on round to her left, her weight thrown that way, before
  // she winds back the other way; the blade hand round out wide and high over her side to behind her hip, the other
  // across her; down into it at the middle)
  'claws>lunge': { long: 0.55, chest: [[0, [0, 0, 0]], [0.22, [4, 26, -6]], [0.6, [0, -6, 2]], [1, [0, 0, 0]]], hipTurn: [[0, [0, 0, 0]], [0.2, [0, 14, 0]], [0.55, [0, -4, 0]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.25, [0.07, 0, 0.02]], [0.6, [-0.03, 0, -0.03]], [1, [0, 0, 0]]], armR: [[0, [0, 0, 0]], [0.35, [-0.2, 0.28, 0.12]], [0.7, [-0.1, 0.1, -0.04]], [1, [0, 0, 0]]], armL: [[0, [0, 0, 0]], [0.4, [0.16, 0.12, 0.1]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.45, 0.07], [1, 0]] },
  // (out of her last lunge, her back half turned to them, into her claws: she comes round onto her front foot, her
  // weight carried forward and dipped, the claw hand out round wide and up to over her head, the other reached out at them)
  'lunge>claws': { long: 0.6, chest: [[0, [0, 0, 0]], [0.5, [10, -14, 8]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.55, [-0.04, 0, 0.08]], [1, [0, 0, 0]]], armR: [[0, [0, 0, 0]], [0.4, [-0.24, -0.04, 0.16]], [0.7, [-0.12, 0.12, 0.02]], [1, [0, 0, 0]]], armL: [[0, [0, 0, 0]], [0.6, [0.04, 0.12, 0.2]], [1, [0, 0, 0]]], head: [[0, [0, 0, 0]], [0.4, [0, 12, 0]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.5, 0.08], [1, 0]] },
  // (out of her needles' follow, low across her, into the coil: the throwing hand lifted out round in an arc to point at
  // them, the unwinding carried on a little before she winds back, the weight rocked back over her heels)
  'needles>lunge': { long: 0.55, chest: [[0, [0, 0, 0]], [0.3, [-8, -16, -6]], [0.7, [0, 4, 0]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.4, [0.06, 0, -0.04]], [1, [0, 0, 0]]], armL: [[0, [0, 0, 0]], [0.45, [0.2, 0.24, 0.06]], [1, [0, 0, 0]]], armR: [[0, [0, 0, 0]], [0.5, [-0.14, 0.12, 0.06]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.45, 0.05], [1, 0]] },
  // (out of her rain, bowed over the hand cut down across her, into the coil: that hand carried out before her and round
  // her side to behind her hip, never through her; the other up from behind her over to before her; she rises a little
  // between and goes down into the coil)
  'rain>lunge': { long: 0.5, armR: [[0, [0, 0, 0]], [0.35, [-0.16, 0.2, 0.34]], [0.7, [-0.12, 0.06, 0.08]], [1, [0, 0, 0]]], armL: [[0, [0, 0, 0]], [0.45, [0.06, 0.24, 0.08]], [1, [0, 0, 0]]], chest: [[0, [0, 0, 0]], [0.35, [-10, 10, 0]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.4, [-0.05, 0, 0]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.3, -0.04], [0.7, 0.04], [1, 0]] },
  // (from standing into her needles: gathered in first, down and forward over the throwing hand dipped low, before she
  // winds away and up)
  '*>needles': { long: 0.32, armL: [[0, [0, 0, 0]], [0.35, [-0.16, -0.32, 0.18]], [1, [0, 0, 0]]], armR: [[0, [0, 0, 0]], [0.35, [0.1, 0.06, 0.12]], [1, [0, 0, 0]]], chest: [[0, [0, 0, 0]], [0.35, [22, -14, -8]], [1, [0, 0, 0]]], head: [[0, [0, 0, 0]], [0.35, [-14, 8, 0]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.35, 0.1], [1, 0]] },
  // (out of her claws' bow into her needles: the bow carried on down over the throwing hand, which goes out round low and
  // up the outside of her to behind her shoulder, never across her)
  'claws>needles': { long: 0.5, armL: [[0, [0, 0, 0]], [0.35, [0.18, -0.12, 0.16]], [0.7, [0.12, 0.06, 0.04]], [1, [0, 0, 0]]], chest: [[0, [0, 0, 0]], [0.35, [14, -10, -6]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.4, [-0.05, 0, 0.04]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.4, 0.08], [1, 0]] },
  // (down out of the air into a lunge: she lands into it, taken low by the landing, her arms flung out and round into the coil)
  'stoop>lunge': { long: 0.32, chest: [[0, [0, 0, 0]], [0.3, [14, 10, 0]], [1, [0, 0, 0]]], hips: [[0, [0, 0, 0]], [0.3, [0, 0, 0.05]], [1, [0, 0, 0]]], armR: [[0, [0, 0, 0]], [0.35, [-0.2, 0.24, 0.1]], [1, [0, 0, 0]]], armL: [[0, [0, 0, 0]], [0.35, [0.18, 0.16, 0]], [1, [0, 0, 0]]], sunk: [[0, 0], [0.25, 0.1], [1, 0]] },
};
// (begun with the next thing itself (not out of a recovery that knew it), a passage is no longer than its tell, s)
const SEEN_TELL = { lunge: 0.34, claws: 0.26, needles: 0.36 };
// (out of her attacks from the air onto her feet, into a lunge: as out of her claws' turn, less)
SEEN_PASS['volta>lunge'] = SEEN_PASS['ronde>lunge'] = SEEN_PASS['stoop>lunge'];
// (the Court's: out of what she pours from her cup into her lunge, as out of her needles)
SEEN_PASS['lash>lunge'] = SEEN_PASS['spout>lunge'] = SEEN_PASS['needles>lunge'];
// (the needles' throwing hand, in shares of the release, x toward its own side: from high behind her shoulder over and
// forward to before her; and where the follow takes it, across her front)
const NEEDLE_THROW = [[0, [0.34, 1.92, -0.16]], [0.35, [0.32, 1.86, 0.18]], [0.7, [0.2, 1.6, 0.52]], [1, [0.1, 1.46, 0.62]]];
const NEEDLE_FOLLOW = [-0.08, 1.12, 0.5];
// (the dive's claw arm going from high behind her shoulder to before her: its elbow down where the hand passes her side, as
// her lunge's is, so that it never lies along the arm and turns over)
const DIVE_GO_RB = [[0, [-1, 0.3, -0.5]], [0.4, [-0.35, -1, 0.1]], [1, [-1, -0.3, 0.1]]];
// (her stumble, over its seconds, laid on what she stands in: her hips carried on and to a side, her chest pitched over
// and back, her head thrown, how far she sinks; her hands flung out to catch herself, the right low before her, the left
// up and out before her shoulder)
const STUMBLE_HIPS = [[0, [0, 0, 0]], [0.16, [0.07, 0, 0.16]], [0.42, [-0.03, 0, 0.05]], [0.75, [0, 0, 0]]];
const STUMBLE_CHEST = [[0, [0, 0, 0]], [0.16, [34, 10, 12]], [0.42, [6, -8, -6]], [0.75, [0, 0, 0]]];
const STUMBLE_HEAD = [[0, [0, 0, 0]], [0.12, [22, -12, 6]], [0.4, [-8, 6, -2]], [0.75, [0, 0, 0]]];
const STUMBLE_SUNK = [[0, 0], [0.16, 0.26], [0.45, 0.1], [0.75, 0]];
const STUMBLE_R = [[0.16, [-0.34, 0.82, 0.52]], [0.45, [-0.4, 1.0, 0.3]]], STUMBLE_L = [[0.16, [0.5, 1.46, 0.22]], [0.45, [0.34, 1.2, 0.2]]];
// ---- step H: her holds, and whoever plays in them ("faut aussi fix les animations du joueur quand il interagit avec
// carmilla d'ailleurs", 2026-12-05). Each with the value that puts it back as it was, written after it:
//   HOLDS       by thing: how whoever plays is laid goes over from one part of it to the next and is not thrown there in
//               a frame; what hold it is and where their hand is said to their figure; what she does about them and her own
//               body in it as written below (each false: as before)
//   BITE_NEAR   m between the two of them as she bites, her mouth at the side of their neck; she holds them while she
//               drinks and lets them go with the push (0: she strikes from 1.5 m behind them with her arm)
//   THRUST_PAST her thrust out of the dance throws whoever it strikes off her line with one blow, and she goes on past
//               them, as her lunge does (false: through them)
//   LAY_RATE    how fast, a second, how they are laid goes over to what is wanted next
const HOLDS = { waltz: true, snare: true, bite: true, masquerade: true }, BITE_NEAR = 0.43, THRUST_PAST = true, LAY_RATE = 11;
// (HOLDS.waltz, the dip: how near she comes in it (m from the middle), and to his left; how far he is laid back; how she
// bends over him: all of her, her back, her chest, her head; how far she sinks)
const DIP = { r: 0.12, side: 0.07, back: 1.3, lean: 0.55, tilt: -0.2, spine: 0, chest: 10, head: 38, sunk: -0.24 };
// (her claws, keyed: where the striking hand is at shares of its cut, x toward its own side (as she faces, m): drawn up
// and out beside her head, down and round through the front of her, widest before her where the blow is judged, and
// on across past it; the way its elbow goes; where the other hand waits before her. The turn: her right hand out of
// across her to her side at the height of their middle and carried round there; her left lifted over her head.)
const CLAW_WIND_END = [0.56, 1.7, -0.04], CLAW_GUARD = [0.24, 1.16, 0.34];
// (RAKE, the first stroke, from his pictures of 18:57 and 18:58: the claw over and behind her head; down through the front
// of her, breast high where it is judged; on down to near the ground before her)
const CLAW_RAKE_WIND = [0.24, 1.82, -0.12];
const CLAW_RAKE = [[0, CLAW_RAKE_WIND], [0.15, [0.24, 1.62, 0.24]], [0.3, [0.06, 1.22, 0.52]], [0.62, [-0.06, 0.8, 0.52]], [1, [-0.12, 0.52, 0.42]]];
const CLAW_RAKE_BEND = [[0, [1, 0.4, -0.4]], [0.3, [1, -0.1, -0.2]], [1, [1, 0.1, -0.6]]];
// (and the other arm thrown out and back as she rakes, long, its elbow down, never folded by her shoulder)
const CLAW_RAKE_BACK = [[0, CLAW_GUARD], [0.4, [0.5, 1.12, 0.06]], [1, [0.44, 1.24, -0.34]]], CLAW_RAKE_BACKB = [[0, [1, -0.4, 0.1]], [0.55, [0.4, -1, 0.1]], [1, [0.2, -1, 0]]];
const CLAW_CUT = [[0, CLAW_WIND_END], [0.18, [0.46, 1.44, 0.42]], [0.36, [0.02, 1.12, 0.74]], [0.62, [-0.36, 1.0, 0.6]], [1, [-0.52, 0.94, 0.3]]];
const CLAW_BEND = [[0, [1, 0.1, -0.7]], [0.36, [1, -0.3, 0]], [1, [1, -0.5, 0.2]]];
const CLAW_TURN_R = [[0, [0.22, 1.22, 0.3]], [0.12, [-0.2, 1.12, 0.62]], [0.3, [-0.72, 1.02, 0.24]], [0.8, [-0.7, 1.0, 0.12]], [1, [-0.56, 0.98, 0.22]]];
const CLAW_TURN_L = [[0, [0.26, 1.62, 0.08]], [0.3, [0.2, 1.74, 0.1]], [1, [0.16, 1.66, 0.06]]];
// (and the turn's wind: the right hand from back at her side round before her to across her; the left from across her
// out round her left side and up over her head)
const CLAW_TURN_WIND_R = [[0, [-0.4, 1.08, -0.12]], [0.35, [-0.34, 1.12, 0.4]], [0.7, [0.06, 1.24, 0.44]], [1, [0.22, 1.22, 0.3]]];
const CLAW_TURN_WIND_L = [[0, [-0.52, 0.94, 0.3]], [0.3, [0.02, 1.0, 0.56]], [0.6, [0.44, 1.24, 0.34]], [1, [0.26, 1.62, 0.08]]];
// (her lunge, keyed, in shares of the first frames of the dart: the blade arm thrown from behind her hip out round her
// side and forward; the other from before her back past her hip; and the flourish between two lunges, which carries
// both round into the next coil)
const LUNGE_GO_R = [[0, [-0.34, 1.28, -0.28]], [0.35, [-0.46, 1.36, 0.16]], [0.7, [-0.26, 1.34, 0.62]], [1, [-0.08, 1.32, 0.9]]];
const LUNGE_GO_L = [[0, [0.12, 1.42, 0.5]], [0.4, [0.38, 1.3, 0.14]], [1, [0.3, 1.1, -0.4]]];
const LUNGE_TURN_R = [[0, [-0.08, 1.32, 0.9]], [0.45, [-0.46, 1.46, 0.36]], [1, [-0.35, 1.29, -0.24]]];
const LUNGE_TURN_L = [[0, [0.3, 1.1, -0.4]], [0.45, [0.46, 1.2, 0.08]], [0.75, [0.34, 1.34, 0.4]], [1, [0.14, 1.4, 0.46]]], LUNGE_COIL_BEND = [-1, 0.35, 0.1];
// (and the way each elbow goes along those: down where the hand passes out at her side, where an elbow out at the side
// would lie along the arm and turn over)
const LUNGE_GO_RB = [[0, LUNGE_COIL_BEND], [0.35, [-0.35, -1, 0.1]], [1, [-1, -0.3, 0.1]]], LUNGE_GO_LB = [[0, [1, -0.4, 0.2]], [0.4, [0.3, -1, 0]], [1, [1, -0.2, -0.6]]];
const LUNGE_TURN_LB = [[0, [1, -0.2, -0.6]], [0.45, [0.3, -1, -0.1]], [1, [1, -0.4, 0.2]]];
const LUNGE_LAST_R = [[0, [-0.08, 1.32, 0.9]], [0.3, [-0.4, 1.3, 0.5]], [1, [-0.48, 1.02, 0.22]]];
const LUNGE_LAST_L = [[0, [0.3, 1.1, -0.4]], [0.4, [0.3, 1.1, 0.0]], [1, [0.16, 1.08, 0.2]]];
// ---- W: her wings of her file, and how they come and go ("idée de pose pour elle", his picture of 19:03; her wings
// made again in Blender: "Oui, d'office", 2026-12-05). Each with the value that puts it back as it was, after it.
//   WINGED     her wings those of her file (carmilla-winged.bin, tools/carmilla-model.py), posed by wingSet (false: her
//              file without them, carmilla.bin, and the ten flat triangles drawn by code before them)
//   WING_OPEN, WING_SHUT  s over which they unfurl out of her back and fold back into it, eased at both ends, the
//              fingers opening as the arm grows out of her (0, 0: as flight.wing goes, a third of the way in 0.1 s
//              and the rest after, and nearly half a second to go)
//   WING_LAG   s the right wing beats behind the left, so that the two are never one picture turned over (0)
//   WING_DIVE  in her dive's swoop the two swept back along her and held low, and drawn up over her in its aim (false)
//   WING_SPAN  how much larger they stand raised over her as in his picture (flight.raise 1) than as made (1)
//   WING_ROLL  degrees each is turned about its own arm when so raised, [left, right], so that the far one shows its
//              face and not its edge to whoever she faces ([0, 0])
//   WING_GHOSTLESS  what she leaves of herself along a fast way (body.ghost) without her wings (false: with them, a pale
//              net of their full size hung in the air)
const WINGED = true, WING_OPEN = 0.14, WING_SHUT = 0.22, WING_LAG = 0.045, WING_DIVE = true, WING_SPAN = 1.25, WING_ROLL = [35, 35], WING_GHOSTLESS = true;
// G (her claws' blood, gashes.js, fitted on her strokes as step A left them; after each, the value that gives back the hunk
// as vfx-artist laid it: "remet" is one line)
//   CLAW_LET    how the gashes of a stroke with another after it in the string hang and go, that her next wind is seen
//               through them and not behind them (null: the module's own, hold 0.18 s and go 0.5 s)
//   CLAW_RING   the turn's gashes kept the whole way her hand goes round her in the world (a half ring and more, from
//               her right round behind her), the three of it closer and broader, one sweep of blood about her waist and
//               not a ladder of thin bars beside her ({}: gashes.TURN, the last 2.2 m kept, 0.62 apart, 0.26 broad)
//   CLAW_PETALS her own petals of blood (`drops`) off a claw's hit and off her hand in the turn, beside the gashes' own blots
//               (true: both, as the hunk had it)
const CLAW_LET = { hold: 0.02, go: 0.2 }, CLAW_RING = { most: 6.4, spread: 0.3, wide: 0.36 }, CLAW_PETALS = false;
// ---- AIR: her attacks from the air as she is first (design-carmilla-air.md; "pour des attaques en air en premiere
// phase", 2026-12-05, on his picture of a whirl of red slashes; "idée de pose pour elle", on his picture of a crouched
// winged figure). She does not take wing as the Court does: she leaps on one beat of her wings, strikes, and comes down;
// up to three in one time aloft, each begun by another beat. Each is told by the crouch of his picture, its wings in one
// of three shapes (high and wide: the whirl; a spire: the fall; a mantle: the round), one eye alight; her aim follows
// whoever she is against while she is crouched, and the wingbeat that throws her up SETS it: the whirl goes to that
// place, she falls on that place, she circles that place. Nothing is drawn on the ground; a mark is laid for the tools
// only (`SHOWN`), and `lab.carmilla.aims` says each. (Their numbers are `ALOFT`, not `AIR`: that is the air's shader.)
//   AIR_MOVES  the three in her first phase: `volta` (a whole turn in the air, a whirl of blood thrown down a set lane),
//              `stoop` (up high and down claws first on a set place, a ring thrown up where she lands), `ronde` (low
//              round a set place, three rakes, the last throwing them up) (false: as she was; choose() draws the same)
//   AIR_TURN   degrees her body is drawn turned to her right of where she aims while crouched, so that the eye of
//              whoever plays, behind them, has her three-quarter side, both wings and one lit eye (0: square to them)
const AIR_MOVES = true, AIR_TURN = 55;
const ALOFT = {
  falls: 280, again: 2.4, most: 3, bound: 0.22, out: 4,
  volta: { gather: 0.42, rise: 0.22, high: 3.0, more: 0.8, top: 3.8, throw: 0.30, hang: 0.18, drop: 0.22, land: 0.22,
    from: 2.5, speed: 18, least: 0.26, near: 4, far: 24, R: 3.0, r: 2.4, live: 0.08, stands: 0.35, lead: 0.5, hurt: 8, push: 9, lift: 4 },
  stoop: { gather: 0.40, rise: 0.24, riseAir: 0.16, high: 4.6, short: 3.0, top: 0.10, fall: 0.18, fallAir: 0.22, land: 0.34,
    reach: 9.5, reachAir: 8, lead: 0.35, over: 0.52,
    rake: { line: 1.3, r: 1.5, hurt: 11, push: 10, lift: 5 }, ring: { after: 0.10, r: 2.6, hurt: 5, push: 11, lift: 3 }, breaks: 1.6 },
  ronde: { gather: 0.38, spring: 0.22, R: 2.2, back: 35, round: 200, roundFew: 150, low: [0.6, 0.9], high: 2.8,
    rakes: [0.30, 0.46, 0.62], rakesFew: [0.30, 0.46], r: [0.95, 0.95, 1.2], up: [1.0, 1.0, 1.4],
    hurt: [5, 5, 7], push: [3, 3, 8], lift: [0, 0, 9], pass: 0.68, passFew: 0.52, drop: 0.18, land: 0.18 },
};
const AIR_KINDS = new Set(['volta', 'stoop', 'ronde']);
// (what of hers on the ground stands in for each when it cannot be had: no room over her, her wait, her hall)
const AIR_TWIN = { volta: 'needles', stoop: 'lunge', ronde: 'claws' };
// (the crouch's wings, [raise, spread, sweep], her left (the nearer to the eye: she is turned to her right) then her right;
// AIR-M: the whirl's as his picture has them, the near one high over her, the far one out wide to her side, its face shown)
const AIR_WINGS = { volta: [[82, 1, 8], [52, 1, -6]], stoop: [[88, 0.25, 0], [88, 0.25, 0]], ronde: [[-4, 0.9, -6], [-4, 0.9, -6]] };
// (`stoop`'s fall: each hand from up and back over her, down through before her, to low before her (the left's; the right's mirrored))
const STOOP_FALL = [[0, [0.45, 2.05, -0.25]], [0.5, [0.42, 1.55, 0.55]], [1, [0.30, 0.50, 0.70]]];
// (each posed along curves through keys as step A's are, and stiff at once in the stage that is its blow)
if (AIR_MOVES) { Object.assign(KEYED, { volta: true, stoop: true, ronde: true }); Object.assign(STRIKE, { volta: 'turn', stoop: 'fall', ronde: 'round' }); }
// ---- AIR-M: how her body goes through the three, after his picture ("idée de pose pour elle", 2026-12-05: a crouched
// winged figure, a hand to the ground, back bowed, head low and turned, wings raised high over it, one eye alight) and
// so that one pose is handed to the next ("ajoute des animations de transition en général, pour fluidifier les
// animations", 2026-12-06). Every limb is keyed through each stage from where the stage before left it: the crouch drops
// her hips down and back over her heels, her spine and chest bowed, her face lifted to them from under her brow; at the
// beat her legs drive her up before her feet leave the ground; in the air her feet hang under her as she is drawn (her
// body's heading, not her aim's); she comes down onto her feet and her knees take her weight over frames.
//   AIR_WINK   how far her far eye (her right: she is drawn turned to her right, her head back over her left shoulder) is
//              shut while she is crouched, so that one eye alone burns at them (0: both open)
//   AIR_FEET   her feet laid by her drawn heading through the three, planted in the crouch and at each landing, under her
//              in the air (false: as feetFrame lays them, by her aim)
//   AIR_RISE   how she goes up off the ground at the beat: 'eased', slow off the ground while her legs straighten under her
//              and slow again at the top, as high on the same frame ('out': fastest on the beat's frame, 0.7 m in it)
//   AIR_LEAN   how much of her bow her raised wings are swept back for, so that they stand over her and not out before her
//              (0: raised from her chest as it is bowed)
const AIR_WINK = 1, AIR_FEET = true, AIR_RISE = 'eased', AIR_LEAN = 0.7;
// (the crouch, by act: hips [x, y, z] (down and back over her heels), hipTurn, spine, chest, neck, head (bowed, and her face
// lifted to them, turned back over her left shoulder); her feet [left, right] as [to her left, forward], m, by her drawn heading)
const CROUCH = {
  volta: { hips: [0, -0.56, -0.12], hipTurn: [8, 0, 0], spine: [18, 0, 0], chest: [28, 6, 2], neck: [6, 18, 0], head: [-48, 26, 4], feet: [[0.15, 0.2], [-0.12, -0.2]] },
  stoop: { hips: [0, -0.46, -0.06], hipTurn: [10, 0, 0], spine: [18, 0, 0], chest: [28, 6, 0], neck: [6, 16, 0], head: [-46, 26, 6], feet: [[0.14, 0.12], [-0.13, -0.18]] },
  ronde: { hips: [0, -0.62, -0.1], hipTurn: [6, 0, 0], spine: [14, 0, 0], chest: [16, 6, 0], neck: [6, 18, 0], head: [-30, 26, 6], feet: [[0.19, 0.12], [-0.17, -0.14]] },
  air: { hips: [0, -0.5, -0.04], hipTurn: [10, 0, 0], spine: [16, 0, 0], chest: [20, 6, 0], neck: [6, 18, 0], head: [-36, 26, 4] },
};
// (her hands in the crouch, [at, bend], her right then her left: `volta` the right drawn across to her left hip, the left
// on the ground before her; `stoop` both on the ground, a cat's; `ronde` both out low, claws open; in the air before her knees)
const CROUCH_ARMS = {
  volta: [[[0.16, 0.6, 0.24], [-1, 0.25, -0.35]], [[0.24, 0.12, 0.5], [1, 0.1, -0.6]]],
  stoop: [[[-0.22, 0.12, 0.5], [-1, 0.1, -0.6]], [[0.22, 0.12, 0.5], [1, 0.1, -0.6]]],
  ronde: [[[-0.62, 0.44, 0.24], [-1, -0.5, -0.3]], [[0.62, 0.44, 0.24], [1, -0.5, -0.3]]],
  air: [[[-0.2, 0.62, 0.5], [-1, -0.2, -0.5]], [[0.22, 0.7, 0.46], [1, -0.2, -0.5]]],
};
// (`volta`'s turn, keyed from the crouch: the right hand flung out of across her to full reach at her side, trailing behind
// her as she turns, and whipped round onto the lane at the throw; the left up off the ground and curved over her head;
// then the follow-through, the right on past the lane and across her)
const VOLTA_RM = [[0, [0.16, 0.6, 0.24]], [0.12, [-0.02, 0.62, 0.42]], [0.28, [-0.4, 0.92, 0.52]], [0.5, [-0.9, 1.3, 0.16]], [0.72, [-0.88, 1.36, -0.24]], [0.86, [-0.8, 1.42, 0.38]], [1, [-0.3, 1.45, 0.95]]];
const VOLTA_RMB = [[0, [-1, 0.25, -0.35]], [0.12, [-1, -0.2, -0.4]], [0.3, [-0.8, -0.7, -0.2]], [0.5, [-0.6, -1, 0]], [0.75, [-0.4, -1, 0.2]], [1, [-0.3, -1, 0.3]]];
const VOLTA_LM = [[0, [0.24, 0.12, 0.5]], [0.2, [0.36, 0.78, 0.42]], [0.38, [0.34, 1.3, 0.34]], [0.6, [0.22, 1.66, 0.16]], [1, [0.2, 1.72, 0.1]]];
const VOLTA_LMB = [[0, [1, 0.1, -0.6]], [0.25, [0.6, -0.8, -0.2]], [0.5, [1, -0.1, -0.5]], [0.75, [1, 0.3, -0.5]], [1, [1, 0.3, -0.5]]];
const VOLTA_HANG_R = [[0, [-0.3, 1.45, 0.95]], [0.35, [-0.04, 1.38, 0.98]], [1, [0.08, 1.18, 0.72]]], VOLTA_HANG_L = [[0, [0.2, 1.72, 0.1]], [0.5, [0.4, 1.42, -0.12]], [1, [0.44, 1.16, -0.28]]];
// (`stoop`: thrown down and back by the push, out to her sides as she rises like wings of her own, up and back at the top)
const STOOP_RISE = [[0, [0.22, 0.12, 0.5]], [0.25, [0.38, 0.66, -0.26]], [1, [0.5, 1.36, -0.4]]], STOOP_TOP = [[0, [0.5, 1.36, -0.4]], [1, [0.45, 2.05, -0.25]]];
// (`stoop`'s lean through the fall: head down most in its middle, her feet brought back under her at its end, so that she
// meets the ground on them; degrees about her side)
// (`ronde`'s strokes drawn this many times as far out from her middle as her hands are, that their blood reaches the place
// she rakes, 2.2 m off, and whoever stands there: at 1.35, as the others, it stopped a metre short of them)
const RONDE_REACH = 3.2;
// (`stoop`: "le stoop elle est trop eloignée du joueur pour faire des dégats là", 2026-12-06, of a film where she struck
// one standing beyond where she came down: the ball at its end was 1.5 m wide. Now she comes down STOOP_SHORT m short of
// the place set, along her fall, her claws through it, and what strikes there is the ball of her claws, STOOP_R m about
// the place, no wider (false: she comes down on the place itself and strikes all within 1.5 m of it, as before))
// (`ronde` by the same word: she went round 2.2 m out with her feet 0.6 to 0.9 m up, and struck the middle of her circle
// with her hands 1.2 to 2.4 m from whoever stood there and 1 to 2 m over them. RONDE_CLOSE: round 1.5 m out, skimming
// lower, her strokes drawn out less (null: as before))
const RONDE_CLOSE = { R: 1.5, low: [0.2, 0.4], reach: 2.2 };
// ---- AIR-M2: her round as whoever plays sees it. Round them at 1.5 m she passes between them and their eye, and comes
// down there from her last rake; there the inside of a wing filled the whole view and hid them (« je vois rien », « elle
// est dans la caméra », the critic's last look before him, 2026-12-06; his standing word: the eye never ends inside a
// body, nothing of hers is laid over whoever plays, 2026-12-03); then he played it: « rend la ronde et l'attaque
// aerienne plus clean, plus lisible » (2026-12-06). So from her leap to her landing her wings hold one simple shape, as a
// banking bat's: the one on the side of their eye folded down along her back, the other up; narrowed as she nears
// their eye, and both folded in and drawn toward her back where she passes close by it; eased, read a little ahead of
// where she goes.
//   RONDE_FURL  near [m]: from the eye to her chest, all of it at the first, none past the second; ahead s, how far
//               along her going it is read; side: how far a wing points toward the eye (the cosine) for it to begin to
//               fold and to be folded whole (the other is up as far as this one is folded); rate /s it is eased at;
//               up [raise, spread, sweep], the shape of the wing left up, narrowed to slim as she nears the eye; tuck,
//               what the one on the eye's side is folded to; close [m], from the eye, where both are folded whole; out,
//               how much a folded wing is drawn in toward her back as she nears the eye, and fold, how much of that
//               it is wherever the eye is, so that it lies short along her and not as a blade behind her (null: her
//               wings as the round has them wherever the eye is)
//   RONDE_CLEAN  her round as he asked it, « plus clean, plus lisible » (2026-12-06): for each rake the hand that
//               strikes is drawn back high behind its shoulder over 6 to 8 frames while the other is still, goes across
//               before her in two or three, and stops; the last both from low behind her to over her head; she goes
//               round at one height. The blows are dealt on the frames they were (false: as AIR-M left it, both hands
//               always moving, her height rising and falling as she goes)
//   RONDE_HANDS  go s, when the first wind begins; first, next, last [before, reach] s: the stroke begun so long before
//               the instant of its blow and out at its reach so long before it (the springs carry a hand a frame and more
//               behind its key, and a blow reads the hand as last drawn); after s, its end (afterUp the last's); stop s,
//               held where it ended; then her right hand's places as she faces (the left's mirrored): quiet, back
//               (wound), reach (at the instant of the blow, out toward whoever is struck: her palm within reach of
//               them), across (struck through), rest (stopped), low (wound for the last), reachUp, up, top; and its
//               elbow's
const RONDE_CLEAN = true;
//   RONDE_ROUND  degrees she goes round them in her round (not in a string, which has its own 150): begun 35 degrees before
//               them, at 200 she ended 15 degrees short of straight behind them, between them and their eye, and came
//               down there from her last rake, over their figure for two or three frames; at 150 she ends at their side.
//               Her blows are on the same frames and on the same place (the middle of her round); only where she is on
//               her round at each moves (null: ALOFT.ronde.round, 200)
const RONDE_ROUND = 150;
//   RONDE_WIND2  when the other hand begins its wind for the second rake: 'early', as the first reaches out at its blow; 'late',
//               once that stroke is done, as before (its forearm turned over 88 to 97 degrees in a frame)
const RONDE_WIND2 = 'early';
//   AIR_CLEAN  the whirl and the fall by the same word: one line of action a stage. In the whirl's turn her free (left)
//               hand comes off the ground to her waist and stays there, and her wings are swept back narrow along her,
//               so that her turn and her thrown arm are what is seen; they open wide only to brake, after the throw. The
//               fall's landing a clean stop: down into her knees in the ring and straight up out of them, without the
//               curtsey's dip (false: the free hand curved over her head and the wings out wide through the turn, the
//               curtsey after the fall)
const AIR_CLEAN = true;
const VOLTA_LM_CLEAN = [[0, [0.24, 0.12, 0.5]], [0.25, [0.3, 0.78, 0.34]], [1, [0.26, 1.0, 0.24]]];
const VOLTA_LMB_CLEAN = [[0, [1, 0.1, -0.6]], [0.25, [0.8, -0.7, -0.3]], [1, [1, -0.6, -0.4]]];
const VOLTA_HANG_L_CLEAN = [[0, [0.26, 1.0, 0.24]], [0.5, [0.36, 0.98, -0.06]], [1, [0.44, 1.04, -0.26]]];
// (the hands of her round: each rake's stroke drawn from behind her round the outside of her (`side`) and on to before her
// over three to six frames where it went through by her shoulder in one or two (a forearm turned 148 to 155 deg over in a
// frame): `first`, `next`, `last` = s before the rake its stroke begins and ends; the blow and its frame are not moved)
const RONDE_HANDS = { go: 0.1, first: [0.1, 0.03], next: [0.075, 0.02], last: [0.065, 0.02], after: 0.03, afterUp: 0.04, stop: 0.03,
  reach: [-0.16, 1.12, 0.84], reachUp: [-0.2, 1.0, 0.8], quiet: [-0.32, 0.92, 0.24], back: [-0.5, 1.48, -0.3], side: [-0.64, 1.3, 0.42], across: [0.3, 1.02, 0.64], rest: [0.34, 0.98, 0.58], low: [-0.42, 0.52, -0.06], up: [-0.25, 1.95, 0.45], top: [-0.32, 1.85, 0.3],
  bq: [-0.6, -1, -0.2], bback: [-0.3, -1, -0.45], bx: [-0.4, -1, 0.3], blow: [-0.4, -0.4, -1], bup: [-0.8, -0.3, -0.4] };
const RONDE_FURL = { near: [3.0, 6.0], close: [2.3, 3.6], ahead: 0.2, side: [-0.4, 0.4], rate: 12, fold: 0.5, up: [80, 0.6, -22], slim: [72, 0.25, -45], tuck: [-30, 0, -60], out: 0.85 };
const STOOP_CLAWS = true, STOOP_SHORT = 0.8, STOOP_R = 0.7;
const STOOP_LEAN = [[0, 0], [0.3, 55], [0.62, 50], [1, 16]];
// ---- AIR-M2: the whirl's crouch, in three more shapes for him to choose from by a letter (his picture: "idée de pose
// pour elle", 2026-12-05; the critic's last look: from his eye her two wings stood as one narrow shape, not high and wide
// as his picture has them, and on the meadow the grass hid her folded body). Each keeps every stage, the aim and the
// beat on their frames; only how she is drawn while she crouches, and the turn out of it begun from where her body was.
//   AIR_CROUCH  'mix': one of the four below by chance at each whirl (see under). 'today': as above. 'A': her body turned to face whoever plays, both wings opened high and wide toward
//               them, a canopy, their faces shown. 'B': three-quarter, less turned than today, the near wing held low and
//               out so that the far one stands high behind it with its face shown. 'C': today's body, each wing raised a
//               third further toward upright and drawn a third larger. A and B hold her hips a little higher than today,
//               that over grass her body is read under the wings: hips, a hand to the ground, the head low and turned.
//   CROUCH_VARIANT  each: turn (degrees her body is drawn to her right of her aim, as AIR_TURN), wings [left, right] as
//               AIR_WINGS, roll [left, right] as WING_ROLL, span as WING_SPAN; hips, neck, head as CROUCH
// He chose from the sheet: « pour son accroupi, mix des 4, qui varient aléatoirement » (2026-12-06). 'mix': each whirl
// takes one of the four by chance, never the one the last whirl had, and holds it for the whole of its crouch; any one
// letter pins that one alone ('today' is the crouch as it was before the sheet)
const AIR_CROUCH = 'mix';
const CROUCH_VARIANT = {
  A: { turn: 8, wings: [[62, 1, 18], [62, 1, 18]], roll: [60, 60], span: 1.35, hips: [0, -0.44, -0.1], neck: [6, 6, 0], head: [-46, 6, 2] },
  B: { turn: 38, wings: [[28, 1, 16], [90, 1, -2]], roll: [12, 62], span: 1.3, hips: [0, -0.46, -0.12], neck: [6, 14, 0], head: [-48, 18, 4] },
  C: { turn: 55, wings: [[96, 1, 8], [69, 1, -6]], roll: [35, 35], span: 1.67 },
};
// (each variant's crouch made whole once, today's with what it changes)
const CROUCH_V = Object.fromEntries(Object.entries(CROUCH_VARIANT).map(([k, v]) => [k, { ...CROUCH.volta, ...(v.hips && { hips: v.hips }), ...(v.neck && { neck: v.neck }), ...(v.head && { head: v.head }) }]));
// ---- COURT: where her Court is laid, and the eye of whoever plays under her blows (handoffs/COURT.md:
// "on voit toujours une colline ici", 2026-12-05; « des problemes de collision avec les batiments », 2026-12-03; "quand
// lize attrape mahoraga … moi aussi je suis affecté", 2026-12-03). Each with the value that puts it back as it was, after it.
//   COURT_CLEAR  her Court laid where nothing solid stands within COURT_SOLID m of its middle (a built piece or a piece of
//                one, a standing tree, a stone), since the world takes out of her round what is drawn and never what is
//                solid: the nearest such spot about the two of them where both stand on its floor, the land as level as the
//                old rule asked; else, whoever plays being the one she is against, the nearest within COURT_FAR m, the two
//                taken there at the burst; else the nearest of the place's own (COURT_ANCHORS) still clear; else the spot
//                with the widest round clear of all that, which is then said (`courtAt.solid`, m) for the world to hide no
//                further (false: where the land is most nearly level within 16 m of their middle, solid or not)
//   COURT_CARRY  the two taken to the clear spot when none is about them: whoever plays and she, each as far and the same
//                way, at the burst of her coming into it (a hard cut under its flash), never when she is against another
//                (false: the least crowded about them, never carried)
//   COURT_SOLID  how far out from its middle nothing solid may stand, m: its last row of seats and the land bared under them
//   COURT_FAR, COURT_STEP  how far from their middle a spot to carry them to is looked for, and how far apart those tried are
//   COURT_BUDGET  ms a frame spent looking, over her kneeling before the burst (the rest at the burst, COURT_LATE ms at most)
//   COURT_ANCHORS  each place's open grounds, found by a scan of it (shots/court/scan.mjs, radius.mjs of 2026-12-06): in the
//                meadow and the Vale clear to COURT_SOLID and nearly level; in Shibuya nothing is clear so wide anywhere
//                (24 m at the most, a square at 125, 141): its widest
const COURT_CLEAR = true, COURT_CARRY = true, COURT_SOLID = 30 + 8.4, COURT_FAR = 130, COURT_STEP = 10, COURT_BUDGET = 3, COURT_LATE = 40;
const COURT_ANCHORS = {
  meadow: [[-9, 77], [-3, -97], [3, -97], [-3, 83], [-15, 77], [-63, 53], [93, 11], [-87, 23]],
  vale: [[80, 56], [-60, -104], [60, -124], [120, 16], [-60, -124], [80, 36], [100, 56], [-140, 336]],
  shibuya: [[125, 141], [115, 181], [-125, 1], [0, 1], [-95, 1], [-5, -99], [95, 1]],
};
//   FLASH_OWN    the instant held and the shake of a blow of hers reach whoever plays only when they are among those it
//                struck (what she does to another is not done to them), and no instant at all while her hall stands, but
//                the one at her mask in its opening (false: every blow's, whoever it struck, scaled by how near the eye)
const FLASH_OWN = true;
// STEP B, her feet and her going about (the same words of his, 2026-12-05). Each with the value that puts it back:
//   PLANT       her feet held on the ground where they come down, stepping as fast as the ground goes by, her hips let
//               down as she goes (LOW m, else no leg of hers reaches far enough before or behind her to be held) and
//               dipping into each footfall, her weight from foot to foot (src/feet.js) (false: the old sine about her)
//   STRIDE_MOST the longest from one of her footfalls to the next (m): a long low step, a dancer's (none: the old sine's)
//   SPREAD      the furthest before or behind her hip a foot of hers is held down (m), so that her knee stays in her
//               skirt as it does now: at 0.37 it came 0.37 m before her, out through the front of the cloth (none)
//   DASH        m/s over which her feet leave the walk: the front under her, the back trailing, off the ground (none)
//   ARRIVE      she begins to stop in time as she comes on, to stand where she means to (false: at full pace to 3.2 m,
//               then only the ground to stop her)
//   FACE_FIRST  rad: turned further from them than this as she comes on, she eases off by up to FACE_SLOW of her pace
//               while she turns, turning AS she goes and never standing to turn (her pace, "sans relache"); her feet are
//               carried round with her as she turns fast (src/feet.js `turn`) (Infinity: at once, sideways)
//   CARRY       her speed carried into her claws and through each stroke as one going, to the very place the old step
//               put her when each blow is judged (false: braked in the wind, then a step at once of up to 23 m/s)
//   STEP        under each of her first two claws one meant step, the foot across from the striking hand set down a
//               third of a metre past where she is when it strikes, the other drawn after (false: none)
const PLANT = true, LOW = 0.06, STRIDE_MOST = 1.85, SPREAD = 0.26, DASH = 12, ARRIVE = true, FACE_FIRST = 0.35, FACE_SLOW = 0.1, CARRY = true, STEP = true;
// (her leg, thigh and shin, and her hip's joint over her root, as she is made: carmilla.bin, 2026-12-05)
const LEG = 0.785, HIP = 0.917;
const HP_NAME = 'Carmilla · The Countess', HP_NAME2 = 'Carmilla · The Crimson Court';
const BLOOD = [0.42, 0.006, 0.02], DEEP = [0.17, 0.0, 0.012], PALE = [1.6, 0.5, 0.5], NIGHT = [0.03, 0.02, 0.05];
// (the instant held, in her colours: the dark of wine, blood, the pale of her)
const FRAME_PAL = [[0.05, 0.0, 0.02], [0.82, 0.04, 0.1], [1.0, 0.86, 0.86]];
const DUR = { snare: 99, dive: 99, takeoff: 99, orb: 99, lash: 99, spout: 99, waltz: 99, claws: 99, lunge: 99, needles: 99, rain: 99, mist: 99, court: 2.6, flurry: 99, volta: 99, stoop: 99, ronde: 99, bite: 99, masquerade: 99, unmasked: 2.8, flinch: 0.4, stumble: 0.75 };
const COOL = { takeoff: 9, snare: 5, dive: 0, orb: 0, lash: 0, spout: 0, waltz: 10, claws: 0.8, lunge: 1.6, needles: 2.2, rain: 4.5, mist: 2.2, flurry: 2.2, volta: 3.0, stoop: 3.6, ronde: 3.2, bite: 5.5, };
// (the Masquerade: how wide its floor, how long it stands, how much she must take among them to be found; its measure, s a beat)
// (and its hall: how far out its wall stands, how high to its cornice, how high its dome over that)
const BALL = { R: 20, wall: 21.2, high: 10, dome: 7, lasts: 38, hush: 0.4, rise: 2.0, fall: 1.6, found: 12, beat: 0.36, mends: 0.06 };
// (its dancers: rings of couples, [how far out, how many]; and what they wear)
// (so many in her hall; the rest only under the Court's night, which has them over a square so wide, about whoever she is against)
const RINGS = [[5, 3], [9, 5], [13, 6], [16.8, 8]], DN = 72, HALL = 44;
// (the Court's floor: how far out it goes; and who watches from round it: rows of seats, [how far out, how high, how many])
const ARENA = 30, TIERS = [[ARENA + 2.3, 1.05, 110], [ARENA + 4.5, 2.15, 118], [ARENA + 6.7, 3.25, 126]], SEATS = TIERS.reduce((n, r) => n + r[2], 0);
const CLOAKS = [[0.2, 0.012, 0.03], [0.018, 0.028, 0.11], [0.2, 0.012, 0.03], [0.018, 0.028, 0.11], [0.05, 0.012, 0.075]];
// (what the day is under it: the air far off, toward the moon, the sky's light, the moon's; the grass; bare earth)
const NIGHTFALL = { uHaze: [0.03, 0.014, 0.06], uHazeSun: [0.2, 0.04, 0.06], uSkyCol: [0.17, 0.13, 0.25], uSunCol: [0.95, 0.78, 0.66], uG1: [0.028, 0.024, 0.07], uG2: [0.05, 0.04, 0.105], uG3: [0.11, 0.07, 0.13], uG4: [0.016, 0.012, 0.045], uEarth: [0.06, 0.035, 0.06] };
const SKY_R = 5600;
// art (map-builder): the world taken out of her round
// WORLD_CLEAR  1: while one of her domains stands, nothing the world draws (the grass and flowers, bushes and trees,
//              stones, everything built, the lamps' halos) is seen within its round, and what is seen beyond takes
//              her night as the grass and the air do; in the illusion only (the world, what it is made of and what
//              breaks are as they were), over frames, gone as ink takes paper and given back as the day returns
//              (air.js CLEAR_ROUND must be true as well). 0: the world as it stood in her place.
//   CLEAR_HALL / CLEAR_COURT  how far out all is gone (m), how wide the edge is thinned beyond that (m, in patches), and
//              over how long it goes (s). The hall's is its wall and a little more: beyond it nothing is seen. The
//              Court's takes in what is seen over its seats and its hanging (a mill, a keep on its hill).
//              (rs ARENA + 8.4, the last row of seats, and never past `courtAt.solid`, how far COURT's placement found nothing solid:
//              where it found less, as in Shibuya, what can be collided with is hidden no further than that.)
//              `rs`, `es`: how far out (and how wide the edge) what a figure can collide with (every built piece, the trees) is gone: the Court's last row
//              of seats and no more, for nothing that can stop whoever plays is hidden where they can reach it; the grass and flowers go to `r`.
//   CLEAR_CUT  over how long it is given back when something ends the domain that is not its own break (a reset, a clear(), the
//              Court's coming over the hall), s
//   CLEAR_DUSK what is seen beyond is multiplied by this (r, g, b), by the night's own measure
const WORLD_CLEAR = 1;
const CLEAR_HALL = { r: BALL.wall + 1.2, edge: 7, in: 0.7 }, CLEAR_COURT = { r: 64, edge: 30, in: 1.6, rs: ARENA + 8.4, es: 8 }, CLEAR_CUT = 0.45, CLEAR_DUSK = [0.2, 0.15, 0.32];
if (WORLD_CLEAR) NIGHTFALL.uDuskMul = CLEAR_DUSK;
// art: her hall
// HALL_ROUND  how her hall (the Masquerade) is raised: 1, the day put out first, and then the hall built about them
//             piece after piece on a level floor of dark polished wood, lit in pools, its pieces bodies, ending as
//             glass and cloth (carmilla-hall.js); 0, the hall as it was (a painting climbing out of the day behind a
//             lit line, its floor a light over the grass, cut in one frame at the Court's coming).
//   HALL_BALL  the hall's hush and rise, s, when it is built (BALL's own stay the Court's, and the old hall's); and its
//             going's length, set by the way it ends (hall.ENDS: found 2.2, time 2.6, half 1.2, felled 1.6)
//   HALL_BARE  how far out the land under it is laid bare, m, once the dark has taken it
//   HALL_NIGHT what of the night's palette is its own in the hall: a room lit by candles, whoever is in it lit by them
//             (the sun's colour near candle-white, that her face does not go pink; the open sky's a warm dark)
//   HALL_LIFT  the most its floor may lie over the lower of the two's feet when the world can sink the land under it
//             (air.clearRound's land top); without that the floor must lie over all the land under it
const HALL_ROUND = 1;
const HALL_BALL = { hush: 0.75, rise: 2.4, fall: 1.6 }, BALL_WAS = { hush: BALL.hush, rise: BALL.rise, fall: BALL.fall }, HALL_BARE = BALL.wall + 1.5;
const HALL_NIGHT = { uSkyCol: [0.3, 0.2, 0.2], uSunCol: [1.0, 0.86, 0.72] }, HALL_LIFT = 0.15;
//   HALL_CLEAR, HALL_REACH, HALL_STEP  how far out from its middle nothing solid may stand (m: its keep and a body),
//             how far from the two of them its middle may be looked for, and how far apart the spots tried are
const HALL_CLEAR = 20, HALL_REACH = 15, HALL_STEP = 2.5;
//   HALL_CARRY when no spot clear of anything solid is within reach of the two of them, they are taken to the nearest
//             clear one within 60 m at the film's first cut, else to the nearest of the place's open grounds still clear
//             (HALL_ANCHORS of carmilla-hall.js); never where its keep runs past the place's edge, never into water, never
//             out of their own standing Shrine (true); false: round 4 (the least crowded about them)
//   HALL_OFFSETS the spots tried, nearest first: every 2.5 m out to 15 m, every 5 m out to 60 m; HALL_BUDGET ms a frame
const HALL_CARRY = true, HALL_BUDGET = 4;
const HALL_OFFSETS = (() => { const o = []; for (let x = -15; x <= 15; x += 2.5) for (let z = -15; z <= 15; z += 2.5) if (Math.hypot(x, z) <= 15) o.push([x, z]); for (let x = -60; x <= 60; x += 5) for (let z = -60; z <= 60; z += 5) { const d = Math.hypot(x, z); if (d > 15 && d <= 60) o.push([x, z]); } return o.sort((p, q) => Math.hypot(p[0], p[1]) - Math.hypot(q[0], q[1])); })();
// COURT_ROUND how the Court comes (11.1): 1, the day out first, piece after piece: the night down from the moon, the
//             floor laid board by board from its heart, the seats rising out of the ground row by row, those who watch
//             taking their seats, the light finding whoever plays last, all by 3.3 s after the burst; brought to half in
//             her hall, the night already there; its floor laid at their feet where the world can sink the land under it;
//             0, as it was (the sky climbing behind a wavy line, the floor behind a lit rim, the seats behind a level line).
//   COURT_COME when each comes, s after the burst (the night, the floor, the seats, those who watch, the light)
const COURT_ROUND = 1;
const COURT_COME = { night: 1.2, floor: [0.4, 1.6], seats: [1.0, 2.2], sit: [1.2, 2.9], spot: [2.6, 3.3] };
// WINK_AT where her film of the wink is played (her dancers going out, she among them, the eye close on her from behind, her
//         look back over her left shoulder, the wink, and she one of them again: `exitP`). 'both': at her own fall in the
//         Court, and when she brings whoever plays down in the Court, the ball over for THEM (« il manque l'animaation quand
//         elle me bat en seconde phase là, celle avec le clin d'oeil », 2026-12-06); 'hers': at her fall only, as it was
//         (brought down by her in the Court, they saw her curtsey and the Court burst); 'his': at their fall only (her own
//         fall in the Court kneels and is bats, as with no Court about her).
//   WIN   its times when she has won, s from their fall: the cut close to her (b), the cut to the floor over them (c), her look
//         back (in from, in by, out from, out by), the wink, she one of them (turn), the night let go quietly (broke), the eye
//         given back (back), her end (end). All within the 4.2 s they lie and a breath: main.js asks what next 2.2 s after
//         her end, so at about 6.9 s from their fall (it was 4.8, her curtsey).
const WINK_AT = 'both';
const WIN = { b: 1.0, c: 2.75, look: [1.05, 1.5, 2.3, 2.65], wink: 1.6, turn: 2.85, broke: 3.0, back: 3.6, end: 4.65 };

// A mask of porcelain: a shell the shape of a face (a brow, the bridge of a nose, cheeks, a chin), and what is drawn
// on it: its outline, its eyes (almonds, drawn up outward, a line of gold round each), gold at its rim and across its
// brow; a whole one has a mouth, in wine, and a tear of red under one eye; half a one ends over the nose, lower there
// and higher toward the temples, and has a red stone at its brow. (`aUv`: across it and up it, -1 to 1.)
const maskGeo = (n = 22) => {
  const g = new THREE.PlaneGeometry(2, 2, n, n), pos = g.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i), v = pos.getY(i);
    const wrap = 0.075 * (Math.sqrt(Math.max(0, 1 - 0.8 * u * u)) - 1), nose = 0.03 * Math.exp(-((u / 0.2) ** 2)) * Math.exp(-(((v + 0.1) / 0.34) ** 2));
    const brow = 0.006 * Math.exp(-(((v - 0.36) / 0.14) ** 2)), cheek = 0.008 * Math.exp(-(((Math.abs(u) - 0.5) / 0.25) ** 2)) * Math.exp(-(((v + 0.15) / 0.25) ** 2)), chin = -0.08 * Math.max(0, -v - 0.5) ** 2;
    uv[i * 2] = u; uv[i * 2 + 1] = v;
    pos.setXYZ(i, u * 0.098, v * 0.132, wrap + nose + brow + cheek + chin);
  }
  g.setAttribute('aUv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
};
const MASK_GLSL = /* glsl */ `
  vec4 maskPaint(vec2 uv, float half_, float l, float glint) {
    float u = uv.x, v = uv.y, au = abs(u);
    float w = mix(0.66, 1.0, smoothstep(-1.0, 0.15, v)), o = length(vec2(u / w, v * 0.98));
    if (o > 1.0) return vec4(0.0);
    float low = -0.08 - 0.34 * exp(-(u * u) / 0.03) + 0.3 * u * u;
    if (half_ > 0.5 && v < low) return vec4(0.0);
    float lit = 0.5 + 0.6 * smoothstep(-0.3, 0.5, l);
    vec3 c = vec3(0.7, 0.68, 0.64) * lit;
    vec2 q = vec2((au - 0.42) / 0.25, (v - 0.2 - (au - 0.42) * 0.3) / 0.1);
    float e = length(q), eye = 1.0 - smoothstep(0.9, 1.0, e);
    float gold = smoothstep(0.9, 0.95, o) + (half_ > 0.5 ? smoothstep(0.08, 0.03, v - low) : 0.0);
    gold = max(gold, smoothstep(1.5, 1.35, e) * smoothstep(1.0, 1.15, e));
    gold = max(gold, smoothstep(0.04, 0.015, abs(v - 0.62 - 0.1 * cos(u * 9.0))) * step(au, 0.6) * 0.85);
    gold = max(gold, smoothstep(0.03, 0.012, abs(au - 0.74 - 0.08 * sin(v * 7.0))) * step(-0.1, v) * step(v, 0.5) * 0.6);
    c = mix(c, vec3(0.62, 0.42, 0.13) * (0.55 + 0.7 * smoothstep(-0.3, 0.5, l)), clamp(gold, 0.0, 1.0));
    c = mix(c, vec3(0.015, 0.0, 0.01), eye); c += vec3(3.2, 0.12, 0.22) * eye * glint;
    if (half_ < 0.5) c = mix(c, vec3(0.42, 0.02, 0.06) * lit, smoothstep(0.065, 0.03, abs(v + 0.52 + 0.3 * u * u)) * step(au, 0.24));
    float red = half_ < 0.5 ? smoothstep(0.05, 0.02, abs(u - 0.42)) * step(v, 0.07) * step(-0.3, v) * (1.0 - eye)
                            : 1.0 - smoothstep(0.06, 0.09, length(vec2(u, (v - 0.5) * 0.8)));
    c = mix(c, vec3(0.55, 0.02, 0.06), red * 0.92);
    return vec4(c, 1.0);
  }`;

let sharedHud = null;

export function createCarmilla({ air, world, ruin, fx, fire, scene, camera, walker: theirWalker, entities, player: you, heard, compile = null }) {
  /** What she strikes with, among all that is there: as the list of them takes harm, by her measure. */
  const deal = (h) => { h.amount *= MIGHT; return entities.harm(h); };
  const ground = (x, z) => Math.max(world.ground(x, z), world.water - 1.3);
  const say = (what, o = {}) => heard?.('carmilla', { what, ...o });
  const clock = { value: 0 };
  void fire; void AIR;

  // ---- her body: fetched, and stood up as Lize's is (lize-body.js) ----
  let body = null, prepared = false;
  // (her wings, as made in Blender (tools/carmilla-model.py, WINGS): 34 joints in her file after all of hers, LWingRoot
  // under her Chest to LWingF5c, and R...; posed by wingSet below. WINGED (at the head, with the rest of W) false: her
  // file without them and the flat wings drawn here before them.)
  const ready = loadBody({ air, url: WINGED ? './models/carmilla-winged.bin' : './models/carmilla.bin', face: './models/carmilla-face.png', held: null, scale: S, legs: 'skirt cape hair', outline: 0.0018, glow: [2.2, 0.08, 0.2], ember: [0.55, 0.012, 0.045], eye: [0.0338, 1.5455], tune: { cape: { stiffness: 0.5, gravity: 0.95, drag: 0.5 }, skirt: { stiffness: 0.55, gravity: 0.85 }, hair: { stiffness: 0.5, gravity: 0.9 } } }).then((made) => {
    body = made; body.ember = 0.1;
    scene.add(onlyShown(body.root)); if (body.ghosts) scene.add(body.ghosts);
    const shown = () => { if (phase === 'idle') { body.root.position.set(0, -500, 0); body.root.visible = false; } prepared = true; return body; };
    if (!compile) return shown();
    body.root.position.set(0, -500, 0); body.root.visible = true;
    return Promise.resolve(compile(body.root)).catch(() => {}).then(shown);
  }).catch((e) => { console.warn('Carmilla could not be made:', e); return null; });

  // ---- she, as an entity ----
  const me = { name: 'Carmilla', faction: 'wild', alive: false, solid: true, radius: 0.42, height: TALL, pos: V(), status: createStatus(), takes: (h) => takes(h) };

  // ---- how things stand ----
  let phase = 'idle', held = 0, step = 0, t = 0, cool = 0, life = LIFE, lifeMax = LIFE, guard = 0, phase2 = false, open = false;
  const caster = V(), spawn = V(), vel = V(), tmp = V(), tmp2 = V(), tmp3 = V(), fwd = V(), side = V();
  let yaw = 0, grounded = true, act = null, lastAct = '', idleFor = 0, sunk = 0;
  const coolOf = {};
  let shake = 0, white = 0, lockK = false, hitK = 0, gone = 0, goneWant = 0, endFor = 0, dark = 0, darkWant = 0, emberK = 0.1, emberWant = 0.1;
  const view = { k: 0, eye: V(), target: V() };
  let viewWant = 0, viewT = 0, cineFov = 0, fovShown = 0, still = false;
  let gait = 0, feetAt = [[0.1, 0.02], [-0.1, -0.03]];
  // (PLANT: her feet held where they come down (src/feet.js), told each frame where she is and how she goes, and laid
  // by her heading as drawn; settled at once after she is put somewhere at a stroke, by the heading she is given then)
  const steps = createFeet({ S, ankle: ANKLE, side: 0.1, lift: 0.16 * S, leg: LEG * S, hip: HIP * S, stepMost: STRIDE_MOST, heldMost: SPREAD, dash: DASH });
  const feet = PLANT ? steps.feet : [1, -1].map((k) => ({ k, at: V(), want: V() }));
  const go = { pos: me.pos, vel: V(), yaw: 0, grounded: true, drop: 0, rest: feetAt, ground, turn: 0, dart: true };
  let feetDue = false, yawFeet = 0;
  const posWas = V();
  let airFeet = false;
  const goV = V();
  const P = { hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0.2, 0.95, 0.1], bend: [1, -0.6, -0.3] }, armR: { at: [-0.2, 0.95, 0.1], bend: [-1, -0.6, -0.3] } };
  const W = JSON.parse(JSON.stringify(P));
  const zero = () => ({ hips: [0, 0, 0], hipTurn: [0, 0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0], armL: { at: [0, 0, 0], bend: [0, 0, 0] }, armR: { at: [0, 0, 0], bend: [0, 0, 0] } });
  let PV = zero(), snap = 9;
  // (what she was doing as it ended, handed to what follows for a moment (HANDOFF); the tell of what comes next in a
  // string, leant toward in a recovery (LOOKAHEAD); the springs' stiffness as drawn; her heading as drawn, which in her
  // lunge comes round after where she aims (TURN_MOST))
  const passW = makePose(), passMix = makePose(), lookW = makePose(), lookMix = makePose(), lastW = makePose(), keyV = [0, 0, 0], keyB = [0, 0, 0];
  // (where curves through keys write each frame, one array each: the hands, and the ways of the elbows)
  const keyAR = [0, 0, 0], keyAL = [0, 0, 0], keyBR = [0, 0, 0], keyBL = [0, 0, 0];
  const pass = makePassage(), keyTA = [0, 0, 0], keyTB = [0, 0, 0];
  // (SEEN: her own passage over the next thing's tell; and when the last thing ended (`t`))
  const auth = makeAuthored();
  let endedAt = -9;
  // (the take-off's keys, her own copies: their first key is where her crouch leaves each arm)
  const offAR = TAKEOFF_ARM_R.map(([t, v]) => [t, v.slice()]), offBR = TAKEOFF_BEND_R.map(([t, v]) => [t, v.slice()]), offAL = TAKEOFF_ARM_L.map(([t, v]) => [t, v.slice()]), offBL = TAKEOFF_BEND_L.map(([t, v]) => [t, v.slice()]);
  let passT = 9, passLong = 0, lookK = 0, lookKind = '', snapD = 9, yawD = 0, yawAim = 0, yawOwn = false, yawHold = 0;
  const palmR = V(), palmL = V(), dFwd = V(), dSide = V(), dDir = V();
  const cine = {};
  // (the blade of blood in her right hand: how much of it is there; and where it points, if she is pointing it)
  let bladeK = 0, bladeWant = 0, bladeAim = null;
  // (the Masquerade shown as a film: on, just now; and her mask: there, and how far from her hand to her face)
  let filmOn = false, wideOn = false, sightT = 0, maskWant = 0, maskOn = 0;
  const eyeV = V(), tgtV = V();
  // (her cup: how much of it is there; where its mouth is)
  let cupK = 0;
  const cupAt = V();
  // (aloft: on her wings, so high; how many things she will do from there before the ball; her wings, how far open.
  // And the ball of blood about her: how much of it is there.)
  // (W: hers of her file, how far out by the eased rule of WING_OPEN / WING_SHUT; how far drawn up for a dive, and swept back in it)
  const flight = { on: false, left: 0, h: 0, hWant: 0, wing: 0, ramp: 0, aim: 0, dive: 0, raise: 0, pose: null };
  let orbK = 0, orbWant = 0, orbMelt = 0, lastRanged = true, bloodT = 0;
  // (what she will do next without a breath between: a string of things, begun)
  const comboQ = [];
  // (all of her turned over, about her middle: heels over head)
  const leanQ = new THREE.Quaternion(), legQ = V(), legA = V(), legB = V(), wingM = new THREE.Matrix4(), wingQ = new THREE.Quaternion(), q2 = new THREE.Quaternion();
  let leanOn = false, leanPivot = 1;
  // (whoever plays, in her hands: how they lie; and that they are not their own to move)
  const carry = { lean: new THREE.Quaternion(), want: new THREE.Quaternion(), k: 0, on: false, hold: 0,
    // (HOLDS: how they are laid as shown, going over to `want`; what hold it is, said to their figure (`kind`, `dip`, `jolt`,
    // `side`, `land`); their hand on her right palm while `handOn`, read when they are posed (`hand`); kept on them
    // after she lets go until they are down (`untilLand`, s at most))
    shown: new THREE.Quaternion(), eased: false, rate: LAY_RATE, kind: null, dip: 0, jolt: 0, side: 1, land: null, hand: null, handAt: V(), handOn: false, untilLand: 0 };
  let grabLock = false, heldP = null;
  const layV = V();
  /** How whoever plays is laid this frame: all of them turned from upright to `v`, as `kind` of hold; eased when `eased`. */
  function lay(v, kind = null, eased = false, rate = LAY_RATE) { carry.on = true; carry.want.setFromUnitVectors(UP, layV.copy(v).normalize()); carry.eased = eased; carry.rate = rate; if (eased && kind) carry.kind = kind; }
  function dropHeld() { if (heldP) { if (heldP.held) heldP.release(me); heldP = null; } grabLock = false; }
  const bladeTo = V(), bladeTip = V();

  const fwdOf = (y, out) => out.set(Math.sin(y), 0, Math.cos(y));
  const leftOf = (y, out) => out.set(Math.cos(y), 0, -Math.sin(y));
  /** A point of her body, as she faces (m, as she stands), in the world. */
  const bodyAt = (x, y, z, out = V()) => { fwdOf(yaw, fwd); leftOf(yaw, side); return out.copy(me.pos).addScaledVector(side, x * S).addScaledVector(fwd, z * S).setY(me.pos.y + y * S); };
  const mid = (out = V()) => out.copy(me.pos).setY(me.pos.y + 1.15 * S);
  // ---- whom she is against: whoever plays; or another in the meadow, if it struck her lately and is nearer ----
  let foe = you, foeFor = 9, struckBy = null, struckAt = -99, clockT = 0;
  const tPos = () => foe.pos;
  const tMid = (out = V()) => out.copy(foe.pos).setY(foe.pos.y + (foe === you ? 1.0 : 0.5 * (foe.height ?? 2)));
  const tVel = (out) => (foe === you ? out.copy(theirWalker.vel) : out.set(0, 0, 0));
  const tYaw = () => (foe === you ? theirWalker.yaw : Math.atan2(me.pos.x - foe.pos.x, me.pos.z - foe.pos.z));
  const flatTo = (o) => Math.hypot(o.pos.x - me.pos.x, o.pos.z - me.pos.z);
  const leadV = V();
  /** Where they will be in `secs`, if they go on as they are (`k`: how much of that is believed). */
  const lead = (secs, k = 0.8, out = V()) => { tMid(out); tVel(leadV); leadV.y *= 0.2; return out.addScaledVector(leadV, k * secs); };
  // (where what is in her cup is to fall: on them, at whatever height they are, not on the ground under them; and,
  // from the air, a little ahead of where they go)
  const fallV = V();
  const fallAt = (secs, out = fallV) => { out.copy(foe.pos); if (flight.on) { tVel(leadV); out.x += leadV.x * 0.6 * secs; out.z += leadV.z * 0.6 * secs; } return out; };
  function chooseFoe(dt) {
    foeFor += dt;
    if (act || foeFor < 3 || dom.on) return;
    let best = you, bd = you.felled ? 1e9 : flatTo(you);
    for (const o of entities.list) {
      if (o === me || o === you || !o.alive || o.prey?.felled || !entities.hostile(me, o)) continue;
      const d = flatTo(o) * (struckBy === o && clockT - struckAt < 7 ? 0.35 : 1);
      if (d < bd && flatTo(o) < 80) { bd = d; best = o; }
    }
    if (best !== foe) { foe = best; foeFor = 0; }
  }

  // ---- what is shown over the view: her name and her life, the words ----
  const hud = sharedHud ??= (() => {
    if (typeof document === 'undefined') return null;
    const css = document.createElement('style');
    css.textContent = `
      #cm { position: fixed; left: 50%; bottom: 7vh; transform: translateX(-50%); width: min(56vw, 86vh); display: flex; flex-direction: column; pointer-events: none; color: #f3e6e6; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; text-align: center; opacity: 0; transition: opacity 1.2s ease; text-shadow: 0 0.1vh 0.6vh rgba(8, 2, 4, 0.85); }
      #cm.on { opacity: 1; }
      #cm .n { font-size: 1.45vh; letter-spacing: 0.34em; text-transform: uppercase; opacity: 0.9; }
      #cm .b { position: relative; height: 0.62vh; margin: 0.9vh 0 0; background: rgba(14, 6, 10, 0.6); box-shadow: 0 0 0 1px rgba(226, 196, 200, 0.35); }
      #cm .b i { position: absolute; inset: 0; transform-origin: left; }
      #cm .b .lag { background: rgba(150, 40, 60, 0.5); transition: transform 0.9s ease 0.35s; }
      #cm .b .now { background: linear-gradient(#f6eaea, #b9a2a6); }
      #cm.two .b .now { background: linear-gradient(#ffc2c8, #b3122c 55%, #4e0613); }
      #cm.two .b { height: 0.8vh; box-shadow: 0 0 0 1px rgba(255, 150, 165, 0.5), 0 0 1.2vh rgba(179, 18, 44, 0.5); }
      #cm.fed .b .now { filter: brightness(1.7); }
      #cm-say { position: fixed; left: 0; right: 0; bottom: 17vh; pointer-events: none; text-align: center; color: #f3e6e6; font: italic 2.7vh/1.4 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; letter-spacing: 0.08em; text-shadow: 0 0 1.2vh rgba(0, 0, 0, 0.95), 0 0.2vh 0.4vh rgba(0, 0, 0, 0.9); }
      #cm-say span { display: block; opacity: 0; transform: translateY(0.6vh); transition: opacity 0.8s ease, transform 0.8s ease, letter-spacing 2.2s ease; }
      #cm-say span.in { opacity: 1; transform: none; }
      #cm-say span.name { font-style: normal; font-size: 4.2vh; letter-spacing: 0.5em; text-transform: uppercase; color: #f6c4cb; }
      #cm-say span.name.in { letter-spacing: 0.62em; }
      #cm-say span.boom { font-size: 4.6vh; letter-spacing: 0.16em; color: #f6c4cb; }
      #cm-end { position: fixed; left: 0; right: 0; top: 40vh; pointer-events: none; text-align: center; color: #f3e6e6; font-family: 'Palatino Linotype', 'Book Antiqua', Palatino, Georgia, serif; opacity: 0; transition: opacity 2s ease; text-shadow: 0 0 1.6vh rgba(0, 0, 0, 0.8); }
      #cm-end.on { opacity: 1; }
      #cm-end .r { width: 0; height: 1px; margin: 1.6vh auto; background: linear-gradient(90deg, transparent, #b3122c, transparent); transition: width 2.4s ease 0.3s; }
      #cm-end.on .r { width: min(52vw, 70vh); }
      #cm-end .w { font-size: 3.3vh; letter-spacing: 0.58em; text-transform: uppercase; padding-left: 0.58em; }
      #cm-end .s { margin-top: 0.4vh; font-size: 1.4vh; letter-spacing: 0.3em; text-transform: uppercase; opacity: 0.7; }
      body.shot #cm, body.shot #cm-say, body.shot #cm-end, body.menued #cm, body.menued #cm-say { display: none; }`;
    document.head.appendChild(css);
    const box = document.createElement('div'); box.id = 'cm';
    box.innerHTML = `<div class="n">${HP_NAME}</div><div class="b"><i class="lag"></i><i class="now"></i></div>`;
    const sayEl = document.createElement('div'); sayEl.id = 'cm-say';
    const end = document.createElement('div'); end.id = 'cm-end';
    end.innerHTML = '<div class="r"></div><div class="w">The Court Adjourned</div><div class="r"></div><div class="s">the countess sleeps</div>';
    document.body.append(box, sayEl, end);
    const now = box.querySelector('.now'), lag = box.querySelector('.lag');
    let shownK = -1;
    return {
      show(on) { box.classList.toggle('on', on); },
      name(text) { box.querySelector('.n').textContent = text; },
      two(on) { box.classList.toggle('two', on); },
      fed(on) { box.classList.toggle('fed', on); },
      life(k) { if (Math.abs(k - shownK) < 0.002) return; shownK = k; now.style.transform = `scaleX(${k})`; lag.style.transform = `scaleX(${k})`; },
      words(lines, n, cls = []) {
        while (sayEl.children.length < lines.length) sayEl.appendChild(document.createElement('span'));
        while (sayEl.children.length > lines.length) sayEl.lastChild.remove();
        lines.forEach((l, i) => { const s = sayEl.children[i]; if (s.textContent !== l) s.textContent = l; s.className = (cls[i] ?? '') + (i < n ? ' in' : ''); });
      },
      quiet() { for (const s of sayEl.children) s.className = s.className.replace(' in', ''); },
      end(on) { end.classList.toggle('on', on); },
    };
  })();

  // ---- things that go off one after another ----
  const queue = [];
  const later = (at, fn) => queue.push({ at, fn });
  function queueFrame(dt) { for (let i = queue.length - 1; i >= 0; i--) { queue[i].at -= dt; if (queue[i].at <= 0) { const q = queue[i]; queue.splice(i, 1); q.fn(); } } }

  // ===================================================================================== mist, drops, bats
  function mist(p, n, r = 0.5, up = 0.6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = 0.6 + 1.6 * Math.random(); fx.spawn({ kind: 2, x: p.x + rnd(r), y: p.y + rnd(r * 1.6), z: p.z + rnd(r), vx: Math.cos(a) * s, vy: up * Math.random(), vz: Math.sin(a) * s, life: 0.7 + 0.7 * Math.random(), size: [0.5, 1.5], colour: i % 3 ? DEEP : BLOOD, alpha: 0.5, drag: 2 }); }
  }
  function drops(p, n, sp = 6) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, u = Math.random(), s = sp * (0.3 + 0.7 * Math.random()); if (i % 4 === 3) fx.spawn({ kind: 1, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: u * s + 1.5, vz: Math.sin(a) * s, life: 0.3 + 0.3 * Math.random(), size: [0.06, 0.03], colour: PALE, grav: -15, drag: 0.7 }); else fx.spawn({ kind: 4, x: p.x, y: p.y, z: p.z, vx: Math.cos(a) * s, vy: u * s + 1.5, vz: Math.sin(a) * s, life: 0.4 + 0.5 * Math.random(), size: [0.045, 0.035], colour: i % 3 ? BLOOD : DEEP, alpha: 1, grav: -16, drag: 0.7, spin: rnd(6) }); }
  }
  function bats(p, n, sp = 5, r = 0.5) {
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp * (0.4 + 0.6 * Math.random()); fx.spawn({ kind: 4, x: p.x + rnd(r), y: p.y + rnd(r), z: p.z + rnd(r), vx: Math.cos(a) * s, vy: 1.5 + Math.random() * sp * 0.8, vz: Math.sin(a) * s, life: 1.0 + 1.2 * Math.random(), size: [0.2, 0.09], colour: i % 4 ? NIGHT : DEEP, alpha: 0.95, grav: 1.2, drag: 0.9, spin: rnd(9) }); }
  }
  // ---- the instant held, in her colours (drawn by the page: main.js reads `frame`) ----
  const held3 = { at: V(), k: 0, flip: 1, left: 0, pal: FRAME_PAL };
  // (the way from her to whoever she is against: the way most of what she does goes)
  const toFoe = () => tMid(V()).sub(mid(tmp)).normalize();
  // (`dir`: the way the blow went. The instant's lines then all go that way, from where it landed: page.js uPyreDir)
  // (`wide`: how much ground the blow took in, 0 to 1: its lines side by side for a thrust, opened out as a fan for a sweep)
  const instant = (at, long, k = 1, dir = null, wide = 0.3) => { held3.dir = dir; held3.wide = wide; if (foe !== you) { k *= clamp(1.5 - camera.position.distanceTo(at) / 36, 0, 1); if (k < 0.2) return; } held3.at.copy(at); held3.left = Math.max(held3.left, long); held3.k = k; held3.flip = (held3.flip > 0 ? -1 : 1) * (1 + Math.floor(Math.random() * 6)); };
  // (COURT, FLASH_OWN: what a blow of hers does to the eye of whoever plays. `who`: those it struck (a list), or whether it
  // was they (true, false); the shake `shk`, and the instant held at `at` along `dir`, only if they were among them; and no
  // instant while her hall stands. With FLASH_OWN false, as every blow did before: both, whoever it struck)
  function struckEye(who, shk, at, long, k = 1, dir = null, wide = 0.3) {
    if (FLASH_OWN && !(who === true || (Array.isArray(who) && who.includes(you)))) return;
    if (shk > 0) shake = Math.max(shake, shk);
    if (long > 0 && !(FLASH_OWN && dom.on && !dom.open)) instant(at, long, k, dir, wide);
  }

  // ---- marks on the ground, before something lands there: a round of it, or a ring; a rose drawn in it, filling ----
  const markMat = () => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { uK: { value: 0 }, uIn: { value: 0 }, uT: clock },
    vertexShader: 'varying vec2 vP; void main() { vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform float uK; uniform float uIn; uniform float uT; varying vec2 vP;
      void main() {
        float r = length(vP); if (r > 1.04 || r < uIn - 0.04) discard;
        float a = atan(vP.y, vP.x), w = 1.0 - uIn, q = (r - uIn) / max(w, 1e-3);
        float rim = smoothstep(0.035, 0.0, abs(r - 1.0)) + smoothstep(0.035, 0.0, abs(r - uIn)) * step(0.01, uIn);
        // (a rose of eight petals, turning slowly; a second rim within the first)
        float pet = smoothstep(0.05, 0.0, abs(q - (0.42 + 0.3 * abs(cos(a * 4.0 + uT * 0.5))))) * (1.0 - step(0.01, uIn));
        float in2 = smoothstep(0.02, 0.0, abs(q - 0.88));
        float fill = (1.0 - smoothstep(uK - 0.12, uK, q * 0.999)) * 0.32;
        float al = (rim + pet * 0.6 + in2 * 0.5 + fill) * (0.6 + 0.4 * sin(uT * (9.0 + 24.0 * uK))) * (0.35 + 0.65 * uK);
        // (laid over the grass, not added to it: on green, a light of red is yellow)
        gl_FragColor = vec4(vec3(0.86, 0.02, 0.1) + vec3(0.6, 0.5, 0.45) * (rim + in2) * 0.5, clamp(al * 1.25, 0.0, 0.94));
      }`,
  });
  // (what is to come is no longer drawn on the ground: it was asked for that the fight be clean of it. A mark is still
  // laid, and what it comes to still comes; it is only not shown. ?marks shows them again, to work on them)
  const SHOWN = (() => { try { return new URLSearchParams(location.search).has('marks'); } catch { return false; } })();
  const marks = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 56).rotateX(-Math.PI / 2), markMat()); m.visible = false; m.renderOrder = 4; m.frustumCulled = false; scene.add(m); return { m, on: false, t: 0, life: 1 }; });
  /** A mark at p, r (m) to its rim, there for `life` (s); `inner`: a ring, its inner edge so far from its middle (m). */
  function mark(p, r, life2, inner = 0) {
    const k = marks.find((x) => !x.on) ?? marks[0];
    k.on = true; k.t = 0; k.life = life2; k.m.position.set(p.x, ground(p.x, p.z) + 0.14, p.z); k.m.scale.setScalar(r); k.m.material.uniforms.uIn.value = inner / r; k.m.visible = SHOWN;
    return k;
  }
  const moveMark = (k, q) => { if (k?.on) k.m.position.set(q.x, ground(q.x, q.z) + 0.14, q.z); };
  function marksFrame(dt) { for (const k of marks) { if (!k.on) continue; k.t += dt; k.m.material.uniforms.uK.value = clamp(k.t / k.life, 0, 1); if (k.t >= k.life + 0.08) { k.on = false; k.m.visible = false; } } }
  const marksClear = () => { for (const k of marks) { k.on = false; k.m.visible = false; } };
  /** A lane told on the ground: rounds of it from her, the way she faces, so far. */
  const lane = (from, way, far, r, life2, first = 3) => { for (let q = first; q <= far; q += r * 2.3) mark(tmp2.set(from.x + way.x * q, 0, from.z + way.z * q), r, life2); };

  // ===================================================================================== blood, shaped
  // Needles, and the spears that fall: one mesh draws them all, each two leaves crossed along its length, bright at its heart.
  const spindle = (() => {
    const g = new THREE.BufferGeometry(), p = [], uv = [];
    for (const [ax, ay] of [[1, 0], [0, 1]]) for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { p.push((u - 0.5) * ax, (u - 0.5) * ay, v); uv.push(u, v); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    return g;
  })();
  const bloodMat = (inst) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: clock },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * viewMatrix * modelMatrix * ${inst ? 'instanceMatrix * ' : ''}vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float uT; varying vec2 vUv;
      void main() {
        float x = 1.0 - abs(vUv.x - 0.5) * 2.0, along = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float core = pow(x, 5.0) * along, body = pow(x, 1.6) * along;
        vec3 c = vec3(0.9, 0.03, 0.09) * body * 1.3 + vec3(1.6, 0.75, 0.7) * core * (0.85 + 0.15 * sin(uT * 40.0 + vUv.y * 30.0));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const needles = (() => {
    const MAX = 48, list = Array.from({ length: MAX }, () => ({ on: false, p: V(), v: V(), len: 1.1, w: 0.16, t: 0, life: 1, hurt: 0, hang: false, fall: null }));
    const mesh = new THREE.InstancedMesh(spindle, bloodMat(true), MAX); mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 3; scene.add(mesh);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = V(), d = V(), back = V();
    return {
      list,
      /** One of them at p, pointing along v (and going so, unless it hangs there). */
      add(p, v, o = {}) { const n = list.find((x) => !x.on) ?? list[0]; n.on = true; n.p.copy(p); n.v.copy(v); n.t = 0; n.life = o.life ?? 1.6; n.hurt = o.hurt ?? 6; n.len = o.len ?? 1.1; n.w = o.w ?? 0.16; n.hang = Boolean(o.hang); n.fall = o.fall ?? null; return n; },
      clear() { for (const n of list) n.on = false; mesh.count = 0; },
      frame(dt) {
        let c = 0;
        for (const n of list) {
          if (!n.on) continue;
          n.t += dt;
          if (!n.hang) {
            n.p.addScaledVector(n.v, dt);
            if (n.fall) { if (n.p.y <= n.fall.y + 0.3) { n.on = false; n.fall.fn?.(); continue; } }
            else {
              d.copy(n.v).normalize();
              const hit = deal({ kind: 'blow', phenomenon: 'blood', at: n.p, r: 0.75, amount: n.hurt, dir: d.clone(), push: 4, lift: 0, from: me, falloff: false });
              if (hit.length) { n.on = false; drops(n.p.clone(), 8, 6); say('hit', { p: n.p.clone(), big: 0.3 }); continue; }
              if (n.p.y < ground(n.p.x, n.p.z) + 0.05) { n.on = false; drops(n.p.clone(), 4, 4); continue; }
            }
            if (n.t > n.life) { n.on = false; continue; }
          }
          d.copy(n.v); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); d.normalize();
          const grow = Math.min(1, n.t / 0.14);
          back.copy(n.p).addScaledVector(d, -n.len * 0.5 * grow);
          m4.compose(back, q.setFromUnitVectors(ZED, d), sc.set(n.w * grow, n.w * grow, n.len * grow)); mesh.setMatrixAt(c++, m4);
        }
        mesh.count = c; mesh.instanceMatrix.needsUpdate = true;
      },
    };
  })();
  // (the blade in her hand: the same leaves, long)
  const blade = new THREE.Mesh(spindle, bloodMat(false)); blade.visible = false; blade.frustumCulled = false; blade.renderOrder = 3; scene.add(blade);
  // (the mask she lifts to her face before she is one of them: half a one, her mouth left bare)
  const maskM = new THREE.Mesh(maskGeo(), new THREE.ShaderMaterial({
    uniforms: { uSun: air.uniforms.uSun }, side: THREE.DoubleSide,
    vertexShader: 'attribute vec2 aUv; varying vec2 vUv; varying vec3 vN; void main() { vUv = aUv; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform vec3 uSun; varying vec2 vUv; varying vec3 vN;` + MASK_GLSL + /* glsl */ `
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        vec4 m = maskPaint(vUv, 1.0, dot(n, normalize(uSun)), 0.0);
        if (m.a < 0.5) discard;
        gl_FragColor = vec4(m.rgb, 1.0);
      }`,
  }));
  maskM.visible = false; maskM.frustumCulled = false; scene.add(maskM);
  // ---- her cup: a chalice of gold, a foot, a stem with a knop, a bowl; what is in it to its brim ----
  const cup = (() => {
    const pos = [], nor = [], prt = [];
    const add = (g, part) => { const n = g.index ? g.toNonIndexed() : g; pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) prt.push(part); };
    add(new THREE.LatheGeometry([[0.001, 0], [0.05, 0], [0.046, 0.012], [0.014, 0.03], [0.011, 0.085], [0.021, 0.1], [0.012, 0.113], [0.03, 0.13], [0.052, 0.165], [0.058, 0.212], [0.054, 0.216], [0.05, 0.2]].map(([x, y]) => new THREE.Vector2(x, y)), 20), 0);
    add(new THREE.CircleGeometry(0.051, 18).rotateX(-Math.PI / 2).translate(0, 0.204, 0), 1);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aPart', new THREE.Float32BufferAttribute(prt, 1));
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun, uT: clock }, side: THREE.DoubleSide,
      vertexShader: 'attribute float aPart; varying float vPart; varying vec3 vN; varying vec3 vW; void main() { vPart = aPart; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; varying float vPart; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          vec3 e = normalize(cameraPosition - vW), s = normalize(uSun);
          float l = dot(n, s), f = pow(1.0 - max(dot(n, e), 0.0), 3.0), sp = pow(max(dot(reflect(-s, n), e), 0.0), 30.0);
          vec3 c = vPart < 0.5 ? vec3(0.42, 0.27, 0.08) * (0.45 + 0.75 * smoothstep(-0.2, 0.5, l)) + vec3(0.9, 0.7, 0.35) * (sp + f * 0.35)
                               : vec3(0.16, 0.004, 0.018) * (0.7 + 0.3 * sin(uT * 3.0 + vW.x * 40.0 + vW.z * 31.0)) + vec3(0.7, 0.3, 0.3) * sp;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; scene.add(m);
    return m;
  })();
  // ---- what is in it, standing out of it: four streams, and each is poured, not held. Its end is drawn after where it
  // is wanted on a spring (slow and loose as it goes about her, a whip when it strikes); the line from the cup to its
  // end bends after that; and each part of it comes after the part before it, later the further from the cup, and
  // wanders off the line as it comes: so that it trails, sags, overshoots and is never the same shape twice, as a
  // thing poured through the air is. It is not one thickness: it swells and thins along its length, the swellings
  // going out along it; it is not round; it is drawn out fine at its end; and it sheds: drops thrown off where it
  // turns fastest, drips from under it where it hangs. ----
  const SN = 4, SS = 36, SR = 8;
  // (a thing that wanders: three waves that never come round together)
  const wob = (x) => Math.sin(x) * 0.6 + Math.sin(x * 2.3 + 1.7) * 0.3 + Math.sin(x * 4.1 + 0.5) * 0.1;
  // (what is seen in her blood: a thing that is never the same in two places, and goes smoothly from one to the next)
  const BLOOD_GLSL = 'float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }';
  // (a lash of it, to be: where it rears about her, whether it comes down on them or low across them, from which side,
  // and how its length bows on the way: none of it the same twice)
  const lashJob = (at, tell, hurt, r, big = false, slam = false) => { const an = Math.random() * TAU; return { kind: 'lash', t: 0, tell, at: at.clone(), hurt, r, big, rx: rnd(2.8), rz: -0.5 + rnd(0.9), ry: 2.3 + 2.5 * Math.random(), sweep: !slam && Math.random() < 0.45, px: Math.cos(an), pz: Math.sin(an), curl: rnd(3.4) }; };
  const streamMat = () => new THREE.ShaderMaterial({
    uniforms: { uSun: air.uniforms.uSun, uT: clock, uGlow: { value: 0 }, uLen: { value: 6 } },
    vertexShader: 'attribute float aU; attribute float aA; varying float vU; varying float vA; varying vec3 vN; varying vec3 vW; void main() { vU = aU; vA = aA; vN = normal; vW = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; uniform float uGlow; uniform float uLen; varying float vU; varying float vA; varying vec3 vN; varying vec3 vW;
      ${BLOOD_GLSL}
      void main() {
        vec3 n = normalize(vN), e = normalize(cameraPosition - vW), s = normalize(uSun);
        float l = dot(n, s), f = pow(1.0 - max(dot(n, e), 0.0), 2.0), m = vU * uLen;
        // (it runs: threads of brighter blood drawn out along it and slipping toward its end, the faster the nearer the
        // end; dark where it is thick, carried along with them)
        float ar = dot(n, vec3(1.3, 0.8, 0.5)), run = m * 1.5 - uT * (3.0 + 2.5 * vU);
        float cur = vn(vec2(ar * 1.5 + 3.0, run)) * 0.6 + vn(vec2(ar * 3.4 + 9.0, run * 2.2 + 4.0)) * 0.4;
        float thr = smoothstep(0.5, 0.76, cur), clot = smoothstep(0.32, 0.12, cur);
        // (and its beat: a swell of bright blood gone out along it toward its end, one after another)
        float beat = pow(0.5 + 0.5 * sin(m * 1.9 - uT * 9.0), 8.0);
        vec3 c = mix(vec3(0.04, 0.0, 0.003), vec3(0.24, 0.004, 0.01), 0.3 + 0.7 * smoothstep(-0.2, 0.5, l));
        c = mix(c, vec3(0.02, 0.0, 0.002), clot * 0.55);
        c = mix(c, vec3(0.62, 0.02, 0.03), clamp(thr * (0.55 + 0.3 * vU) + beat * (0.15 + 0.5 * vU), 0.0, 1.0));
        // (brighter toward its end, where it is thin and the light is through it)
        c *= 0.85 + 0.6 * vU * vU;
        c += vec3(0.9, 0.5, 0.45) * pow(max(dot(reflect(-s, n), e), 0.0), 40.0) * 0.8 + vec3(0.28, 0.005, 0.013) * f;
        c += vec3(0.75, 0.03, 0.07) * uGlow * (0.3 + 0.7 * f);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  const streams = Array.from({ length: SN }, (_, i) => {
    const n = (SS + 1) * SR, g = new THREE.BufferGeometry(), aU = new Float32Array(n), aA = new Float32Array(n), idx = [];
    for (let j = 0; j <= SS; j++) for (let k = 0; k < SR; k++) { aU[j * SR + k] = j / SS; aA[j * SR + k] = k / SR; }
    for (let j = 0; j < SS; j++) for (let k = 0; k < SR; k++) { const a = j * SR + k, b = j * SR + (k + 1) % SR; idx.push(a, b, a + SR, b, b + SR, a + SR); }
    const P2 = new THREE.BufferAttribute(new Float32Array(n * 3), 3), N2 = new THREE.BufferAttribute(new Float32Array(n * 3), 3); P2.setUsage(THREE.DynamicDrawUsage); N2.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', P2); g.setAttribute('normal', N2); g.setAttribute('aU', new THREE.BufferAttribute(aU, 1)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, streamMat()); mesh.visible = false; mesh.frustumCulled = false; scene.add(mesh);
    return { i, mesh, P2, N2, k: 0, tip: V(), tipV: V(), want: V(), c1: V(), c2: V(), job: null, glow: 0, thick: 1, fresh: true, drip: Math.random(), pts: Array.from({ length: SS + 1 }, () => V()), sp: new Float32Array(SS + 1) };
  });
  // (the gashes her claws leave: which blow is being drawn now, and by which hand)
  const gashes = createGashes({ scene, air, ground });
  let clawRake = null, clawHand = 'R';
  const clawTip = V(), bleedAt = V(), bleedWay = V();
  // (blood off each one her claws struck, at their own middle and the way from her to them; heard once, at the nearest of
  // them: never at whoever she fights when the blow took another beside her)
  function bleed(hit, n, big) {
    let near = null, nd = Infinity;
    for (const o of hit) {
      bleedAt.copy(o.pos).setY(o.pos.y + (o === you ? 1.0 : 0.5 * (o.height ?? 2)));
      bleedWay.set(o.pos.x - me.pos.x, 0, o.pos.z - me.pos.z); if (bleedWay.lengthSq() < 1e-6) fwdOf(yaw, bleedWay); bleedWay.normalize();
      gashes.splash(bleedAt, bleedWay, n);
      const d = o.pos.distanceToSquared(me.pos); if (d < nd) { nd = d; near = o; }
    }
    if (near) say('splash', { p: near.pos.clone().setY(near.pos.y + (near === you ? 1.0 : 0.5 * (near.height ?? 2))), big });
  }
  // ---- AIR: what her attacks from the air keep between frames (the head of the file, AIR) ----
  // (how many she has done this time aloft, and how much harm she has taken in it; how far out her wings are as these
  // acts have them, and how they stand, eased (given to the wings as flight.pose); the strokes each hand is drawing)
  let airN = 0, airTook = 0, airOutK = 0, airH = 0;
  let airFeetW = null, airTuck = 0, airUpWas = false;
  /** Her feet kept `h` over the ground under her this frame, exactly (not on the Court's spring, which trails a fall by a tenth of a second and more): her own way through the air is written. */
  function airAt(h, dt) {
    const g = ground(me.pos.x, me.pos.z); airH = Math.max(0, h); flight.h = flight.hWant = 0;
    // (the world stopped (dt 0: Time held, a frame drawn for a still): she is held where she is)
    if (airH > 0.02 || me.pos.y > g + 0.02) { grounded = false; vel.y = dt > 0 ? (g + airH - me.pos.y) / dt + GRAV * dt : 0; }
  }
  const airWing = { L: { raise: 0, spread: 0, sweep: 0, out: 0, roll: 0, span: 1 }, R: { raise: 0, spread: 0, sweep: 0, out: 0, roll: 0, span: 1 } };
  const airRake = { R: null, L: null }, airTip = V(), airP = V(), airQ = V();
  // (what is set, for the tools: lab.carmilla.aims, as lab.briar.aims is; one each for an act, and one for each whirl
  // in flight)
  const aims = Array.from({ length: 6 }, () => ({ on: false, kind: '', at: V(), r: 0, settled: false, harmAt: 0, owner: null }));
  function aimOf(owner, kind) {
    let s = null, free = null;
    for (const x of aims) { if (x.on && x.owner === owner) { s = x; break; } if (!free && !x.on) free = x; }
    if (!s) { s = free ?? aims[0]; s.on = true; s.owner = owner; s.settled = false; }
    s.kind = kind; return s;
  }
  const aimsDrop = (owner) => { for (const s of aims) if (s.owner === owner) { s.on = false; s.owner = null; } };
  // (AIR-M: the turn about its own arm that shows the far wing's face is for a wing raised AND open; one closed (her spire,
  // her fall) is not turned, or its folded length swings forward over her as a blade)
  const wingTo = (o, r, s, w, k, out, i) => { o.raise += (r - o.raise) * k; o.spread += (s - o.spread) * k; o.sweep += (w - o.sweep) * k; o.out = out; const hi = clamp(o.raise / 75, 0, 1); o.roll = WING_ROLL[i] * hi * smooth(o.spread, 0.3, 0.85); o.span = 1 + (WING_SPAN - 1) * hi; };
  /** Her wings as an air act wants them, each [raise, spread, sweep] eased at `rate`; out of her back or into it by the rule of WING_OPEN, WING_SHUT. */
  function airWings(dt, lr, ls, lw, rr, rs, rw, outTo, rate = 14) {
    const k = Math.min(1, dt * rate);
    airOutK = outTo ? Math.min(1, airOutK + dt / WING_OPEN) : Math.max(0, airOutK - dt / WING_SHUT);
    const out = airOutK * airOutK * (3 - 2 * airOutK);
    // (AIR-M2: drawn in as she nears the eye of whoever plays, the one on its side folded (RONDE_FURL, airFurlFrame))
    const F = furlSet(), n = furl.n, qL = n * Math.max(furl.L, furl.v), qR = n * Math.max(furl.R, furl.v), c = furl.c;
    if (F && n > 1e-3) {
      const ur = lerp(F.up[0], F.slim[0], c), us = lerp(F.up[1], F.slim[1], c), uw = lerp(F.up[2], F.slim[2], c);
      lr = lerp(lerp(lr, ur, n), F.tuck[0], qL); ls = lerp(lerp(ls, us, n), F.tuck[1], qL); lw = lerp(lerp(lw, uw, n), F.tuck[2], qL);
      rr = lerp(lerp(rr, ur, n), F.tuck[0], qR); rs = lerp(lerp(rs, us, n), F.tuck[1], qR); rw = lerp(lerp(rw, uw, n), F.tuck[2], qR);
    }
    wingTo(airWing.L, lr, ls, lw, k, out, 0); wingTo(airWing.R, rr, rs, rw, k, out, 1);
    if (cvAt && cvK > 1e-3) { cvWing(airWing.L, 0); cvWing(airWing.R, 1); }
    if (F && n > 1e-3) { const cl = Math.max(c, furl.v, F.fold); airWing.L.out *= 1 - F.out * qL * cl; airWing.R.out *= 1 - F.out * qR * cl; airWing.L.span = lerp(airWing.L.span, 1, n * c); airWing.R.span = lerp(airWing.R.span, 1, n * c); }
    flight.raise = 0; flight.pose = airWing;
  }
  // (AIR-M2: how near she is to the eye of whoever plays, 0 to 1, and how far each wing points toward it, eased; read in
  // her round only, and a little ahead along her going, so that they are in before she is there)
  const furl = { n: 0, c: 0, L: 0, R: 0, v: 0 }, furlC = V(), furlE = V(), furlS = V();
  const furlSet = () => RONDE_FURL;
  function airFurlFrame(a, dt) {
    const F = furlSet(); let tn = 0, tl = 0, tr = 0, tv = 0, tc = 0;
    if (F && a?.kind === 'ronde' && a.bt !== undefined) {
      furlC.copy(me.pos).addScaledVector(vel, F.ahead); furlC.y = me.pos.y + 1.3 * S;
      furlE.subVectors(camera.position, furlC); const dE = furlE.length(); furlE.y = 0; furlE.normalize();
      tn = smooth(a.t - a.bt, 0.04, ALOFT.ronde.spring); tc = 1 - smooth(dE, F.near[0], F.near[1]); tv = 1 - smooth(dE, F.close[0], F.close[1]);
      const nL = leftOf(yaw, furlS).dot(furlE);
      tl = smooth(nL, F.side[0], F.side[1]); tr = smooth(-nL, F.side[0], F.side[1]);
    }
    const k = Math.min(1, dt * (F?.rate ?? 16));
    furl.n += (tn - furl.n) * k; furl.c += (tc - furl.c) * k; furl.L += (tl - furl.L) * k; furl.R += (tr - furl.R) * k; furl.v += (tv - furl.v) * k;
  }
  /** Out of the air: height let go (she falls as a body falls), her wings given back to fold by the rule they always fold by, her strokes let go. */
  function airOut() {
    flight.h = flight.hWant = 0; flight.raise = 0; flight.pose = null; airH = 0;
    // (the way she was being carried along her written path is not kept: knocked out of it she falls, she is not flung)
    vel.y = Math.min(vel.y, 0); vel.x *= 0.2; vel.z *= 0.2;
    // (folded from as far out as these had them: the ramp the wings go by, kept from being set to nothing while it runs)
    if (WINGED && airOutK > 0) { flight.ramp = Math.max(flight.ramp, airOutK); flight.wing = Math.max(flight.wing, 0.01); }
    airOutK = 0; airN = 0; airTook = 0;
    furl.n = furl.c = furl.L = furl.R = furl.v = 0; cvK = 0;
    // (AIR-M: both eyes open again, and her feet given back to the way she stands)
    if (body) { body.wink = 0; body.own.uWink.value.y = 1; } airFeetW = null;
    airLet('R'); airLet('L');
    for (const s of aims) if (s.owner && s.owner.kind) { s.on = false; s.owner = null; }
  }
  // (the wings of an air act after its beat, or struck down in the beat's first tenth; and how far up she is, a share of the
  // rise `x0` s into it: off the ground eased in and out (AIR_RISE), in the air thrown up by the beat, fastest at once)
  let airBeat = false, airDt = 1 / 60;
  function dWing(lr, ls, lw, rr, rs, rw, rate = 14) { if (airBeat) airWings(airDt, -35, 1, 0, -35, 1, 0, 1, 40); else airWings(airDt, lr, ls, lw, rr, rs, rw, 1, rate); }
  function airLift(a, x0, long) { const x = clamp(x0 / long, 0, 1); return !a.air && AIR_RISE === 'eased' ? smooth01(x) : 1 - (1 - x) * (1 - x); }
  function airStroke(side, o) { airLet(side); if (gone < 0.5) { airRake[side] = gashes.rake(o); say('rake', { p: mid(), big: 0.5 }); } }
  function airLet(side) { if (airRake[side]) { gashes.end(airRake[side]); airRake[side] = null; } }
  /** A stroke fed where her hand is, a little out past it from her middle (her palms as last posed). */
  function airFeed(side, reach = 1.35) { const r = airRake[side]; if (!r) return; mid(airTip); airTip.lerp(side === 'R' ? palmR : palmL, reach); gashes.feed(r, airTip, me.pos); }
  /** Whoever a blow of these struck: their blood; and the instant held along the blow and the shake only if whoever plays was among them (what she does to another is not done to them). */
  function airStruck(hit, long, k, dir, wide, shk, n = 14) {
    bleed(hit, n, 0.6); say('hit', { p: hit[0].pos.clone().setY(hit[0].pos.y + 1), big: 0.6 });
    if (!hit.includes(you)) return;
    if (FLASH_OWN) { struckEye(true, shk, tMid(V()).copy(you.pos).setY(you.pos.y + 1), long, k, dir.clone(), wide); return; }
    shake = Math.max(shake, shk); if (long > 0 && !dom.on) instant(tMid(V()).copy(you.pos).setY(you.pos.y + 1), long, k, dir.clone(), wide);
  }
  /** Room for it here: nothing built over her at its top; for the round, nothing on its circle. */
  function airRoom(kind) {
    if (!ruin) return true;
    const g = ground(me.pos.x, me.pos.z), top = kind === 'volta' ? ALOFT.volta.high : kind === 'stoop' ? ALOFT.stoop.high : 0.9;
    if (ruin.touches(airP.set(me.pos.x, g + top + 1.0, me.pos.z), 0.9)) return false;
    if (kind === 'ronde') { const T = tPos(); for (let i = 0; i < 6; i++) { const an = (i * TAU) / 6, x = T.x + Math.sin(an) * (RONDE_CLOSE ? RONDE_CLOSE.R : ALOFT.ronde.R), z = T.z + Math.cos(an) * (RONDE_CLOSE ? RONDE_CLOSE.R : ALOFT.ronde.R); if (ruin.touches(airP.set(x, ground(x, z) + 1.2, z), 0.5)) return false; } }
    return true;
  }
  /** One of the three, as it is to be had now (or null): asked of a string, by how far they are; never the same twice running. */
  function airPick(k, d, inAir, last) {
    if (k === 'volta' && d < 7) k = 'stoop';
    else if (k === 'stoop' && d > (inAir ? ALOFT.stoop.reachAir : ALOFT.stoop.reach)) k = 'volta';
    else if (k === 'ronde' && (inAir || d > 6)) k = d > 9.5 ? 'volta' : 'stoop';
    if (k === last) return null;
    const ok = AIR_MOVES && !dom.on && !phase2 && (inAir || ((coolOf.air ?? 0) <= 0 && grounded)) && airRoom(k);
    return ok ? k : null;
  }
  /** At an air act's end, in the air: the next of the string begun at once from its crouch, if it is one of these and can be had. */
  function airNext(a, d) {
    if (!comboQ.length || !AIR_KINDS.has(comboQ[0])) return false;
    const nx = airN < ALOFT.most ? airPick(comboQ[0], d, true, a.kind) : null;
    if (!nx) { comboQ[0] = AIR_TWIN[comboQ[0]]; return false; }
    comboQ.shift(); coolOf[nx] = COOL[nx]; begin(nx, { stage: 'start', few: true, inAir: true }); return true;
  }
  const l3 = (p, q, k) => [lerp(p[0], q[0], k), lerp(p[1], q[1], k), lerp(p[2], q[2], k)];
  // (AIR-M2: the whirl's crouch on the ground as AIR_CROUCH has it (null: today's); its body; how far her body is turned)
  // ('mix': the letter of the whirl now crouching, or of the next one, drawn as the last began; from a stream of its own,
  // seeded and begun again with each fight, and not from Math.random, of which a draw would move every draw after it in
  // her fight; never the same letter twice running)
  const CROUCH_KEYS = ['today', 'A', 'B', 'C'], CV_SEED = 0x2c9b17;
  let cvSeed = CV_SEED;
  const cvDraw = (not) => {
    cvSeed = (cvSeed + 0x6D2B79F5) | 0; let t = Math.imul(cvSeed ^ (cvSeed >>> 15), 1 | cvSeed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    const u = ((t ^ (t >>> 14)) >>> 0) / 4294967296, o = CROUCH_KEYS.filter((k) => k !== not); return o[Math.floor(u * o.length)];
  };
  let cvNext = cvDraw('');
  const crouchKey = () => (AIR_CROUCH !== 'mix' ? AIR_CROUCH : (act?.kind === 'volta' && act.cv) || cvNext);
  const crouchV = (K, inAir) => (K === 'volta' && !inAir ? CROUCH_VARIANT[crouchKey()] ?? null : null);
  const crouchOf = (K, inAir) => (crouchV(K, inAir) ? CROUCH_V[crouchKey()] : CROUCH[inAir ? 'air' : K]);
  const turnOf = (K, inAir) => crouchV(K, inAir)?.turn ?? AIR_TURN;
  // (and how far its wings' own roll and span are given them, 0 to 1, eased in as she crouches and out at the beat)
  let cvK = 0, cvAt = null;
  const cvWing = (o, i) => { o.roll += (cvAt.roll[i] - WING_ROLL[i]) * clamp(o.raise / 75, 0, 1) * smooth(o.spread, 0.3, 0.85) * cvK; o.span *= lerp(1, cvAt.span / WING_SPAN, cvK); };
  /** The crouch of his picture, `k` of the way into it from what she was given this frame; `coil` (0 to 1) how far she has sunk the last of it toward the beat; in the air, knees drawn up and her hands off the ground. */
  function airCrouch(K, k, inAir, coil = 0) {
    const c = crouchOf(K, inAir), arm = CROUCH_ARMS[inAir ? 'air' : K];
    W.hips = l3(W.hips, [c.hips[0], c.hips[1] - 0.05 * coil, c.hips[2]], k); W.hipTurn = l3(W.hipTurn, c.hipTurn, k); W.spine = l3(W.spine, c.spine, k);
    W.chest = l3(W.chest, [c.chest[0] + 5 * coil, c.chest[1], c.chest[2]], k); W.neck = l3(W.neck, c.neck, k); W.head = l3(W.head, c.head, k);
    W.armR = { at: l3(W.armR.at, arm[0][0], k), bend: l3(W.armR.bend, arm[0][1], k) };
    W.armL = { at: l3(W.armL.at, arm[1][0], k), bend: l3(W.armL.bend, arm[1][1], k) };
    if (!inAir) airFeetW = [l3([0.09, 0.03, 0], [c.feet[0][0], c.feet[0][1], 0], k), l3([-0.09, -0.04, 0], [c.feet[1][0], c.feet[1][1], 0], k)];
  }
  // (AIR-M: where her feet go through these: [left, right] as [to her left, forward] by her drawn heading when she stands,
  // or null for the stance's; how far her feet are drawn up under her in the air (0 to 1); kept from frame to frame)
  const airF = V(), airS = V();
  /** Her feet in the three (AIR_FEET): on the ground, planted where the act says by her drawn heading (`yawD`); in the air, under her as she is drawn, drawn up as far as `airTuck`. */
  function airFeetFrame(dt) {
    fwdOf(yawD, airF); leftOf(yawD, airS);
    const up = !grounded || airH > 0.02;
    for (const f of feet) {
      // (in the air they are carried with her, eased only as they move about her: a foot eased toward where it should be
      // as she goes 30 m/s is left a metre and more behind her)
      if (up && !f.rel) f.rel = V();
      if (up && !airUpWas) f.rel.subVectors(f.at, me.pos);
      const i = f.k > 0 ? 0 : 1, fa = airFeetW?.[i] ?? (i ? [-0.09, -0.04] : [0.09, 0.03]);
      if (!up) {
        f.want.copy(me.pos).addScaledVector(airS, fa[0] * S).addScaledVector(airF, fa[1] * S);
        const g0 = ground(f.want.x, f.want.z); f.want.y = (me.pos.y < g0 - 0.05 ? me.pos.y : g0) + ANKLE * S;
      } else {
        f.want.copy(me.pos).addScaledVector(airS, f.k * 0.1 * S).addScaledVector(airF, (i ? -0.1 : 0.06) * S);
        f.want.y = me.pos.y + ANKLE * S + (0.04 + (i ? 0.08 : 0.2) * airTuck) * S;
        f.rel.lerp(airS.set(0, 0, 0).subVectors(f.want, me.pos), Math.min(1, dt * 20)); f.at.addVectors(me.pos, f.rel); leftOf(yawD, airS); continue;
      }
      f.at.lerp(f.want, Math.min(1, dt * 26));
    }
    airUpWas = up;
  }
  /** The keys of her hands through what follows the beat, made once at the beat, each begun where the crouch had that hand: `volta`'s turn, `stoop`'s rise, the whole of `ronde` (both ways round, three rakes or two). */
  function airKeys(a, K) {
    const mx = (p) => [-p[0], p[1], p[2]], from = (k0, list, m = false) => [[0, k0], ...list.slice(1).map(([t, p]) => [t, m ? mx(p) : p])];
    if (K === 'volta') { a.keys = { R: from(a.r0, VOLTA_RM), RB: from(a.rb0, VOLTA_RMB), L: from(a.l0, AIR_CLEAN ? VOLTA_LM_CLEAN : VOLTA_LM), LB: from(a.lb0, AIR_CLEAN ? VOLTA_LMB_CLEAN : VOLTA_LMB) }; return; }
    // (from the crouch in the air her hands are already off the ground: straight out to her sides, in the rise's shorter time)
    if (K === 'stoop') { const rise = a.air ? [STOOP_RISE[0], STOOP_RISE[2]] : STOOP_RISE; a.keys = { L: from(a.l0, rise), R: from(a.r0, rise, true) }; return; }
    // (ronde: written for her right hand leading (the first rake and the last), her left the other (the second, and the
    // last); mirrored when she goes round the other way. Seconds after the beat: the spring 0.22, rakes at 0.30, 0.46,
    // 0.62 (in a string 0.30 and 0.46, the second the upward one), each hand wound before its stroke and carried on after it)
    const A = ALOFT.ronde, t1 = A.rakes[0], t2 = A.rakes[1], t3 = A.rakes[2], f3 = A.rakesFew[1];
    if (RONDE_CLEAN) {
      // (AIR-M2: her right leads (the first rake), her left the second, both the last; in a string her right the first and
      // both the second, upward. Each hand still while the other winds or strikes; mirrored when she leads with her left)
      const H = RONDE_HANDS, bf = (t) => (t === t1 ? H.first : t === (few0 ? f3 : t3) ? H.last : H.next);
      let few0 = false; const s0 = (t) => t - bf(t)[0], at = (t) => t - bf(t)[1], s1 = (t, up = false) => t + (up ? H.afterUp : H.after);
      const make = (few) => {
        few0 = few; const tU = few ? f3 : t3, w3 = few ? s1(t1) + H.stop : s1(t2), end = (few ? A.passFew : A.pass) + 0.12;
        const R = [[H.go, H.quiet], [s0(t1), H.back], [(s0(t1) + at(t1)) / 2, H.side], [at(t1), H.reach], [s1(t1), H.across], [s1(t1) + H.stop, H.rest], [w3, H.rest], [s0(tU), H.low], [at(tU), H.reachUp], [s1(tU, true), H.up], [end, H.top]];
        const RB = [[H.go, H.bq], [s0(t1), H.bback], [s1(t1), H.bx], [w3, H.bx], [s0(tU), H.blow], [s1(tU, true), H.bup]];
        // (the other hand begins its wind as the first reaches out at its blow, not once that stroke is done: begun then, it went
        // behind her shoulder in three frames and its forearm turned over, 88 to 97 degrees in one)
        const L = few ? [[H.go, H.quiet], [w3, H.quiet], [s0(tU), H.low], [at(tU), H.reachUp], [s1(tU, true), H.up], [end, H.top]]
          : [[H.go, H.quiet], [RONDE_WIND2 === 'late' ? s1(t1) : at(t1), H.quiet], [s0(t2), H.back], [(s0(t2) + at(t2)) / 2, H.side], [at(t2), H.reach], [s1(t2), H.across], [s0(tU), H.low], [at(tU), H.reachUp], [s1(tU, true), H.up], [end, H.top]];
        const LB = few ? [[H.go, H.bq], [w3, H.bq], [s0(tU), H.blow], [s1(tU, true), H.bup]]
          : [[H.go, H.bq], [RONDE_WIND2 === 'late' ? s1(t1) : at(t1), H.bq], [s0(t2), H.bback], [s1(t2), H.bx], [s0(tU), H.blow], [s1(tU, true), H.bup]];
        const m = (list) => list.map(([t, p]) => [t, mx(p)]), lr = a.turn > 0;
        // (both lists are written as her right hand's places; the left's are mirrored; leading with her left, each takes the other's)
        const hR = lr ? L : R, hL = lr ? m(R) : m(L), bR = lr ? LB : RB, bL = lr ? m(RB) : m(LB);
        return { R: [[0, a.r0], ...hR], L: [[0, a.l0], ...hL], RB: [[0, a.rb0], ...bR], LB: [[0, a.lb0], ...bL] };
      };
      a.keys = make(false); a.keys.few = make(true); return;
    }
    const lead = [[0.12, [-0.7, 0.7, -0.18]], [A.spring, [-0.84, 1.18, 0]], [t1 - 0.09, [-0.86, 1.25, 0.05]], [t1 + 0.07, [0.35, 1.05, 0.8]]];
    const full = { R: [...lead, [t1 + 0.14, [0.25, 0.95, 0.6]], [t3 - 0.08, [-0.35, 0.55, 0.55]], [t3 + 0.06, [-0.25, 1.95, 0.45]], [A.pass + 0.12, [-0.32, 1.85, 0.3]]],
      L: [[A.spring, [0.66, 0.78, -0.2]], [t1 + 0.04, [0.78, 1.15, -0.1]], [t2 - 0.08, [0.85, 1.35, 0.05]], [t2 + 0.05, [0.02, 0.78, 0.78]], [t3 - 0.08, [0.35, 0.55, 0.55]], [t3 + 0.06, [0.25, 1.95, 0.45]], [A.pass + 0.12, [0.32, 1.85, 0.3]]] };
    const few = { R: [...lead.slice(0, 3), [t1 + 0.05, [0.15, 1.0, 0.78]], [f3 - 0.08, [-0.1, 0.6, 0.6]], [f3 + 0.06, [-0.25, 1.95, 0.45]], [A.passFew + 0.12, [-0.32, 1.85, 0.3]]],
      L: [[A.spring, [0.66, 0.78, -0.2]], [t1 + 0.04, [0.62, 0.85, 0.15]], [f3 - 0.08, [0.35, 0.55, 0.55]], [f3 + 0.06, [0.25, 1.95, 0.45]], [A.passFew + 0.12, [0.32, 1.85, 0.3]]] };
    const bend = (t30) => [[A.spring, [-0.5, -1, -0.2]], [t30, [-0.5, -1, -0.2]], [t30 + 0.14, [-0.8, -0.3, -0.4]]];
    const lr = a.turn > 0; // (she leads with her left: all of it mirrored, each hand taking the other's)
    const make = (set, t30) => {
      const R = lr ? set.L.map(([t, p]) => [t, mx(p)]) : set.R, L = lr ? set.R.map(([t, p]) => [t, mx(p)]) : set.L, B = bend(t30);
      return { R: [[0, a.r0], ...R], L: [[0, a.l0], ...L], RB: [[0, a.rb0], ...B], LB: [[0, a.lb0], ...B.map(([t, p]) => [t, mx(p)])] };
    };
    a.keys = make(full, t3 - 0.08); a.keys.few = make(few, f3 - 0.08);
  }
  /** Her far eye shut so far (AIR_WINK), her near one left to burn. */
  const airWink = (k) => { if (!(AIR_WINK > 0)) return; body.own.uWink.value.y = -1; body.wink = AIR_WINK * clamp(k, 0, 1); };
  /** Her hips over her root, `y` down from standing, as she lands: her knees take the weight over the first frames, and give it back. */
  const airLandHips = (s, long, deep) => -deep * smooth(s, 0, 0.05) * (1 - 0.8 * smooth(s, 0.08, long));
  /** Where it is to go, followed through the crouch and SET at the beat: the whirl's end S, the fall's place L, the round's middle C. */
  function airAim(a, K, set) {
    const A = ALOFT[K], s = aimOf(a, K), left = Math.max(0, a.b - a.s);
    if (K === 'volta') {
      tMid(airP); const far0 = Math.hypot(airP.x - me.pos.x, airP.z - me.pos.z), tf = Math.max(A.least, (far0 - A.from) / A.speed);
      lead(tf, A.lead, a.at);
      airQ.set(a.at.x - me.pos.x, 0, a.at.z - me.pos.z); let f = airQ.length(); if (f < 1e-3) { fwdOf(yaw, airQ); f = 1; } else airQ.divideScalar(f);
      f = clamp(f, A.near, A.far); a.at.x = me.pos.x + airQ.x * f; a.at.z = me.pos.z + airQ.z * f;
      a.way.copy(airQ); a.yawL = Math.atan2(airQ.x, airQ.z);
      s.r = A.r; s.harmAt = clockT + left + A.throw + Math.max(A.least, (f - A.from) / A.speed);
    } else if (K === 'stoop') {
      const T = tPos(); tVel(airQ); a.at.set(T.x + airQ.x * A.lead * A.over, 0, T.z + airQ.z * A.lead * A.over);
      airQ.set(a.at.x - me.pos.x, 0, a.at.z - me.pos.z); let f = airQ.length(); if (f < 1e-3) { fwdOf(yaw, airQ); f = 0; } else airQ.divideScalar(f);
      f = Math.min(f, a.air ? A.reachAir : A.reach);
      // (a place where none can stand (water, a wall): brought back along the line to the last that can)
      if (set) while (f > 0.5 && !standable(me.pos.x + airQ.x * f, me.pos.z + airQ.z * f)) f -= 0.5;
      a.at.set(me.pos.x + airQ.x * f, 0, me.pos.z + airQ.z * f); a.at.y = ground(a.at.x, a.at.z);
      a.way.copy(airQ); a.yawL = Math.atan2(airQ.x, airQ.z);
      s.r = STOOP_CLAWS ? STOOP_R : A.rake.r; s.harmAt = clockT + left + (a.air ? A.riseAir + A.fallAir : A.rise + A.fall) + A.top;
      if (set) { a.top = V(a.at.x - airQ.x * A.short, 0, a.at.z - airQ.z * A.short); a.fallDir = V(a.at.x - a.top.x, 0, a.at.z - a.top.z); if (a.fallDir.lengthSq() < 1e-4) a.fallDir.copy(airQ); a.fallDir.normalize(); }
      // (STOOP_CLAWS: she comes down short of the place set by her claws' length, so that her claws pass through it and her
      // body does not land inside whoever stands there)
      if (set) a.down = STOOP_CLAWS ? V(a.at.x - a.fallDir.x * STOOP_SHORT, 0, a.at.z - a.fallDir.z * STOOP_SHORT) : a.at.clone();
    } else {
      const T = tPos(); a.at.set(T.x, ground(T.x, T.z), T.z); a.R = (RONDE_CLOSE ? RONDE_CLOSE.R : A.R) + Math.max(0, (foe.radius ?? 0.4) - 0.4);
      s.r = A.r[0]; s.harmAt = clockT + left + A.rakes[0];
      if (set) a.th0 = Math.atan2(me.pos.x - a.at.x, me.pos.z - a.at.z) - (a.turn * A.back * Math.PI) / 180;
    }
    s.at.copy(a.at); s.settled = set;
    // (what is said to the tools, and marked, is what strikes: for the fall, the ball about her claws where she comes down)
    if (set && K === 'stoop' && STOOP_CLAWS) s.at.set(a.down.x + a.fallDir.x * 0.5, ground(a.down.x + a.fallDir.x * 0.5, a.down.z + a.fallDir.z * 0.5), a.down.z + a.fallDir.z * 0.5);
    if (set) mark(s.at, s.r, Math.max(0.05, s.harmAt - clockT));
  }
  /** Where on her circle she is in `ronde`, `u` s after the beat (in a string, a shorter way round). */
  const airRound = (a, u, few) => { const A = ALOFT.ronde, pass = few ? A.passFew : A.pass; return a.th0 + (a.turn * (few ? A.roundFew : RONDE_ROUND ?? A.round) * Math.PI / 180) * clamp((u - A.spring) / (pass - A.spring), 0, 1); };
  // (the whirls thrown: each flies at a steady speed from where it was born to where was set, stands there a moment
  // turning, and is gone; whoever its middle comes within reach of is struck once; it is drawn by gashes.whirl, laid at its
  // birth along the same way at the same speed, its ink about her hand: the way the blow came)
  const whirls = Array.from({ length: 4 }, () => ({ on: false, p: V(), b: V(), s: V(), dir: V(), t: 0, tf: 1, hits: new Set() }));
  function whirlOut(b, S2, palm) {
    const w = whirls.find((x) => !x.on) ?? whirls[0], A = ALOFT.volta;
    w.on = true; w.t = 0; w.b.copy(b); w.s.copy(S2); w.p.copy(b); w.hits.clear(); w.dir.subVectors(S2, b);
    const way = w.dir.length(); if (way > 1e-3) w.dir.divideScalar(way); else fwdOf(yaw, w.dir);
    w.tf = Math.max(A.least, way / A.speed);
    const s = aimOf(w, 'whirl'); s.at.copy(S2); s.r = A.r; s.settled = true; s.harmAt = clockT + w.tf;
    const n = 6, draw = 0.3, stagger = clamp((w.tf - draw) / (n - 1), 0.04, 0.25), long = draw + stagger * (n - 1);
    airQ.copy(w.dir).multiplyScalar(way / Math.max(w.tf, long)); airTip.set(w.dir.x, 0, w.dir.z).normalize();
    gashes.whirl(b, { n, r: A.R, wide: 0.6, draw, stagger, turns: 0.85, go: 0.6, hold: A.stands + 0.1, along: airTip, move: airQ, from: palm });
  }
  function whirlsFrame(dt) {
    const A = ALOFT.volta;
    for (const w of whirls) {
      if (!w.on) continue;
      w.t += dt; w.p.lerpVectors(w.b, w.s, Math.min(1, w.t / w.tf));
      if (w.t >= A.live && phase === 'fight') {
        const hit = deal({ kind: 'blow', phenomenon: 'blood', at: w.p, r: A.r, amount: A.hurt, dir: null, push: A.push, lift: A.lift, from: me, falloff: false, exclude: w.hits });
        if (hit.length) { for (const o of hit) w.hits.add(o); airStruck(hit, 0.08, 0.8, w.dir, 0.9, 0.45); }
      }
      if (w.t >= w.tf + A.stands) { w.on = false; aimsDrop(w); }
    }
  }
  const whirlsClear = () => { for (const w of whirls) { w.on = false; aimsDrop(w); } for (const s of aims) { s.on = false; s.owner = null; } };
  const sT = V(), sS = V(), sU = V(), sA = V(), sB = V();
  function streamsFrame(dt) {
    const T = tPos(), far = flatTo(foe);
    bloodT = Math.max(0, bloodT - dt);
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    for (const st of streams) {
      // (out of her cup; or, to go through whoever she has thrown up, out of the ground somewhere)
      const R0 = st.root ?? cupAt, live = phase === 'fight' && !st.gone && (st.root ? 1 : phase2 && gone < 0.6 && (cupK > 0.5 || bloodT > 0) ? 1 : 0);
      st.k += (live - st.k) * Math.min(1, dt * (st.root ? 16 : live ? (cupK > 0.5 ? 2.6 : 8) : 9));
      if (st.k < 0.02) { st.mesh.visible = false; st.job = null; st.root = null; st.gone = false; st.tip.copy(R0); st.tipV.set(0, 0, 0); st.c1.copy(R0); st.c2.copy(R0); st.fresh = true; continue; }
      let rate = 4.5, thick = 1, glowW = 0, arc = 0.45; const j = st.job;
      if (j) {
        j.t += dt;
        if (j.kind === 'lash') {
          if (j.t < j.tell) {
            // (it rears over her, alight, a little to one side: and hangs there)
            st.want.copy(me.pos).addScaledVector(dSide, j.rx).addScaledVector(dFwd, j.rz).setY(me.pos.y + j.ry + 0.25 * Math.sin(t * 9 + st.i)); rate = 10; thick = 1.35; glowW = clamp(j.t / j.tell, 0, 1); arc = 0.9;
          } else {
            // (down on them; or, as often, low across them from one side to the other)
            if (j.sweep) { const k2 = clamp((j.t - j.tell) / 0.22, 0, 1), q2 = lerp(3.6, -2.8, k2); st.want.set(j.at.x + j.px * q2, Math.max(ground(j.at.x, j.at.z), j.at.y) + 0.75, j.at.z + j.pz * q2); rate = 34; arc = 0.2; }
            else { st.want.set(j.at.x, Math.max(ground(j.at.x, j.at.z), j.at.y) + 0.25, j.at.z); rate = 30; arc = 1.4 * Math.max(0, 1 - (j.t - j.tell) / 0.12); }
            thick = 1.5; glowW = 1;
            if (!j.hit && (j.sweep ? j.t > j.tell + 0.12 : st.tip.distanceTo(st.want) < 0.8 || j.t > j.tell + 0.2)) {
              j.hit = true; const c = V(j.at.x, st.want.y + 0.6, j.at.z);
              if (j.hurt > 0) {
                const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: j.r, amount: j.hurt, push: j.big ? 14 : 7, lift: j.big ? 6 : 3, from: me, falloff: false });
                if (hit.length) { struckEye(hit, j.big ? 0.8 : 0.4, c, j.big ? 0.14 : 0, 1, c.clone().sub(R0).normalize(), clamp(j.r / 3.2, 0.35, 0.9)); say('hit', { p: c.clone(), big: j.big ? 1 : 0.5 }); }
              }
              drops(c, j.big ? 30 : 12, j.big ? 11 : 8); mist(c, j.big ? 6 : 2, 0.6, 1.2); say('spear', { p: c.clone() });
            }
            if (j.t > j.tell + 0.34) st.job = null;
          }
        } else if (j.kind === 'snare') {
          // (thrown to take hold of them: reared, alight; then at them; and, having them, it stays on them)
          if (j.t < j.tell) { st.want.copy(me.pos).addScaledVector(dSide, j.rx).addScaledVector(dFwd, j.rz).setY(me.pos.y + j.ry + 0.2 * Math.sin(t * 9)); rate = 10; thick = 1.5; glowW = clamp(j.t / j.tell, 0, 1); arc = 0.9; }
          else { st.want.copy(j.at); rate = j.held ? 44 : 36; thick = j.held ? 2.0 : 1.5; glowW = j.held ? 0.45 : 1; arc = j.held ? 0.5 : 0.3; }
          if (act?.kind !== 'snare' || act.st !== st) st.job = null;
        } else if (j.kind === 'pierce') {
          // (through them, from where it comes out of the ground to past them; and it stays in them a moment)
          st.want.copy(j.at); rate = 36; thick = 1.15; glowW = 1; arc = 0.1;
          if (!j.hit && j.t > 0.09) {
            j.hit = true; const c = j.mid.clone();
            if (heldP?.held) heldP.takes({ kind: 'blow', phenomenon: 'blood', amount: 3 * MIGHT, at: R0.clone(), dir: sA.copy(j.at).sub(R0).normalize().clone(), push: 0, lift: 0, from: me });
            drops(c, 14, 8); struckEye(Boolean(heldP?.held) && heldP === you, 0.35, c, 0.05, 0.6, j.at.clone().sub(R0).normalize(), 0.85); say('spear', { p: c.clone() });
          }
          if (j.t > 0.5) { st.job = null; st.gone = true; }
        } else {
          // (a spear of it: gathered at the cup's mouth, short and thick and alight; and then all the way down its lane)
          if (j.t < j.tell) { st.want.copy(R0).addScaledVector(j.dir, 0.7).setY(R0.y + 0.45); rate = 12; thick = 1.9; glowW = clamp(j.t / j.tell, 0, 1); arc = 0.25; }
          else {
            st.want.copy(j.end); rate = 46; thick = 1.3; glowW = 1; arc = 0.05;
            if (!j.hit && j.t > j.tell + 0.07) {
              j.hit = true;
              const hit = deal({ kind: 'blow', phenomenon: 'blood', at: R0.clone(), to: j.end.clone(), r: 1.1, amount: j.hurt, dir: j.dir.clone(), push: 12, lift: 3, from: me, falloff: false });
              for (const o of hit) { const c = tmp2.copy(o.pos).setY(o.pos.y + 1).clone(); drops(c, 18, 9); struckEye(o === you, 0.5, c, 0.09, 0.85, j.dir.clone(), 0.2); say('hit', { p: c }); }
              say('lunge', { p: R0.clone() });
            }
            if (j.t > j.tell + 0.3) st.job = null;
          }
        }
      } else if (!st.gone) {
        // (about her as a ribbon goes in water: round her, up and down, each in its own time; its end turned toward them.
        // And when she draws it all about her: close round her, quickly)
        const th = st.i * (TAU / SN) + t * 0.26 + 1.1 * wob(t * 0.23 + st.i * 1.9), rr = 1.3 + 0.55 * wob(t * 0.41 + st.i * 2.3), hh = 1.6 + 0.85 * wob(t * 0.37 + st.i * 1.7);
        st.want.set(me.pos.x + Math.cos(th) * rr, me.pos.y + hh, me.pos.z + Math.sin(th) * rr);
        if (far < 16) st.want.lerp(tMid(sA), 0.1 + 0.06 * Math.sin(t * 1.3 + st.i));
        rate = 4.5 + 2 * Math.min(1, Math.hypot(vel.x, vel.z) / 8);
        if (orbWant > 0.5) { mid(st.want); rate = 14; }
      }
      // (its end, on a spring; its bends, after it)
      const w = rate, n2 = Math.max(1, Math.ceil(dt / (1 / 120))), h2 = dt / n2;
      for (let q = 0; q < n2; q++) { st.tipV.x += ((st.want.x - st.tip.x) * w * w - 2 * w * st.tipV.x) * h2; st.tipV.y += ((st.want.y - st.tip.y) * w * w - 2 * w * st.tipV.y) * h2; st.tipV.z += ((st.want.z - st.tip.z) * w * w - 2 * w * st.tipV.z) * h2; st.tip.addScaledVector(st.tipV, h2); }
      const gy = ground(st.tip.x, st.tip.z) + 0.12; if (st.tip.y < gy) st.tip.y = gy;
      const sd2 = st.i % 2 ? 1 : -1, reach = sA.copy(st.tip).sub(R0).length();
      sB.copy(R0).addScaledVector(sA, 0.16).addScaledVector(dSide, sd2 * 0.3 + (j?.curl ?? 0) * 0.25).setY(R0.y + 0.5 + 0.18 * Math.sin(t * 1.1 + st.i) + 0.12 * reach * arc);
      st.c1.lerp(sB, Math.min(1, dt * 12));
      sB.copy(st.tip).addScaledVector(st.tipV, -0.07).addScaledVector(sA, -0.25); sB.y += 0.3 + 0.16 * reach * arc; if (j?.curl) sB.addScaledVector(dSide, j.curl * Math.min(1, reach / 6));
      st.c2.lerp(sB, Math.min(1, dt * (j ? 22 : 9)));
      st.glow += (glowW - st.glow) * Math.min(1, dt * 9); st.thick += (thick - st.thick) * Math.min(1, dt * 10); st.mesh.material.uniforms.uGlow.value = st.glow; st.mesh.material.uniforms.uLen.value = Math.max(1, reach);
      // (the line it would lie along; off which it wanders, the more the further from the cup; and each part of it comes
      // to its place after the part before it)
      const amp = (j ? 0.06 : 0.26) * Math.min(1, reach / 2), quick = j && j.t >= j.tell ? 3.2 : j ? 1.6 : 1;
      for (let q = 0; q <= SS; q++) {
        const u = q / SS, v = 1 - u;
        sA.set(0, 0, 0).addScaledVector(R0, v * v * v).addScaledVector(st.c1, 3 * v * v * u).addScaledVector(st.c2, 3 * v * u * u).addScaledVector(st.tip, u * u * u);
        const ph = u * 4.4 - t * 0.9 + st.i * 2.1, e = amp * Math.sin(Math.PI * Math.min(1, u * 1.2));
        sA.x += wob(ph) * e; sA.y += wob(ph * 1.3 + 4) * e * 0.8 - 0.1 * reach * u * v * (j ? 0.2 : 1); sA.z += wob(ph * 0.8 + 9) * e;
        // (wound about whoever it holds: its last length, round them and round)
        if (j?.held && u > 0.78) { const cu = (u - 0.78) / 0.22, an2 = cu * TAU * 2.5 + t * 5; sA.x += Math.cos(an2) * 0.42; sA.z += Math.sin(an2) * 0.42; sA.y += (0.5 - cu) * 1.3; }
        if (st.fresh || q === 0) { st.pts[q].copy(sA); st.sp[q] = 0; }
        else { sB.copy(st.pts[q]); st.pts[q].lerp(sA, 1 - Math.exp(-dt * quick * lerp(44, 8.5, u))); st.sp[q] = sB.distanceTo(st.pts[q]) / Math.max(dt, 1e-3); }
      }
      st.fresh = false;
      const P2 = st.P2.array, N2 = st.N2.array;
      for (let q = 0; q <= SS; q++) {
        const u = q / SS, pt = st.pts[q];
        sT.copy(st.pts[Math.min(SS, q + 1)]).sub(st.pts[Math.max(0, q - 1)]); if (sT.lengthSq() < 1e-10) sT.set(0, 1, 0); sT.normalize();
        sS.crossVectors(sT, Math.abs(sT.y) > 0.96 ? dSide : UP).normalize(); sU.crossVectors(sS, sT);
        // (thick and thin along it, the thick places going out along it; drawn out fine to its end)
        const lump = 0.6 + 0.5 * (0.5 + 0.5 * wob(u * 5.5 - t * 1.7 + st.i * 3)) + 0.3 * (0.5 + 0.5 * wob(u * 14 - t * 4.2 + st.i));
        const r0 = 0.07 * st.thick * st.k * Math.pow(1 - 0.9 * u, 0.9) * lump * Math.min(1, (1 - u) * 9) + 0.003;
        for (let c = 0; c < SR; c++) {
          const an = (c / SR) * TAU, cx = Math.cos(an), sx = Math.sin(an), o = (q * SR + c) * 3, nx = sS.x * cx + sU.x * sx, ny = sS.y * cx + sU.y * sx, nz = sS.z * cx + sU.z * sx;
          // (and not round)
          const r = r0 * (1 + 0.17 * Math.sin(an * 2 + u * 9 + t * 3 + st.i) + 0.09 * Math.sin(an * 3 - u * 17 - t * 2));
          P2[o] = pt.x + nx * r; P2[o + 1] = pt.y + ny * r; P2[o + 2] = pt.z + nz * r; N2[o] = nx; N2[o + 1] = ny; N2[o + 2] = nz;
        }
      }
      st.P2.needsUpdate = true; st.N2.needsUpdate = true; st.mesh.visible = true;
      // (what it sheds: thrown off where it goes fastest, the way it was going; and a drip from under it, now and again)
      for (let q = 6; q <= SS; q += 5) {
        if (st.sp[q] > 5 && Math.random() < dt * st.sp[q] * 1.6) {
          const pt = st.pts[q], pv = sA.copy(pt).sub(st.pts[q - 1]).normalize(), sp2 = Math.min(14, st.sp[q] * 0.5);
          fx.spawn({ kind: 4, x: pt.x, y: pt.y, z: pt.z, vx: pv.x * sp2 + rnd(1.5), vy: pv.y * sp2 + 1 + rnd(1.5), vz: pv.z * sp2 + rnd(1.5), life: 0.5 + 0.5 * Math.random(), size: [0.05 + 0.05 * Math.random(), 0.04], colour: Math.random() < 0.6 ? BLOOD : DEEP, alpha: 1, grav: -15, drag: 0.5, spin: rnd(5) });
        }
      }
      st.drip -= dt;
      if (st.drip <= 0) { st.drip = 0.25 + 0.6 * Math.random(); const pt = st.pts[8 + Math.floor(Math.random() * (SS - 12))]; fx.spawn({ kind: 4, x: pt.x, y: pt.y - 0.05, z: pt.z, vx: 0, vy: -0.4, vz: 0, life: 0.7, size: [0.045, 0.06], colour: BLOOD, alpha: 1, grav: -13, drag: 0.2 }); }
    }
  }
  const streamsClear = () => { for (const st of streams) { st.k = 0; st.job = null; st.root = null; st.mesh.visible = false; st.glow = 0; } cup.visible = false; cupK = 0; };
  // ---- her wings: a bat's. An arm out from her back to a wrist, four fingers from it, skin between them, scalloped ----
  const wings = (() => {
    const W0 = [0.7, 0.5, -0.05], F = [[1.55, 1.0, -0.1], [1.95, 0.25, -0.12], [1.65, -0.55, -0.1], [1.0, -0.95, -0.06]], B = [0.18, -0.75, 0], O = [0, 0, 0];
    const pos = [], bone = [];
    const mix3 = (a, b, k) => a.map((v, q) => v + (b[q] - v) * k);
    const tri = (a, ba, b, bb, c, bc) => { pos.push(...a, ...b, ...c); bone.push(ba, bb, bc); };
    tri(O, 1, W0, 1, F[0], 0.35);
    const edge = [...F, B];
    for (let q = 0; q < edge.length - 1; q++) { const m = mix3(mix3(edge[q], edge[q + 1], 0.5), W0, 0.26); tri(W0, 1, edge[q], 1, m, 0); tri(W0, 1, m, 0, edge[q + 1], 1); }
    tri(O, 1, W0, 1, B, 0.35);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aBone', new THREE.Float32BufferAttribute(bone, 1)); g.computeVertexNormals();
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun }, side: THREE.DoubleSide,
      vertexShader: 'attribute float aBone; varying float vBone; varying vec3 vN; varying vec3 vW; void main() { vBone = aBone; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform vec3 uSun; varying float vBone; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 n = normalize(vN), e = normalize(cameraPosition - vW);
          float b = smoothstep(0.8, 0.97, vBone), l = abs(dot(n, normalize(uSun))), f = pow(1.0 - abs(dot(n, e)), 2.0);
          // (its skin: a dark red, the light through it; its bones black)
          vec3 c = mix(vec3(0.09, 0.006, 0.016) * (0.6 + 0.7 * l) + vec3(0.2, 0.01, 0.03) * f, vec3(0.012, 0.004, 0.008), b);
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    return [1, -1].map(() => { const m = new THREE.Mesh(g, mat); m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
  })();
  // ---- her wings, of her file: each posed by three numbers, as boss-designer asks (design-carmilla-air.md 10) ----
  // raise: degrees over the level, across her (−60 down her back, 90 straight up); spread: the fingers' fan, 0 gathered
  // to 1 as made; sweep: degrees, forward + or back −; out: how far out of her back (0 folded small into it, 1 out).
  // The fold is tools/carmilla-wings.py's 'folded', the rest worked out from the joints as they are made (each joint of
  // her file stands turned no way, so a turn here is against the joint above it as she stands made).
  const WING_FOLD = { LWingRoot: [1,0,0,0], LWingArm: [0.6642,-0.4708,0.165,-0.5568], LWingFore: [0.6019,0.0683,0.3218,0.7276], LWingHand: [0.6013,-0.1592,-0.078,-0.7792], LWingThumb: [0.5453,0.465,-0.4993,0.487], LWingF2a: [0.9996,-0.0023,-0.0093,-0.0268], LWingF2b: [0.9998,0.008,-0.0197,0.0017], LWingF2c: [0.9998,0.0096,-0.0182,0.0092], LWingF3a: [0.9526,0.0967,-0.1268,0.259], LWingF3b: [0.9997,-0.0026,-0.0239,0.0063], LWingF3c: [0.9997,-0.0039,-0.022,0.0041], LWingF4a: [0.7721,0.1926,-0.2434,0.5545], LWingF4b: [0.9995,-0.0141,-0.021,0.0195], LWingF4c: [0.9997,-0.0117,-0.0148,0.0132], LWingF5a: [0.463,0.2547,-0.3167,0.7877], LWingF5b: [0.9998,-0.0135,-0.0009,0.014], LWingF5c: [0.9999,-0.0107,0.0006,0.0086], RWingRoot: [1,0,0,0], RWingArm: [0.6642,-0.4708,-0.165,0.5568], RWingFore: [0.6019,0.0683,-0.3218,-0.7276], RWingHand: [0.6013,-0.1592,0.078,0.7792], RWingThumb: [0.5453,0.465,0.4993,-0.487], RWingF2a: [0.9998,0.0062,0.0189,0.0019], RWingF2b: [0.9998,0.0054,0.0184,0.0024], RWingF2c: [0.9998,0.0075,0.0172,-0.0059], RWingF3a: [0.9597,0.0899,0.1189,-0.2382], RWingF3b: [0.9995,0.0017,0.0274,-0.0142], RWingF3c: [0.9996,-0.0004,0.0249,-0.0103], RWingF4a: [0.7855,0.1879,0.2379,-0.5396], RWingF4b: [0.9996,-0.015,0.0202,-0.0153], RWingF4c: [0.9998,-0.0125,0.0141,-0.0099], RWingF5a: [0.4524,0.256,0.3181,-0.7929], RWingF5b: [0.9997,-0.0104,0.004,-0.0225], RWingF5c: [0.9999,-0.0083,0.002,-0.0153] };
  let wingIx = null;
  const WING_SIDES = ['L', 'R'];
  const WING_REST = {}, wA = new THREE.Quaternion(), wB = new THREE.Quaternion(), wC = new THREE.Quaternion(), wF = new THREE.Quaternion(), wV = new THREE.Vector3(), WY = new THREE.Vector3(0, 1, 0), WZ = new THREE.Vector3(0, 0, 1);
  function wingRest(bn, s) {
    if (WING_REST[s]) return WING_REST[s];
    const lead = bn[s + 'WingFore'].position.clone().add(bn[s + 'WingHand'].position), k = s === 'L' ? 1 : -1;
    const fin = [2, 3, 4, 5].map((i) => bn[`${s}WingF${i}b`].position.clone().normalize());
    const bow = new THREE.Vector3().crossVectors(fin[0], fin[3]).normalize();
    // (and, made once, each of its joints with its fold and what it does: 0 the arm raised and swept, 1 a finger's
    // first bone spread (i which finger), 2 and 3 a finger's second and third bowed, 4 held as made; nothing made a frame)
    const list = [];
    for (const n in WING_FOLD) {
      if (!n.startsWith(s) || !bn[n]) continue;
      const tail = n.slice(5), f = WING_FOLD[n];
      list.push({ b: bn[n], fold: new THREE.Quaternion(f[1], f[2], f[3], f[0]), kind: tail === 'Arm' ? 0 : /^F[345]a$/.test(tail) ? 1 : /^F[2-5]b$/.test(tail) ? 2 : /^F[2-5]c$/.test(tail) ? 3 : 4, i: /^F[345]a$/.test(tail) ? +tail[1] - 2 : 0 });
    }
    return (WING_REST[s] = { k, fin, bow, list, root: bn[s + 'WingRoot'], lead: lead.clone().normalize(), elev: Math.atan2(lead.y, Math.abs(lead.x)), back: Math.atan2(-lead.z, Math.abs(lead.x)) });
  }
  // (and two more, W's: roll, degrees the whole wing is turned about its own arm (shoulder to wrist) before it is raised
  // and swept, + its face turned toward what is before her, the same way on either side; span, how
  // much larger than as made it stands when out)
  function wingSet(bn, s, raise, spread, sweep, out, roll = 0, span = 1) {
    const R = wingRest(bn, s), D = Math.PI / 180, o = Math.min(Math.max(out, 0), 1);
    wA.setFromAxisAngle(WZ, R.k * (raise * D - R.elev)).multiply(wB.setFromAxisAngle(WY, -R.k * (sweep * D + R.back)));
    if (roll) wA.multiply(wC.setFromAxisAngle(R.lead, -R.k * roll * D));
    for (const J of R.list) {
      if (J.kind === 0) wB.copy(wA);
      else if (J.kind === 1) wB.setFromUnitVectors(R.fin[J.i], wV.copy(R.fin[0]).lerp(R.fin[J.i], spread).normalize());
      // (each finger bowed toward the trailing edge: its second bone 8 degrees, its third 14)
      else if (J.kind < 4) wB.setFromAxisAngle(R.bow, (J.kind === 2 ? 8 : 14) * D);
      else wB.identity();
      J.b.quaternion.copy(wF.copy(J.fold).slerp(wB, o));
    }
    // (under a fifth out they shrink into her back; nothing of them is left when they are in)
    const sc = o <= 0.001 ? 1e-4 : o < 0.2 ? 1e-4 + (0.42 - 1e-4) * (o / 0.2) : 0.42 + 0.58 * ((o - 0.2) / 0.8);
    R.root.scale.setScalar(sc * span); R.root.updateMatrixWorld(true);
  }
  // ---- the ball of blood she draws about her; and the streams that go out of it after whoever she is against ----
  // In it nothing reaches her: it is the ball that is struck, and it shows where. A light at the place, and a ring of
  // light gone out from it over the ball, thinner and fainter as it goes (four of them at once, at the most).
  const orbHits = Array.from({ length: 4 }, () => new THREE.Vector4(0, 1, 0, -1)); let orbHitAt = 0;
  function orbStruck(h) {
    const q = orbHits[orbHitAt++ % orbHits.length], c = orb.position;
    if (h.at) tmp.copy(h.at).sub(c); else if (h.dir) tmp.copy(h.dir).multiplyScalar(-1); else tmp.copy(tPos()).setY(tPos().y + 1).sub(c);
    if (tmp.lengthSq() < 1e-6) tmp.set(rnd(1), rnd(1), rnd(1)); tmp.normalize(); q.set(tmp.x, tmp.y, tmp.z, 0);
    const at = tmp.clone().multiplyScalar(1.5 * orbK).add(c); drops(at, 5, 4); say('needle', { p: at, big: 0.5 }); shake = Math.max(shake, 0.12);
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1, 56, 36), new THREE.ShaderMaterial({
    uniforms: { uSun: air.uniforms.uSun, uT: clock, uHits: { value: orbHits } },
    vertexShader: 'uniform float uT; varying vec3 vN; varying vec3 vW; void main() { vec3 p = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT; uniform vec4 uHits[4]; varying vec3 vN; varying vec3 vW;
      ${BLOOD_GLSL}
      void main() {
        vec3 n = normalize(vN), e = normalize(cameraPosition - vW), s = normalize(uSun);
        float l = dot(n, s), f = pow(1.0 - max(dot(n, e), 0.0), 2.0), flow = 0.5 + 0.5 * sin(vW.y * 9.0 - uT * 6.0 + vW.x * 5.0);
        float lit = 0.0;
        for (int i = 0; i < 4; i++) {
          vec4 q = uHits[i]; if (q.w < 0.0) continue;
          float ang = acos(clamp(dot(n, q.xyz), -1.0, 1.0)), fade = max(0.0, 1.0 - q.w / 0.95), front = q.w * 3.4;
          lit += smoothstep(0.08 + 0.3 * fade, 0.0, abs(ang - front)) * fade * fade * 1.2 + smoothstep(0.55, 0.0, ang) * max(0.0, 1.0 - q.w / 0.22);
        }
        // (currents in it, going round it and up, never still: threads of brighter blood drawn along them, dark where it
        // is thick; and it beats)
        vec2 q2 = vec2(n.x * 2.2 + n.z * 1.3 + 0.35 * sin(n.y * 5.0 + uT * 0.8), n.y * 2.6 - uT * 0.55);
        float cur = vn(q2 * 1.7) * 0.6 + vn(q2 * 4.3 + 7.0) * 0.4, thr = smoothstep(0.5, 0.76, cur), clot = smoothstep(0.32, 0.12, cur), beat = pow(0.5 + 0.5 * sin(uT * 4.4), 6.0);
        vec3 c = mix(vec3(0.04, 0.0, 0.003), vec3(0.26, 0.004, 0.011), 0.3 + 0.7 * smoothstep(-0.2, 0.5, l)) * (0.85 + 0.15 * flow);
        c = mix(c, vec3(0.02, 0.0, 0.002), clot * 0.55);
        c = mix(c, vec3(0.6, 0.02, 0.03), thr * (0.5 + 0.25 * beat));
        c += vec3(0.9, 0.5, 0.45) * pow(max(dot(reflect(-s, n), e), 0.0), 40.0) * 0.8 + vec3(0.42, 0.008, 0.02) * f * (1.0 + 0.5 * beat);
        c += vec3(1.5, 0.42, 0.36) * min(lit, 1.6);
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  orb.visible = false; orb.frustumCulled = false; scene.add(orb);
  // What goes out of the ball never leaves it. Each stream goes out from its own place on the ball, curling, and then
  // turns after whoever she is against, no faster than it can, never quite straight; and all of it stays, from the
  // ball to its end, as a bramble stays behind its tip: one thing, thick at the ball and fine at its end, swaying
  // as a thing poured does. Its end come home or spent, or the ball broken, it hangs a moment, sags, and is drops.
  const HN = 14, HS = 72, HP = 170, HSTEP = 1.1, hPrev = V(), hl = new Float32Array(HP + 2);
  const homers = Array.from({ length: HN }, (_, i) => {
    const n = (HS + 1) * SR, g = new THREE.BufferGeometry(), aU = new Float32Array(n), aA = new Float32Array(n), idx = [];
    for (let j = 0; j <= HS; j++) for (let k = 0; k < SR; k++) { aU[j * SR + k] = j / HS; aA[j * SR + k] = k / SR; }
    for (let j = 0; j < HS; j++) for (let k = 0; k < SR; k++) { const a = j * SR + k, b = j * SR + (k + 1) % SR; idx.push(a, b, a + SR, b, b + SR, a + SR); }
    const P2 = new THREE.BufferAttribute(new Float32Array(n * 3), 3), N2 = new THREE.BufferAttribute(new Float32Array(n * 3), 3); P2.setUsage(THREE.DynamicDrawUsage); N2.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', P2); g.setAttribute('normal', N2); g.setAttribute('aU', new THREE.BufferAttribute(aU, 1)); g.setAttribute('aA', new THREE.BufferAttribute(aA, 1)); g.setIndex(idx);
    const mesh = new THREE.Mesh(g, streamMat()); mesh.visible = false; mesh.frustumCulled = false; mesh.material.uniforms.uGlow.value = 0.35; scene.add(mesh);
    return { i, mesh, P2, N2, on: false, dead: 0, t: 0, p: V(), v: V(), dir: V(), np: 0, curl: 0, seed: 0, path: Array.from({ length: HP }, () => V()), pts: Array.from({ length: HS + 1 }, () => V()) };
  });
  /** One of them out of the ball, that way out of it. */
  function homerOut(dir) {
    const h = homers.find((x) => !x.on) ?? homers[0];
    h.on = true; h.dead = 0; h.back = false; h.keep = 1; h.t = 0; h.dir.copy(dir).normalize(); h.p.copy(orb.position).addScaledVector(h.dir, 1.4 * orbK); h.v.copy(h.dir).multiplyScalar(24);
    h.np = 1; h.path[0].copy(h.p); h.curl = (Math.random() < 0.5 ? 1 : -1) * (0.7 + 0.9 * Math.random()); h.seed = Math.random() * 20;
    return h;
  }
  const homersFall = () => { for (const h of homers) if (h.on && !h.dead) h.dead = 0.001; };
  /** All that are out are drawn back into the ball. */
  const homersBack = () => { for (const h of homers) if (h.on && !h.dead && !h.back) { h.back = true; h.keep = 1; } };
  function homersFrame(dt) {
    for (const h of homers) {
      if (!h.on) continue;
      h.t += dt;
      // (its root is on the ball, for as long as there is one; the ball gone, so is it)
      if (!h.dead && orbWant < 0.5 && h.t > 0.2) h.dead = 0.001;
      if (!h.dead) h.path[0].copy(orb.position).addScaledVector(h.dir, 1.4 * orbK);
      // (spent, or come home: drawn back into the ball, quickly, from its end)
      if (h.back && !h.dead) { h.keep -= dt / 0.36; if (h.keep <= 0) { h.on = false; h.mesh.visible = false; continue; } }
      else if (!h.dead) {
        const out = h.t < 0.16, sp = Math.min(60, 24 + 120 * h.t); let turn = 9;
        sT.copy(h.v).normalize();
        if (out) { sB.copy(h.dir).applyAxisAngle(UP, h.curl); sB.y += 0.3 * Math.sin(h.seed); sB.normalize(); }
        else {
          // (after them; and a little astray, less as it comes near)
          // (as a Zoltraak's shot is: turning ever harder, and straight in at the last, so that it does not miss; but on
          // the way it wanders, widely while it is far and not at all once it is near)
          sB.copy(tMid(sA)).sub(h.p); const far = sB.length(); sB.normalize();
          turn = far < 8 || h.t > 2.2 ? 60 : 3 + 14 * h.t;
          sA.set(Math.sin(h.t * 9.3 + h.seed), 0.6 * Math.sin(h.t * 6.9 + h.seed * 2), Math.cos(h.t * 8.1 + h.seed * 3)); sB.addScaledVector(sA, 0.6 * clamp((far - 7) / 22, 0, 1)).normalize();
        }
        const ang = Math.acos(clamp(sT.dot(sB), -1, 1)); if (ang > 1e-3) sT.lerp(sB, Math.min(1, (turn * dt) / ang)).normalize();
        hPrev.copy(h.p); h.v.copy(sT).multiplyScalar(sp); h.p.addScaledVector(h.v, dt);
        let over = h.t > 3.4 || h.p.y < ground(h.p.x, h.p.z) + 0.1;
        if (h.p.distanceTo(h.path[h.np - 1]) > HSTEP) { if (h.np < HP) h.path[h.np++].copy(h.p); else over = true; }
        if (h.t > 0.12 && !over) { const hit = deal({ kind: 'blow', phenomenon: 'blood', at: hPrev.clone(), to: h.p.clone(), r: 0.95, amount: 5, dir: sT.clone(), push: 5, lift: 1, from: me, falloff: false }); if (hit.length) { over = true; struckEye(hit, 0.3, null, 0); say('hit', { p: h.p.clone(), big: 0.4 }); } }
        if (over) { h.back = true; h.keep = 1; drops(h.p.clone(), 10, 6); }
      } else {
        h.dead += dt; if (h.dead > 0.8) { h.on = false; h.mesh.visible = false; continue; }
        // (it sags, the more the further from where it was held; and sheds)
        const sag = dt * 5 * Math.max(0, h.dead - 0.15);
        for (let q = 1; q < h.np; q++) { const pt = h.path[q]; pt.y = Math.max(ground(pt.x, pt.z) + 0.05, pt.y - sag * (0.4 + (q / h.np))); }
        h.p.y = Math.max(ground(h.p.x, h.p.z) + 0.05, h.p.y - sag * 1.4);
        if (Math.random() < dt * 40) { const pt = h.path[Math.floor(Math.random() * h.np)]; fx.spawn({ kind: 4, x: pt.x, y: pt.y, z: pt.z, vx: rnd(0.8), vy: -0.5, vz: rnd(0.8), life: 0.6, size: [0.06, 0.05], colour: Math.random() < 0.6 ? BLOOD : DEEP, alpha: 1, grav: -14, drag: 0.3 }); }
      }
      // (all of it, from the ball to its end: laid out evenly along the way it went, and swaying)
      const n = h.np; let total = 0; hl[0] = 0;
      for (let q = 1; q <= n; q++) { total += h.path[q - 1].distanceTo(q < n ? h.path[q] : h.p); hl[q] = total; }
      const shown = total * (h.back && !h.dead ? ease(clamp(h.keep, 0, 1)) : 1);
      h.mesh.material.uniforms.uLen.value = Math.max(1, shown);
      let seg = 1;
      for (let q = 0; q <= HS; q++) {
        const u = q / HS, want = shown * u; while (seg < n && hl[seg] < want) seg++;
        const A = h.path[seg - 1], B = seg < n ? h.path[seg] : h.p, l0 = hl[seg - 1], l1 = hl[seg], pt = h.pts[q];
        pt.copy(A).lerp(B, l1 > l0 ? clamp((want - l0) / (l1 - l0), 0, 1) : 0);
        const e = 0.3 * Math.sin(Math.PI * u) * Math.min(1, shown / 9), ph = u * shown * 0.5 - t * 2.4 + h.seed;
        pt.x += wob(ph) * e; pt.y += wob(ph * 1.3 + 4) * e * 0.8; pt.z += wob(ph * 0.8 + 9) * e;
      }
      const P2 = h.P2.array, N2 = h.N2.array, k = (h.dead ? clamp(1 - (h.dead - 0.2) / 0.6, 0, 1) : 1) * Math.min(1, shown / 0.6);
      for (let q = 0; q <= HS; q++) {
        const u = q / HS, pt = h.pts[q];
        sT.copy(h.pts[Math.min(HS, q + 1)]).sub(h.pts[Math.max(0, q - 1)]); if (sT.lengthSq() < 1e-10) sT.copy(h.dir); else sT.normalize();
        sS.crossVectors(sT, Math.abs(sT.y) > 0.96 ? ZED : UP).normalize(); sU.crossVectors(sS, sT);
        // (thick where it leaves the ball, and thicker just there; fine at its end, which is a point)
        const r0 = 0.3 * k * (1 - 0.7 * u) * (0.75 + 0.35 * (0.5 + 0.5 * wob(u * shown * 0.9 - t * 5 + h.i * 2))) * (1 + 0.9 * Math.max(0, 1 - u * 16)) * Math.min(1, (1 - u) * 12) + 0.003;
        for (let c = 0; c < SR; c++) {
          const an = (c / SR) * TAU, cx = Math.cos(an), sx = Math.sin(an), o = (q * SR + c) * 3, nx = sS.x * cx + sU.x * sx, ny = sS.y * cx + sU.y * sx, nz = sS.z * cx + sU.z * sx;
          const r = r0 * (1 + 0.15 * Math.sin(an * 2 + u * 9 + t * 3 + h.i));
          P2[o] = pt.x + nx * r; P2[o + 1] = pt.y + ny * r; P2[o + 2] = pt.z + nz * r; N2[o] = nx; N2[o + 1] = ny; N2[o + 2] = nz;
        }
      }
      h.P2.needsUpdate = true; h.N2.needsUpdate = true; h.mesh.visible = true;
      if (!h.dead && Math.random() < dt * 9) drops(h.pts[4 + Math.floor(Math.random() * (HS - 6))].clone(), 1, 1.2);
    }
  }
  const homersClear = () => { for (const h of homers) { h.on = false; h.mesh.visible = false; } orb.visible = false; orbK = orbWant = 0; for (const q of orbHits) q.w = -1; };
  // Crescents thrown along the ground: an arc of it standing, going the way it was cut; whoever it passes is struck, once.
  const crescents = Array.from({ length: 4 }, () => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.66, 1, 30, 1, -1.2, 2.4), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: clock, uA: { value: 1 } },
      vertexShader: 'varying vec2 vP; void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uT; uniform float uA; varying vec2 vP;
        void main() {
          float r = length(vP), a = atan(vP.y, vP.x), ends = 1.0 - smoothstep(0.55, 1.2, abs(a));
          float rim = smoothstep(0.86, 0.99, r) * (1.0 - smoothstep(0.99, 1.0, r)), tail = smoothstep(0.66, 1.0, r) * 0.45;
          vec3 c = vec3(0.95, 0.03, 0.1) * (tail + rim) + vec3(1.6, 0.8, 0.75) * rim * rim;
          gl_FragColor = vec4(c * ends * uA * (0.85 + 0.15 * sin(uT * 50.0 + a * 9.0)), 1.0);
        }`,
    }));
    m.visible = false; m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
    return { m, on: false, p: V(), d: V(), t: 0, life: 1, R: 2.3, roll: 0, hurt: 12, hits: new Set() };
  });
  const cBasis = new THREE.Matrix4(), cX = V(), cY = V(), cZ = V();
  function crescent(from, way, { roll = 0, hurt = 12, speed = 27, life: l2 = 1.05, R = 2.3 } = {}) {
    const c = crescents.find((x) => !x.on) ?? crescents[0];
    c.on = true; c.p.copy(from); c.d.copy(way).setY(0).normalize(); c.t = 0; c.life = l2; c.R = R; c.roll = roll; c.hurt = hurt; c.speed = speed; c.hits.clear(); c.m.visible = true;
    say('crescent', { p: from.clone() });
    return c;
  }
  function crescentsFrame(dt) {
    for (const c of crescents) {
      if (!c.on) continue;
      c.t += dt; c.p.addScaledVector(c.d, c.speed * dt); c.p.y = ground(c.p.x, c.p.z) + 1.25;
      const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c.p, r: 1.5, amount: c.hurt, dir: c.d.clone(), push: 14, lift: 3, from: me, falloff: false, exclude: c.hits });
      for (const o of hit) { c.hits.add(o); drops(tmp.copy(o.pos).setY(o.pos.y + 1).clone(), 14, 8); say('hit', { p: o.pos.clone() }); struckEye(o === you, 0.45, tmp.clone(), 0.08, 0.8, c.d.clone(), 0.5); }
      if (Math.random() < dt * 40) drops(tmp.copy(c.p).setY(c.p.y - 1.1).clone(), 1, 3);
      cX.copy(c.d); cY.copy(UP).multiplyScalar(Math.cos(c.roll)).addScaledVector(tmp.set(c.d.z, 0, -c.d.x), Math.sin(c.roll)); cZ.crossVectors(cX, cY);
      c.m.quaternion.setFromRotationMatrix(cBasis.makeBasis(cX, cY, cZ)); c.m.position.copy(c.p).addScaledVector(c.d, -c.R); c.m.scale.setScalar(c.R * Math.min(1, 0.4 + c.t * 6));
      c.m.material.uniforms.uA.value = 1 - smooth(c.t, c.life - 0.25, c.life);
      if (c.t >= c.life) { c.on = false; c.m.visible = false; }
    }
  }
  const crescentsClear = () => { for (const c of crescents) { c.on = false; c.m.visible = false; } };

  // ===================================================================================== the Masquerade
  // on: it is there (the hush before it, rising, standing, going); live: it stands. her: which of the dancers is she.
  const dom = { open: false, on: false, live: false, seen: 0, t: 0, C: V(), k: 0, dark: 0, endAt: null, found: false, her: -1, shown: false, took: 0, stabIn: 2, decoy: 0, decoyIn: 0, bar: 0, away: 0, moving: 0, moon: V(0.7, 0.42, 0.55).normalize() };
  const daylight = {}, nightC = new THREE.Color();
  const D = Array.from({ length: DN }, (_, i) => ({ i, c: i >> 1, s: i & 1 ? -1 : 1, alive: false, fade: 0, st: 0, tt: 0, from: V(), to: V(), at: V(), yaw: 0, blade: 0, glint: 0, size: 1, mark: null, hurt: 6, tell: 0.8 }));
  const couples = []; RINGS.forEach(([r, n], ri) => { for (let j = 0; j < n; j++) couples.push({ r, a0: (j / n) * TAU + ri * 0.7, w: (ri % 2 ? -1 : 1) * 1.5 / r, ph: Math.random() * TAU, sg: (ri + j) % 2 ? -1 : 1 }); });
  while (couples.length < DN / 2) couples.push({ r: 9, a0: 0, w: 0, ph: Math.random() * TAU, sg: couples.length % 2 ? -1 : 1 });
  // (under the Court's night: each pair has its own place on the floor, and goes round a small round of its own there)
  couples.forEach((c, j) => { const h = (n) => { const x = Math.sin((j + 1) * n) * 43758.5453; return x - Math.floor(x); }, rr = (ARENA - 4.5) * Math.sqrt((j + 0.6) / (DN / 2)), th = j * 2.39996; c.bx = Math.cos(th) * rr; c.bz = Math.sin(th) * rr; c.wr = 1.0 + 1.6 * h(37.719); c.ws = (0.22 + 0.25 * h(91.17)) * (j % 2 ? -1 : 1); });
  const ball = (() => {
    // ---- a dancer: a cloak to the ground, in folds, wide at its hem; a short mantle over its shoulders, edged in gold;
    // a cowl close about its head, its point fallen behind; a mask of porcelain; its arms in sleeves, held as a waltz
    // is held (one hand out to its partner's, the other at its partner's side), gloved pale; and a blade it can draw.
    // One shape draws them all: he who leads is made broader in the shoulder and narrow in the skirt, she who follows
    // slight, her skirt wide, and thrown wider by her turning ----
    const made = DANCER_ROUND ? createDancers({ scene, uSun: air.uniforms.uSun, clock, count: DN, cloak: CLOAKS[1], maskGeo, MASK_GLSL, compile }) : (() => {
    const pos = [], nor = [], prt = [], muv = [];
    const add = (g, part) => {
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.index ? g.toNonIndexed() : g, c = n.attributes.position.count;
      pos.push(...n.attributes.position.array); nor.push(...n.attributes.normal.array);
      for (let i = 0; i < c; i++) { prt.push(part); if (n.attributes.aUv) muv.push(n.attributes.aUv.getX(i), n.attributes.aUv.getY(i)); else muv.push(0, 0); }
    };
    // (cloth lofted through rings: [how high, how far out, how deep its folds])
    const loft = (rings, seg = 28, folds = 7) => {
      const P2 = [], I = [];
      rings.forEach(([y, r, a], j) => { for (let i = 0; i <= seg; i++) { const th = (i / seg) * TAU, rr = r * (1 + a * Math.cos(folds * th + j * 0.5)); P2.push(Math.sin(th) * rr, y, Math.cos(th) * rr); } });
      for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + seg + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); g.setIndex(I); g.computeVertexNormals();
      return g;
    };
    const tube = (a, b, r0, r1) => { const A = V(...a), B = V(...b), g = new THREE.CylinderGeometry(r1, r0, A.distanceTo(B), 8); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, B.clone().sub(A).normalize())); g.translate((A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2); return g; };
    add(loft([[0, 0.5, 0.11], [0.22, 0.46, 0.1], [0.55, 0.37, 0.07], [0.92, 0.25, 0.03], [1.12, 0.215, 0.015], [1.3, 0.24, 0], [1.44, 0.2, 0], [1.53, 0.09, 0]]), 0);
    add(loft([[1.55, 0.1, 0], [1.49, 0.23, 0], [1.38, 0.3, 0.02], [1.25, 0.335, 0.05]], 28, 9), 4);
    add(new THREE.SphereGeometry(0.165, 14, 10).scale(1, 1.12, 1.1).translate(0, 1.68, -0.012), 0);
    add(new THREE.ConeGeometry(0.11, 0.42, 9).rotateX(-2.5).translate(0, 1.6, -0.2), 0);
    add(new THREE.TorusGeometry(0.128, 0.026, 6, 20).scale(1, 1.2, 1).translate(0, 1.68, 0.085), 0);
    // (its arms: the right out and up to its partner's hand, the left to its partner's side)
    const RS = [-0.2, 1.42, 0.02], RE = [-0.37, 1.22, 0.2], RH = [-0.31, 1.4, 0.47], LS = [0.2, 1.42, 0.02], LE = [0.35, 1.2, 0.2], LH = [0.15, 1.22, 0.44];
    add(tube(RS, RE, 0.07, 0.058), 0); add(tube(RE, RH, 0.058, 0.045), 0); add(tube(LS, LE, 0.07, 0.058), 0); add(tube(LE, LH, 0.058, 0.045), 0);
    add(new THREE.SphereGeometry(0.047, 8, 6).translate(...RH), 3); add(new THREE.SphereGeometry(0.047, 8, 6).translate(...LH), 3);
    add(new THREE.BoxGeometry(0.02, 0.02, 1.0).translate(RH[0], RH[1], 1.0), 2);
    add(maskGeo().translate(0, 1.672, 0.118), 1);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('aPart', new THREE.Float32BufferAttribute(prt, 1)); geo.setAttribute('aUv', new THREE.Float32BufferAttribute(muv, 2));
    const aCol = new THREE.InstancedBufferAttribute(new Float32Array(DN * 3), 3), aFx = new THREE.InstancedBufferAttribute(new Float32Array(DN * 4), 4), aKind = new THREE.InstancedBufferAttribute(new Float32Array(DN), 1);
    aFx.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('aCol', aCol); geo.setAttribute('aFx', aFx); geo.setAttribute('aKind', aKind);
    const mat = new THREE.ShaderMaterial({
      // (drawn after its floor, which is a light laid over the grass: or the floor would be laid over them too)
      uniforms: { uSun: air.uniforms.uSun, uT: clock }, side: THREE.DoubleSide, transparent: true, depthWrite: true,
      vertexShader: /* glsl */ `attribute float aPart; attribute vec2 aUv; attribute vec3 aCol; attribute vec4 aFx; attribute float aKind;
        varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying vec4 vFx; varying vec2 vUv; varying float vKind;
        void main() {
          vec3 p = position;
          // (its blade: nothing of it until it is drawn)
          if (aPart > 1.5 && aPart < 2.5) p.z = 0.5 + (p.z - 0.5) * aFx.y;
          bool cloth = aPart < 0.5 || aPart > 3.5;
          if (cloth) {
            // (who leads: broad above, narrow below; who follows: slight above, wide below)
            float low = 1.0 - smoothstep(0.1, 1.0, p.y), up = smoothstep(1.15, 1.4, p.y) * (1.0 - smoothstep(1.5, 1.6, p.y));
            p.xz *= 1.0 + low * mix(-0.26, 0.2, aKind); p.x *= 1.0 + up * mix(0.14, -0.08, aKind);
            // (its cloak: thrown out and left behind by its turning, the more the lower; hers the more)
            float sw = aFx.w * mix(0.55, 1.25, aKind), tw = sw * low * 0.9, c = cos(tw), s = sin(tw);
            p.xz = mat2(c, -s, s, c) * p.xz * (1.0 + 0.32 * abs(sw) * low);
          }
          vL = position; vPart = aPart; vCol = aCol; vFx = aFx; vUv = aUv; vKind = aKind;
          vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.0);
          vN = normalize(mat3(modelMatrix * instanceMatrix) * normal); vW = w.xyz;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uSun; uniform float uT;
        varying vec3 vN; varying vec3 vW; varying vec3 vL; varying float vPart; varying vec3 vCol; varying vec4 vFx; varying vec2 vUv; varying float vKind;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }` + MASK_GLSL + /* glsl */ `
        void main() {
          // (coming out of mist, or going to it: as a mist)
          if (vFx.x < 0.995 && hash(floor(gl_FragCoord.xy * 0.5) + floor(vL.y * 37.0)) > vFx.x) discard;
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          vec3 e = normalize(cameraPosition - vW);
          float l = dot(n, normalize(uSun)), f = pow(1.0 - abs(dot(n, e)), 2.5), lit = 0.42 + 0.9 * smoothstep(-0.15, 0.3, l);
          vec3 gold = vec3(0.5, 0.33, 0.11) * (0.6 + 0.6 * smoothstep(-0.2, 0.4, l));
          vec3 c;
          if (vPart < 0.5) {
            // (its cloak: darker toward its hem; a thread of gold at the hem, and at her waist)
            c = vCol * lit * (0.62 + 0.38 * smoothstep(0.0, 0.8, vL.y)) + vCol * f * 1.4 + vec3(0.1, 0.012, 0.03) * f;
            c = mix(c, gold, max(smoothstep(0.06, 0.035, vL.y), smoothstep(0.02, 0.008, abs(vL.y - 1.0)) * vKind) * 0.9);
          } else if (vPart < 1.5) {
            vec4 m = maskPaint(vUv, 0.0, l, vFx.z);
            if (m.a < 0.5) discard;
            c = m.rgb;
          } else if (vPart < 2.5) c = vec3(0.5, 0.52, 0.6) * (0.6 + 0.7 * smoothstep(-0.2, 0.4, l)) + vec3(1.8, 0.1, 0.2) * vFx.z;
          else if (vPart < 3.5) c = vec3(0.5, 0.48, 0.46) * lit;
          else {
            // (its mantle: darker than its cloak, edged in gold)
            c = vCol * 0.55 * lit + vCol * f;
            c = mix(c, gold, smoothstep(1.3, 1.275, vL.y) * 0.9);
          }
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const mesh = new THREE.InstancedMesh(geo, mat, DN); mesh.count = DN; mesh.frustumCulled = false; mesh.visible = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.renderOrder = 5; scene.add(mesh);
    // (one more of them, for when she dances with a partner outside her hall: the same shape, colours of its own)
    const geoP = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aPart', 'aUv']) geoP.setAttribute(k, geo.attributes[k]);
    const pFx = new THREE.InstancedBufferAttribute(new Float32Array(4), 4); pFx.setUsage(THREE.DynamicDrawUsage);
    geoP.setAttribute('aCol', new THREE.InstancedBufferAttribute(new Float32Array(CLOAKS[1]), 3)); geoP.setAttribute('aFx', pFx); geoP.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array([0]), 1));
    const partnerM = new THREE.InstancedMesh(geoP, mat, 1); partnerM.frustumCulled = false; partnerM.visible = false; partnerM.renderOrder = 5; partnerM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(partnerM);
    return { mesh, aFx, aCol, aKind, partnerM, pFx };
    })();
    const { mesh, aFx, aCol, aKind, partnerM, pFx } = made;
    // (of a pair: he who leads in midnight, or in black; she who follows in crimson, or in wine)
    const rand = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };
    for (let i = 0; i < DN; i++) {
      const follows = i & 1, c = follows ? (rand(i + 3) < 0.72 ? CLOAKS[0] : [0.1, 0.008, 0.04]) : rand(i + 3) < 0.7 ? CLOAKS[1] : CLOAKS[4];
      aCol.setXYZ(i, c[0], c[1], c[2]); aKind.setX(i, follows); D[i].size = (follows ? 0.95 : 1.03) + 0.05 * rand(i + 17);
    }
    // ---- its floor: the ground about them, inlaid: rings of dark and wine, a rose at its heart, a rim of gold. A light,
    // laid at the height of the grass's tops: under that the grass would hide it; and drawn without regard to what is
    // before it, as her marks are, it lay over whoever stood on it, and they were seen through ----
    const FN = 44, fgeo = new THREE.PlaneGeometry(2, 2, FN, FN).rotateX(-Math.PI / 2);
    const fl = { uK: { value: 0 }, uGo: { value: 0 }, uT: clock };
    const floor = new THREE.Mesh(fgeo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: fl,
      vertexShader: 'attribute vec2 aP; varying vec2 vP; void main() { vP = aP; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uGo; uniform float uT; varying vec2 vP;
        void main() {
          float r = length(vP); if (r > uK || r > 1.0) discard;
          float a = atan(vP.y, vP.x), rg = floor(r * 8.0), n = 8.0 + rg * 6.0, sp = floor(a / 6.2832 * n + 0.5 * mod(rg, 2.0));
          float chk = mod(rg + sp, 2.0);
          vec3 c = mix(vec3(0.0, 0.0, 0.012), vec3(0.085, 0.004, 0.022), chk);
          // (lines of gold between its rings; the rose; the rim)
          float gold = smoothstep(0.02, 0.0, abs(fract(r * 8.0 + 0.5) - 0.5)) * 0.2;
          gold += smoothstep(0.012, 0.0, abs(r - 0.125 * (0.72 + 0.28 * abs(cos(a * 4.0 + uT * 0.05))))) + smoothstep(0.008, 0.0, abs(r - 0.06 * (0.7 + 0.3 * abs(cos(a * 2.5)))));
          gold += smoothstep(0.008, 0.0, abs(r - 0.988)) * 1.2 + smoothstep(0.004, 0.0, abs(r - 0.96)) * 0.7;
          c += vec3(0.8, 0.5, 0.2) * gold * (0.75 + 0.25 * sin(uT * 1.6 + r * 20.0));
          // (it is laid from its heart outward; and goes as it came)
          float edge = smoothstep(uK, uK - 0.06, r);
          c += vec3(0.9, 0.1, 0.14) * (1.0 - edge) * (1.0 - step(0.999, uK));
          gl_FragColor = vec4(c * (1.0 - uGo), 1.0);
        }`,
    }));
    const aP = new Float32Array((FN + 1) * (FN + 1) * 2), fp = fgeo.attributes.position;
    for (let i = 0; i < fp.count; i++) { aP[i * 2] = fp.getX(i); aP[i * 2 + 1] = fp.getZ(i); }
    fgeo.setAttribute('aP', new THREE.BufferAttribute(aP, 2));
    floor.visible = false; floor.frustumCulled = false; floor.renderOrder = 2; scene.add(floor);
    /** The floor laid on the ground about C. */
    const lay = (C) => { for (let i = 0; i < fp.count; i++) { const x = C.x + aP[i * 2] * BALL.R, z = C.z + aP[i * 2 + 1] * BALL.R; fp.setXYZ(i, x, ground(x, z) + 0.42, z); } fp.needsUpdate = true; };
    // ---- its sky: a night, wine at its foot; stars; a red moon ----
    const su = { uK: { value: 0 }, uLit: { value: 0 }, uBreak: { value: 0 }, uMoon: { value: dom.moon }, uT: clock, uRise: { value: 0 } };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 40), new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: su, depthWrite: false,
      vertexShader: 'varying vec3 vL; void main() { vL = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uLit; uniform float uBreak; uniform vec3 uMoon; uniform float uT; uniform float uRise; varying vec3 vL;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 d = normalize(vL); float e = asin(clamp(d.y, -1.0, 1.0)), az = atan(d.z, d.x);
          // (it rises from its foot; at its end it goes from its crown down)
          // (COURT_ROUND, the Court: the night comes down from the moon outward, in patches, as ink takes paper)
          if (uRise < 0.5) { if (e > uK * 1.9 - 0.3 + 0.05 * sin(az * 9.0 + uT * 0.4)) discard; }
          else { vec3 q = d * 4.0, i = floor(q), f = fract(q); f = f * f * (3.0 - 2.0 * f); float n0 = mix(mix(mix(hash(i.xy + i.z * 7.1), hash(i.xy + vec2(1.0, 0.0) + i.z * 7.1), f.x), mix(hash(i.xy + vec2(0.0, 1.0) + i.z * 7.1), hash(i.xy + vec2(1.0, 1.0) + i.z * 7.1), f.x), f.y), mix(mix(hash(i.xy + (i.z + 1.0) * 7.1), hash(i.xy + vec2(1.0, 0.0) + (i.z + 1.0) * 7.1), f.x), mix(hash(i.xy + vec2(0.0, 1.0) + (i.z + 1.0) * 7.1), hash(i.xy + vec2(1.0, 1.0) + (i.z + 1.0) * 7.1), f.x), f.y), f.z);
            if (acos(clamp(dot(d, normalize(uMoon)), -1.0, 1.0)) / 3.1416 + n0 * 0.3 > uK * 1.32 + (hash(gl_FragCoord.xy) - 0.5) * 0.02) discard; }
          if (uBreak > 0.0 && 1.5708 - e < uBreak * 2.2) discard;
          float h = clamp(e / 1.5708, 0.0, 1.0);
          vec3 c = mix(vec3(0.14, 0.012, 0.04), vec3(0.022, 0.012, 0.055), smoothstep(0.0, 0.26, h));
          c = mix(c, vec3(0.003, 0.003, 0.012), smoothstep(0.2, 0.9, h));
          vec2 g = vec2(az * 44.0, e * 44.0), id = floor(g);
          vec2 fp = fract(g) - 0.5 - (vec2(hash(id + 1.3), hash(id + 2.7)) - 0.5) * 0.6;
          c += vec3(1.0, 0.86, 0.8) * step(0.92, hash(id)) * smoothstep(0.09, 0.0, length(fp)) * smoothstep(0.08, 0.4, h) * uLit * (0.6 + 0.4 * sin(uT * 2.0 + hash(id) * 40.0));
          float md = acos(clamp(dot(d, normalize(uMoon)), -1.0, 1.0));
          float disc = smoothstep(0.128, 0.12, md), sea = 0.72 + 0.28 * smoothstep(0.3, 0.7, hash(floor(d.xz * 34.0) * 0.37 + 0.5) * 0.5 + hash(floor(d.zy * 15.0)) * 0.5);
          c = mix(c, vec3(0.75, 0.09, 0.09) * sea, disc * uLit);
          c += vec3(0.4, 0.03, 0.05) * exp(-md * 5.5) * 0.5 * uLit;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    sky.visible = false; sky.frustumCulled = false; sky.renderOrder = -1; scene.add(sky);
    // ---- its hall: a round room raised about the floor. A wall of twelve bays: in each a tall arched window on the
    // night (a red moon in one of them), leaded, gold about it; crimson hangings either side; a column between each
    // and the next, a candle on it; dark wood at its foot, a gold cornice at its head; and over all a dome, ribbed in
    // gold, painted with stars. Drawn from within only: an eye that is carried out through it still sees in. ----
    const hpos = [];
    const addH = (g) => { const n = g.index ? g.toNonIndexed() : g; hpos.push(...n.attributes.position.array); };
    addH(new THREE.CylinderGeometry(1, 1, 1, 96, 1, true).translate(0, 0.5, 0).scale(BALL.wall, BALL.high + 9, BALL.wall).translate(0, -9, 0));
    addH(new THREE.SphereGeometry(1, 96, 20, 0, TAU, 0, Math.PI / 2).scale(BALL.wall, BALL.dome, BALL.wall).translate(0, BALL.high, 0));
    const hgeo = new THREE.BufferGeometry(); hgeo.setAttribute('position', new THREE.Float32BufferAttribute(hpos, 3));
    const hu = { uK: { value: 0 }, uBreak: { value: 0 }, uLit: { value: 0 }, uMoon: { value: 0 }, uT: clock };
    const hall = new THREE.Mesh(hgeo, new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: hu,
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uBreak; uniform float uLit; uniform float uMoon; uniform float uT; varying vec3 vP;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float h = vP.y, a = atan(vP.z, vP.x), top = uK * 19.5 - 1.5;
          // (it is raised from its foot; and at its end it breaks from its crown down, in pieces)
          if (h > top + 0.4 * sin(a * 12.0)) discard;
          if (uBreak > 0.0 && h > 17.5 - uBreak * 30.0 + 3.0 * hash(floor(vec2(a * 14.0, h * 0.8)))) discard;
          float bay = a / 6.2831853 * 12.0 + 0.5, id = floor(bay), x = fract(bay) - 0.5, ax = abs(x), xm = ax * 11.1;
          vec3 c;
          if (h < 10.0) {
            // (the wall: a dark damask; its hangings, in folds)
            c = vec3(0.05, 0.006, 0.016) * (0.8 + 0.2 * sin(h * 7.0 + sin(x * 40.0) * 2.0));
            float dr = smoothstep(2.3, 2.5, xm) * smoothstep(4.6, 4.4, xm) * step(1.3, h) * step(h, 9.0);
            float fold = 0.5 + 0.5 * sin(xm * 9.0 + sin(h * 0.8 + id) * 1.6);
            c = mix(c, vec3(0.17, 0.008, 0.026) * (0.35 + 0.65 * fold), dr);
            // (the window: tall, round at its head; the night in it, stars, and in one of them the moon; its leading)
            float arch = h < 6.4 ? step(xm, 2.2) : step(length(vec2(xm, h - 6.4)), 2.2);
            if (arch * step(1.8, h) > 0.5) {
              float v = (h - 1.8) / 6.8;
              vec3 sky = mix(vec3(0.1, 0.008, 0.03), vec3(0.008, 0.01, 0.04), smoothstep(0.0, 0.8, v));
              vec2 g = vec2(x * 60.0 + id * 7.0, h * 5.0), cell = floor(g);
              sky += vec3(0.5, 0.45, 0.4) * step(0.94, hash(cell)) * smoothstep(0.3, 0.0, length(fract(g) - 0.5)) * uLit;
              float md = length(vec2(xm, h - 5.4)), moon = 1.0 - step(0.5, abs(id - uMoon));
              sky = mix(sky, vec3(0.7, 0.07, 0.07), smoothstep(1.25, 1.15, md) * moon * uLit);
              sky += vec3(0.3, 0.02, 0.04) * exp(-md * 0.5) * moon * uLit;
              float lead = max(smoothstep(0.06, 0.03, abs(fract(xm / 1.1 + 0.5) - 0.5) * 1.1), smoothstep(0.06, 0.03, abs(fract(h / 1.55) - 0.5) * 1.55));
              c = mix(sky, vec3(0.012, 0.008, 0.01), lead);
            }
            float rimw = h < 6.4 ? abs(xm - 2.2) : abs(length(vec2(xm, h - 6.4)) - 2.2);
            c = mix(c, vec3(0.42, 0.27, 0.09), smoothstep(0.12, 0.06, rimw) * step(1.7, h));
            // (the columns: pale stone, fluted, gold at head and foot)
            float col = smoothstep(4.75, 4.85, xm), across = (xm - 4.8) / 0.75;
            vec3 stone = vec3(0.13, 0.12, 0.14) * (0.5 + 0.5 * cos(across * 1.5)) * (0.85 + 0.15 * sin(xm * 40.0));
            stone = mix(stone, vec3(0.45, 0.29, 0.1), step(8.9, h) * step(h, 9.4) + step(h, 0.5));
            c = mix(c, stone, col);
            // (dark wood at its foot, a line of gold over it; the cornice)
            c = mix(c, vec3(0.03, 0.012, 0.012) * (0.8 + 0.2 * step(0.5, fract(xm * 0.9))), step(h, 1.2) * (1.0 - col));
            c = mix(c, vec3(0.42, 0.27, 0.09), smoothstep(0.06, 0.02, abs(h - 1.25)) * (1.0 - col));
            c = mix(c, vec3(0.4, 0.26, 0.09) * (0.7 + 0.3 * sin(h * 30.0)), step(9.4, h));
            // (a candle on each column)
            float sc = length(vec2((0.5 - ax) * 11.1, (h - 4.6) * 0.8));
            c += vec3(1.3, 0.6, 0.2) * exp(-sc * sc * 3.0) * uLit * (0.8 + 0.2 * sin(uT * 9.0 + id * 3.0));
            c *= (0.75 + 0.5 * uLit) * (0.2 + 0.8 * smoothstep(-3.0, 0.5, h));
          } else {
            // (the dome: night blue, ribs of gold to its crown, rings of gold, stars painted in it, a light at its crown)
            float t = clamp((h - 10.0) / 7.0, 0.0, 1.0);
            c = mix(vec3(0.03, 0.012, 0.05), vec3(0.006, 0.005, 0.016), t);
            c = mix(c, vec3(0.34, 0.22, 0.08), smoothstep(0.035, 0.015, 0.5 - ax) * (1.0 - 0.6 * t));
            c = mix(c, vec3(0.34, 0.22, 0.08), smoothstep(0.03, 0.01, abs(fract(t * 3.0 + 0.5) - 0.5)) * 0.8 * step(t, 0.97));
            vec2 g = vec2(bay * 6.0, t * 14.0), cell = floor(g);
            c += vec3(0.6, 0.45, 0.2) * step(0.9, hash(cell)) * smoothstep(0.22, 0.0, length(fract(g) - 0.5)) * uLit * (1.0 - t);
            c += vec3(0.9, 0.5, 0.2) * smoothstep(0.9, 1.0, t) * uLit * 0.6;
          }
          c += vec3(1.2, 0.35, 0.2) * smoothstep(1.5, 0.0, top - h) * (1.0 - step(0.995, uK));
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    hall.visible = false; hall.frustumCulled = false; scene.add(hall);
    // ---- its lights: rings of gold hung from the dome, candles on them: one great one over the rose, four about it ----
    const lp = [], ln = [], lk = [];
    const addL = (g, part) => { const n = g.index ? g.toNonIndexed() : g; lp.push(...n.attributes.position.array); ln.push(...n.attributes.normal.array); for (let i = 0; i < n.attributes.position.count; i++) lk.push(part); };
    addL(new THREE.TorusGeometry(1, 0.04, 6, 30).rotateX(Math.PI / 2), 0); addL(new THREE.TorusGeometry(0.58, 0.035, 6, 24).rotateX(Math.PI / 2).translate(0, 0.4, 0), 0);
    addL(new THREE.CylinderGeometry(0.02, 0.02, 5, 5).translate(0, 2.9, 0), 0);
    for (let i = 0; i < 12; i++) addL(new THREE.SphereGeometry(0.07, 6, 5).scale(1, 1.9, 1).translate(Math.cos((i / 12) * TAU), 0.2, Math.sin((i / 12) * TAU)), 1);
    for (let i = 0; i < 7; i++) addL(new THREE.SphereGeometry(0.06, 6, 5).scale(1, 1.9, 1).translate(Math.cos((i / 7) * TAU) * 0.58, 0.58, Math.sin((i / 7) * TAU) * 0.58), 1);
    const lgeo = new THREE.BufferGeometry();
    lgeo.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lgeo.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); lgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(lk, 1));
    const lmat = new THREE.ShaderMaterial({
      uniforms: { uLit: hu.uLit, uT: clock },
      vertexShader: 'attribute float aPart; varying float vPart; varying vec3 vN; varying vec3 vW; void main() { vPart = aPart; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */ `uniform float uLit; uniform float uT; varying float vPart; varying vec3 vN; varying vec3 vW;
        void main() {
          vec3 c = vPart < 0.5 ? vec3(0.3, 0.19, 0.06) * (0.45 + 0.55 * abs(normalize(vN).y)) + vec3(0.5, 0.25, 0.08) * uLit * 0.4
                               : vec3(2.6, 1.4, 0.5) * uLit * (0.8 + 0.2 * sin(uT * 11.0 + vW.x * 7.0 + vW.z * 5.0));
          gl_FragColor = vec4(c, 1.0);
        }`,
    });
    const lamps = new THREE.Group();
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(lgeo, lmat); m.frustumCulled = false; if (i === 0) { m.position.set(0, 7.4, 0); m.scale.setScalar(2.5); } else { const a = (i / 4) * TAU + 0.6; m.position.set(Math.cos(a) * 11.5, 6.6, Math.sin(a) * 11.5); m.scale.setScalar(1.5); } lamps.add(m); }
    lamps.visible = false; scene.add(lamps);
    // ---- the Court's floor: a ballroom's, and sober. Dark wood laid in chevrons, each board a shade its own, the grain
    // along it; polished: the moon lies on it. A hair of brass near its rim, a darker band outside that; and at
    // its heart the wood darker, one hair of brass round it. Laid on the ground itself, which is bare under it
    // for as long as it lies ----
    const PN = 72, pgeo = new THREE.PlaneGeometry(2, 2, PN, PN).rotateX(-Math.PI / 2), pp = pgeo.attributes.position, pP = new Float32Array(pp.count * 2);
    for (let q = 0; q < pp.count; q++) { pP[q * 2] = pp.getX(q); pP[q * 2 + 1] = pp.getZ(q); }
    pgeo.setAttribute('aP', new THREE.BufferAttribute(pP, 2));
    const pu = { uK: { value: 0 }, uGo: { value: 0 }, uT: clock, uMoon: { value: dom.moon } };
    const parquet = new THREE.Mesh(pgeo, new THREE.ShaderMaterial({
      uniforms: pu, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
      vertexShader: 'attribute vec2 aP; varying vec2 vP; varying vec3 vW; void main() { vP = aP; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uGo; uniform float uT; uniform vec3 uMoon; varying vec2 vP; varying vec3 vW;
        float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          float r = length(vP); if (${COURT_ROUND ? '' : 'r > uK || '}r > 1.0 || r < uGo * 1.05 - 0.05) discard;
          vec2 m = vP * ${(ARENA + 1.2).toFixed(1)};
          // (chevrons: columns of boards, slanted one way and then the other)
          float col = floor(m.x / 0.62), fx = fract(m.x / 0.62), y2 = m.y + (mod(col, 2.0) < 0.5 ? fx : 1.0 - fx) * 0.62, row = floor(y2 / 0.16), fy = fract(y2 / 0.16);
          float h1 = hash(vec2(col, row)), grain = 0.5 + 0.5 * sin((y2 * 34.0 + h1 * 20.0) + sin(m.x * 9.0 + h1 * 6.0) * 1.5);
          // (COURT_ROUND: laid board by board from its heart, each whole in its own time: no edge alight)
          ${COURT_ROUND ? `if (length(vec2((col + 0.5) * 0.62, (row + 0.5) * 0.16 - 0.31)) / ${(ARENA + 1.2).toFixed(1)} + h1 * 0.07 > uK * 1.07) discard;` : ''}
          vec3 c = mix(vec3(0.02, 0.01, 0.007), vec3(0.048, 0.024, 0.014), h1) * (0.86 + 0.2 * grain);
          c *= 1.0 - 0.55 * max(smoothstep(0.06, 0.0, min(fy, 1.0 - fy)), smoothstep(0.03, 0.0, min(fx, 1.0 - fx)));
          vec3 gold = vec3(0.16, 0.1, 0.035); float aa = fwidth(r) + 1e-5;
          // (its heart: the wood darker there, one hair of brass round it; no more than that)
          c *= 1.0 - 0.3 * (1.0 - smoothstep(0.15, 0.155, r));
          float rose = smoothstep(0.0011 + aa, 0.0011, abs(r - 0.155)) * min(1.0, 0.0022 / aa);
          c = mix(c, gold, clamp(rose, 0.0, 1.0) * 0.7);
          // (its rim: one line of gold; the wood outside it darker)
          c *= 1.0 - 0.4 * smoothstep(0.94, 0.945, r);
          c = mix(c, gold, smoothstep(0.0013 + aa, 0.0013, abs(r - 0.94)) * min(1.0, 0.0026 / aa) * 0.7);
          // (polished: the moon lies on it, a long light toward whoever looks; and it is a little brighter straight under the eye)
          vec3 e = normalize(cameraPosition - vW), h = normalize(e + normalize(uMoon));
          c += vec3(0.5, 0.13, 0.11) * pow(max(h.y, 0.0), 70.0) * 0.8 + vec3(0.1, 0.06, 0.05) * pow(1.0 - max(e.y, 0.0), 4.0) * 0.45;
          // (laid from its heart outward, its edge alight as it goes)
          ${COURT_ROUND ? '' : 'c += vec3(0.9, 0.12, 0.14) * smoothstep(uK - 0.05, uK, r) * (1.0 - step(0.999, uK));'}
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    parquet.visible = false; parquet.frustumCulled = false; scene.add(parquet);
    const layP = (C) => { const RR = ARENA + 1.2; for (let q = 0; q < pp.count; q++) { const x = C.x + pP[q * 2] * RR, z = C.z + pP[q * 2 + 1] * RR; pp.setXYZ(q, x, C.y + 0.06, z); } pp.needsUpdate = true; };
    // ---- round it: seats, in rows, each row higher than the one before; hung with wine, gold at the lip of each; a dark hanging behind ----
    const prof = [[ARENA + 1.2, -40], [ARENA + 1.2, TIERS[0][1] - 0.45]];
    TIERS.forEach(([r, h], q) => { prof.push([r - 1.1, h - 0.45], [r + 1.1, h - 0.45]); if (q < TIERS.length - 1) prof.push([r + 1.1, TIERS[q + 1][1] - 0.45]); });
    prof.push([TIERS[2][0] + 1.1, -40]);
    const su2 = { uK: { value: 0 }, uGo: { value: 0 }, uT: clock, uCheer: { value: 0 } };
    const stands = new THREE.Mesh(new THREE.LatheGeometry(prof.map(([x, y]) => new THREE.Vector2(x, y)), 120), new THREE.ShaderMaterial({
      // (COURT_ROUND: the seats rise out of the ground, a row at a time, each row its own body; on a clock of their own)
      side: THREE.DoubleSide, uniforms: COURT_ROUND ? { ...su2, uK: { value: 0 } } : su2,
      vertexShader: COURT_ROUND ? `uniform float uK; varying vec3 vP; varying vec3 vN; void main() { vP = position; vN = normal; vec3 p = position; float r = length(p.xz), row = r < ${(TIERS[0][0] + 1.1).toFixed(2)} ? 0.0 : r < ${(TIERS[1][0] + 1.1).toFixed(2)} ? 1.0 : 2.0, k = clamp((uK * 3.0 - row * 0.7) / 1.6, 0.0, 1.0); p.y -= (1.0 - k * (2.0 - k)) * 7.5; gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`
        : 'varying vec3 vP; varying vec3 vN; void main() { vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uGo; uniform float uT; varying vec3 vP; varying vec3 vN;
        void main() {
          float h = vP.y, a = atan(vP.z, vP.x), r = length(vP.xz);
          if (${COURT_ROUND ? '' : 'h > uK * 13.0 - 2.5 || '}h > 10.0 - uGo * 20.0) discard;
          float flat_ = step(0.7, abs(vN.y));
          // (what is sat on: dark wood, in boards; what stands: hangings of wine, in folds, a fringe of gold at their head)
          vec3 wood = vec3(0.028, 0.014, 0.012) * (0.8 + 0.2 * step(0.5, fract(a * 40.0)));
          float fold = 0.5 + 0.5 * sin(a * 150.0 + sin(h * 2.0) * 1.2);
          vec3 drape = vec3(0.1, 0.006, 0.018) * (0.35 + 0.65 * fold);
          vec3 c = mix(drape, wood, flat_);
          float lip = 0.0;
          lip = max(lip, smoothstep(0.1, 0.03, abs(h - ${(TIERS[0][1] - 0.5).toFixed(2)})) + smoothstep(0.1, 0.03, abs(h - ${(TIERS[1][1] - 0.5).toFixed(2)})) + smoothstep(0.1, 0.03, abs(h - ${(TIERS[2][1] - 0.5).toFixed(2)})));
          c = mix(c, vec3(0.34, 0.22, 0.07), clamp(lip, 0.0, 1.0) * (1.0 - flat_) * 0.9);
          // (the hanging behind them: night blue, darker upward)
          float back = step(${(TIERS[2][0] + 1.0).toFixed(1)}, r) * step(${(TIERS[2][1] - 0.4).toFixed(2)}, h);
          c = mix(c, vec3(0.018, 0.012, 0.045) * (0.4 + 0.6 * fold) * (1.0 - 0.6 * smoothstep(3.0, 9.5, h)), back);
          c *= 0.25 + 0.75 * smoothstep(-4.0, 0.6, h);
          gl_FragColor = vec4(c, 1.0);
        }`,
    }));
    stands.visible = false; stands.frustumCulled = false; scene.add(stands);
    // (the hanging behind the last row: night blue, in folds; and it is not cut off against the sky: it thins upward
    // into it, and is gone well before its top)
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(TIERS[2][0] + 1.1, TIERS[2][0] + 1.1, 1, 120, 1, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: su2,
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: /* glsl */ `uniform float uK; uniform float uGo; varying vec3 vP;
        void main() {
          float u = vP.y, a = atan(vP.z, vP.x), h = ${(TIERS[2][1] - 0.45).toFixed(2)} + u * 12.0;
          float fold = 0.5 + 0.5 * sin(a * 150.0 + sin(h * 2.0) * 1.2);
          vec3 c = vec3(0.018, 0.012, 0.045) * (0.4 + 0.6 * fold) * (1.0 - 0.6 * smoothstep(3.0, 9.5, h));
          float al = 1.0 - smoothstep(0.04, 0.8, u); al *= al;
          al *= ${COURT_ROUND ? 'smoothstep(0.45, 1.0, uK)' : 'smoothstep(0.0, 1.5, uK * 13.0 - 2.5 - h + 1.5)'} * smoothstep(0.0, 1.5, 10.0 - uGo * 20.0 - h + 5.0);
          if (al < 0.004) discard;
          gl_FragColor = vec4(c, al);
        }`,
    }));
    veil.scale.y = 12; veil.position.y = TIERS[2][1] - 0.45; veil.frustumCulled = false; stands.add(veil);
    // ---- and who sits there: hooded, masked, each in its seat: they clap, each in its own time; when a blow lands some
    // of them are on their feet, their arms up ----
    const watchers = DANCER_ROUND >= 2 ? createWatchers({ scene, uSun: air.uniforms.uSun, clock, count: SEATS, maskGeo, MASK_GLSL, uCheer: su2.uCheer, uK: su2.uK, uGo: su2.uGo, stands, compile }) : (() => {
    const sp2 = [], sn2 = [], sk2 = [];
    const addS = (g, part) => { if (!g.attributes.normal) g.computeVertexNormals(); const n = g.index ? g.toNonIndexed() : g; sp2.push(...n.attributes.position.array); sn2.push(...n.attributes.normal.array); for (let q = 0; q < n.attributes.position.count; q++) sk2.push(part); };
    addS(new THREE.LatheGeometry([[0.36, 0], [0.38, 0.22], [0.28, 0.58], [0.2, 0.86], [0.09, 0.97]].map(([x, y]) => new THREE.Vector2(x, y)), 9), 0);
    addS(new THREE.SphereGeometry(0.155, 8, 6).translate(0, 1.12, -0.01), 0);
    addS(new THREE.CircleGeometry(0.105, 10).scale(1, 1.25, 1).translate(0, 1.115, 0.14), 1);
    for (const k of [1, -1]) addS(new THREE.BoxGeometry(0.08, 0.08, 0.38).translate(0.2 * k, 0.72, 0.26), 3);
    const sgeo = new THREE.BufferGeometry();
    sgeo.setAttribute('position', new THREE.Float32BufferAttribute(sp2, 3)); sgeo.setAttribute('normal', new THREE.Float32BufferAttribute(sn2, 3)); sgeo.setAttribute('aPart', new THREE.Float32BufferAttribute(sk2, 1));
    const sCol = new THREE.InstancedBufferAttribute(new Float32Array(SEATS * 3), 3), sPh = new THREE.InstancedBufferAttribute(new Float32Array(SEATS), 1);
    sgeo.setAttribute('aCol', sCol); sgeo.setAttribute('aPh', sPh);
    const court = new THREE.InstancedMesh(sgeo, new THREE.ShaderMaterial({
      uniforms: { uSun: air.uniforms.uSun, uT: clock, uCheer: su2.uCheer, uK: su2.uK, uGo: su2.uGo }, side: THREE.DoubleSide,
      vertexShader: /* glsl */ `attribute float aPart; attribute vec3 aCol; attribute float aPh; uniform float uT; uniform float uCheer; uniform float uK; uniform float uGo;
        varying vec3 vN; varying vec3 vL; varying float vPart; varying vec3 vCol; varying float vPh;
        void main() {
          vec3 p = position;
          float up = uCheer * step(0.55, fract(aPh * 7.3)), clap = sin(uT * (7.0 + 4.0 * fract(aPh * 3.7)) + aPh * 40.0);
          // (its hands: together and apart; over its head, when it is on its feet)
          if (aPart > 2.5) { p.x -= sign(p.x) * (0.1 + 0.09 * clap); p.y += 0.1 + 0.62 * up; p.z -= 0.1 * up; }
          p.y += 0.02 * sin(uT * 1.7 + aPh * 20.0) + 0.3 * up * (0.7 + 0.3 * sin(uT * 8.0 + aPh * 30.0));
          p *= clamp(uK * 2.2 - 0.9 - fract(aPh * 9.1) * 0.25, 0.0, 1.0) * (1.0 - uGo);
          vL = position; vPart = aPart; vCol = aCol; vPh = aPh;
          vN = normalize(mat3(modelMatrix * instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(p, 1.0);
        }`,
      fragmentShader: /* glsl */ `uniform vec3 uSun; varying vec3 vN; varying vec3 vL; varying float vPart; varying vec3 vCol; varying float vPh;
        void main() {
          vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
          float l = dot(n, normalize(uSun)), lit = 0.45 + 0.8 * smoothstep(-0.2, 0.4, l);
          vec3 c = vCol * lit;
          if (vPart > 0.5 && vPart < 1.5) {
            // (its mask: pale, or gold; two dark eyes)
            c = mix(vec3(0.5, 0.48, 0.45), vec3(0.42, 0.28, 0.09), step(0.8, fract(vPh * 13.7))) * (0.7 + 0.4 * lit);
            vec2 q = vec2(abs(vL.x) - 0.04, (vL.y - 1.14) * 2.2);
            c = mix(c, vec3(0.02, 0.0, 0.01), 1.0 - smoothstep(0.016, 0.026, length(q)));
          } else if (vPart > 2.5) c = vec3(0.4, 0.38, 0.36) * lit;
          gl_FragColor = vec4(c, 1.0);
        }`,
    }), SEATS);
    court.frustumCulled = false; court.visible = false; scene.add(court);
    return { mesh: court, aCol: sCol, aPh: sPh };
    })();
    const { mesh: court, aCol: sCol, aPh: sPh } = watchers;
    const seatAt = [];
    { let q = 0; const rand2 = (n) => { const x = Math.sin(n * 91.345) * 43758.5453; return x - Math.floor(x); };
      for (const [r, h, n] of TIERS) for (let k = 0; k < n; k++, q++) {
        const a = (k / n) * TAU + rand2(q) * 0.02; seatAt.push([Math.cos(a) * r, h - 0.45, Math.sin(a) * r, Math.atan2(-Math.cos(a), -Math.sin(a))]);
        const c = [CLOAKS[0], CLOAKS[1], CLOAKS[4], [0.1, 0.008, 0.04], [0.03, 0.03, 0.035]][Math.floor(rand2(q + 7) * 5)]; sCol.setXYZ(q, c[0], c[1], c[2]); sPh.setX(q, rand2(q + 3));
      } }
    /** Her court in its seats, about the floor's middle, on a level with it. */
    const seat = (C) => { stands.position.copy(C); const mm = new THREE.Matrix4(), qq = new THREE.Quaternion(), vv = V(), one = V(1, 1, 1); seatAt.forEach(([x, y, z, yw], q) => { court.setMatrixAt(q, mm.compose(vv.set(C.x + x, C.y + y, C.z + z), qq.setFromAxisAngle(UP, yw), one)); }); court.instanceMatrix.needsUpdate = true; };
    // ---- the light on whoever she is against, under the Court's night: a shaft of it from over them, and a round of it at their feet ----
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.25, 18, 30, 1, true).translate(0, 9, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uA: { value: 0 } },
      vertexShader: 'varying vec3 vP; varying vec3 vN; varying vec3 vW; void main() { vP = position; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      // (faint, and fainter the nearer the eye is to it: it is to be seen from off, not looked through)
      fragmentShader: 'uniform float uA; varying vec3 vP; varying vec3 vN; varying vec3 vW; void main() { float h = vP.y / 18.0, f = pow(abs(dot(normalize(vN), normalize(cameraPosition - vW))), 2.2), near = smoothstep(2.5, 9.0, distance(cameraPosition, vW)); gl_FragColor = vec4(vec3(1.0, 0.88, 0.7) * 0.075 * f * (0.25 + 0.75 * (1.0 - h)) * near * uA, 1.0); }',
    }));
    const pool = new THREE.Mesh(new THREE.CircleGeometry(1.9, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { uA: shaft.material.uniforms.uA },
      vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uA; varying vec3 vP; void main() { float r = length(vP.xz) / 1.9; gl_FragColor = vec4(vec3(1.0, 0.82, 0.6) * (0.19 * (1.0 - smoothstep(0.3, 1.0, r)) + ' + (COURT_ROUND ? '0.0' : '0.13 * smoothstep(0.1, 0.0, abs(r - 0.92))') + ') * uA, 1.0); }',
    }));
    const light = new THREE.Group(); light.add(shaft, pool); light.visible = false; shaft.frustumCulled = pool.frustumCulled = false; pool.renderOrder = 1; shaft.renderOrder = 6; scene.add(light);
    return { mesh, aFx, floor, fl, lay, sky, su, hall, hu, lamps, partnerM, pFx, light, lightA: shaft.material.uniforms.uA, parquet, pu, layP, stands, su2, court, seat, seatAt };
  })();
  // (her hall as it is built, carmilla-hall.js: made now, hidden, that it is warmed with the rest; its windows break as
  // Lize's glass does, in a pool of its own)
  const hallB = HALL_ROUND ? createHall({ scene, camera, fx, say, compile }) : null;
  // (its glass, Lize's shards in a pool of its own: asked of lize.js only when the hall is made, so that the page loads its
  // modules in their old order (a static import here moved lize.js earlier, and every random draw after it, HALL_ROUND 0 or not))
  // (and drawn as one empty piece until her hall first breaks, not its 2200 empty pieces every frame of every fight: the
  // pool is Lize's as it is, its one mesh known as what it adds to the scene)
  if (hallB) import('./lize.js').then((m) => {
    if (!m.createShards) return;
    const at = scene.children.length, pool = m.createShards({ scene, air, world }), mesh = scene.children[at]?.isInstancedMesh ? scene.children[at] : null;
    if (!mesh) { hallB.shards = pool; return; }
    const most = mesh.count; mesh.count = 1;
    hallB.shards = { spawn(p, inward, v, size, tint, glassy, o) { mesh.count = most; pool.spawn(p, inward, v, size, tint, glassy, o); }, step(dt) { pool.step(dt); }, clear() { pool.clear(); } };
  }).catch(() => {});
  const hallS = { t: 0, flatK: 0, flatY: 0, you: null, youYaw: 0, her: null, herK: 1, herYaw: 0, dancers: D };
  // Her partner, when she dances with one outside her hall: there (`want`) or going; where, which way he faces, his
  // cloak thrown out by the turning, his blade.
  const partner = { want: 0, fade: 0, at: V(), yaw: 0, sway: 0, blade: 0 };
  function partnerFrame(dt) {
    if (act?.kind !== 'waltz') partner.want = 0;
    partner.fade += (partner.want - partner.fade) * Math.min(1, dt * (partner.want > partner.fade ? 3.2 : 5));
    if (partner.fade < 0.02 && !partner.want) { ball.partnerM.visible = false; return; }
    m4.compose(atV.copy(partner.at), qY.setFromAxisAngle(UP, partner.yaw), scV.set(1.04, 1.04, 1.04)); ball.partnerM.setMatrixAt(0, m4); ball.partnerM.instanceMatrix.needsUpdate = true;
    ball.pFx.setXYZW(0, partner.fade, partner.blade, 0, partner.sway); ball.pFx.needsUpdate = true; ball.partnerM.visible = true;
  }
  const slotP = V();
  /** Where a dancer is in the dance just now (out), and which way it faces (returned): toward its partner. */
  function slot(i, out) {
    const d = D[i], c = couples[d.c], ph = c.sg * 1.9 * dom.t + c.ph, ox = Math.cos(ph) * 0.47 * d.s, oz = Math.sin(ph) * 0.47 * d.s;
    if (dom.open) {
      const wa = c.ws * dom.t + c.ph;
      out.set(dom.C.x + c.bx + Math.cos(wa) * c.wr + ox, 0, dom.C.z + c.bz + Math.sin(wa) * c.wr + oz);
    } else { const a = c.a0 + c.w * dom.t; out.set(dom.C.x + Math.cos(a) * c.r + ox, 0, dom.C.z + Math.sin(a) * c.r + oz); }
    out.y = ground(out.x, out.z);
    return Math.atan2(-ox, -oz);
  }
  const hidden = () => dom.on && dom.endAt === null && act?.kind === 'masquerade' && (act.stage === 'hidden' || act.stage === 'step');
  /** A dancer that is not she goes to mist and bats. */
  function pop(i, quiet = false) {
    const d = D[i]; if (!d.alive || i === dom.her) return false;
    d.alive = false; d.st = 0; d.back = 6 + 4 * Math.random(); if (d.mark) { d.mark.on = false; d.mark.m.visible = false; d.mark = null; }
    const p = d.at.clone().setY(d.at.y + 1); mist(p, 7, 0.4); bats(p, 5, 3, 0.3);
    if (!quiet) say('pop', { p });
    return true;
  }
  /** Whatever bursts at p, so wide: the dancers in it are gone. Says how many. */
  function popNear(p, r) { if (!dom.live) return 0; let n = 0; for (const d of D) if (d.alive && d.i !== dom.her && Math.hypot(d.at.x - p.x, d.at.z - p.z) < r && Math.abs(d.at.y + 1 - p.y) < r + 1.4 && pop(d.i, n > 0)) n++; return n; }
  /** A cut's sheet through the floor: the dancers it goes through are gone. */
  function popSheet(sheet, slack = 0.5) {
    if (!dom.live) return 0; let n = 0;
    for (const d of D) {
      if (!d.alive || d.i === dom.her) continue;
      const m = tmp.copy(d.at).setY(d.at.y + 1).sub(sheet.eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
      if (along > sheet.reach + 2 || (sheet.near !== undefined && along < sheet.near) || ang < Math.min(0, sheet.theta) - 0.1 || ang > Math.max(0, sheet.theta) + 0.1 || Math.abs(sheet.n.dot(m)) > 0.9 + slack) continue;
      if (pop(d.i, n > 0)) n++;
    }
    return n;
  }
  let blastOwn = () => {};
  if (ruin) { const blast0 = ruin.blast.bind(ruin); blastOwn = (...a) => blast0(...a); ruin.blast = (q, r, ...more) => { if (phase === 'fight' && dom.live) popNear(q, (r ?? 1) * 0.9); return blast0(q, r, ...more); }; }
  void blastOwn;
  /** A dancer draws on them: told for `tell` s under them (the mark follows, then stops), then it is there. */
  function stab(i, { tell = 0.8, hurt = 6, hers = false } = {}) {
    const d = D[i]; if (!d.alive || d.st) return false;
    d.st = 1; d.tt = 0; d.tell = tell; d.hurt = hurt; d.from.copy(d.at); d.to.copy(tPos()); d.mark = hers ? null : mark(tPos(), 1.5, tell); d.hers = hers;
    say('draw', { p: d.at.clone() });
    return true;
  }
  // ---- COURT (COURT_CLEAR): where her Court is laid. The world takes out of her round what is drawn and nothing that is
  // solid, so nothing solid may stand where it is laid, out to its last row of seats (COURT_SOLID): « des problemes de
  // collision avec les batiments » (2026-12-03). Looked for while she kneels, a few spots a frame (COURT_BUDGET): every
  // 4 m within 16 m of their middle, both of them on its floor, the land as level as the old rule asked; if none is clear
  // and whoever plays is the one she is against (COURT_CARRY), every COURT_STEP m out to COURT_FAR m, nearest first, the
  // most nearly level of the nearest; then the place's own grounds (COURT_ANCHORS), nearest first; then, nothing clear,
  // the spot with the widest round clear, said in `courtAt.solid` for the world to hide no further. The two are taken to
  // it at the burst, each as far and the same way, facing as they faced, and the land under it made level at once: the
  // burst's flash is a hard cut, and nobody sees the ground come ----
  const courtV = V(), courtAt = { x: 0, z: 0, solid: 0, carried: 0, anchor: false, tried: 0, ms: 0, done: false, how: '' };
  // (`cutN`: how many times whoever plays has been taken elsewhere in one frame (her Court's carry; her hall's may count here too):
  // main.js lets its eye go with them that frame instead of trailing after them, as it does after a dash)
  let courtS = null, courtCut = null, cutN = 0;
  const courtG = (x, z) => (flat.on && flat.g0 ? flat.g0 : world.ground).call(world, x, z);
  const courtNear = (x, z, r) => (world.collidersNear ? world.collidersNear(x, z, r) : world.colliders ?? []);
  /** The highest of the land under its floor and its seats, as the old rule weighed it. */
  function courtTop(x, z) { let top = -1e9; for (let r = 0; r <= ARENA + 14; r += 6) for (let q = 0; q < 16; q++) { const an = (q / 16) * TAU + r; top = Math.max(top, courtG(x + Math.cos(an) * r, z + Math.sin(an) * r)); } return top; }
  /** Whether anything solid stands within r of (x, z): a standing tree or stone, or a built piece (as high as the land at
   * its middle and as its top; a ball a metre wider, that what touches its rim is counted). */
  function courtSolid(x, z, g, top, r) {
    for (const c of courtNear(x, z, r)) if (!c.tree?.down && Math.hypot(c.x - x, c.z - z) < r + c.r) return true;
    if (!ruin) return false;
    return ruin.touches(courtV.set(x, g + 1, z), r + 1) || (top - g > 2 && ruin.touches(courtV.set(x, top + 1, z), r + 1));
  }
  /** How far out from (x, z) nothing solid stands, m, to COURT_SOLID. */
  function courtRadius(c) {
    let hi = COURT_SOLID; for (const q of courtNear(c.x, c.z, COURT_SOLID)) if (!q.tree?.down) hi = Math.min(hi, Math.hypot(q.x - c.x, q.z - c.z) - q.r);
    hi = Math.max(0, hi); if (!ruin || !ruin.touches(courtV.set(c.x, c.g + 1, c.z), hi + 1)) return hi;
    let lo = 0; for (let k = 0; k < 8; k++) { const m = (lo + hi) / 2; if (ruin.touches(courtV.set(c.x, c.g + 1, c.z), m + 1)) hi = m; else lo = m; }
    return lo;
  }
  function courtSeek() {
    const A = me.pos, B = tPos(), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, carry = COURT_CARRY && foe === you && !(shrineFor > 0), near = [], far = [];
    for (let ox = -16; ox <= 16; ox += 4) for (let oz = -16; oz <= 16; oz += 4) near.push({ x: mx + ox, z: mz + oz, d: Math.hypot(ox, oz), near: true });
    if (carry) for (let ox = -COURT_FAR; ox <= COURT_FAR; ox += COURT_STEP) for (let oz = -COURT_FAR; oz <= COURT_FAR; oz += COURT_STEP) { const d = Math.hypot(ox, oz); if (d > 16 && d <= COURT_FAR) far.push({ x: mx + ox, z: mz + oz, d, near: false }); }
    far.sort((p, q) => p.d - q.d);
    const anchors = carry ? (COURT_ANCHORS[PLACE] ?? []).map(([x, z]) => ({ x, z, d: Math.hypot(x - mx, z - mz), near: false })).sort((p, q) => p.d - q.d) : [];
    courtS = { mx, mz, low: Math.min(courtG(A.x, A.z), courtG(B.x, B.z)), carry, near, far, anchors, stage: 'near', pick: null, i: 0, best: null, farBest: null, farD: null, done: false, tried: 0, ms: 0, made: clockT };
  }
  /** One spot weighed: its middle in reach of the place's edge (the floor's keeping and the seats inside it), out of the water if
   * they are to be taken there; how level; clear or not. (Whether both stand on its floor is asked when it is laid.) */
  function courtTry(S, c) {
    S.tried++; c.g = courtG(c.x, c.z);
    c.bad = Math.hypot(c.x - world.home[0], c.z - world.home[1]) > world.edge - ARENA - 8 || (!c.near && c.g < (world.water ?? -1e9) + 0.1);
    if (c.bad) return;
    c.top = courtTop(c.x, c.z); c.clear = !courtSolid(c.x, c.z, c.g, c.top, COURT_SOLID);
    c.cost = c.near ? c.top - S.low + 0.06 * c.d : c.d + 2 * (c.top - c.g);
  }
  // (one spot weighed a call, in this order, all of it inside her kneeling: the near spots; the far ones; the place's own
  // grounds; and, nothing clear, the radius of each of the few best, for the widest. The burst only lays what was found)
  function courtStep(S) {
    if (S.stage === 'near') {
      if (S.i < S.near.length) { const c = S.near[S.i++]; courtTry(S, c); if (!c.bad && c.clear && (!S.best || c.cost < S.best.cost)) S.best = c; return; }
      if (S.best) return courtPick(S, S.best, COURT_SOLID, 'near');
      S.stage = S.carry ? 'far' : 'widest'; S.i = 0; return;
    }
    if (S.stage === 'far') {
      const j = S.i;
      if (j >= S.far.length || (S.farD !== null && S.far[j].d > S.farD + 20)) { if (S.farBest) return courtPick(S, S.farBest, COURT_SOLID, 'far'); S.stage = 'anchor'; S.i = 0; return; }
      S.i++; const c = S.far[j]; courtTry(S, c);
      if (!c.bad && c.clear) { if (S.farD === null) S.farD = c.d; if (!S.farBest || c.cost < S.farBest.cost) S.farBest = c; }
      return;
    }
    if (S.stage === 'anchor') {
      if (S.i >= S.anchors.length) { S.stage = 'widest'; S.i = 0; return; }
      const c = S.anchors[S.i++]; courtTry(S, c); if (!c.bad && c.clear) courtPick(S, c, COURT_SOLID, 'anchor');
      return;
    }
    if (S.stage === 'widest') {
      // (nothing clear: the widest round, a little less for every metre they would be taken)
      if (!S.some) { S.some = S.near.filter((c) => c.cost !== undefined && !c.bad).sort((p, q) => p.cost - q.cost).slice(0, 12).concat(S.anchors.filter((c) => !c.bad && c.top !== undefined)); S.i = 0; S.bw = -1; }
      if (S.i >= S.some.length) return courtPick(S, S.wide, S.wideR ?? 0, 'widest');
      const c = S.some[S.i++], r = courtRadius(c), w = r - (c.near ? 0 : 0.03 * c.d); if (w > S.bw) { S.bw = w; S.wide = c; S.wideR = r; }
    }
  }
  function courtPick(S, c, solid, how) { S.pick = c ?? null; S.solid = solid; S.how = how; S.done = true; }
  function courtSeekFrame(a) {
    if (!a.seek) { a.seek = true; courtSeek(); }
    const S = courtS; if (!S || S.done) return;
    const t0 = performance.now(); while (!S.done && performance.now() - t0 < COURT_BUDGET) courtStep(S);
    S.ms += performance.now() - t0;
  }
  /** At the burst: the looking finished (COURT_LATE ms at most), the spot taken, and the two carried to it if they must be. */
  function courtLay() {
    let S = courtS; courtS = null; courtCut = null;
    if (!S || clockT - S.made > 4) { courtSeek(); S = courtS; courtS = null; }
    // (all of it should be done in her kneeling; only if she was brought to the burst some other way is the rest done here)
    const t0 = performance.now(); while (!S.done && performance.now() - t0 < COURT_LATE) courtStep(S);
    const late = performance.now() - t0, pick = S.pick, solid = S.solid ?? 0, how = S.how ?? '';
    courtAt.done = S.done; courtAt.tried = S.tried; courtAt.ms = +S.ms.toFixed(1); courtAt.late = +late.toFixed(1); courtAt.carried = 0; courtAt.anchor = how === 'anchor'; courtAt.how = how || 'old';
    if (!pick) { courtAt.x = dom.C.x; courtAt.z = dom.C.z; courtAt.solid = courtRadius({ x: dom.C.x, z: dom.C.z, g: courtG(dom.C.x, dom.C.z) }); return; }
    const A = me.pos, F = theirWalker.feet, inside = (x, z) => Math.hypot(x - pick.x, z - pick.z) <= ARENA - 4;
    // (and not if their own Shrine came up while she knelt)
    if (S.carry && !(shrineFor > 0) && !(inside(A.x, A.z) && inside(F.x, F.z))) {
      // (each as far and the same way; one far from the other is brought in to the floor, never past its keeping)
      const dx = pick.x - (A.x + F.x) / 2, dz = pick.z - (A.z + F.z) / 2;
      const put = (x, z) => { let ox = x + dx - pick.x, oz = z + dz - pick.z; const r = Math.hypot(ox, oz), most = ARENA - 6; if (r > most) { ox *= most / r; oz *= most / r; } return [pick.x + ox, pick.z + oz]; };
      const [fx, fz] = put(F.x, F.z), [hx, hz] = put(A.x, A.z);
      courtCut = { dx: fx - F.x, dz: fz - F.z, y0: F.y };
      theirWalker.place(fx, fz, theirWalker.yaw ?? 0);
      me.pos.x = hx; me.pos.z = hz; vel.set(0, 0, 0);
      courtAt.carried = +Math.hypot(dx, dz).toFixed(1);
    }
    dom.C.set(pick.x, 0, pick.z); courtAt.x = pick.x; courtAt.z = pick.z; courtAt.solid = +solid.toFixed(1);
  }
  /** After the land is made level there: at once, and the two stood on it; the film's eye, if it has them, taken with them. */
  function courtLand() {
    const c = courtCut; courtCut = null; flat.k = 1; cutN++;
    const F = theirWalker.feet; F.y = world.ground(F.x, F.z); me.pos.y = world.ground(me.pos.x, me.pos.z); grounded = true; settleFeet(); body?.settle();
    if (view.k > 0) { const dy = F.y - c.y0; view.eye.x += c.dx; view.eye.y += dy; view.eye.z += c.dz; view.target.x += c.dx; view.target.y += dy; view.target.z += c.dz; }
  }
  function domStart(open = false) {
    if (dom.on) return;
    dom.open = open;
    dom.on = true; dom.live = false; dom.t = 0; dom.k = 0; dom.dark = 0; dom.endAt = null; dom.found = false; dom.took = 0; dom.stabIn = 3.2; dom.decoyIn = 0; dom.bar = -1; dom.mus = 0; dom.away = 0; dom.moving = 0; dom.shown = false;
    dom.C.copy(tPos()).lerp(me.pos, 0.5); dom.C.y = ground(dom.C.x, dom.C.z); dom.stabIn = open ? 3 : 99; dom.cheer = 0; dom.rose = 0.5; dom.hits = you.hits; dom.clap = 0;
    // (the moon hangs behind where she stood, as whoever she is against saw her)
    dom.moon.set(me.pos.x - tPos().x, 0, me.pos.z - tPos().z).normalize().multiplyScalar(0.9).setY(0.42).normalize();
    for (const d of D) { d.alive = open || d.i < HALL; d.fade = 0; d.st = 0; d.blade = 0; d.glint = 0; d.mark = null; }
    dom.her = -1;
    // (her hall built: its own hush and rise (BALL's given back for the Court); the land under it made level as under
    // the Court, by the Court's own levelling, and the hall laid on it, its floor to run out from her feet)
    if (HALL_ROUND) Object.assign(BALL, open ? BALL_WAS : HALL_BALL);
    if (!open && hallB) hallRaise();
    else if (!open) ball.lay(dom.C);
    else {
      // (the Court's floor, and her court about it; the ground under the floor is bared for as long: no grass stands through marble)
      // (where the floor is laid: near where they stand, but where the land is most nearly level, so that the floor need
      // not be lifted far over them, and no hill stands close behind the seats)
      // (her hall ending by another way than half (found, her time) and its level not gone yet: carried as on half, from
      // where it stands, and never let go at once: their feet would rise metres in a frame)
      const was = !dom.carry && hallB && flat.on && flat.k > 0 ? { x: flat.C.x, z: flat.C.z, r: HALL_BARE + 1, y: flat.y, k: flat.k } : null;
      {
        levelEnd(); const bx = dom.C.x, bz = dom.C.z, low = Math.min(world.ground(me.pos.x, me.pos.z), world.ground(tPos().x, tPos().z)); let best = 1e9; dom.endHow = null;
        for (let ox = -16; ox <= 16; ox += 4) for (let oz = -16; oz <= 16; oz += 4) {
          let top = -1e9; for (let r = 0; r <= ARENA + 14; r += 6) for (let q = 0; q < 16; q++) { const an = (q / 16) * TAU + r; top = Math.max(top, world.ground(bx + ox + Math.cos(an) * r, bz + oz + Math.sin(an) * r)); }
          const cost = top - low + 0.06 * Math.hypot(ox, oz); if (cost < best) { best = cost; dom.C.set(bx + ox, 0, bz + oz); }
        }
      }
      if (COURT_CLEAR) courtLay();
      levelStart(dom.C, ARENA + 8.5, dom.carry ?? was); if (was && flat.carry) flat.carry.k = was.k; if (COURT_ROUND) courtSink(); dom.C.y = flat.y; ball.layP(dom.C); ball.seat(dom.C); ball.pu.uK.value = 0; ball.pu.uGo.value = 0; ball.su2.uK.value = 0; ball.su2.uGo.value = 0; ball.su2.uCheer.value = 0;
      if (COURT_CLEAR && courtCut) courtLand();
      // (COURT_ROUND: nothing of this Court said yet, its seats not risen, whatever the first frame's length)
      if (COURT_ROUND) { courtSaid.n = 0; ball.stands.material.uniforms.uK.value = 0; }
      if (world.mark) { world.mark(dom.C.x, dom.C.z, ARENA + 8.4, 0, 40); dom.bared = dom.C.clone(); }
    }
    ball.floor.visible = !open; ball.parquet.visible = ball.stands.visible = ball.court.visible = open; ball.mesh.visible = true; ball.sky.scale.setScalar(SKY_R); ball.sky.position.copy(camera.position); ball.sky.visible = true;
    ball.fl.uK.value = 0; ball.fl.uGo.value = 0; ball.su.uK.value = 0; ball.su.uLit.value = 0; ball.su.uBreak.value = 0;
    // (its hall, where the floor is; the moon in the window that is behind where she stood)
    ball.hall.position.copy(dom.C); ball.hall.visible = !open; ball.hu.uK.value = 0; ball.hu.uLit.value = 0; ball.hu.uBreak.value = 0; ball.hu.uMoon.value = Math.round((Math.atan2(dom.moon.z, dom.moon.x) / TAU) * 12);
    ball.lamps.position.copy(dom.C); ball.lamps.visible = false;
    if (hallB && !open) ball.floor.visible = ball.sky.visible = ball.hall.visible = false;
    for (const key of Object.keys(NIGHTFALL)) if (air.uniforms[key]) daylight[key] = air.uniforms[key].value.clone();
    worldClear(open);
    // (brought to half in her hall: the true day kept under the night carried, and its dim)
    if (open && dom.carry) { for (const key of Object.keys(dom.carry.day)) daylight[key] = dom.carry.day[key]; dom.dark = dom.carry.dark; dom.nightCarry = true; dom.carry = null; }
    say('charge', { p: me.pos.clone() }); shake = Math.max(shake, 0.5);
  }
  // ---- Under the Court's night the ground is level, for whoever stands on it: only in the illusion. The land is as it
  // was, under the floor (so that none of it stands through, the floor lies as high as the land comes within it), and
  // comes back as the night goes. What the world says of the ground is answered by her for as long, and given back ----
  const flat = { on: false, k: 0, want: 0, C: V(), y: 0, g0: null, w0: null, mine: null, mineW: null };
  function levelEnd() { if (!flat.on) return; if (world.ground === flat.mine) world.ground = flat.g0; if (flat.mineW && world.walk === flat.mineW) world.walk = flat.w0; flat.on = false; flat.k = flat.want = 0; }
  // (her hall: where it is raised, about the two of them but within 8 m of their middle where the land under it is most
  // nearly level and the fewest trees, posts and walls stand inside it; levelled to the highest of the land under its
  // floor only (a hill beyond its wall does not lift it). On a slope that highest is over whoever plays (2.5 m on the
  // meadow's spot tried): if the world can take the land out above a height inside the round (air.clearRound's land
  // top), the floor lies instead at most HALL_LIFT over the lower of their feet, and the land over it is not drawn)
  function hallRaise() {
    dom.endHow = null; dom.search = null; levelEnd();
    const low = Math.min(world.ground(me.pos.x, me.pos.z), world.ground(tPos().x, tPos().z));
    const spot = HALL_CARRY ? hallSeek(me.pos.x, me.pos.z, tPos().x, tPos().z, low) : hallPlace(me.pos.x, me.pos.z, tPos().x, tPos().z, low);
    dom.hallSpot = spot;
    const real = hallLay(spot, low);
    hallB.start(dom.C, { y: flat.y, real, front: Math.atan2(dom.moon.z, dom.moon.x), moon: dom.moon }); hallB.from(me.pos.x, me.pos.z);
  }
  // (the land under it made level as under the Court, by the Court's own levelling, to the highest of the land under its
  // floor only (a hill beyond its wall does not lift it); where the world can take the land out above a height inside the
  // round (air.clearLand), the floor lies instead at most HALL_LIFT over the lower of their feet and the land over it is
  // not drawn (the world is not changed))
  function hallLay(spot, low) {
    dom.C.set(spot.x, 0, spot.z);
    levelStart(dom.C, HALL_BARE + 1);
    const sinks = Boolean(air.clearsLand), real = (x, z) => flat.g0.call(world, x, z), top = Math.max(flat.y, spot.top + 0.05, hallB.landTop(dom.C, real) + 0.05);
    flat.y = sinks ? Math.min(top, low + HALL_LIFT) : top; dom.C.y = flat.y; dom.lift = flat.y - low;
    if (sinks) air.clearLand(0, flat.y);
    return real;
  }
  // (what may stand inside the round that keeps them in (HALL_CLEAR): nothing solid. A cell is crowded where a built piece
  // rises over the floor (a 2.5 m sphere every 2.5 m, its foot 0.15 m over the floor), or a building's floor stands over
  // the land; a spot, where a standing tree or stone the world keeps a collider for stands in it. The world's hook only
  // hides what stands there: it would still stop whoever plays, or lift him (« des problemes de collision avec les
  // batiments », 2026-12-03))
  const hallP = V();
  // (the land and its floors as they truly are, under whatever level she has laid: the search goes on over frames while
  // the first place is made level, and a floor read through that level would say nothing stands there)
  function hallG(x, z) { return (flat.on ? flat.g0 : world.ground).call(world, x, z); }
  function hallW(x, z, y) { const w = flat.on ? flat.w0 : world.walk; return w ? w.call(world, x, z, y) : -1e9; }
  // (never so near the place's edge that its keep runs past it, where whoever plays is held back while the keep holds
  // them in; and, where they would be taken, never in water. COURT's `courtTry` asks the same)
  function hallOut(x, z, taken) { return Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - HALL_CLEAR - 1 || (taken && hallG(x, z) < (world.water ?? -1e9) + 0.1); }
  function hallCell(ix, iz, fy, seen) {
    const key = `${ix},${iz},${Math.round(fy * 2)}`; let b = seen.get(key); if (b !== undefined) return b;
    const x = ix * 2.5, z = iz * 2.5, g = hallG(x, z);
    b = Boolean((ruin && ruin.touches(hallP.set(x, fy + 2.65, z), 2.5)) || hallW(x, z, fy + 3) > Math.max(g, fy) + 0.3);
    seen.set(key, b); return b;
  }
  function hallCrowd(c, stopAt, seen) {
    let n = c.trees * 4; if (n >= stopAt) return n;
    for (let ix = Math.floor((c.x - HALL_CLEAR) / 2.5); ix <= Math.ceil((c.x + HALL_CLEAR) / 2.5); ix++) for (let iz = Math.floor((c.z - HALL_CLEAR) / 2.5); iz <= Math.ceil((c.z + HALL_CLEAR) / 2.5); iz++) {
      if (Math.hypot(ix * 2.5 - c.x, iz * 2.5 - c.z) > HALL_CLEAR) continue;
      if (hallCell(ix, iz, c.fy, seen) && ++n >= stopAt) return n;
    }
    return n;
  }
  function hallSpotAt(x, z, low, sinks) {
    let top = -1e9; for (let r = 0; r <= HALL_BARE; r += 2.5) for (let q = 0; q < 20; q++) { const an = (q / 20) * TAU + r; top = Math.max(top, hallG(x + Math.cos(an) * r, z + Math.sin(an) * r)); }
    let trees = 0; for (const c of world.colliders ?? []) if (!c.tree?.down && Math.hypot(c.x - x, c.z - z) < HALL_CLEAR + c.r) trees++;
    return { x, z, top, fy: sinks ? Math.min(top, low + HALL_LIFT) : top, trees, cost: (sinks ? 0.2 : 1) * (top - low) };
  }
  // (round 4's: about the two of them out to HALL_REACH, both well inside its keep; the cheapest clear spot, or the least
  // crowded (said in `blocked`))
  function hallPlace(ax, az, bx, bz, low) {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2, sinks = Boolean(air.clearsLand), seen = new Map(), list = [];
    for (let ox = -HALL_REACH; ox <= HALL_REACH; ox += HALL_STEP) for (let oz = -HALL_REACH; oz <= HALL_REACH; oz += HALL_STEP) {
      const x = mx + ox, z = mz + oz;
      if (Math.hypot(ax - x, az - z) > hallB.KEEP - 2.5 || Math.hypot(bx - x, bz - z) > hallB.KEEP - 2.5) continue;
      const c = hallSpotAt(x, z, low, sinks); c.cost += 0.08 * Math.hypot(ox, oz); list.push(c);
    }
    if (!list.length) return { x: mx, z: mz, top: low, blocked: -1, tried: 0 };
    list.sort((p, q) => p.cost - q.cost);
    for (const c of list) if (hallCrowd(c, 1, seen) === 0) return { x: c.x, z: c.z, top: c.top, blocked: 0, tried: list.length };
    let best = list[0], bn = 1e9;
    for (const c of list.slice(0, 12)) { const n = hallCrowd(c, bn, seen); if (n < bn) { bn = n; best = c; } }
    return { x: best.x, z: best.z, top: best.top, blocked: bn, tried: list.length };
  }
  // (HALL_CARRY: the hall is another place. It is raised at once about the two of them, and its true place is looked for
  // over the hush, a few spots a frame (HALL_BUDGET ms), nearest first out to 60 m (HALL_OFFSETS): the nearest clear spot
  // where both stand well inside its keep; else the nearest clear spot anywhere, and the two are TAKEN there at the film's
  // first hard cut (whoever plays is held from it, and a move on a cut is not seen), each as far and the same way, facing
  // as they faced; nothing clear within 60 m, the nearest of the place's open grounds still clear (`hallAnchor`); only
  // if none is, or their own Shrine stands, the least crowded about them, as round 4)
  function hallSeek(ax, az, bx, bz, low) {
    const mx = (ax + bx) / 2, mz = (az + bz) / 2;
    dom.search = { ax, az, bx, bz, mx, mz, low, sinks: Boolean(air.clearsLand), i: 0, seen: new Map(), found: null, carry: null, best: null, bestN: 1e9, near: [], done: false, applied: false, tried: 0 };
    return { x: mx, z: mz, top: low, blocked: null, tried: 0 };
  }
  function hallSeekStep(S) {
    if (S.i >= HALL_OFFSETS.length) { S.done = true; return; }
    const [ox, oz] = HALL_OFFSETS[S.i++], d = Math.hypot(ox, oz), x = S.mx + ox, z = S.mz + oz;
    // (the nearest clear spot needing no carry wins as soon as found; past the last such spot, the nearest needing one)
    if (S.carry && d > HALL_REACH + 1) { S.done = true; return; }
    const inside = Math.hypot(S.ax - x, S.az - z) <= hallB.KEEP - 2.5 && Math.hypot(S.bx - x, S.bz - z) <= hallB.KEEP - 2.5;
    if (hallOut(x, z, !inside)) return;
    // (where the land can be sunk, what is solid is weighed first, at the height its floor will have, and the land only
    // where nothing is: most spots are put by at their first crowded cell)
    let trees = 0; for (const q of world.colliders ?? []) if (!q.tree?.down && Math.hypot(q.x - x, q.z - z) < HALL_CLEAR + q.r) trees++;
    const c = S.sinks ? { x, z, trees, fy: (inside ? S.low : hallG(x, z)) + HALL_LIFT, top: null } : hallSpotAt(x, z, S.low, false); S.tried++;
    const ok = (k) => { if (k.top === null) k.top = hallSpotAt(x, z, S.low, true).top; return k; };
    // (clear or not is all that is asked of each; how crowded, only of a few, and only if nothing is clear at all)
    if (inside) { if (hallCrowd(c, 1, S.seen) === 0) { S.found = ok(c); S.done = true; return; } if (S.near.length < 12) S.near.push(ok(c)); }
    else if (!S.carry && hallCrowd(c, 1, S.seen) === 0) S.carry = ok(c);
  }
  // (nothing clear anywhere: the least crowded of the nearest spots that need no carry, as round 4)
  // (nothing clear within 60 m: the nearest of the place's own open grounds that is clear still (HALL_ANCHORS of
  // carmilla-hall.js: wide enough for its keep, proven so), whatever the distance; taken there the same way, at the cut)
  function hallAnchor(S) {
    // (never out of their own standing Shrine: the Court will not take them either)
    if (S.found || S.carry || !(S.done || S.cuts >= 2) || shrineFor > 0) return;
    const list = (HALL_ANCHORS[PLACE] ?? []).slice().sort((p, r) => Math.hypot(p[0] - S.mx, p[1] - S.mz) - Math.hypot(r[0] - S.mx, r[1] - S.mz));
    for (const [x, z] of list) {
      if (hallOut(x, z, true)) continue;
      let trees = 0; for (const t of world.colliders ?? []) if (!t.tree?.down && Math.hypot(t.x - x, t.z - z) < HALL_CLEAR + t.r) trees++;
      const c = { x, z, trees, fy: hallG(x, z) + HALL_LIFT, top: null };
      if (hallCrowd(c, 1, S.seen) === 0) { c.top = hallSpotAt(x, z, S.low, true).top; S.carry = c; S.anchor = true; return; }
    }
  }
  function hallLeast(S) { if (S.found || S.carry) return; for (const c of S.near) { const n = hallCrowd(c, S.bestN, S.seen); if (n < S.bestN) { S.bestN = n; S.best = c; } } }
  // (taken at a hard cut of the film: its first, or, if the looking is not over by then and nothing clear is found yet,
  // the next (her mask, or her joining the dance), where the hall is moved whole with them and its land made level at once)
  function hallSeekFrame(stage) {
    const S = dom.search; if (!S || S.applied) return;
    const cut = Boolean(stage) && S.stage !== undefined && stage !== S.stage && stage !== 'call'; S.stage = stage;
    const t0 = performance.now(), most = HALL_BUDGET;
    while (!S.done && performance.now() - t0 < most) hallSeekStep(S);
    // (taken one frame after the film's cut is seen here, that the eye makes one step of it: the eye shows the film's
    // cut a frame late, and whoever plays carried a frame late, so both land on the same drawn frame)
    if (cut) { S.cuts = (S.cuts ?? 0) + 1; if (!S.done && !S.found && !S.carry && S.cuts < 2) { flat.k = 1; return; } S.pending = true; return; }
    if (!S.pending) return;
    S.pending = false; S.applied = true; dom.search = null; hallAnchor(S);
    // (their own Shrine standing: the hall is laid about them, never taken elsewhere)
    if (shrineFor > 0) { S.carry = null; S.anchor = false; }
    hallLeast(S);
    const pick = S.found ?? S.carry ?? S.best, carried = Boolean(!S.found && S.carry);
    dom.hallSpot = { x: pick ? pick.x : S.mx, z: pick ? pick.z : S.mz, carried: carried ? +Math.hypot(pick.x - S.mx, pick.z - S.mz).toFixed(2) : 0, blocked: S.found || S.carry ? 0 : S.bestN === 1e9 ? -1 : S.bestN, tried: S.tried, done: S.done, anchor: Boolean(S.anchor) };
    if (!pick || (Math.abs(pick.x - dom.C.x) < 0.01 && Math.abs(pick.z - dom.C.z) < 0.01)) { flat.k = 1; return; }
    // (the levelling of the first place let go first, so that the land they are taken to is the land as it is)
    const fy0 = theirWalker.feet.y; let low = S.low; levelEnd();
    if (carried) {
      // (each taken as far and the same way, facing as they faced; whoever plays first, then she)
      // (one far from the other is brought in, never past its keep: the keep would throw them about)
      const dx = pick.x - S.mx, dz = pick.z - S.mz, most = hallB.KEEP - 2.5;
      const putX = (x, z) => { const ox = x + dx - pick.x, oz = z + dz - pick.z, r = Math.hypot(ox, oz), s = r > most ? most / r : 1; hallP.set(pick.x + ox * s, 0, pick.z + oz * s); return hallP; };
      putX(theirWalker.feet.x, theirWalker.feet.z); theirWalker.place(hallP.x, hallP.z, theirWalker.yaw ?? 0);
      putX(me.pos.x, me.pos.z); me.pos.x = hallP.x; me.pos.z = hallP.z; me.pos.y = world.ground(me.pos.x, me.pos.z); vel.set(0, 0, 0); settleFeet(); body?.settle(); cutN++;
      low = Math.min(world.ground(theirWalker.feet.x, theirWalker.feet.z), me.pos.y);
    }
    const real = hallLay(pick, low);
    // (on a cut the land is made level at once: nobody sees it come)
    flat.k = 1;
    if (carried) {
      theirWalker.feet.y = world.ground(theirWalker.feet.x, theirWalker.feet.z); me.pos.y = world.ground(me.pos.x, me.pos.z);
      // (and the film's eye with them, that it does not come after them over the next frames)
      const dx = pick.x - S.mx, dz = pick.z - S.mz, dy = theirWalker.feet.y - fy0; view.eye.x += dx; view.eye.y += dy; view.eye.z += dz; view.target.x += dx; view.target.y += dy; view.target.z += dz;
    }
    hallB.relay(dom.C, { y: flat.y, real }); if (S.cuts < 2) hallB.from(me.pos.x, me.pos.z);
    // (the lawn laid bare where it was given back, and bared where it now is: on the next frame, out of sight)
    if (dom.bared) dom.rebare = true;
  }
  function levelStart(C, reach = ARENA + 8.5, carry = null) {
    levelEnd();
    const real = world.ground, realW = world.walk, here = real.call(world, C.x, C.z); let top = here;
    for (let r = 3; r <= reach - 0.5; r += 3) for (let q = 0; q < 28; q++) { const an = (q / 28) * TAU + r; top = Math.max(top, real.call(world, C.x + Math.cos(an) * r, C.z + Math.sin(an) * r)); }
    flat.y = top + 0.05; flat.C.copy(C); flat.k = 0; flat.want = 1; flat.on = true; flat.g0 = real; flat.w0 = realW;
    // (reach: how far out it is made level, m: the Court's own unless the hall asks for its own)
    const R0 = reach, R1 = R0 + 7;
    // (a level carried from her hall: where it lay, the land stands at its height, and goes over to this one's as it comes)
    flat.carry = carry ? { x: carry.x, z: carry.z, r: carry.r, y: carry.y, k: 1 } : null;
    const mixed = (x, z, g) => { const c = flat.carry; if (c) { const cf = Math.hypot(x - c.x, z - c.z), ck = c.k <= 0 || cf >= c.r + 7 ? 0 : ease(c.k) * (cf <= c.r ? 1 : 1 - smooth(cf, c.r, c.r + 7)); g += (c.y - g) * ck; } if (flat.k <= 0) return g; const far = Math.hypot(x - flat.C.x, z - flat.C.z); if (far >= R1) return g; return g + (flat.y - g) * ease(flat.k) * (far <= R0 ? 1 : 1 - smooth(far, R0, R1)); };
    flat.mine = world.ground = (x, z) => mixed(x, z, real.call(world, x, z));
    if (realW) flat.mineW = world.walk = (x, z, y) => mixed(x, z, realW.call(world, x, z, y));
  }
  // (the Court's coming, COURT_ROUND: its floor, its seats, those who watch, each on its own share of the clock after the
  // burst; each said as it comes (nightfall, seats i of 3, sit, spot); and the land kept from standing through its floor)
  // (what of it has been said, a bit each: put back to none as each Court is laid, in `domStart`)
  const courtSaid = { n: 0 };
  function courtW(a) { return clamp((dom.t - a[0]) / (a[1] - a[0]), 0, 1); }
  // (true once for each bit: what is said is made only then, nothing a frame)
  function courtFirst(bit) { if (courtSaid.n & bit) return false; courtSaid.n |= bit; return true; }
  function courtCome(dt) {
    const t = dom.t, C = COURT_COME, breaking = dom.endAt !== null;
    if (!breaking) { ball.pu.uK.value = ease(courtW(C.floor)) * 1.02; ball.stands.material.uniforms.uK.value = courtW(C.seats); ball.su2.uK.value = courtW(C.sit); }
    if (!breaking) {
      if (courtFirst(1)) say('nightfall', { p: dom.C.clone(), open: 1 });
      for (let i = 0; i < 3; i++) if (t >= C.seats[0] + i * 0.35 && courtFirst(2 << i)) say('seats', { i, n: 3, p: dom.C.clone() });
      if (t >= C.sit[0] + 0.7 && courtFirst(16)) say('sit', { p: dom.C.clone() });
      if (t >= C.spot[0] && courtFirst(32)) say('spot', { p: tPos().clone() });
    }
    // (the land sunk under its floor and seats, slot 2 of the world's rounds, while it stands and as it goes)
    if (dom.sinkR) { dom.sinkK = clamp(dom.sinkK + (breaking ? -dt / Math.max(0.3, BALL.fall) : dt / 0.4), 0, 1); air.clearRound(dom.C.x, dom.C.z, dom.sinkR, flat.y + 60, dom.sinkK, 2, 5, flat.y); }
  }
  // (its floor laid at their feet, at most HALL_LIFT over the lower of the two, where the world can take the land standing
  // over it out of the round (its own, slot 2: only as far as its seats, so that the hills beyond are as they were))
  function courtSink() {
    dom.sinkR = 0; if (!air.clearsLand) return;
    // (where COURT takes the two of them to its own spot, the land at its middle is theirs)
    const real = (x, z) => flat.g0.call(world, x, z), low = typeof courtCut !== 'undefined' && courtCut ? real(dom.C.x, dom.C.z) : Math.min(real(me.pos.x, me.pos.z), real(tPos().x, tPos().z));
    flat.y = Math.min(flat.y, low + HALL_LIFT); dom.sinkR = TIERS[2][0] + 1.6; dom.sinkK = 0;
  }
  // ---- art (map-builder): the world taken out of her round, in the illusion only (air.js `clearRound`). The hall holds slot 0 and the
  // Court slot 1, each its own round, so that the one the Court's coming ends and the one it raises are held at once. Each goes up
  // while it stands, goes down as the break takes the night away, and over CLEAR_CUT whatever else ends it: never at once ----
  const wclr = [{ k: 0, x: 0, z: 0, top: 0, r: 0, edge: 0, rate: 1, rs: 0, es: 8, on: false }, { k: 0, x: 0, z: 0, top: 0, r: 0, edge: 0, rate: 1, rs: 0, es: 8, on: false }];
  function worldClear(open) {
    if (!WORLD_CLEAR) return;
    const s = wclr[open ? 1 : 0], c = open ? CLEAR_COURT : CLEAR_HALL;
    s.x = dom.C.x; s.z = dom.C.z; s.top = dom.C.y + 140; s.r = c.r; s.edge = c.edge; s.rs = open && COURT_CLEAR ? Math.min(c.rs ?? 0, courtAt.solid) : (c.rs ?? 0); s.es = c.es ?? 8; s.rate = 1 / c.in; s.on = true;
  }
  function worldClearFrame(dt) {
    if (!WORLD_CLEAR) return;
    for (let i = 0; i < 2; i++) {
      const s = wclr[i]; if (!s.on) continue;
      const mine = dom.on && dom.open === (i === 1), breaking = mine && dom.endAt !== null, bk = breaking ? clamp((dom.t - dom.endAt) / BALL.fall, 0, 1) : 0;
      const want = !mine ? 0 : breaking ? 1 - smooth(bk, 0.1, 1) : 1, rate = want > s.k ? s.rate : 1 / CLEAR_CUT;
      s.k = clamp(s.k + clamp(want - s.k, -dt * rate, dt * rate), 0, 1);
      if (mine) { s.x = dom.C.x; s.z = dom.C.z; s.top = dom.C.y + 140; }
      if (s.rs > 0) air.clearSolid?.(i, s.rs, s.es);
      air.clearRound?.(s.x, s.z, s.r, s.top, s.k, i, s.edge);
      if (s.k <= 0 && want === 0) s.on = false;
    }
  }
  function levelFrame(dt) { if (!flat.on) return; flat.k = clamp(flat.k + (flat.want > flat.k ? dt / 1.3 : -dt / 1.1), 0, 1); if (flat.want === 0 && flat.k <= 0) levelEnd(); }
  function nightfall(k) { const own = hallB && dom.on && !dom.open; for (const key of Object.keys(NIGHTFALL)) if (daylight[key]) air.uniforms[key].value.copy(daylight[key]).lerp(nightC.setRGB(...((own && HALL_NIGHT[key]) || NIGHTFALL[key])), k); }
  function domEnd() { const carry = Boolean(hallB && dom.on && !dom.open && dom.endHow === 'half' && flat.on); dom.search = null; dom.carry = null; dom.carryT = 0; dom.nightCarry = false; if (carry) { dom.carry = { x: dom.C.x, z: dom.C.z, r: HALL_BARE + 1, y: flat.y, dark: dom.dark, day: {} }; for (const key of Object.keys(daylight)) dom.carry.day[key] = daylight[key].clone(); } flat.want = 0; dom.leave = null; if (dom.on && !carry) nightfall(0); if (dom.bared && world.mark) { world.mark(dom.bared.x, dom.bared.z, dom.bareR ?? ARENA + 8.4, 0, -40); dom.bared = null; dom.bareR = null; } hallB?.end(); ball.parquet.visible = ball.stands.visible = ball.court.visible = false; dom.on = dom.live = false; dom.k = 0; dom.dark = 0; dom.her = -1; ball.floor.visible = ball.mesh.visible = ball.sky.visible = ball.hall.visible = ball.lamps.visible = ball.light.visible = false; dom.open = false; for (const d of D) { d.alive = false; d.fade = 0; d.st = 0; d.mark = null; } }
  /** It ends: every dancer left goes up, outward from `from`; the night goes. */
  function domBreak(from = dom.C, quiet = false) {
    if (!dom.on || dom.endAt !== null) return;
    dom.endAt = dom.t; dom.live = false;
    // (her hall built: which of its ends this is (found, her time out, brought to half inside it, whoever plays felled),
    // its going as long as that end is. The land stays level and bared under its floor until the floor goes, last
    // (domFrame gives them back then); brought to half, the night, the level land and the bared lawn are carried into
    // the Court: nothing of the day comes back between them)
    if (hallB && !dom.open) {
      dom.endHow = dom.endHow ?? (dom.found ? 'found' : !phase2 && life <= LIFE * 0.5 ? 'half' : phase === 'fight' ? 'time' : 'felled');
      BALL.fall = hallB.ENDS[dom.endHow].long; hallB.breakStart(from, dom.endHow);
    } else flat.want = 0;
    // (quietly: they have gone out of their own will, and what is left of them only fades)
    if (quiet) { for (const d of D) { d.alive = false; d.mark = null; } return; }
    for (const d of D) if (d.alive) { const far = Math.hypot(d.at.x - from.x, d.at.z - from.z); d.alive = false; d.st = 0; d.mark = null; later(far / 38, () => { const p = d.at.clone().setY(d.at.y + 1); mist(p, 5, 0.4); bats(p, 4, 4, 0.3); }); }
    shake = Math.max(shake, 0.7); white = Math.max(white, 0.2); say('break', { p: from.clone() });
  }
  const m4 = new THREE.Matrix4(), qY = new THREE.Quaternion(), scV = V(), atV = V();
  function domFrame(dt, realDt = dt) {
    if (!dom.on) { hallB?.frame(dt, null); if (dom.carry && (dom.carryT += dt) > 0.5) { dom.carry = null; nightfall(0); } if (dom.sinkR) { dom.sinkK = Math.max(0, dom.sinkK - dt / 0.45); air.clearRound(dom.C.x, dom.C.z, dom.sinkR, flat.y + 60, dom.sinkK, 2, 5, flat.y); if (!dom.sinkK) dom.sinkR = 0; } return; }
    dom.t += dt;
    // (not while her film of the wink plays, at her fall or at theirs: it lets the night go quietly itself)
    if (((phase === 'fall' && !exitP.on) || (phase === 'depart' && !exitP.on) || phase === 'idle') && dom.endAt === null) domBreak(me.pos);
    const breaking = dom.endAt !== null, bk = breaking ? clamp((dom.t - dom.endAt) / BALL.fall, 0, 1) : 0, tRise = BALL.hush + BALL.rise, open = dom.open;
    if (open) {
      ball.pu.uK.value = ease(dom.k) * 1.02; ball.pu.uGo.value = bk; ball.su2.uK.value = clamp((dom.t - BALL.hush) / (BALL.rise * 1.5), 0, 1); ball.su2.uGo.value = bk;
      if (COURT_ROUND) courtCome(dt);
      // (her court: a blow landed, either way, and they are on their feet; and roses are thrown onto the floor, more of them then)
      if (you.hits !== dom.hits) { dom.hits = you.hits; dom.cheer = 1; dom.cheerA = Math.atan2(tPos().z - dom.C.z, tPos().x - dom.C.x); }
      // (the cheer runs round the seats both ways from the side the blow fell, a seat's width at its front)
      if (HALL_ROUND && DANCER_ROUND >= 2) ball.court.material.uniforms?.uWave?.value.set(dom.cheerA ?? 0, dom.cheer > 0 ? (1 - dom.cheer) * Math.PI * 1.4 : 0, dom.cheer > 0 ? 0.6 : 0);
      dom.cheer = Math.max(0, dom.cheer - dt * 0.7); ball.su2.uCheer.value += (ease(dom.cheer) - ball.su2.uCheer.value) * Math.min(1, dt * 6);
      dom.clap -= dt; if (dom.cheer > 0.9 && dom.clap <= 0) { dom.clap = 1.6; say('applause', { big: 1 }); }
      dom.rose -= dt;
      if (dom.live && dom.rose <= 0) {
        dom.rose = (0.5 - 0.38 * dom.cheer) * (0.6 + 0.8 * Math.random());
        const st = ball.seatAt[Math.floor(Math.random() * SEATS)], far2 = Math.hypot(st[0], st[2]), ux = -st[0] / far2, uz = -st[2] / far2, sp2 = 7 + 6 * Math.random();
        fx.spawn({ kind: 4, x: dom.C.x + st[0], y: dom.C.y + st[1] + 1.3, z: dom.C.z + st[2], vx: ux * sp2 + rnd(1.2), vy: 5 + 3 * Math.random(), vz: uz * sp2 + rnd(1.2), life: 2.4, size: [0.2, 0.14], colour: Math.random() < 0.75 ? [0.55, 0.012, 0.05] : [0.5, 0.46, 0.42], alpha: 1, grav: -9, drag: 0.25, spin: rnd(9) });
      }
      // (nobody goes among them: whoever she is against is kept on the floor, and she is)
      if (dom.k > 0.5 && !breaking) {
        const keep = (q, r) => { const x = q.x - dom.C.x, z = q.z - dom.C.z, far2 = Math.hypot(x, z); if (far2 <= r) return false; q.x = dom.C.x + (x / far2) * r; q.z = dom.C.z + (z / far2) * r; return true; };
        if (foe === you && keep(theirWalker.feet, ARENA - 0.4)) { const x = theirWalker.feet.x - dom.C.x, z = theirWalker.feet.z - dom.C.z, far2 = Math.hypot(x, z) || 1, out = (theirWalker.vel.x * x + theirWalker.vel.z * z) / far2; if (out > 0) { theirWalker.vel.x -= (x / far2) * out; theirWalker.vel.z -= (z / far2) * out; } }
        keep(me.pos, ARENA - 1);
      }
    }
    dom.k = clamp((dom.t - BALL.hush) / BALL.rise, 0, 1);
    dom.live = dom.t > tRise && !breaking && phase === 'fight';
    ball.fl.uK.value = ease(dom.k) * 1.02; ball.fl.uGo.value = bk;
    ball.su.uK.value = ease(dom.k); ball.su.uLit.value = clamp((dom.t - BALL.hush - BALL.rise * 0.4) / 1.4, 0, 1) * (1 - bk); ball.su.uBreak.value = bk;
    ball.sky.position.copy(camera.position);
    ball.hu.uK.value = ease(dom.k); ball.hu.uLit.value = ball.su.uLit.value; ball.hu.uBreak.value = bk;
    ball.lamps.visible = !open && !hallB && dom.k > 0.55 && bk < 0.35; ball.lamps.scale.setScalar(Math.max(0.01, ease(clamp((dom.k - 0.55) / 0.4, 0, 1))));
    // (there is no way out of it: whoever she is against is kept within its wall, and she is)
    if (!open && dom.k > 0.7 && !breaking) {
      const keep = (q, r) => { const x = q.x - dom.C.x, z = q.z - dom.C.z, far = Math.hypot(x, z); if (far <= r) return false; q.x = dom.C.x + (x / far) * r; q.z = dom.C.z + (z / far) * r; return true; };
      if (foe === you && keep(theirWalker.feet, hallB ? hallB.KEEP : BALL.wall - 0.9)) { const x = theirWalker.feet.x - dom.C.x, z = theirWalker.feet.z - dom.C.z, far = Math.hypot(x, z) || 1, out = (theirWalker.vel.x * x + theirWalker.vel.z * z) / far; if (out > 0) { theirWalker.vel.x -= (x / far) * out; theirWalker.vel.z -= (z / far) * out; } }
      keep(me.pos, hallB ? hallB.KEEP - 0.3 : BALL.wall - 1.2);
    }
    const half = hallB && !open && dom.endHow === 'half';
    nightfall((open && !breaking && dom.nightCarry ? 1 : open && !breaking && COURT_ROUND ? ease(dom.t / COURT_COME.night) : ease(dom.k)) * (half ? 1 : 1 - smooth(bk, 0.1, 0.9)));
    // (dim in the hush before it; then only a little: it is a hall lit by candles, and whoever is in it is to be seen)
    // (the Court's night is dark, and stays so: what is to be seen in it is what the one light is on)
    const lit = open ? 0.5 : 0.16; let want = dom.t < BALL.hush ? 0.5 : breaking ? lit * (1 - smooth(bk, 0.2, 0.9)) : lerp(0.5, lit, smooth(dom.t, BALL.hush, tRise));
    // (her hall built: the day all but out in the hush, let down over the build so that each thing is seen as it comes,
    // a hall lit by candles once all are lit; brought to half, that dark carried; and the land under it laid bare once the
    // dark has taken it, never in the day's sight)
    if (hallB && !open) want = !breaking ? hallB.darkWant(dom.t) : half ? Math.max(dom.dark, hallB.DARK.lit) : hallB.DARK.lit * (1 - smooth(bk, 0.25, 0.95));
    if (hallB && !open && !breaking && !dom.bared && dom.t >= hallB.BARE && world.mark) { world.mark(dom.C.x, dom.C.z, HALL_BARE, 0, 40); dom.bared = dom.C.clone(); dom.bareR = HALL_BARE; }
    // (its floor going, last: the land is let back down under it as it goes, and the lawn given back where it was)
    if (hallB && !open && breaking && !half && hallB.k.floor > 0) { flat.want = 0; if (dom.bared && hallB.k.floor > 0.3 && world.mark) { world.mark(dom.bared.x, dom.bared.z, dom.bareR ?? HALL_BARE, 0, -40); dom.bared = null; dom.bareR = null; } }
    dom.dark += (want - dom.dark) * Math.min(1, dt * 6);
    if (breaking && dom.t > dom.endAt + BALL.fall) { domEnd(); return; }
    // (its measure: three beats to the bar, said to whatever plays it)
    // (the music keeps its own time: the world slowed, as a Cleave slows it, it plays on)
    if (dom.live || (exitP.on && (phase === 'fall' || phase === 'depart') && dom.endAt === null)) { dom.mus += realDt; const bar = Math.floor(dom.mus / (BALL.beat * 3)); if (bar !== dom.bar) { dom.bar = bar; say('waltz', { bar }); } }
    // (whoever she is against leaves the floor: it is laid again where they are)
    if (!open && !hallB && dom.live && foe === you) {
      const out = Math.hypot(tPos().x - dom.C.x, tPos().z - dom.C.z) > BALL.R + 1.5;
      dom.away = out ? dom.away + dt : 0;
      if (dom.away > 1.1 && dom.moving <= 0) dom.moving = 0.7;
      if (dom.moving > 0) { const was = dom.moving; dom.moving -= dt; if (was > 0.35 && dom.moving <= 0.35) { dom.C.copy(tPos()); dom.C.y = ground(dom.C.x, dom.C.z); ball.lay(dom.C); dom.away = 0; for (const d of D) if (d.st) { d.st = 0; d.mark = null; } } }
    }
    // (what the spells that find their own way are sent to: one of the others, now this one, now that)
    dom.decoyIn -= dt;
    if (dom.decoyIn <= 0 || !D[dom.decoy]?.alive || dom.decoy === dom.her) { dom.decoyIn = 2.5; const ok = D.filter((d) => d.alive && d.i !== dom.her); if (ok.length) dom.decoy = ok[Math.floor(Math.random() * ok.length)].i; }
    // (the others draw on them as they pass: the nearest that is not she, now and again)
    // (under the Court's night: only while she is among them; and not so often)
    if (dom.live && foe === you && !you.felled && !filmOn && !you.held && (!open || (act?.kind === 'masquerade' && act.stage === 'hidden'))) {
      dom.stabIn -= dt;
      if (dom.stabIn <= 0) {
        dom.stabIn = (open ? 2.6 : phase2 ? 1.5 : 2.3) + 0.8 * Math.random();
        let best = -1, bd = 9;
        for (const d of D) { if (!d.alive || d.st || d.i === dom.her) continue; const far = Math.hypot(d.at.x - tPos().x, d.at.z - tPos().z); if (far < bd && far > 1.8) { bd = far; best = d.i; } }
        if (best >= 0) stab(best, { tell: 0.85, hurt: phase2 ? 8 : 6 });
      }
    }
    // ---- each of them, where it is ----
    // (she is among them, drawn as one of them, only when she has gone into the dance: not before, and not as she strikes)
    sightT = Math.max(0, sightT - dt);
    const hush = dom.moving > 0 ? 0 : 1, T = tPos(), among = act?.kind === 'masquerade' && (['hidden', 'step', 'crowd'].includes(act.stage) || (act.stage === 'join' && act.s > 1.0));
    for (const d of D) {
      const mine2 = d.i === dom.her;
      // (under the Court's night: one that was undone is there again in a while, somewhere off; and each is drawn only so far from them)
      if (open && !d.alive && !breaking && !dom.leave && d.i !== dom.her) { d.back = (d.back ?? 6) - dt; if (d.back <= 0 && Math.hypot(d.at.x - T.x, d.at.z - T.z) > 11) { d.alive = true; d.fade = 0; } }
      let wantFade = d.alive && (!mine2 || among) ? hush * (open ? ease(clamp((dom.t - 0.5 - (d.c % 7) * 0.12) / 0.9, 0, 1)) : ease(clamp((dom.t - BALL.hush - 0.5 - couples[d.c].r * 0.07) / 0.9, 0, 1))) : 0;
      // (while the eye is taken for her dance, none of them stands between it and the two of them: whoever would is not drawn)
      if (sightT > 0 && wantFade > 0 && d.st !== 4) { const sx = view.target.x - view.eye.x, sz = view.target.z - view.eye.z, sl = sx * sx + sz * sz, u = sl > 1e-4 ? ((d.at.x - view.eye.x) * sx + (d.at.z - view.eye.z) * sz) / sl : 0; if (u > -0.1 && u < 0.86) { const off2 = Math.hypot(d.at.x - view.eye.x - sx * u, d.at.z - view.eye.z - sz * u); wantFade *= clamp((off2 - 1.3) / 0.9, 0, 1); } }
      // (her film of the wink at her victory: none of them by its eye, which is close among them from its first second)
      if (exitP.win && Math.hypot(d.at.x - view.eye.x, d.at.z - view.eye.z) < 1.8) wantFade = 0;
      d.fade += (wantFade - d.fade) * Math.min(1, dt * (wantFade > d.fade ? 3 : 7));
      const yawS = slot(d.i, slotP); let yawD = yawS, bob = 0.05 * Math.abs(Math.sin(Math.PI * dom.t / BALL.beat + d.c)), sway = couples[d.c].sg * 0.75;
      // (the ball over: each of them stops its dancing, and goes out with the rest)
      if (dom.leave && d.alive && d.st !== 5) { d.st = 5; d.tt = 0; d.lat = rnd(4.6); d.al0 = -7 + 19 * Math.random(); if (Math.abs(d.lat) < 1.0 && Math.abs(d.al0) < 1.6) d.lat = d.lat < 0 ? -1.3 : 1.3; /* (and none where the eye will be, behind her and to her left) */ if (d.al0 > -4 && d.al0 < 0.8 && d.lat > -0.4 && d.lat < 2.6) d.lat += 3.0; d.wait = 0.1 + Math.random() * 0.5; }
      if (d.st === 0) { d.at.copy(slotP); d.blade += (0 - d.blade) * Math.min(1, dt * 8); }
      else {
        d.tt += dt; sway = 0;
        if (d.st === 1) {
          // (it has stopped, and turned to them; its blade is out; the mark under them follows, and then stops)
          d.at.copy(d.from); d.blade += (1 - d.blade) * Math.min(1, dt * 9); bob = 0;
          if (d.tt < d.tell - 0.26) { d.to.copy(T); if (d.mark) moveMark(d.mark, T); }
          yawD = Math.atan2(d.to.x - d.at.x, d.to.z - d.at.z);
          if (d.tt >= d.tell) { if (d.hers) { d.st = 0; } else { d.st = 2; d.tt = 0; say('swing', { p: d.at.clone(), big: 0.3 }); } }
        } else if (d.st === 2) {
          const u = clamp(d.tt / 0.14, 0, 1); bob = 0;
          // (not all the way: it stops a blade short of where they stood)
          tmp.copy(d.to).sub(d.from); const far = Math.max(0.01, tmp.length()); tmp.multiplyScalar(Math.max(0, far - 1.0) / far).add(d.from);
          d.at.lerpVectors(d.from, tmp, u); d.at.y = ground(d.at.x, d.at.z); yawD = Math.atan2(d.to.x - d.from.x, d.to.z - d.from.z);
          if (u >= 1) {
            const c = V(d.to.x, d.to.y + 1, d.to.z), hit = deal({ kind: 'blow', phenomenon: 'masquerade', at: c, r: 1.5, amount: d.hurt, dir: V(d.to.x - d.from.x, 0, d.to.z - d.from.z).normalize(), push: 6, lift: 1, from: me, falloff: false });
            if (hit.length) { drops(c, 10, 6); say('hit', { p: c.clone() }); struckEye(hit, 0.3, null, 0); }
            d.st = 3; d.tt = 0; d.from.copy(d.at); d.mark = null;
          }
        } else if (d.st === 5) {
          // (out with the rest, toward where they all go, each at its own pace, a crowd of them; at the floor's edge it is gone)
          const L = dom.leave; d.blade += (0 - d.blade) * Math.min(1, dt * 6);
          if (!L) d.st = 3;
          else {
            // (its place in the crowd, which goes on at a walk the way they all go; it comes to it quickly, and then keeps it)
            const al = d.al0 + L.adv, gx = L.at.x + L.way.x * al + L.side.x * d.lat - d.at.x, gz = L.at.z + L.way.z * al + L.side.z * d.lat - d.at.z, gl = Math.hypot(gx, gz);
            if (d.tt > d.wait && gl > 0.02) { const sp = Math.min(gl / Math.max(dt, 1e-3), clamp(gl * 1.6, 1.5, 6.5)) * Math.min(1, (d.tt - d.wait) * 2.5); d.at.x += (gx / gl) * sp * dt; d.at.z += (gz / gl) * sp * dt; d.at.y = ground(d.at.x, d.at.z); bob = 0.035 * Math.abs(Math.sin(dom.t * 7.5 + d.i)); } else bob = 0;
            yawD = gl > 0.6 ? Math.atan2(gx, gz) : Math.atan2(L.way.x, L.way.z);
            if (Math.hypot(d.at.x - dom.C.x, d.at.z - dom.C.z) > ARENA + 0.2) d.alive = false;
          }
        } else if (d.st === 4) {
          // (held where it stands: she has hold of it, or of its partner. Let go of, it goes back to its dancing)
          d.at.copy(d.from); bob = 0; yawD = d.yaw; d.tt = 0; if (act?.kind !== 'waltz') d.st = 3;
        } else { const u = ease(d.tt / 0.6); d.at.lerpVectors(d.from, slotP, u); d.blade += (0 - d.blade) * Math.min(1, dt * 6); yawD = Math.atan2(d.to.x - d.at.x, d.to.z - d.at.z) * (1 - u) + yawS * u; if (d.tt >= 0.6) d.st = 0; }
      }
      // (she, among them: her eyes show red a moment, now and again; and when her blade is out, they burn)
      const tellHer = mine2 ? Math.max(d.st === 1 ? 1 : 0, 0.55 * smooth(Math.sin(dom.t * 1.7 + 1), 0.86, 1)) : 0;
      d.glint += (tellHer - d.glint) * Math.min(1, dt * 10); d.yaw += wrap(yawD - d.yaw) * Math.min(1, dt * 14);
      const sz = d.fade > 0.01 ? d.size * (mine2 ? 1.04 : 1) : 0;
      m4.compose(atV.set(d.at.x, d.at.y + bob, d.at.z), qY.setFromAxisAngle(UP, d.yaw), scV.set(sz, sz, sz)); ball.mesh.setMatrixAt(d.i, m4);
      ball.aFx.setXYZW(d.i, d.fade, d.blade, d.glint, sway);
    }
    ball.mesh.instanceMatrix.needsUpdate = true; ball.aFx.needsUpdate = true;
    if (COURT_ROUND && open) { ball.su.uRise.value = 1; ball.su.uK.value = dom.nightCarry ? 1 : ease(dom.t / COURT_COME.night); }
    // (her hall built: how far it is built, and who stands on its floor (whoever plays, she, her dancers: their shadows))
    // (driven every frame whatever the form: what is left of it goes on going under the Court's coming)
    if (flat.carry) { flat.carry.k -= dt / 1.3; if (flat.carry.k <= 0) flat.carry = null; }
    if (dom.rebare && world.mark) { dom.rebare = false; if (dom.bared) world.mark(dom.bared.x, dom.bared.z, dom.bareR ?? HALL_BARE, 0, -40); world.mark(dom.C.x, dom.C.z, HALL_BARE, 0, 40); dom.bared = dom.C.clone(); dom.bareR = HALL_BARE; }
    if (HALL_CARRY && hallB && !open && dom.search && !dom.search.applied && !breaking) hallSeekFrame(act?.kind === 'masquerade' ? act.stage : null);
    // (its land made level at once on the film's first cut, before any board of its floor is seen (it lies level from the first))
    if (hallB && !open && !breaking && !dom.search && flat.on && flat.want === 1 && flat.k < 1 && act?.kind === 'masquerade' && act.stage !== 'call') flat.k = 1;
    if (hallB) { if (open) hallB.frame(dt, null); else { hallS.t = dom.t; hallS.flatK = ease(flat.k); hallS.flatY = flat.y; hallS.you = theirWalker.feet; hallS.youYaw = theirWalker.yaw ?? 0; hallS.her = me.pos; hallS.herK = 1 - gone; hallS.herYaw = yaw; hallB.frame(dt, hallS); } }
    // (the light on whoever she is against; and rose petals out of the sky, all about them)
    ball.light.visible = open && foe === you && dom.k > 0.2; ball.lightA.value = ease(clamp((dom.k - 0.2) / 0.6, 0, 1)) * (1 - bk);
    // (COURT_ROUND: the light finds whoever plays last of all)
    if (COURT_ROUND && open) { const sp = COURT_COME.spot; ball.light.visible = foe === you && dom.t > sp[0]; ball.lightA.value = ease((dom.t - sp[0]) / (sp[1] - sp[0])) * (1 - bk); }
    if (ball.light.visible) { ball.light.position.lerp(atV.set(T.x, ground(T.x, T.z) + 0.06, T.z), dom.t < 3 ? 1 : Math.min(1, dt * 10)); }
    if (open && !breaking) {
      const e = camera.position;
      for (let q = Math.floor(dt * 30 * dom.k + Math.random()); q > 0; q--) fx.spawn({ kind: 4, x: e.x + rnd(17), y: e.y + 2 + Math.random() * 10, z: e.z + rnd(17), vx: rnd(0.5), vy: -0.7 - 0.7 * Math.random(), vz: rnd(0.5), life: 3 + 2.5 * Math.random(), size: [0.11, 0.075], colour: Math.random() < 0.6 ? [0.5, 0.015, 0.06] : [0.26, 0.006, 0.035], alpha: 0.95, grav: -0.5, drag: 1, spin: rnd(4) });
    }
    // (lights adrift over the floor, as of candles)
    if (!open && dom.live && Math.random() < dt * 9) { const a = Math.random() * TAU, r = BALL.R * Math.sqrt(Math.random()); fx.spawn({ kind: 3, x: dom.C.x + Math.cos(a) * r, y: dom.C.y + 2.5 + 3 * Math.random(), z: dom.C.z + Math.sin(a) * r, vx: rnd(0.2), vy: 0.15, vz: rnd(0.2), life: 2.5 + 2 * Math.random(), size: [0.1, 0.1], colour: [2.2, 1.3, 0.5], drag: 0.5 }); }
  }

  // ===================================================================================== what is done to her
  /** Gone to mist where she stands; and there again, somewhere. */
  function vanish() { if (!body) return; body.ghost(); const p = mid(V()); mist(p, 16, 0.5); bats(p, 6, 3, 0.4); goneWant = 1; me.solid = false; say('mist', { p }); }
  function appear(at = null) { if (at) { me.pos.copy(at); me.pos.y = ground(at.x, at.z); vel.set(0, 0, 0); grounded = true; settleFeet(); body?.settle(); } else if (PLANT) settleFeet(); goneWant = 0; me.solid = true; const p = mid(V()); mist(p, 12, 0.5); say('mist', { p, big: 0.6 }); }
  /** Found among her dancers: her mask breaks; they all go; she kneels, open. */
  function unmask() {
    const p = mid(V()); dom.found = true; marksClear();
    appear(); gone = Math.min(gone, 0.3);
    drops(p, 30, 10); bats(p, 20, 7, 0.6); struckEye(true, 0, p, 0.16, 1); white = Math.max(white, 0.3); shake = Math.max(shake, 0.9);
    for (let j = 0; j < 14; j++) { const a2 = Math.random() * TAU, sp = 3 + 6 * Math.random(); fx.spawn({ kind: 4, x: p.x, y: p.y + 0.5, z: p.z, vx: Math.cos(a2) * sp, vy: 2 + 4 * Math.random(), vz: Math.sin(a2) * sp, life: 1.2, size: [0.1, 0.07], colour: [1.5, 1.45, 1.4], alpha: 1, grav: -9, drag: 0.6, spin: rnd(12) }); }
    // (her hall breaks with her mask; the Court's night does not: it stands until she is brought down)
    if (!dom.open) domBreak(me.pos);
    say('unmask', { p });
    begin('unmasked');
  }
  function takes(h) {
    if (!me.alive || phase !== 'fight') return;
    let amount = h.amount ?? 0;
    if (h.kind === 'blow' || h.kind === 'shock') amount *= 7;
    if (amount > 3 && h.from) { const by = h.from.faction === 'player' ? you : entities.list.includes(h.from) ? h.from : null; if (by) { struckBy = by; struckAt = clockT; } }
    // (what bursts among the dancers takes the dancers it reaches)
    if (dom.live && h.at) popNear(h.at, 2.2);
    // (her hall: its lights hung near the blow sway, by how hard it was)
    if (h.at) hallB?.sway(h.at, Math.min(1, amount / 20));
    // (in her ball, nothing reaches her)
    if (orbWant > 0.5 && orbK > 0.5 && orbMelt < 0.5) { orbStruck(h); return; }
    const among = hidden();
    // (gone to mist, nothing of her is there to be struck; but among her dancers she is one of them, and there)
    if (gone > 0.5 && !among) return;
    if (guard > 0) amount *= 0.2;
    if (open) amount *= 1.5;
    life -= amount;
    // (brought to half: she is not brought lower; the Crimson Court)
    if (!phase2 && life <= LIFE * 0.5) {
      life = LIFE * 0.5;
      if (act?.kind !== 'court') { if (dom.on) { if (gone > 0.3) appear(); domBreak(me.pos); } begin('court'); }
      return;
    }
    if (amount > 4) hitK = Math.min(1, hitK + 0.2 + amount / 400);
    // (struck among them: found. Or struck enough as she stands shown, in her curtsey: found as well)
    if (act?.kind === 'masquerade' && dom.live) { dom.took += amount; if ((among && amount >= BALL.found) || dom.took > lifeMax * 0.05) { if (life > 0) { unmask(); return; } } }
    if ((h.push > 0 || h.lift > 0) && h.dir && !['court', 'masquerade', 'unmasked', 'lunge', 'bite', 'mist', 'waltz', 'takeoff', 'orb'].includes(act?.kind) && !AIR_KINDS.has(act?.kind)) {
      vel.addScaledVector(tmp.set(h.dir.x, 0, h.dir.z).normalize(), (h.push ?? 0) * 0.6);
      if (h.lift > 6) { vel.y = Math.max(vel.y, h.lift * 0.55); grounded = false; }
      if ((h.push ?? 0) > 14 && (!act || ['claws', 'needles'].includes(act.kind))) begin('flinch');
    }
    if (amount > 60) { say('hurt', { p: mid(), big: Math.min(1, amount / 600) }); if (dom.open) dom.cheer = Math.max(dom.cheer, 0.8); }
    // (AIR: struck hard enough in one time aloft, crouch and all, she is knocked out of it, her wings folding, and falls into a stumble)
    if (life > 0 && AIR_KINDS.has(act?.kind) && (airTook += amount) >= ALOFT.falls) { airOut(); coolOf.air = ALOFT.again; begin('stumble'); return; }
    if (life <= 0) fall();
    // (struck hard, and not in the middle of something that holds her: she is mist, and somewhere else)
    else if (amount > 200 && Math.random() < (phase2 ? 0.5 : 0.4) && (!act || ['claws', 'needles', 'flinch'].includes(act.kind)) && (coolOf.mist ?? 0) <= 0 && grounded && !flight.on) { coolOf.mist = COOL.mist; begin('mist', { stage: 'start' }); }
  }
  /** A Cleave's sheet through her: it does not take her apart; it hurts, and she bleeds along it. Her dancers, in two. */
  function sunder(sheet, kind = 'slash', amount = 480) {
    const cut = popSheet(sheet);
    if (!body || !me.alive || phase !== 'fight' || (gone > 0.5 && !hidden())) return cut > 0;
    const n = sheet.n, eye = sheet.eye;
    const m = mid(V()).sub(eye), along = m.length(), ang = Math.atan2(m.dot(sheet.e2), m.dot(sheet.e1));
    const lo = Math.min(0, sheet.theta) - 0.25, hi = Math.max(0, sheet.theta) + 0.25;
    if (along > sheet.reach + 4 || ang < lo || ang > hi || Math.abs(n.dot(m)) > 1.0 * S) return cut > 0;
    takes({ kind, amount, at: null, dir: m.clone().normalize(), push: 5 });
    if (!me.alive) return true;
    const c = mid(V()), across = V().crossVectors(n, m).normalize().multiplyScalar(0.7 * S);
    gash(c.clone().add(across), c.clone().sub(across), 1);
    return true;
  }
  function gash(a, b, deep = 0.5) {
    if (!me.alive || phase !== 'fight' || gone > 0.5 || (orbWant > 0.5 && orbK > 0.5)) return;
    for (let i = 0; i < 5; i++) drops(tmp.copy(a).lerp(b, Math.random()).clone(), 2, 3);
    hitK = Math.min(1, hitK + 0.2 * deep);
  }
  let shrineAt = null, shrineR = 0, shrineFor = 0, shrineNext = 0;
  function shrineFrame(dt) {
    shrineFor -= dt;
    if (shrineFor <= 0 || !shrineAt || phase !== 'fight' || !me.alive) return;
    if (Math.hypot(me.pos.x - shrineAt.x, me.pos.z - shrineAt.z) > shrineR) return;
    shrineNext -= dt;
    if (shrineNext > 0) return;
    shrineNext = 0.18 + 0.1 * Math.random();
    takes({ kind: 'shrine', amount: 28 });
    const c = mid(V()), d = V(rnd(1), rnd(1), rnd(1)).normalize().multiplyScalar(0.6 * S);
    gash(c.clone().add(d), c.clone().sub(d), 0.8);
  }

  // ===================================================================================== what she does
  function begin(kind, o = {}) {
    dropHeld(); if (['flinch', 'stumble', 'unmasked', 'court'].includes(kind) || (AIR_MOVES && kind === 'masquerade')) comboQ.length = 0;
    // (AIR: out of the air for anything that is not one of hers from it)
    if (AIR_KINDS.has(act?.kind) && !AIR_KINDS.has(kind)) airOut();
    // (cut short by this: what she was doing is handed to it, as an end is)
    // (begun from outside her frame (struck, brought to half): what is handed over is the pose she was last given, as
    // her act wrote it, before her living layer and her sinking were laid on it)
    if (act && act.kind !== kind) passOn(act.kind, false, lastW, kind);
    // (struck just after an end, with nothing running: the end's passage, its hands still behind, gives way to the short one)
    else if (!act && HIT_KINDS.has(kind) && PASSAGE_HIT && phase === 'fight' && (pass.t < pass.long || pass.long < 0)) { pass.t = pass.long = 9; passageBegin(pass, lastW, null, PASSAGE_HIT); }
    // (SEEN.passages: her own passage from what she last did (or from standing a while, '*') into this, over its tell)
    if (SEEN.passages && !(authoredOn(auth) && auth.into === kind)) { const last = act ? act.kind : t - endedAt < 0.5 ? lastAct : '*', keys = SEEN_PASS[`${last}>${kind}`]; if (keys && grounded && !flight.on && phase === 'fight') { authoredBegin(auth, keys, Math.min(keys.long, SEEN_TELL[kind] ?? keys.long)); auth.into = kind; } else authoredEnd(auth); }
    act = { kind, t: 0, s: 0, dur: o.dur ?? DUR[kind] ?? 1, done: {}, ...o }; lastAct = kind;
    // (begun with its tell already partly made by the recovery before it: how much)
    act.k0 = kind === lookKind ? lookK : 0; lookK = 0; lookKind = '';
  }
  /** What she was doing (this frame's wanted pose) kept, to be handed to what follows over HANDOFF s; not a paired thing. */
  function passOn(kind, beat = false, from = W, into = null) {
    const keys = beat ? PASSAGE_BEAT : HIT_KINDS.has(into) ? PASSAGE_HIT ?? PASSAGE : PASSAGE;
    if (keys) {
      if (PAIRED.has(kind) || phase !== 'fight') return;
      // (lastW was kept after the passage was laid: it is already the pose as seen, not to be mixed a second time)
      if (from === lastW) pass.t = pass.long = 9;
      passageBegin(pass, from, null, keys); passT = 9; return;
    }
    const long = HANDOFF[beat ? 1 : 0];
    if (!(long > 0) || PAIRED.has(kind) || phase !== 'fight') return;
    copyPose(passW, from); passT = 0; passLong = long;
  }
  /** Whether what she does is, this frame, a blow (a stage named in STRIKE; a thing with no stage is never one). */
  const striking = (x) => Boolean(x) && STRIKE[x.kind] !== undefined && STRIKE[x.kind] === x.stage;
  /** After what she does has written its pose: what she was doing, handed over, eased out; never into a blow nor a paired thing. */
  function passFrame(dt) {
    if (pass.t < pass.long || pass.long < 0) {
      // (the passage: into a blow or a paired thing it ends where it stands; the hips settled at its middle, only on the ground)
      if (act && (PAIRED.has(act.kind) || striking(act))) pass.t = pass.long = 9;
      else {
        // (only on the ground; between two things, where her walk already lets her hips down (LOW, by her pace), as much less as it does)
        const down = passageFrame(pass, W, dt);
        if (grounded && !flight.on) sunk += act ? down : down * (1 - smooth01(Math.hypot(vel.x, vel.z) / 3));
      }
    }
    if (passT >= passLong) return;
    passT += dt;
    if (act && (PAIRED.has(act.kind) || striking(act))) return;
    mixPose(W, passW, 1 - smooth01(passT / passLong), passMix);
  }
  /** In a recovery, when the next of a string is known: the pose leant toward that thing's tell by `k` (LOOKAHEAD). */
  function lookAhead(k) {
    if (!(LOOKAHEAD > 0) || !comboQ.length) return;
    let next = comboQ[0]; if (next === 'claws' && flatTo(foe) > 5.5) next = 'lunge';
    if (!tellOf(next)) return;
    lookK = clamp(k * LOOKAHEAD, 0, 1); lookKind = next;
    mixPose(W, lookW, lookK, lookMix);
    // (SEEN.passages: where she strings these two, her own passage begun here in the recovery, to run on under the next tell)
    if (SEEN.passages && act && !act.authored && grounded && !flight.on) { act.authored = true; const keys = SEEN_PASS[`${act.kind}>${next}`]; if (keys) { authoredBegin(auth, keys); auth.into = next; } }
  }
  /** The tell of her claws or her lunge at its full, written into lookW (false if the thing has none kept here). */
  function tellOf(kind) {
    copyPose(lookW, W);
    if (kind === 'claws') {
      const c = RAKE ? CLAW_RAKE_WIND : CLAW_WIND_END, sx = -1;
      lookW.armR.at[0] = sx * c[0]; lookW.armR.at[1] = c[1]; lookW.armR.at[2] = c[2]; lookW.armR.bend[0] = sx; lookW.armR.bend[1] = 0.1; lookW.armR.bend[2] = -0.7;
      lookW.chest[0] = -8; lookW.chest[1] = sx * 30; lookW.hipTurn[1] = sx * 14; lookW.head[1] = -sx * 14;
      return true;
    }
    if (kind === 'lunge') {
      const r = lookW.armR, l = lookW.armL;
      r.at[0] = -0.34; r.at[1] = 1.28; r.at[2] = -0.28; r.bend[0] = -1; r.bend[1] = 0.35; r.bend[2] = 0.1;
      l.at[0] = 0.12; l.at[1] = 1.42; l.at[2] = 0.5; l.bend[0] = 1; l.bend[1] = -0.4; l.bend[2] = 0.2;
      lookW.chest[0] = 6; lookW.chest[1] = -34; lookW.hipTurn[1] = -14; lookW.head[1] = 30;
      if (SEEN.coil && grounded && !flight.on) { put3(r.at, COIL_R[0], COIL_R[1], COIL_R[2]); put3(r.bend, COIL_RB[0], COIL_RB[1], COIL_RB[2]); put3(l.at, COIL_L[0], COIL_L[1], COIL_L[2]); put3(lookW.chest, COIL.chest[0], COIL.chest[1], COIL.chest[2]); lookW.hipTurn[1] = COIL.hipTurn; put3(lookW.head, COIL.head[0], COIL.head[1], 0); }
      return true;
    }
    // (D: the tells of what she throws, at their full, as BODY poses them: the needles' hand high behind her shoulder,
    // turned away; the rain's hand up before her right shoulder; the lashes' rearing; the spout's line; the takeoff's crouch)
    // (each of these acts begins its tell from the share it was leant by, `a.k0`, so the lean is not made and undone)
    if (kind === 'needles' && BODY.needles) {
      const sx = flight.on ? -1 : 1, h = sx > 0 ? lookW.armL : lookW.armR, o = sx > 0 ? lookW.armR : lookW.armL;
      put3(h.at, sx * 0.34, 1.92, -0.16); put3(h.bend, sx, 0.35, -0.5); put3(o.at, -sx * 0.34, 1.2, 0.42); put3(o.bend, -sx, -0.4, 0.1);
      put3(lookW.chest, -13, sx * 34, -sx * 4); put3(lookW.hipTurn, 0, sx * 16, 0); put3(lookW.head, -6, -sx * 28, 0);
      return true;
    }
    if (kind === 'rain' && BODY.rain) {
      put3(lookW.armR.at, -0.48, 1.98, 0.3); put3(lookW.armR.bend, -1, 0.25, -0.45); put3(lookW.armL.at, 0.36, 0.92, -0.1); put3(lookW.armL.bend, 1, -0.4, -0.4);
      put3(lookW.chest, -12, -14, 4); put3(lookW.hipTurn, 0, -6, 0); put3(lookW.head, -20, 10, 0);
      return true;
    }
    if (kind === 'lash' && BODY.lash) {
      put3(lookW.armL.at, 0.2, 1.58, 0.18); put3(lookW.armL.bend, 1, -0.7, -0.2); put3(lookW.armR.at, -0.5, 1.9, -0.12); put3(lookW.armR.bend, -1, 0.2, -0.6);
      put3(lookW.chest, -18, -10, 4); put3(lookW.head, -10, 4, 0);
      return true;
    }
    if (kind === 'spout' && BODY.spout) {
      put3(lookW.armL.at, 0.1, 1.45, 0.44); put3(lookW.armL.bend, 1, -0.6, 0.1); put3(lookW.armR.at, -0.49, 1.3, -0.28); put3(lookW.armR.bend, -1, 0.15, -0.6);
      put3(lookW.chest, -5, 24, 0); put3(lookW.hipTurn, 0, 9, 0); put3(lookW.head, -3, -8, 0);
      return true;
    }
    if (kind === 'takeoff' && BODY.takeoff) {
      put3(lookW.armR.at, -0.4, 0.82, -0.32); put3(lookW.armL.at, 0.3, 0.92, -0.12); put3(lookW.chest, 24, 8, 0); put3(lookW.spine, 8, 0, 0); put3(lookW.head, -16, -6, 0);
      return true;
    }
    // (AIR: the crouch of his picture, its hands as each of the three has them)
    if (AIR_KINDS.has(kind)) {
      const arm = CROUCH_ARMS[kind], c = crouchOf(kind, false);
      for (let i = 0; i < 3; i++) {
        lookW.hips[i] = c.hips[i]; lookW.hipTurn[i] = c.hipTurn[i]; lookW.spine[i] = c.spine[i]; lookW.chest[i] = c.chest[i]; lookW.neck[i] = c.neck[i]; lookW.head[i] = c.head[i];
        lookW.armR.at[i] = arm[0][0][i]; lookW.armR.bend[i] = arm[0][1][i]; lookW.armL.at[i] = arm[1][0][i]; lookW.armL.bend[i] = arm[1][1][i];
      }
      return true;
    }
    return false;
  }
  function standable(x, z) {
    if (world.ground(x, z) < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 8) return false;
    return !(ruin && ruin.touches(V(x, world.ground(x, z) + 1.2, z), 0.9));
  }
  /** A place to stand: 'behind' them as they face; 'beside' them; 'away', back from them. */
  function spot(to, out = V(), far = 0) {
    const T = tPos();
    for (let i = 0; i < 10; i++) {
      const base = to === 'behind' ? tYaw() + Math.PI : to === 'beside' ? tYaw() + (Math.random() < 0.5 ? 1.6 : -1.6) : Math.atan2(me.pos.x - T.x, me.pos.z - T.z);
      const a = base + [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.14][i] * (to === 'away' ? 0.6 : 1), d = far || (to === 'away' ? 12 + Math.random() * 4 : to === 'behind' ? 3.0 : 3.6);
      const x = T.x + Math.sin(a) * d, z = T.z + Math.cos(a) * d;
      if (standable(x, z)) return out.set(x, ground(x, z), z);
    }
    return out.copy(me.pos);
  }
  // (PLANT: done at her next steps, so that a heading she is given after being put there (out of her mist) is the one
  // her feet are laid by, and they do not step round to it after)
  function settleFeet() { if (PLANT) { feetDue = true; return; } for (const f of feet) { f.at.copy(me.pos).addScaledVector(leftOf(yaw, side), f.k * 0.1 * S).setY(me.pos.y + ANKLE * S); f.want.copy(f.at); } }
  /** What her hand, or her blade, strikes as it is swung: whoever is before her, within reach. Hands back those it struck, or null. */
  function strike(reach, hurt, push = 7, lift = 2, wide = 1.6, wet = true) {
    const c = bodyAt(0, 1.1, reach * 0.6, V());
    const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: wide, amount: hurt, dir: fwdOf(yaw, V()), push, lift, from: me, falloff: false });
    if (hit.length) { if (wet) drops(c, 12, 7); struckEye(hit, 0.35, null, 0); say('hit', { p: c.clone() }); }
    return hit.length ? hit : null;
  }

  /** What next: by how far they are, what she has just done, and what waits. */
  function choose() {
    const d = flatTo(foe), k = life / lifeMax;
    const mine = foe === you && !you.held && !you.felled;
    const opts = [];
    const can = (kind, w) => { if ((coolOf[kind] ?? 0) <= 0 && w > 0) opts.push([kind, kind === lastAct ? w * 0.3 : w]); };
    if (phase2) {
      // (aloft: what is in her cup, and herself down at them, four things to six; and then the ball)
      if (flight.on) {
        if (flight.left-- > 0) { const ks = ['spout', 'lash', 'spout', 'lash', 'needles', 'dive', 'dive'].filter((x) => x !== lastAct && (x !== 'lash' || d < 26) && (x !== 'dive' || d < 30)); begin(ks[Math.floor(Math.random() * ks.length)], { stage: 'start' }); }
        else begin('orb', { stage: 'start' });
        return;
      }
      // (a string begun: the next of it, with no breath between)
      if (comboQ.length) { let k2 = comboQ.shift(); if (k2 === 'claws' && d > 5.5) k2 = 'lunge'; if (k2 !== 'snare' || mine) { begin(k2, { stage: 'start', few: true }); return; } }
      // (her hands and her blood in one breath: as often as not a string of them, near things and far together)
      if ((coolOf.combo ?? 0) <= 0 && Math.random() < 0.7) {
        const sets = d < 6 ? [['claws', 'lash'], ['claws', 'snare'], ['mist', 'claws', 'spout'], ['lash', 'claws', 'lunge']]
          : d < 13 ? [['lunge', 'lash'], ['spout', 'lunge'], ['lash', 'snare'], ['needles', 'lunge', 'lash']]
            : [['spout', 'lash'], ['needles', 'snare'], ['lash', 'takeoff'], ['spout', 'lunge', 'snare']];
        const set = sets[Math.floor(Math.random() * sets.length)].filter((x) => x !== 'snare' || mine);
        comboQ.length = 0; comboQ.push(...set.slice(1)); coolOf.combo = 1.4; begin(set[0], { stage: 'start', few: true }); return;
      }
      can('masquerade', dom.live && mine ? 4 : 0); can('waltz', d < 14 ? 2.2 : 0); can('bite', mine && d < 20 ? 1.6 : 0); can('snare', mine && d < 22 ? 3 : 0); can('takeoff', 3.2);
      can('lash', d < 22 ? 1.4 : 0); can('spout', 1.4); can('claws', d < 4.4 ? 1.4 : 0); can('lunge', d < 20 ? 1.2 : 0); can('mist', d > 6 ? 1.6 : 0.6);
      if (!opts.length) { begin(d < 5 ? 'claws' : 'lunge', { stage: 'start' }); return; }
    } else {
      // (her hall: once as she is first; for whoever plays)
      if (mine && !dom.on && dom.seen < 1 && k < 0.8) { dom.seen = 1; begin('masquerade', { stage: 'call' }); return; }
      // (as she is first she strings them too: the next of a string with no breath between, and a string as often as not)
      // (AIR: one of hers from the air asked of a string is had as they are now, or its twin on the ground; its own wait begun)
      const airAsk = (k3) => { if (!AIR_KINDS.has(k3)) return k3; const q = airPick(k3, d, false, lastAct); if (q) coolOf[q] = COOL[q]; return q ?? AIR_TWIN[k3]; };
      const airOk = AIR_MOVES && (coolOf.air ?? 0) <= 0 && !dom.on && grounded;
      if (comboQ.length) { let k2 = comboQ.shift(); if (k2 === 'claws' && d > 5.5) k2 = 'lunge'; begin(airAsk(k2), { stage: 'start', few: true }); return; }
      if ((coolOf.combo ?? 0) <= 0 && Math.random() < 0.6) {
        const sets = d < 5 ? [['claws', 'lunge'], ['claws', 'needles'], ['mist', 'lunge'], ['claws', 'mist', 'claws'], ...(airOk ? [['ronde', 'stoop'], ['ronde', 'volta', 'stoop'], ['claws', 'ronde']] : [])]
          : d < 13 ? [['lunge', 'claws'], ['needles', 'lunge'], ['rain', 'lunge', 'claws'], ['mist', 'claws', 'lunge'], ...(airOk ? [['stoop', 'lunge'], ['needles', 'stoop', 'claws'], ['volta', 'stoop']] : [])]
            : [['needles', 'lunge'], ['rain', 'mist', 'claws'], ['lunge', 'needles', 'lunge'], ['mist', 'claws', 'needles'], ...(airOk ? [['volta', 'lunge'], ['rain', 'volta'], ['volta', 'mist', 'claws']] : [])];
        const set = sets[Math.floor(Math.random() * sets.length)];
        comboQ.length = 0; comboQ.push(...set.slice(1)); coolOf.combo = 1.6; begin(airAsk(set[0]), { stage: 'start', few: true }); return;
      }
      if (d < 4.4) { can('claws', 5); can('waltz', 2.4); can('mist', 1.4); can('lunge', 0.8); if (airOk) { can('ronde', airRoom('ronde') ? 3.2 : 0); can('stoop', d >= 3 && airRoom('stoop') ? 1.4 : 0); } }
      else if (d < 13) { can('lunge', 4); can('waltz', 3.2); can('needles', 2.6); can('rain', 1.6); can('mist', 2); can('claws', d < 6 ? 2 : 0); if (airOk) { can('stoop', d <= 9.5 && airRoom('stoop') ? 3 : 0); can('volta', d >= 9 && airRoom('volta') ? 2.6 : 0); can('ronde', d < 6 && airRoom('ronde') ? 2.2 : 0); } }
      else { can('needles', 4); can('rain', 2.6); can('mist', 3); can('lunge', d < 20 ? 2 : 0); if (airOk) can('volta', d <= 24 && airRoom('volta') ? 4 : 0); }
      if (!opts.length) { begin(d < 5 ? 'claws' : 'needles', { stage: 'start' }); return; }
    }
    let r = Math.random() * opts.reduce((s2, o) => s2 + o[1], 0), pick = opts[0][0];
    for (const [kind, w] of opts) { r -= w; if (r <= 0) { pick = kind; break; } }
    coolOf[pick] = COOL[pick] ?? 2;
    // (as the Court, 'masquerade' is: into the dancers, and out of them at whoever she is against)
    begin(pick, { stage: pick === 'masquerade' ? 'veil' : 'start' });
  }

  // (the eye, when whoever plays is held by something of hers: back from the two of them and to one side, far enough
  // to have both, going slowly round, as it is for Lize's; begun from where the eye was)
  function eyeHeld(a, Pl, far, up, tall, fovW, round = 0.22) {
    const cx = (me.pos.x + Pl.pos.x) / 2, cz = (me.pos.z + Pl.pos.z) / 2, cy = ground(cx, cz);
    if (a.cam === undefined) { a.cam = Math.atan2(camera.position.z - cz, camera.position.x - cx); a.far = clamp(Math.hypot(camera.position.x - cx, camera.position.z - cz), 3, 14); a.up = clamp(camera.position.y - cy, 1, 7); a.tall = tall; view.eye.copy(camera.position); view.target.set(cx, cy + tall, cz); }
    const q = Math.min(1, lastDt * 2.4);
    a.cam += lastDt * round; a.far += (far - a.far) * q; a.up += (up - a.up) * q; a.tall += (tall - a.tall) * q;
    eyeV.set(cx + Math.cos(a.cam) * a.far, cy + a.up, cz + Math.sin(a.cam) * a.far);
    if (dom.open) { const ex = eyeV.x - dom.C.x, ez = eyeV.z - dom.C.z, ed = Math.hypot(ex, ez); if (ed > ARENA + 0.4) { eyeV.x = dom.C.x + (ex / ed) * (ARENA + 0.4); eyeV.z = dom.C.z + (ez / ed) * (ARENA + 0.4); } }
    eyeV.y = Math.max(eyeV.y, ground(eyeV.x, eyeV.z) + 1.5); tgtV.set(cx, cy + a.tall, cz);
    view.eye.lerp(eyeV, Math.min(1, lastDt * 4.5)); view.target.lerp(tgtV, Math.min(1, lastDt * 8)); viewWant = 1; view.loose = false; cineFov = fovW; wideOn = true; sightT = 0.25;
  }
  let lastDt = 1 / 60;
  const laneWay = V(), was = V();
  function actFrame(dt) {
    lastDt = dt;
    const a = act; a.t += dt; a.s += dt;
    const T = tPos(), toT = tmp.set(T.x - me.pos.x, 0, T.z - me.pos.z), d = toT.length(), tx = toT.x, tz = toT.z;
    const once = (key, sec) => { if (a.t >= sec && !a.done[key]) { a.done[key] = true; return true; } return false; };
    const faceT = (rate = 6) => { yaw += wrap(Math.atan2(tx, tz) - yaw) * Math.min(1, dt * rate); };
    // (her waltz is not asked for again till so long after its end: taken up in it or not)
    const end = (idle = 0.1) => { if (a.kind === 'waltz') coolOf.waltz = COOL.waltz; passOn(a.kind); act = null; endedAt = t; idleFor = flight.on ? Math.min(idle, 0.05) : comboQ.length ? 0.05 : Math.min(idle, 0.14) * (0.55 + 0.45 * life / lifeMax); };
    // (between two beats of her claws or her lunge, what the one ended in is handed to the next; never into the blow itself)
    const to = (stage) => { if (KEYED[a.kind] && a.stage !== 'start' && stage !== STRIKE[a.kind]) passOn(a.kind, true); a.stage = stage; a.s = 0; };
    emberWant = Math.max(emberWant, phase2 ? 0.7 : 0.35);
    switch (a.kind) {
      case 'flinch': {
        if (!FLINCH_OVER) { W.chest = [-12, 0, 8]; W.head = [-10, 0, 0]; if (a.t >= a.dur) end(0.1); break; }
        // (FLINCH_OVER: struck. What she was doing is kept, and let go over the flinch's seconds; over it the blow: her
        // chest and her head thrown back from where it came and turned from it, the struck side giving and its arm flung
        // out behind, her body stepped back from it and down a little; all at once, and eased out)
        if (a.stage !== 'struck') {
          a.stage = 'struck'; copyPose(overW, lastW);
          const by = struckBy?.pos ?? tPos(); fwdOf(yaw, fwd); leftOf(yaw, side);
          const bx = me.pos.x - by.x, bz = me.pos.z - by.z, bl = Math.hypot(bx, bz) || 1;
          a.back = clamp(-(bx * fwd.x + bz * fwd.z) / bl, -1, 1); a.side = clamp((bx * side.x + bz * side.z) / bl, -1, 1);
          if (Math.abs(a.side) < 0.25) a.side = a.side < 0 ? -0.5 : 0.5;
        }
        const r = smooth01(a.t / 0.05) * (1 - smooth(a.t, 0.1, a.dur)), sd = a.side, bk = 0.5 + 0.5 * Math.max(0, a.back);
        mixPose(W, overW, 0.85 * (1 - smooth(a.t, 0, a.dur)), overMix);
        W.chest = [W.chest[0] - 22 * r * bk, W.chest[1] - 16 * r * sd, W.chest[2] - 12 * r * sd]; W.spine = [W.spine[0] - 7 * r * bk, W.spine[1], W.spine[2] - 5 * r * sd];
        W.head = [W.head[0] - 22 * r * bk, W.head[1] + 14 * r * sd, W.head[2] - 10 * r * sd]; W.hipTurn = [W.hipTurn[0], W.hipTurn[1] + 6 * r * sd, W.hipTurn[2]];
        W.hips = [W.hips[0] + 0.05 * r * sd, W.hips[1], W.hips[2] - 0.09 * r * bk]; sunk = Math.max(sunk, 0.09 * r);
        // (side: + when the blow came from her right and goes to her left. The arm on the side struck flung out and back;
        // the other drawn in across her, toward where it came from)
        const hit = sd > 0 ? 'armR' : 'armL', cov = sd > 0 ? 'armL' : 'armR', wh = W[hit], wc = W[cov];
        W[hit] = { at: [wh.at[0] - sd * 0.16 * r, wh.at[1] + 0.12 * r, wh.at[2] - 0.2 * r], bend: wh.bend };
        W[cov] = { at: [wc.at[0] - sd * 0.1 * r, wc.at[1] + 0.14 * r, wc.at[2] + 0.12 * r], bend: wc.bend };
        snap = 26 - 14 * smooth(a.t, 0.1, a.dur);
        if (a.t >= a.dur) end(0.1);
        break;
      }
      case 'stumble': {
        if (!FLINCH_OVER) { const k = 1 - smooth(a.t, 0.3, a.dur); sunk = 0.2 * k; W.chest = [24 * k, 0, 6 * k]; W.head = [14 * k, 0, 0]; if (a.t >= a.dur) end(0.15); break; }
        // (FLINCH_OVER: her feet lost under her. What she was doing let go over half a second; her hips carried on past
        // her feet and to one side, her chest pitched over them and whipped back, her head thrown and brought up, her
        // hands flung out to catch herself, the right low before her, the left up and out; and she finds herself)
        if (!a.done.kept) { a.done.kept = true; copyPose(overW, lastW); }
        mixPose(W, overW, 0.8 * (1 - smooth(a.t, 0, 0.5)), overMix);
        const hp = flow(a.t, STUMBLE_HIPS, dKey), ch = flow(a.t, STUMBLE_CHEST, dKey2), hd = flow(a.t, STUMBLE_HEAD, dKey3);
        W.hips = [W.hips[0] + hp[0], W.hips[1], W.hips[2] + hp[2]]; W.chest = [W.chest[0] + ch[0], W.chest[1] + ch[1], W.chest[2] + ch[2]];
        W.spine = [W.spine[0] + 0.3 * ch[0], W.spine[1], W.spine[2] + 0.3 * ch[2]]; W.head = [W.head[0] + hd[0], W.head[1] + hd[1], W.head[2] + hd[2]];
        sunk = flow(a.t, STUMBLE_SUNK);
        const e = smooth(a.t, 0, 0.12) * (1 - smooth(a.t, 0.42, a.dur)), kr = flow(a.t, STUMBLE_R, dKey), kl = flow(a.t, STUMBLE_L, dKey2), wr = W.armR, wl = W.armL;
        W.armR = { at: [lerp(wr.at[0], kr[0], e), lerp(wr.at[1], kr[1], e), lerp(wr.at[2], kr[2], e)], bend: [-1, -0.3, lerp(-0.5, 0, e)] };
        W.armL = { at: [lerp(wl.at[0], kl[0], e), lerp(wl.at[1], kl[1], e), lerp(wl.at[2], kl[2], e)], bend: [1, -0.5, -0.3] };
        snap = 16 - 6 * smooth(a.t, 0.3, a.dur);
        if (a.t >= a.dur) end(0.15);
        break;
      }
      // ---- her claws, as a waltz: one, two; and a turn all the way round, her arms out ----
      case 'claws': {
        if (a.stage === 'start') { a.i = 0; say('tell', { p: me.pos.clone() }); to('wind'); a.sh = (CARRY || STEP) && grounded ? { p: me.pos.clone(), v: vel.clone().setY(0), C: V(), i: -1 } : null; }
        const right = a.i % 2 === 0, sx = right ? -1 : 1, arm = right ? 'armR' : 'armL', other = right ? 'armL' : 'armR', turn = a.i === 2, wind = a.i === 0 ? 0.26 : turn ? 0.3 : 0.16;
        if (a.stage === 'wind') {
          faceT(11); snap = 24; emberWant = 1;
          // (whoever backs away from her is followed as she winds; CARRY: she goes on into it as one going, to where the
          // old step put her when each blow is judged)
          if (a.sh) clawGoing(a, wind, T, dt);
          else if (d > 2.4 && !still) walkToward(T, phase2 ? GLIDE : WALK, dt); else { vel.x *= Math.max(0, 1 - dt * 12); vel.z *= Math.max(0, 1 - dt * 12); }
          if (turn) {
            if (!a.done.ring) { a.done.ring = true; mark(me.pos, 3.2, wind + 0.12, 1.2); }
            if (!KEYED.claws) { sunk = 0.16; W.armR = { at: [0.12, 1.3, 0.34], bend: [-1, -0.3, -0.3] }; W.armL = { at: [0.3, 1.52, 0.16], bend: [1, 0.1, -0.5] }; W.chest = [8, -34, 0]; W.hipTurn = [0, -16, 0]; }
            else {
              // (wound the other way for the turn, deeper as it goes: down into her knees, her right hand across her,
              // her left rising over her head, her head kept on them)
              const k = smooth(a.s, 0, wind);
              // (each hand brought there round the outside of her, from where the blow before left it, not through her)
              const v = smooth(a.s, 0, wind * 0.8);
              sunk = 0.16 + 0.05 * k; W.armR = { at: flow(v, CLAW_TURN_WIND_R, keyAR), bend: [-1, -0.35, lerp(-0.5, -0.3, v)] }; W.armL = { at: flow(v, CLAW_TURN_WIND_L, keyAL), bend: [1, lerp(-0.5, 0.1, v), lerp(0.2, -0.5, v)] };
              W.chest = [8, lerp(-28, -40, k), 0]; W.hipTurn = [0, lerp(-12, -20, k), 0]; W.head = [0, 24 * k, 0];
            }
          } else if (!KEYED.claws) { W[arm] = { at: [sx * 0.6, 1.55, -0.14], bend: [sx, 0.1, -0.7] }; W.chest = [-4, sx * 26, 0]; W.hipTurn = [0, sx * 10, 0]; }
          else {
            // (the striking hand drawn up and out beside her head, where it is seen from before her, higher as she
            // winds; her chest turned back with it and her hips a little; her head held on them; down into her
            // knees; the other hand forward, or coming back from the blow before to be so)
            const k = smooth(a.s, 0, wind), rake = RAKE && a.i === 0, c = rake ? CLAW_RAKE_WIND : CLAW_WIND_END;
            W[arm] = { at: [sx * lerp(0.46, c[0], k), lerp(1.5, c[1], k), lerp(0.1, c[2], k)], bend: rake ? [sx, lerp(0.1, 0.4, k), lerp(-0.7, -0.4, k)] : [sx, 0.1, -0.7] };
            const g0 = a.i === 0 ? CLAW_GUARD : RAKE ? CLAW_RAKE[CLAW_RAKE.length - 1][1] : CLAW_CUT[CLAW_CUT.length - 1][1], g = CLAW_GUARD, kg = a.i === 0 ? 1 : smooth(a.s, 0, wind);
            W[other] = { at: [-sx * lerp(g0[0], g[0], kg), lerp(g0[1], g[1], kg), lerp(g0[2], g[2], kg)], bend: [-sx, -0.4, 0.1] };
            // (RAKE, the first of them: the claw lifted high over and behind her head, her chest leant back from it, her
            // head up on them: what whoever plays sees coming)
            if (rake) { W.chest = [-2 - 12 * k, sx * (14 + 10 * k), 0]; W.hipTurn = [0, sx * (6 + 6 * k), 0]; W.head = [8 * k, -sx * 12 * k, 0]; sunk = 0.06 + 0.06 * k; }
            else { W.chest = [-2 - 6 * k, sx * (18 + 12 * k), 0]; W.hipTurn = [0, sx * (8 + 6 * k), 0]; W.head = [0, -sx * 14 * k, 0]; sunk = 0.08 + 0.06 * k; }
          }
          if (a.s >= wind) { if (!a.sh || !CARRY) { fwdOf(yaw, fwd); const go = clamp(d - 1.4, 0, 3.2) / 0.14; vel.x = fwd.x * go; vel.z = fwd.z * go; } say('swing', { p: mid(), big: 0.4 + 0.2 * a.i }); to('cut'); }
        } else if (a.stage === 'cut') {
          snap = 44; emberWant = 1;
          if (CLAW_BLOOD && !a.done['rake' + a.i] && gone < 0.5) { a.done['rake' + a.i] = true; gashes.end(clawRake); clawRake = gashes.rake(turn ? { ...gashes.TURN, ...CLAW_RING } : a.i < 2 && CLAW_LET ? CLAW_LET : {}); clawHand = right ? 'R' : 'L'; say('rake', { p: mid(), big: turn ? 1 : 0.5 }); }
          if (a.sh) clawGoing(a, wind, T, dt);
          if (turn) {
            const u = clamp(a.s / 0.28, 0, 1); yaw += dt * (TAU / 0.28) * (u < 1 ? 1 : 0);
            // (one arm out and low, her claws at the height of their middle; the other curved over her head)
            if (!KEYED.claws) { W.armR = { at: [-0.7, 1.02, 0.22], bend: [-1, -0.5, -0.2] }; W.armL = { at: [0.2, 1.72, 0.12], bend: [1, 0.3, -0.5] }; W.chest = [8, 0, -6]; W.head = [-4, 30, 0]; }
            else {
              // (the right hand thrown out from across her through the front of her to its height, and carried round
              // there; the left lifting on over her head; her hips unwound first, her chest after them, her head
              // turned into the way she goes; up out of her knees)
              const v = a.s / 0.32;
              W.armR = { at: flow(v, CLAW_TURN_R, keyAR), bend: [-1, lerp(-0.3, -0.5, smooth01(v / 0.3)), lerp(-0.3, -0.2, smooth01(v / 0.3))] };
              W.armL = { at: flow(v, CLAW_TURN_L, keyAL), bend: [1, lerp(0.1, 0.3, smooth01(v / 0.3)), -0.5] };
              W.chest = [8, -40 * (1 - smooth01(v / 0.3)), -6 * smooth01(v / 0.3)]; W.hipTurn = [0, -20 * (1 - smooth01(v / 0.22)), 0]; W.head = [-4, 30 * smooth01(v / 0.2), 0];
              sunk = 0.21 * (1 - smooth01(v / 0.25));
              snap = lerp(30, 44, smooth01(a.s / 0.05));
            }
            if (!a.done.all && a.s > 0.1) {
              a.done.all = true; const c = mid(V());
              const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: 3.2, amount: 11, push: 13, lift: 4, from: me, falloff: false });
              if (hit.length) { if (!CLAW_BLOOD || CLAW_PETALS) drops(c, 18, 9); struckEye(hit, 0.5, c, 0.08, 0.8, toFoe(), 0.9); say('hit', { p: c.clone() }); if (CLAW_BLOOD) bleed(hit, 18, 1); }
              body.ghost();
            }
            if ((!CLAW_BLOOD || CLAW_PETALS) && Math.random() < dt * 60) drops(bodyAt(-0.82, 1.0, 0.22), 1, 3);
            if (a.s >= 0.32) { gashes.end(clawRake); clawRake = null; to('bow'); }
          } else {
            if (!KEYED.claws) { W[arm] = { at: [-sx * 0.34, 1.02, 0.64], bend: [sx, -0.5, 0.2] }; W.chest = [12, -sx * 30, 0]; W.hipTurn = [0, -sx * 12, 0]; }
            else {
              // (the cut: the hand comes down and round in front of her on an arc, widest before her as the blow is
              // judged, and goes on across past it before the next wind takes it; her hips go first, her chest after
              // them, the hand last; the other hand drawn back the other way; the springs stiffened over the first
              // frames of it, not all at once)
              const v = a.s / 0.15, g = CLAW_GUARD;
              if (RAKE && a.i === 0) {
                // (RAKE: from over and behind her head down through whoever is before her, at the height of their breast as
                // the blow is judged, on down to a low end before her near the ground: her chest bowed over her front
                // foot, her hips carried forward, her head up on them, the other arm thrown back; travel of the hand 1.7 m)
                const c = flow(v, CLAW_RAKE, keyV), b = flow(v, CLAW_RAKE_BEND, keyB);
                W[arm] = { at: [sx * c[0], c[1], c[2]], bend: [sx * b[0], b[1], b[2]] };
                const o = flow(v / 0.8, CLAW_RAKE_BACK, keyAL), ob = flow(v / 0.8, CLAW_RAKE_BACKB, keyBL);
                W[other] = { at: [-sx * o[0], o[1], o[2]], bend: [-sx * ob[0], ob[1], ob[2]] };
                const ch = lerp(sx * 24, -sx * 10, lagged(v, 0.08));
                W.spine = [lerp(-2, 18, lagged(v, 0.05)), 0, 0]; W.chest = [lerp(-14, 50, lagged(v, 0.1)), ch, 0]; W.hipTurn = [0, lerp(sx * 12, -sx * 6, lagged(v, 0)), 0]; W.head = [lerp(8, -48, lagged(v, 0.15)), -0.45 * ch, 0];
                W.hips = [W.hips[0], W.hips[1], W.hips[2] + 0.12 * smooth01(v)]; sunk = lerp(0.12, 0.32, smooth01(v));
              } else {
                const c = flow(v, CLAW_CUT, keyV), b = flow(v, CLAW_BEND, keyB);
                W[arm] = { at: [sx * c[0], c[1], c[2]], bend: [sx * b[0], b[1], b[2]] };
                const kb = smooth01(v / 0.6);
                W[other] = { at: [-sx * lerp(g[0], 0.4, kb), lerp(g[1], 1.08, kb), lerp(g[2], -0.12, kb)], bend: [-sx, -0.4, lerp(0.1, -0.5, kb)] };
                const ch = lerp(sx * 30, -sx * 36, lagged(v, 0.06));
                W.chest = [lerp(-8, 14, lagged(v, 0.1)), ch, 0]; W.hipTurn = [0, lerp(sx * 14, -sx * 16, lagged(v, 0)), 0]; W.head = [lerp(0, 6, v), -0.45 * ch, 0];
                sunk = lerp(0.14, 0.06, smooth01(v));
              }
              snap = lerp(30, 44, smooth01(a.s / 0.05));
            }
            if (!a.done['hit' + a.i] && a.s > 0.05) { a.done['hit' + a.i] = true; const hs = strike(2.3, 8, 7, 2, 1.6, !CLAW_BLOOD || CLAW_PETALS); if (hs && CLAW_BLOOD) bleed(hs, 14, 0.6); }
            if (a.s >= 0.15) { gashes.end(clawRake); clawRake = null; a.i++; to('wind'); }
          }
        } else {
          faceT(5); snap = 9; sunk = 0.12 * (1 - smooth(a.s, 0.05, 0.22)); W.chest = [10, 0, 0];
          if (KEYED.claws) {
            // (out of the turn into her bow: the out-flung hand brought in low, the lifted one down to her waist, her
            // head bowed a little and up again; and, when the next of a string is known, already toward its tell)
            const k = smooth(a.s, 0, 0.24), r = CLAW_TURN_R[CLAW_TURN_R.length - 1][1], l = CLAW_TURN_L[CLAW_TURN_L.length - 1][1];
            W.armR = { at: [lerp(r[0], -0.38, k), lerp(r[1], 0.9, k), lerp(r[2], 0.22, k)], bend: [-1, -0.45, lerp(-0.2, -0.5, k)] };
            W.armL = { at: [lerp(l[0], 0.14, k), lerp(l[1], 1.1, k), lerp(l[2], 0.22, k)], bend: [1, lerp(0.3, -0.5, k), lerp(-0.5, -0.3, k)] };
            W.head = [12 * Math.sin(Math.PI * k), 0, 0];
            lookAhead(smooth(a.s, 0, 0.24));
          }
          if (a.s > 0.24) end(0.1);
        }
        break;
      }
      // ---- with a partner. As she is first: an arm held out, and one of her court is there at the end of it, coming to
      // be seen as she draws him in by the hand. As the Court: she is mist, and is beside a pair of her dancers as
      // they dance; they are held where they stand; she drinks one of them, and is mended, and it is mist; and the
      // other is her partner. Then they turn across the ground at whoever she is against as a waltz is danced: in
      // three, strong on the first beat and light on the two after, rising and falling with it, round to them and
      // not straight at them, leaning out from one another; and once, halfway, she goes round under his lifted hand.
      // A ring on the ground goes with them: whoever they turn through is struck.
      // If that is whoever plays, and they can be held: she puts them from her with one arm, a few paces back, and
      // they stay there; she turns on her partner, her mouth at his throat, and is mended by him as he pales; she
      // casts what is left of him aside, and he is mist; and she comes for them. Then it is her dance, and she
      // leads it: close, her arm round them, their hand held high in hers, she over them and they bent back from
      // her; twice round; and in the middle of it she lays them back over her arm and bends over them, her mouth
      // near their throat. Then she throws them up; the eye is drawn back to take it all in; and as they hang there
      // what she has drunk comes up out of the ground about them and goes through them, from every side, eight
      // times. Then they fall. Otherwise her partner turns her out of his hand at them, her claws out and all the way
      // round (as the Court: a crescent off a blade), and is mist ----
      case 'waltz': {
        const R2 = 0.3, BT = 0.42, turns = phase2 ? 2.3 : 2.7, Pl = you, w = theirWalker;
        const off = (ph, out, r = R2) => out.set(Math.sin(ph) * r, 0, Math.cos(ph) * r);
        // (how she holds and is held: her right hand in his, out from them at the height of her shoulder; her left on his arm)
        const hold = () => { W.armR = { at: [-0.4, 1.42, 0.3], bend: [-1, -0.5, -0.1] }; W.armL = { at: [0.17, 1.4, 0.54], bend: [1, -0.6, -0.1] }; };
        // (her mouth at a throat: her arms round whoever it is, her head down and to one side)
        // (her mouth at a throat. Whoever it is faces her, and she is within his arms, against him and not in him: half a
        // pace off, a little to his right, her hands on his shoulders; she stoops, leans in, and her head goes over
        // to that side and down, past his, to his neck)
        const drink = () => { W.armR = { at: [-0.25, 1.42, 0.15], bend: [-1, -0.7, -0.3] }; W.armL = { at: [0.27, 1.46, 0.15], bend: [1, -0.7, -0.3] }; W.head = [10, -20, -26]; W.neck = [4, -4, -18]; W.chest = [5, 4, -13]; W.spine = [2, 0, 0]; W.hips = [0, 0.06, 0]; sunk = 0; leanOn = true; leanPivot = 0.15; leftOf(yaw, side); leanQ.setFromAxisAngle(side, 0.085);
          // (HOLDS: she is not still at it: she draws, and swallows, her back rising with each draw and her head pressing in;
          // her hands stay where they are)
          if (HOLDS.waltz) { const sw = Math.max(0, Math.sin(a.s * 5.2)), br = Math.sin(a.s * 1.9); W.head[0] += 5 * sw - 2; W.head[2] += 3 * br; W.neck[0] += 3 * sw; W.chest[0] += 3 * br - 2 * sw; W.chest[1] += 4 * Math.sin(a.s * 1.3); W.spine[0] += 2 * br; W.hips[1] += 0.015 * br; leanQ.setFromAxisAngle(side, 0.085 + 0.025 * sw); }
        };
        // (and as she has done, it spurts from where her mouth was: out to the side and up, away from her; and the instant
        // is held, its lines all the way the blood goes)
        const spurt = (at) => {
          const f = a.pf ?? [0, 1], way = V(-f[0] * 0.75 - f[1] * 0.25, 0.62, -f[1] * 0.75 + f[0] * 0.25).normalize(), from = V(at.x - f[1] * 0.16 + f[0] * 0.14, at.y + 1.62, at.z + f[0] * 0.16 + f[1] * 0.14);
          for (let q = 0; q < 46; q++) { const sp = 3.5 + 8 * Math.random(); fx.spawn({ kind: 4, x: from.x, y: from.y, z: from.z, vx: way.x * sp + rnd(1.3), vy: way.y * sp + rnd(1.3), vz: way.z * sp + rnd(1.3), life: 0.5 + 0.6 * Math.random(), size: [0.05 + 0.07 * Math.random(), 0.04], colour: Math.random() < 0.65 ? BLOOD : DEEP, alpha: 1, grav: -13, drag: 0.35, spin: rnd(6) }); }
          struckEye(foe === you, 0.35, from, 0.16, 0.9, way, 0.25); say('spear', { p: from.clone() }); say('hit', { p: from.clone(), big: 0.6 });
        };
        const press = (at) => { if (!a.pf) { const dx = me.pos.x - at.x, dz = me.pos.z - at.z, dl = Math.hypot(dx, dz) || 1; a.pf = [dx / dl, dz / dl]; } const fx2 = a.pf[0], fz2 = a.pf[1], gx = at.x + fx2 * 0.43 - fz2 * 0.08, gz = at.z + fz2 * 0.43 + fx2 * 0.08; vel.x = (gx - me.pos.x) * 12; vel.z = (gz - me.pos.z) * 12; const dy2 = wrap(Math.atan2(-fx2, -fz2) - yaw) * Math.min(1, dt * 14), most2 = (TURN_MOST * Math.PI / 180) * dt; yaw += HOLDS.waltz ? clamp(dy2, -most2, most2) : dy2; return Math.atan2(fx2, fz2); };
        // (HOLDS: whoever plays held while she drinks, by what is seen: two streams of her blood up out of the ground behind
        // them, their ends wound round their chest; let go of them, the streams are gone)
        const bind = (on) => {
          if (!a.bj) {
            a.bj = []; a.bs = [];
            for (let q = 0; q < 2; q++) {
              const st = streams.find((x) => !x.job && !x.root && !x.gone); if (!st) break;
              const sd = q ? 1 : -1, root = V(a.hp2.x + a.away.x * (1.8 + 0.5 * q) + a.away.z * 0.8 * sd, 0, a.hp2.z + a.away.z * (1.8 + 0.5 * q) - a.away.x * 0.8 * sd); root.y = ground(root.x, root.z) + 0.05;
              const job = { kind: 'pierce', t: 0.2, tell: 0, at: root.clone(), mid: root.clone(), hit: true };
              st.root = root; st.gone = false; st.job = job; st.fresh = true; st.tip.copy(root); st.tipV.set(0, 0, 0); st.c1.copy(root); st.c2.copy(root); st.k = 0.3; a.bj.push(job); a.bs.push(st);
            }
          }
          for (let q = 0; q < a.bs.length; q++) {
            const st = a.bs[q], j = a.bj[q]; if (st.job !== j) continue;
            if (!on) { j.t = Math.max(j.t, 0.45); continue; }
            const an = a.s * 8.5 + q * Math.PI, rr = 0.36 + 0.05 * Math.sin(a.s * 3 + q); j.t = 0.2;
            j.at.set(w.feet.x + Math.cos(an) * rr, w.feet.y + 1.2 + 0.16 * q + 0.08 * Math.sin(a.s * 4.1 + q), w.feet.z + Math.sin(an) * rr);
          }
        };
        const drawn = (from) => { const at = tmp2.copy(from).setY(from.y + 1.1 + Math.random() * 0.5), to2 = bodyAt(0, 1.55, 0.12, tmp3).sub(at).multiplyScalar(3.2); fx.spawn({ kind: 4, x: at.x + rnd(0.2), y: at.y, z: at.z + rnd(0.2), vx: to2.x, vy: to2.y, vz: to2.z, life: 0.3, size: [0.05, 0.04], colour: BLOOD, alpha: 1, grav: 0, drag: 0 }); };
        // The eye, from the moment they are hers, as it is taken for Lize's: back from the two of them and to one side,
        // far enough to have both, and going slowly round them, the other way from the dance. Begun from where the
        // eye was, so nothing jumps; nearer and drawn in for her dance, nearest as she bends over them; far back and
        // up for the throw and what goes through them. Kept within the Court's floor, where there is one.
        const eye = (far, up, tall, fovW, round = 0.22, wP = 0.5) => {
          const cx = lerp(me.pos.x, Pl.pos.x, wP), cz = lerp(me.pos.z, Pl.pos.z, wP), cy = ground(cx, cz);
          if (a.cut && a.cam !== undefined) { a.far = far; a.up = up; a.tall = tall; }
          if (a.cam === undefined) { a.cam = Math.atan2(camera.position.z - cz, camera.position.x - cx); a.far = clamp(Math.hypot(camera.position.x - cx, camera.position.z - cz), 3, 14); a.up = clamp(camera.position.y - cy, 1, 7); a.tall = tall; view.eye.copy(camera.position); view.target.set(cx, cy + tall, cz); }
          const q = Math.min(1, dt * 2.4);
          a.cam += dt * round; a.far += (far - a.far) * q; a.up += (up - a.up) * q; a.tall += (tall - a.tall) * q;
          eyeV.set(cx + Math.cos(a.cam) * a.far, cy + a.up, cz + Math.sin(a.cam) * a.far);
          if (dom.open) { const ex = eyeV.x - dom.C.x, ez = eyeV.z - dom.C.z, ed = Math.hypot(ex, ez); if (ed > ARENA + 0.4) { eyeV.x = dom.C.x + (ex / ed) * (ARENA + 0.4); eyeV.z = dom.C.z + (ez / ed) * (ARENA + 0.4); } }
          eyeV.y = Math.max(eyeV.y, ground(eyeV.x, eyeV.z) + 1.5); tgtV.set(cx, cy + a.tall, cz);
          if (a.cut) { a.cut = false; view.eye.copy(eyeV); view.target.copy(tgtV); viewT = 1; fovShown = fovW; }
          view.eye.lerp(eyeV, Math.min(1, dt * 4.5)); view.target.lerp(tgtV, Math.min(1, dt * 8)); viewWant = 1; view.loose = false; cineFov = fovW; wideOn = true; sightT = 0.25;
        };
        const wide = () => eye(11.5, 4.6, 3.0, 5, 0.16);
        // (and her drinking, as a film shows it: bars, and the eye cut close to the two of them, from one side and a little
        // past the one she drinks, so that her face is seen at his throat; drawn in slowly, for as long as it lasts)
        const close = (at, k) => {
          if (!a.cl) { const fx2 = a.pf ? a.pf[0] : me.pos.x - at.x, fz2 = a.pf ? a.pf[1] : me.pos.z - at.z, fl = Math.hypot(fx2, fz2) || 1, cx = (me.pos.x + at.x) / 2, cz = (me.pos.z + at.z) / 2; a.cl = { cx, cz, cy: ground(cx, cz), ex: -fz2 / fl + (fx2 / fl) * 0.12, ez: fx2 / fl + (fz2 / fl) * 0.12, cut: true }; }
          const c = a.cl, kk = clamp(k, 0, 1), far = lerp(2.2, 1.75, kk);
          eyeV.set(c.cx + c.ex * far, c.cy + 1.66, c.cz + c.ez * far); eyeV.y = Math.max(eyeV.y, ground(eyeV.x, eyeV.z) + 0.5); tgtV.set(c.cx, c.cy + 1.5, c.cz);
          view.eye.copy(eyeV); view.target.copy(tgtV); viewWant = 1; view.loose = false; cineFov = -14 - 8 * kk; wideOn = true; filmOn = true; sightT = 0.25;
          if (c.cut) { c.cut = false; viewT = 1; fovShown = cineFov; if (HOLDS.waltz) view.k = 1; }
        };
        const pa = ball.partnerM.geometry.attributes;
        if (a.stage === 'start') {
          a.hitIn = 0.3; a.weave = Math.random() < 0.5 ? 1 : -1; a.pair = null; say('tell', { p: me.pos.clone() });
          // (as the Court: the nearest pair of her dancers, both of them there and dancing)
          if (phase2 && dom.live && dom.open) {
            let bd = 18;
            for (let c = 0; c < DN / 2; c++) { const A = D[c * 2], B = D[c * 2 + 1]; if (!A.alive || !B.alive || A.st || B.st || A.fade < 0.6 || B.fade < 0.6) continue; const far2 = Math.hypot(A.at.x - me.pos.x, A.at.z - me.pos.z); if (far2 < bd) { bd = far2; a.pair = [A.i, B.i]; } }
          }
          if (a.pair) { vanish(); to('go'); }
          else {
            faceT(40); a.C = bodyAt(0, 0, R2, V()); a.C.y = me.pos.y; a.ph = yaw + Math.PI;
            pa.aCol.setXYZ(0, ...CLOAKS[1]); pa.aCol.needsUpdate = true; pa.aKind.setX(0, 0); pa.aKind.needsUpdate = true;
            bodyAt(-1.7, 0, 0.15, partner.at); partner.at.y = ground(partner.at.x, partner.at.z); partner.yaw = yaw + Math.PI / 2; partner.want = 1; partner.fade = 0; partner.blade = 0; partner.sway = 0;
            a.mk = mark(a.C, 2.1, 0.8 + turns + 0.1, 1.0); to('draw');
          }
        }
        if (a.stage === 'draw') {
          // (her arm out to one side, to nobody: and he is there at the end of it, and comes as she draws him in by the hand, round before her)
          snap = 11; emberWant = 1; const k = ease(a.s / 0.7);
          bodyAt(lerp(-1.7, 0, k), 0, lerp(0.15, R2 * 2, k), partner.at); partner.at.y = ground(partner.at.x, partner.at.z); partner.yaw = Math.atan2(me.pos.x - partner.at.x, me.pos.z - partner.at.z); partner.sway = 0.4 * Math.sin(Math.PI * k);
          W.armR = { at: [lerp(-0.8, -0.4, k), lerp(1.22, 1.42, k), lerp(0.04, 0.3, k)], bend: [-1, -0.4, -0.1] }; W.armL = { at: [lerp(0.12, 0.17, k), lerp(1.06, 1.4, k), lerp(0.2, 0.54, k)], bend: [1, -0.6, -0.1] };
          W.chest = [lerp(2, -10, k), lerp(-28, 8, k), 0]; W.head = [-4, lerp(-44, -14, k), 0]; W.hipTurn = [0, lerp(-10, 0, k), 0]; sunk = 0.05 * Math.sin(Math.PI * k);
          if (a.s >= 0.8) { say('swing', { p: mid(), big: 0.7 }); to('turn'); }
        } else if (a.stage === 'go') {
          vel.set(0, 0, 0);
          if (a.s >= 0.24) {
            // (and she is there, beyond the one she will drink, the pair held where they stand)
            const A = D[a.pair[0]], B = D[a.pair[1]]; A.st = B.st = 4; A.tt = B.tt = 0; A.from.copy(A.at); B.from.copy(B.at);
            tmp2.copy(B.at).sub(A.at).setY(0).normalize(); appear(tmp3.copy(B.at).addScaledVector(tmp2, 0.56)); gone = 0.5; yaw = Math.atan2(-tmp2.x, -tmp2.z); to('seize');
          }
        } else if (a.stage === 'seize') {
          const A = D[a.pair[0]], B = D[a.pair[1]];
          snap = 15; emberWant = 1; drink(); if (a.s < 2.0) { const to = press(B.at); B.yaw += wrap(to - B.yaw) * Math.min(1, dt * 11); } else vel.set(0, 0, 0); if (foe === you) close(B.at, a.s / 2.3); lockK = foe === you;
          if (a.s > 0.15 && a.s < 1.8 && Math.random() < dt * 60) drawn(B.at);
          if (!a.done.spurt2 && a.s >= 1.82) { a.done.spurt2 = true; spurt(B.at); }
          if (a.s > 0.3 && a.s < 2.0) life = Math.min(lifeMax, life + lifeMax * 0.015 * (dt / 1.7));
          if (!a.done.fed && a.s >= 0.3) { a.done.fed = true; hud?.fed(true); later(1.8, () => hud?.fed(false)); say('feed', { p: mid() }); }
          if (!a.done.gone && a.s >= 2.0) { a.done.gone = true; B.st = 0; pop(B.i); }
          if (a.s >= 2.3) {
            a.cl = null; if (foe === you) { viewT = 0; fovShown = 0; }
            // (and the one that is left is her partner: as it was, where it stood)
            const src = ball.mesh.geometry.attributes;
            pa.aCol.setXYZ(0, src.aCol.getX(A.i), src.aCol.getY(A.i), src.aCol.getZ(A.i)); pa.aCol.needsUpdate = true; pa.aKind.setX(0, src.aKind.getX(A.i)); pa.aKind.needsUpdate = true;
            partner.at.copy(A.at); partner.yaw = A.yaw; partner.want = 1; partner.fade = 1; partner.sway = 0; partner.blade = 0;
            A.alive = false; A.fade = 0; A.st = 0; A.back = 10 + 4 * Math.random();
            a.C = V((me.pos.x + A.at.x) / 2, 0, (me.pos.z + A.at.z) / 2); a.C.y = ground(a.C.x, a.C.z); a.ph = Math.atan2(me.pos.x - a.C.x, me.pos.z - a.C.z); a.R = Math.hypot(me.pos.x - A.at.x, me.pos.z - A.at.z) / 2;
            a.mk = mark(a.C, 2.1, 0.5 + turns + 0.1, 1.0); to('take2');
          }
        } else if (a.stage === 'take2') {
          // (into its hold)
          const k = ease(a.s / 0.5); off(a.ph, tmp2, lerp(a.R, R2, k)); snap = 10; emberWant = 1;
          vel.x = (a.C.x + tmp2.x - me.pos.x) / Math.max(dt, 1e-3); vel.z = (a.C.z + tmp2.z - me.pos.z) / Math.max(dt, 1e-3); yaw += wrap(a.ph + Math.PI - yaw) * Math.min(1, dt * 14);
          partner.at.set(a.C.x - tmp2.x, 0, a.C.z - tmp2.z); partner.at.y = ground(partner.at.x, partner.at.z); partner.yaw += wrap(a.ph - partner.yaw) * Math.min(1, dt * 14);
          hold(); W.head = [-6, -12, 0];
          if (a.s >= 0.5) { say('swing', { p: mid(), big: 0.7 }); to('turn'); }
        } else if (a.stage === 'turn') {
          const u = clamp(a.s / turns, 0, 1), beat = (a.s / BT) % 3, b1 = beat < 1.5 ? beat : beat - 3, down = Math.exp(-(b1 * b1) / 0.2);
          // (strong on the first beat: further, and round faster; light on the two after)
          const sp = (phase2 ? 7.6 : 6.2) * smooth(u, 0, 0.2) * (0.65 + 0.7 * down), w2 = (phase2 ? 6.4 : 5.5) * (0.45 + 0.55 * smooth(u, 0, 0.25)) * (0.7 + 0.65 * down);
          // (not straight at them: round to them, now to one side and now the other)
          const cx = T.x - a.C.x, cz = T.z - a.C.z, cl = Math.hypot(cx, cz);
          if (cl > 0.5) { const wv = 0.6 * Math.sin(a.s * 1.9) * a.weave * Math.min(1, cl / 5), c2 = Math.cos(wv), s2 = Math.sin(wv), dx = (cx * c2 - cz * s2) / cl, dz = (cx * s2 + cz * c2) / cl, go = Math.min(cl - 0.4, sp * dt); a.C.x += dx * go; a.C.z += dz * go; }
          a.C.y = ground(a.C.x, a.C.z); a.ph += w2 * dt; moveMark(a.mk, a.C);
          off(a.ph, tmp2); const nx = a.C.x + tmp2.x, nz = a.C.z + tmp2.z;
          vel.x = (nx - me.pos.x) / Math.max(dt, 1e-3); vel.z = (nz - me.pos.z) / Math.max(dt, 1e-3);
          // (halfway: once round under his hand, hers lifted in it)
          const t0 = turns * 0.5, under = clamp((a.s - t0) / 0.52, 0, 1), spinning = under > 0 && under < 1;
          yaw = a.ph + Math.PI + TAU * ease(under);
          partner.at.set(a.C.x - tmp2.x, 0, a.C.z - tmp2.z); partner.at.y = ground(partner.at.x, partner.at.z) + 0.05 * (1 - down); partner.yaw = a.ph; partner.sway = 0.95 * smooth(u, 0, 0.3) * (0.6 + 0.5 * down);
          snap = 15; emberWant = 1; sunk = 0.13 * down - 0.02;
          hold(); W.chest = [-12 + 4 * down, 8, 6]; W.head = [-10, -30, 8]; W.hipTurn = [0, -10, 0]; W.spine = [-4, 0, 3];
          if (spinning) { W.armR = { at: [-0.1, 1.98, 0.16], bend: [-1, 0.2, -0.4] }; W.armL = { at: [0.34, 1.02, 0.1], bend: [1, -0.3, -0.5] }; W.chest = [-4, 0, 0]; W.head = [-6, 0, 0]; }
          // (thrown out from him by the turning: all of her leans back from the middle of it)
          else { leanOn = true; leanPivot = 0.15; leftOf(yaw, side); leanQ.setFromAxisAngle(side, -(0.035 + 0.04 * down)); }
          a.hitIn -= dt;
          if (a.hitIn <= 0) {
            a.hitIn = 0.33; const c = V(a.C.x, a.C.y + 1, a.C.z);
            const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: 2.0, amount: phase2 ? 6 : 5, push: 7, lift: 2, from: me, falloff: false });
            if (hit.length) { drops(c, 10, 7); struckEye(hit, 0.3, null, 0); say('hit', { p: c.clone(), big: 0.4 }); }
            // (it is whoever plays that they have turned through: and they are taken)
            if (hit.includes(Pl) && foe === Pl && !Pl.felled && !a.done.tried) {
              a.done.tried = true;
              if (Pl.hold(me)) { heldP = Pl; grabLock = true; a.hp = Pl.pos.clone(); a.mk.on = false; a.mk.m.visible = false; vel.set(0, 0, 0); to('shove'); break; }
            }
          }
          if (Math.random() < dt * 22) drops(bodyAt(rnd(0.3), 0.2, -0.3), 1, 2);
          if (u >= 1) { partner.want = 0; mist(tmp2.copy(partner.at).setY(partner.at.y + 1).clone(), 10, 0.45, 1.2); a.mk.on = false; a.mk.m.visible = false; vel.x *= 0.3; vel.z *= 0.3; faceT(40); if (phase2) { fwdOf(yaw, laneWay); lane(me.pos, laneWay, 15, 1.3, 0.36, 2.4); } else mark(me.pos, 3.2, 0.34, 1.2); say('swing', { p: mid(), big: 0.9 }); to('out'); }
        } else if (a.stage === 'shove') {
          // (she puts them from her with one arm, not looking: a few paces back; and there they stay)
          if (!a.done.sh) {
            a.done.sh = true; a.away = V(a.hp.x - me.pos.x, 0, a.hp.z - me.pos.z).normalize(); a.hp2 = a.hp.clone().addScaledVector(a.away, 2.3); a.hp2.y = ground(a.hp2.x, a.hp2.z);
            const c = V(a.hp.x, a.hp.y + 1.1, a.hp.z); struckEye(true, 0.4, c, 0.07, 0.7, a.away.clone(), 0.5); drops(c, 8, 6); say('swing', { p: c, big: 0.8 });
          }
          w.feet.lerp(a.hp2, Math.min(1, dt * 8)); w.vel.set(0, 0, 0); w.grounded = false;
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(a.away.x * 0.45, 1, a.away.z * 0.45).normalize()); }
          else { lay(tmp3.set(a.away.x * 0.55, 1, a.away.z * 0.55), 'thrown', true); bind(true); }
          vel.set(0, 0, 0); snap = 40; emberWant = 1; fwdOf(yaw, fwd); leftOf(yaw, side);
          const lx = a.away.x * side.x + a.away.z * side.z, lz = a.away.x * fwd.x + a.away.z * fwd.z, arm = lx >= 0 ? 'armL' : 'armR';
          hold(); W[arm] = { at: [lx * 0.8, 1.32, lz * 0.8], bend: [lx >= 0 ? 1 : -1, -0.3, -0.3] }; W.head = [-4, -10, 0]; W.chest = [-6, 0, 0];
          eye(7.6, 2.3, 1.0, -4);
          if (a.s >= 0.45) to('feed');
        } else if (a.stage === 'feed') {
          // (she is done with him: her mouth at his throat; he pales as she is mended; and what is left of him she casts aside, and it is mist)
          w.feet.lerp(a.hp2, Math.min(1, dt * 12)); w.vel.set(0, 0, 0); w.grounded = false;
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(a.away.x * 0.2, 1, a.away.z * 0.2).normalize()); }
          else { const sw2 = 0.06 * Math.sin(a.s * 3.1); lay(tmp3.set(a.away.x * (0.62 + sw2) - a.away.z * 0.08 * Math.sin(a.s * 1.7), 1, a.away.z * (0.62 + sw2) + a.away.x * 0.08 * Math.sin(a.s * 1.7)), 'strain', true); bind(true); }
          if (!a.done.clf) { a.done.clf = true; a.cl = null; a.pf = null; }
          snap = 15; emberWant = 1; drink(); partner.sway = 0;
          if (a.s < 2.2) { const to = press(partner.at); partner.yaw += wrap(to - partner.yaw) * Math.min(1, dt * 11); } else vel.set(0, 0, 0);
          if (a.s > 0.15 && a.s < 2.0 && Math.random() < dt * 70) drawn(partner.at);
          if (!a.done.spurt && a.s >= 2.02) { a.done.spurt = true; spurt(partner.at); }
          if (a.s > 0.25 && a.s < 2.2) { life = Math.min(lifeMax, life + lifeMax * 0.02 * (dt / 1.95)); if (Math.random() < dt * 30) fx.spawn({ kind: 3, x: me.pos.x + rnd(0.4), y: me.pos.y + 0.3 + Math.random() * 1.4, z: me.pos.z + rnd(0.4), vx: 0, vy: 1.2, vz: 0, life: 0.6, size: [0.045, 0.045], colour: [0.9, 0.03, 0.06], drag: 0.5 }); }
          if (!a.done.fed && a.s >= 0.25) { a.done.fed = true; hud?.fed(true); later(2.0, () => hud?.fed(false)); say('feed', { p: mid() }); }
          if (a.s >= 2.2) {
            // (cast aside: flung from her by the arm, and gone as it goes)
            if (!a.done.cast) { a.done.cast = true; partner.want = 0; leftOf(yaw, side); a.fling = side.clone().multiplyScalar(-1); mist(tmp2.copy(partner.at).setY(partner.at.y + 1).clone(), 9, 0.4, 1.4); say('mist', { p: partner.at.clone(), big: 0.5 }); }
            partner.at.addScaledVector(a.fling, dt * 4.5); partner.sway = 0.8;
            W.armR = { at: [-0.78, 1.2, 0.1], bend: [-1, -0.2, -0.3] }; W.armL = { at: [0.14, 1.1, 0.2], bend: [1, -0.5, -0.3] }; W.head = [-6, 0, 0]; W.chest = [-4, -16, 0]; sunk = 0; snap = 26;
          }

          close(partner.at, a.s / 2.65);
          if (a.s >= 2.65) { a.cut = true; to('claim'); }
        } else if (a.stage === 'claim') {
          // (and she comes for them: unhurried, her hand out to be taken)
          w.feet.lerp(a.hp2, Math.min(1, dt * 12)); w.vel.set(0, 0, 0); w.grounded = false;
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(a.away.x * 0.15, 1, a.away.z * 0.15).normalize()); }
          else { const lf = smooth(a.s, 0.2, 0.7); lay(tmp3.set(a.away.x * lerp(0.62, 0.12, lf), 1, a.away.z * lerp(0.62, 0.12, lf)), lf < 0.5 ? 'strain' : 'dance', true); bind(lf < 0.6); if (lf > 0.6) carry.handOn = true; }
          const gx = a.hp2.x - a.away.x * 0.52, gz = a.hp2.z - a.away.z * 0.52, far2 = Math.hypot(gx - me.pos.x, gz - me.pos.z), k = smooth(a.s, 0.1, 0.6);
          if (far2 > 0.05) { const sp2 = Math.min(far2 / Math.max(dt, 1e-3), 5.5); vel.x = ((gx - me.pos.x) / far2) * sp2; vel.z = ((gz - me.pos.z) / far2) * sp2; } else vel.set(0, 0, 0);
          yaw += wrap(Math.atan2(a.away.x, a.away.z) - yaw) * Math.min(1, dt * 9); snap = 10; emberWant = 1;
          W.armR = { at: [-0.2, lerp(0.9, 1.34, k), lerp(0.14, 0.62, k)], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.2, 1.05, 0.22], bend: [1, -0.5, -0.3] }; W.head = [4, 0, 6]; W.chest = [4, 0, 0];
          eye(5.4, 2.0, 1.0, -6, 0.22, 0.8);
          if ((far2 < 0.12 && a.s > 0.45) || a.s > 1.2) {
            a.C.set((me.pos.x + Pl.pos.x) / 2, 0, (me.pos.z + Pl.pos.z) / 2); a.R = clamp(Math.hypot(me.pos.x - Pl.pos.x, me.pos.z - Pl.pos.z) / 2, 0.25, 1.2);
            a.ph0 = Math.atan2(me.pos.x - a.C.x, me.pos.z - a.C.z); say('swing', { p: mid(), big: 0.8 }); to('pair');
          }
        } else if (a.stage === 'pair') {
          // Her dance. Close: her left arm round them, their hand held high in her right; she over them, and they bent back
          // from her. Twice round, in three; and in the middle of it she lays them back over her arm, and bends over
          // them, her mouth near their throat, and holds it; and brings them up, and round, and away.
          const dur = 2.9, u = clamp(a.s / dur, 0, 1), dip = smooth(u, 0.47, 0.58) * (1 - smooth(u, 0.74, 0.83));
          const prog = u < 0.5 ? 1.3 * ease(u / 0.5) : u < 0.8 ? 1.3 + 0.08 * ((u - 0.5) / 0.3) : 1.38 + 0.62 * ease((u - 0.8) / 0.2);
          const beat = (a.s / BT) % 3, b1 = beat < 1.5 ? beat : beat - 3, down = Math.exp(-(b1 * b1) / 0.2) * (1 - dip);
          const r = lerp(lerp(a.R, 0.25, smooth(u, 0, 0.2)), DIP.r, HOLDS.waltz ? dip : 0), ph = a.ph0 + TAU * prog;
          a.C.y = ground(a.C.x, a.C.z); off(ph, tmp2, r);
          const tg = HOLDS.waltz ? DIP.side * dip : 0;
          vel.x = (a.C.x + tmp2.x + Math.cos(ph) * tg - me.pos.x) / Math.max(dt, 1e-3); vel.z = (a.C.z + tmp2.z - Math.sin(ph) * tg - me.pos.z) / Math.max(dt, 1e-3); yaw = ph + Math.PI;
          w.feet.set(a.C.x - tmp2.x, ground(a.C.x - tmp2.x, a.C.z - tmp2.z) + 0.04 * (1 - down) - 0.12 * dip, a.C.z - tmp2.z); w.vel.set(0, 0, 0); w.grounded = false;
          // (they lie back from her: a little, as they turn; all the way, over her arm)
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(-tmp2.x / r * (0.32 + 1.5 * dip), 1, -tmp2.z / r * (0.32 + 1.5 * dip)).normalize()); }
          else { lay(tmp3.set(-tmp2.x / r * (0.3 + DIP.back * dip), 1, -tmp2.z / r * (0.3 + DIP.back * dip)), 'dance', true); carry.dip = dip; carry.handOn = true; leftOf(yaw, side); carry.side = 1; }
          snap = 14; emberWant = 1; sunk = 0.1 * down + 0.2 * dip + (HOLDS.waltz ? DIP.sunk * dip : 0);
          W.armR = { at: [lerp(-0.36, -0.44, dip), lerp(1.5, 1.18, dip), lerp(0.4, 0.5, dip)], bend: [-1, -0.5, -0.1] }; W.armL = { at: [0.2, lerp(1.2, 1.02, dip), lerp(0.6, 0.66, dip)], bend: [1, -0.7, 0.2] };
          W.chest = [8 + 24 * dip, 6, 4]; W.spine = [4 + 10 * dip, 0, 0]; W.head = [8 + 18 * dip, -20 + 12 * dip, 8]; W.hipTurn = [0, -8, 0];
          // (HOLDS: in the dip her head goes down past his to the side of his neck, not to his face)
          if (HOLDS.waltz) { W.head = [8 + DIP.head * dip, -20 - 16 * dip, 8 + 18 * dip]; W.neck = [12 * dip, -12 * dip, 10 * dip]; W.chest = [8 + DIP.chest * dip, 6 - 6 * dip, 4 + 6 * dip]; W.spine = [4 + DIP.spine * dip, 0, 0]; }
          // (she over them: all of her leans in to them, not out)
          leanOn = true; leanPivot = 0.15; leftOf(yaw, side);
          if (HOLDS.waltz) { fwdOf(yaw, fwd); tmp3.copy(side).multiplyScalar(Math.cos(DIP.tilt * dip)).addScaledVector(fwd, Math.sin(DIP.tilt * dip)).normalize(); leanQ.setFromAxisAngle(tmp3, 0.05 + DIP.lean * dip); }
          else leanQ.setFromAxisAngle(side, 0.05 + 0.1 * dip);
          if (!a.done.dip && dip > 0.9) { a.done.dip = true; say('pin', { p: mid() }); struckEye(true, 0, bodyAt(0, 1.3, 0.5, V()), 0.06, 0.5); }
          if (dip > 0.6 && Math.random() < dt * 14) drops(bodyAt(0, 1.35, 0.5, V()), 1, 1.2);
          eye(lerp(4.4, 3.3, dip), lerp(1.7, 1.4, dip), 1.1, -8 - 5 * dip, 0.34);
          if (u >= 1) { a.tp = Pl.pos.clone(); a.tp.y = ground(a.tp.x, a.tp.z); a.out = V(a.tp.x - me.pos.x, 0, a.tp.z - me.pos.z).normalize(); vel.set(0, 0, 0); say('lunge', { p: mid() }); struckEye(true, 0, mid(V()), 0.07, 0.7, V(a.out.x * 0.25, 1, a.out.z * 0.25).normalize(), 0.65); to('toss'); }
        } else if (a.stage === 'toss') {
          // (and up: thrown from her hands, to hang over her; the eye goes back)
          const u = clamp(a.s / 0.55, 0, 1), h = 5.2 * (1 - (1 - u) * (1 - u));
          w.feet.set(a.tp.x + a.out.x * 1.6 * u, a.tp.y + h, a.tp.z + a.out.z * 1.6 * u); w.vel.set(0, 0, 0); w.grounded = false;
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(a.out.x, 0.25, a.out.z).normalize()); }
          else lay(tmp3.set(a.out.x * lerp(0.5, 1, u), lerp(1.1, 0.25, ease(u)), a.out.z * lerp(0.5, 1, u)), 'thrown', true, 22);
          wide();
          faceT(12); snap = 30; W.armR = { at: [-0.2, 2.0, 0.34], bend: [-1, 0.2, -0.3] }; W.armL = { at: [0.34, 1.7, 0.3], bend: [1, 0.2, -0.3] }; W.chest = [-16, 0, 0]; W.head = [-24, 0, 0];
          if (HOLDS.waltz) { W.armR = { at: [-0.16, lerp(1.5, 2.02, ease(u)), lerp(0.5, 0.3, u)], bend: [-1, 0.2, -0.3] }; W.armL = { at: [0.4, lerp(1.3, 1.6, ease(u)), lerp(0.45, 0.2, u)], bend: [1, -0.2, -0.4] }; W.chest = [-16, 8, 0]; W.head = [-24, 6, 0]; }
          if (u >= 1) { a.n = 0; a.next = 0; a.hang = w.feet.clone(); to('pierce'); }
        } else if (a.stage === 'pierce') {
          // (what she has drunk, up out of the ground about them, and through them: from every side, one after another)
          w.feet.copy(a.hang); w.feet.y += 0.08 * Math.sin(a.s * 5); w.vel.set(0, 0, 0); w.grounded = false;
          if (!HOLDS.waltz) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(a.out.x, 0.25, a.out.z).normalize()); }
          else {
            // (each spear strikes him about a tenth of a second after it is out of the ground: he is jolted along it, and swings back)
            a.kv = a.kv ?? V(); a.jolts = a.jolts ?? [];
            for (const jt of a.jolts) if (!jt.done && a.s >= jt.at) { jt.done = true; a.kv.addScaledVector(jt.dir, 0.55); carry.jolt = 1; }
            a.kv.multiplyScalar(Math.exp(-dt * 5));
            lay(tmp3.set(a.out.x + a.kv.x, 0.25 + 0.15 * Math.sin(a.s * 2.3) + a.kv.y, a.out.z + a.kv.z), 'pierced', true);
          }
          wide();
          faceT(8); snap = 12; emberWant = 1; const beatK = Math.exp(-Math.pow(((a.s - a.next + 0.14) / 0.14) % 1 - 0.1, 2) / 0.03);
          W.armR = { at: [-0.46, 1.5 + 0.3 * beatK, 0.3], bend: [-1, 0.1, -0.4] }; W.armL = { at: [0.46, 1.5 + 0.3 * beatK, 0.3], bend: [1, 0.1, -0.4] }; W.chest = [-12, 0, 0]; W.head = [-26, 0, 0];
          // (HOLDS: she conducts each spear up out of the ground, now with the one hand and now the other, turned to it)
          if (HOLDS.waltz) { const lead = (a.n % 2) ? 1 : -1, up2 = beatK, rest = 1 - beatK; W.armR = { at: [-0.4 - 0.12 * (lead < 0 ? up2 : 0), 1.3 + (lead < 0 ? 0.62 * up2 : 0.12 * rest), 0.34], bend: [-1, 0.1, -0.4] }; W.armL = { at: [0.38 + 0.12 * (lead > 0 ? up2 : 0), 1.22 + (lead > 0 ? 0.62 * up2 : 0.12 * rest), 0.3], bend: [1, 0.1, -0.4] }; W.chest = [-12, 14 * lead * up2, 4 * lead]; W.head = [-26, 10 * lead * up2, 0]; W.hipTurn = [0, 6 * lead * up2, 0]; }
          if (a.n < 8 && a.s >= a.next) {
            const st = streams.find((x) => !x.job && !x.root && !x.gone) ?? streams[a.n % SN], an = a.n * 2.4 + rnd(0.4), rr = 4.2 + rnd(0.8);
            const root = V(a.hang.x + Math.cos(an) * rr, 0, a.hang.z + Math.sin(an) * rr); root.y = ground(root.x, root.z) + 0.05;
            const m2 = V(a.hang.x, a.hang.y + 0.9, a.hang.z), past = m2.clone().sub(root).normalize().multiplyScalar(1.7).add(m2);
            st.root = root; st.gone = false; st.job = { kind: 'pierce', t: 0, tell: 0, at: past, mid: m2, hit: false }; st.fresh = true; st.tip.copy(root); st.tipV.set(0, 0, 0); st.c1.copy(root); st.c2.copy(root); st.k = 0.3;
            mark(root, 0.7, 0.3); if (HOLDS.waltz) { (a.jolts = a.jolts ?? []).push({ at: a.s + 0.1, dir: m2.clone().sub(root).normalize() }); } a.n++; a.next = a.s + 0.14;
          }
          if (a.n >= 8 && a.s >= a.next + 0.5) to('drop');
        } else if (a.stage === 'drop') {
          // (and they fall)
          if (!a.done.drop) { a.done.drop = true; const c = V(a.hang.x, a.hang.y + 0.9, a.hang.z); if (Pl.held) { Pl.takes({ kind: 'blow', phenomenon: 'blood', amount: 6 * MIGHT, at: me.pos, dir: a.out.clone(), push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(a.out.x * 3, -5, a.out.z * 3); if (HOLDS.waltz) { carry.untilLand = 1.6; carry.land = 'lie'; } } heldP = null; grabLock = false; carry.hold = 0.3; drops(c, 34, 11); mist(c, 6, 0.7); struckEye(true, 0.8, c, 0.13, 1); say('bloom', { p: c }); }
          if (a.s < 0.55) wide();
          if (HOLDS.waltz && carry.untilLand > 0) lay(tmp3.set(a.out.x, 0.16, a.out.z), 'thrown', true);
          faceT(5); snap = 8; const k = smooth(a.s, 0.1, 0.4) * (1 - smooth(a.s, 0.6, 0.85));
          sunk = 0.22 * k; W.head = [12 * k, 0, 0]; W.armR = { at: [-0.46, 0.84, 0.16], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.4, 0.86, 0.02], bend: [1, -0.2, -0.6] };
          if (a.s > 0.95) end(0.2);
        } else if (a.stage === 'out') {
          // (turned out of his hand: once round, her arm out low and the other over her head)
          snap = 40; emberWant = 1; const u = clamp(a.s / 0.36, 0, 1);
          yaw += dt * (TAU / 0.36) * (u < 1 ? 1 : 0); if (phase2) bladeWant = 1;
          W.armR = { at: [-0.7, 1.02, 0.22], bend: [-1, -0.5, -0.2] }; W.armL = { at: [0.2, 1.72, 0.12], bend: [1, 0.3, -0.5] }; W.chest = [8, 0, -6]; W.head = [-4, 30, 0];
          if (!a.done.out && a.s >= 0.3) {
            a.done.out = true; const c = mid(V());
            if (phase2) { yaw = Math.atan2(laneWay.x, laneWay.z); crescent(bodyAt(0, 1.2, 0.6, V()), laneWay, { roll: -0.25, hurt: 12 }); struckEye(foe === you, 0, bodyAt(0, 1.3, 1.2, V()), 0.06, 0.6, laneWay.clone(), 0.45); }
            else { const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: 3.2, amount: 10, push: 13, lift: 4, from: me, falloff: false }); if (hit.length) { drops(c, 18, 9); struckEye(hit, 0.5, c, 0.08, 0.8, toFoe(), 0.9); say('hit', { p: c.clone() }); } }
            body.ghost();
          }
          if (a.s >= 0.42) to('bow');
        } else if (a.stage === 'bow') {
          // (and a curtsey to where he was)
          faceT(5); snap = 8; const k = smooth(a.s, 0.0, 0.3) * (1 - smooth(a.s, 0.45, 0.7));
          sunk = 0.22 * k; W.head = [12 * k, 0, 0]; W.armR = { at: [-0.46, 0.84, 0.16], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.4, 0.86, 0.02], bend: [1, -0.2, -0.6] };
          if (a.s > 0.7) end(0.15);
        }
        break;
      }
      // ---- aloft. She goes over backward, heels over head, away from them; her wings open; and she hangs on them, her
      // cup in her hand ----
      case 'takeoff': {
        if (a.stage === 'start') { say('tell', { p: me.pos.clone() }); to('crouch'); }
        if (a.stage === 'crouch') {
          faceT(10); snap = 14; const k = smooth(a.s, 0, 0.26);
          sunk = 0.36 * k; W.chest = [20 * k, 0, 0]; W.head = [-10 * k, 0, 0]; W.armR = { at: [-0.36, 0.9, -0.28 * k], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.36, 0.9, -0.28 * k], bend: [1, -0.2, -0.6] };
          // (BODY: each arm its own as she crouches: the right swung back low past her hip, the left after it and higher,
          // her chest turned a little with them and over her knees, her head up on them)
          // (begun from the share of it a string's recovery already leant her into, `a.k0`; sunk and timing as they were)
          if (BODY.takeoff) { const k0 = a.k0 ?? 0, k = k0 + (1 - k0) * smooth(a.s, 0, 0.26), k2 = k0 + (1 - k0) * smooth(a.s, 0.04, 0.26); W.armR = { at: [-0.4, 0.86 - 0.04 * k, 0.12 - 0.44 * k], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.3, 1.0 - 0.08 * k2, 0.18 - 0.3 * k2], bend: [1, -0.3, -0.5] }; W.chest = [24 * k, 8 * k, 0]; W.spine = [8 * k, 0, 0]; W.head = [-16 * k, -6 * k, 0]; }
          if (a.s >= 0.2) {
            // (TAKEOFF_KEYS: where the crouch leaves each arm, the first key of its way up)
            if (TAKEOFF_KEYS) for (let j = 0; j < 3; j++) { offAR[0][1][j] = W.armR.at[j]; offBR[0][1][j] = W.armR.bend[j]; offAL[0][1][j] = W.armL.at[j]; offBL[0][1][j] = W.armL.bend[j]; }
            fwdOf(yaw, fwd); vel.set(-fwd.x * 10.5, 9.8, -fwd.z * 10.5); grounded = false; body.ghost(); say('lunge', { p: me.pos.clone() }); to('flip');
          }
        } else if (a.stage === 'flip') {
          // (over backward, once, her knees drawn up, her arms thrown back over her head)
          const u = clamp(a.s / 0.64, 0, 1); snap = 24;
          leanOn = true; leanPivot = 1.0; leftOf(yaw, side); leanQ.setFromAxisAngle(side, -TAU * (u * u * (3 - 2 * u)));
          const tuck = Math.sin(Math.PI * u); sunk = 0.2 * tuck;
          W.armR = { at: [-0.26, lerp(1.2, 1.9, tuck), lerp(0.1, -0.24, tuck)], bend: [-1, 0.3, -0.5] }; W.armL = { at: [0.26, lerp(1.2, 1.9, tuck), lerp(0.1, -0.24, tuck)], bend: [1, 0.3, -0.5] }; W.chest = [-22 * tuck, 0, 0]; W.head = [-16 * tuck, 0, 0];
          // (BODY: thrown back over her head one after the other, the left a breath behind the right, each from before her)
          if (BODY.takeoff) {
            // (and over the last of it carried to where her stance aloft has them, the cup's hand before her breast, so that nothing turns over as she rises)
            const tl = Math.sin(Math.PI * clamp(u - 0.07, 0, 1)), e = smooth(u, 0.72, 1);
            W.armR = { at: [lerp(-0.3, -0.34, e), lerp(0.8, 1.94, tuck) + 0.1 * e, lerp(-0.28, -0.26, tuck) + 0.42 * e], bend: [-1, lerp(0.3, -0.4, e), -0.5] };
            // (TAKEOFF_WIDE: her left hand goes up out to her side and not close by her shoulder, where its elbow folded tight and turned
            // over in a frame; once, on its way up (over its first 0.57, till it is over her head), and not again as it comes down)
            W.armL = { at: [lerp(0.26, 0.2, e) + TAKEOFF_WIDE * Math.sin(Math.PI * clamp(u / 0.57, 0, 1)), lerp(lerp(1.2, 1.86, tl), 1.24, e), lerp(lerp(0.1, -0.22, tl), 0.3, e)], bend: [1, lerp(0.3, -0.7, e), lerp(-0.5, -0.2, e)] }; W.chest = [-22 * tuck, 6 * (tuck - tl), 0];
          }
          // (TAKEOFF_KEYS: each hand carried from where the crouch left it along its own keys, the right first, the left a
          // breath after, and given over to what is written above by the end of its 0.2 s (eased in by the square))
          if (TAKEOFF_KEYS) {
            const sR = a.s / 0.2, sL = Math.max(0, a.s - 0.045) / 0.2;
            if (sR < 1) { const ka = flow(lagged(sR, 0.1), offAR, keyTA), kb = flow(lagged(sR, 0.1), offBR, keyTB), m = smooth01(sR), w = m * m; for (let j = 0; j < 3; j++) { W.armR.at[j] = lerp(ka[j], W.armR.at[j], w); W.armR.bend[j] = lerp(kb[j], W.armR.bend[j], w); } }
            if (sL < 1) { const ka = flow(lagged(sL, 0.15), offAL, keyTA), kb = flow(lagged(sL, 0.15), offBL, keyTB), m = smooth01(sL), w = m * m; for (let j = 0; j < 3; j++) { W.armL.at[j] = lerp(ka[j], W.armL.at[j], w); W.armL.bend[j] = lerp(kb[j], W.armL.bend[j], w); } }
          }
          a.gh = (a.gh ?? 0) - dt; if (a.gh <= 0) { a.gh = 0.08; body.ghost(); }
          if (u >= 1) {
            flight.on = true; flight.h = Math.max(0.5, me.pos.y - ground(me.pos.x, me.pos.z)); flight.hWant = 3.3; flight.left = 4 + Math.floor(Math.random() * 3);
            // (DIVE_EASE: not stopped dead here; her going back is drawn out of her over the rise, to the same ground)
            if (DIVE_EASE === 'old') { vel.x *= 0.3; vel.z *= 0.3; }
            const p = mid(V()); bats(p, 14, 6, 0.6); say('mist', { p, big: 0.8 }); to('rise');
          }
        } else {
          faceT(6); snap = 9;
          // (DIVE_EASE: what she still goes back by is drawn out of her over the rise, where it was cut to three tenths in a frame:
          // the ground she covers from there till she is still is the same, 1.7 m, and she has nearly done by the rise's end)
          if (DIVE_EASE !== 'old') { const f = Math.exp(-dt * DIVE_EASE.rise); vel.x *= f; vel.z *= f; }
          if (a.s >= 0.55) end(0.2);
        }
        break;
      }
      // ---- the snare: her blood thrown at them to take hold. Reared and alight a moment; then at where they stand.
      // Missed, it is drawn back, and she is open a while. Having them, it winds about them, lifts them, wrings them;
      // and then they are hers: drawn through the air to her and onto her claws, or swung over her and down the other
      // side. The eye is taken as it is for her dance ----
      case 'snare': {
        const Pl = you, w = theirWalker;
        bloodT = 0.4; emberWant = 1;
        if (a.stage === 'start') {
          a.st = streams.find((x) => !x.job && !x.root && !x.gone) ?? streams[0];
          a.st.job = { kind: 'snare', t: 0, tell: 0.36, at: tMid(V()), held: false, rx: rnd(2.2), rz: -0.4, ry: 3 + Math.random(), curl: rnd(2.5) };
          say('tell', { p: me.pos.clone() }); to('rear');
        }
        const j = a.st.job?.kind === 'snare' ? a.st.job : null;
        if (a.stage === 'rear') {
          faceT(9); snap = 14; const k = smooth(a.s, 0, 0.35);
          W.armL = { at: [0.3, 1.5 + 0.4 * k, 0.1 - 0.2 * k], bend: [1, 0.1, -0.5] }; W.armR = { at: [-0.4, 1.0, -0.1], bend: [-1, -0.2, -0.6] }; W.chest = [-8 * k, -18 * k, 0]; W.head = [-4, 0, 0];
          if (j && j.t < j.tell - 0.14) tMid(j.at);
          if (a.s >= 0.36) { say('lunge', { p: mid() }); to('throw'); }
        } else if (a.stage === 'throw') {
          snap = 34; W.armL = { at: [0.14, 1.36, 0.8], bend: [1, -0.4, 0.1] }; W.armR = { at: [-0.46, 0.95, -0.2], bend: [-1, -0.2, -0.6] }; W.chest = [12, 16, 0];
          if (!a.done.tried && a.s >= 0.13) {
            a.done.tried = true;
            if (j && foe === Pl && !Pl.felled && a.st.tip.distanceTo(tMid(tmp2)) < 1.7 && Pl.hold(me)) {
              heldP = Pl; grabLock = true; j.held = true; a.hp = Pl.pos.clone(); a.way = Math.random() < 0.5 ? 'reel' : 'slam';
              const c = tMid(V()); struckEye(foe === you, 0.5, c, 0.08, 0.8, toFoe(), 0.4); drops(c, 12, 7); say('pin', { p: c }); to('wring'); break;
            }
          }
          if (a.s >= 0.5) { if (j && a.st.job === j) a.st.job = null; to('miss'); }
        } else if (a.stage === 'miss') {
          snap = 7; sunk = 0.1; W.head = [10, 0, 0]; open = true; if (a.s >= 0.45) end(0.1);
        } else if (a.stage === 'done') {
          snap = 8; const k = smooth(a.s, 0, 0.18) * (1 - smooth(a.s, 0.25, 0.4)); sunk = 0.12 * k; W.head = [6 * k, 0, 0];
          // (THROW_DONE: the claw swung on through and down to her ease, the springs firm through the swing and easing after it)
          if (THROW_DONE && a.way === 'reel') { W.armR = { at: flow(a.s, THROW_DONE_AT, keyTA), bend: flow(a.s, THROW_DONE_BEND, keyTB) }; snap = lerp(30, 8, smooth(a.s, 0.08, 0.3)); }
          if (a.s >= 0.4) end(0.1);
        } else {
          if (!Pl.held || !j) { if (j && a.st.job === j) a.st.job = null; dropHeld(); end(0.3); break; }
          const m2 = () => tmp2.set(w.feet.x, w.feet.y + 1.0, w.feet.z);
          if (a.stage === 'wring') {
            // (lifted, and wrung: three times)
            a.lift = a.lift ?? V(a.hp.x, a.hp.y + 2.2, a.hp.z);
            w.feet.lerp(a.lift, Math.min(1, dt * 7)); w.vel.set(0, 0, 0); w.grounded = false;
            faceT(8); snap = 12; const sq = Math.exp(-Math.pow(((a.s % 0.3) - 0.1) / 0.06, 2));
            if (!HOLDS.snare) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set(0.25 * Math.sin(a.s * 9), 1, 0.25 * Math.cos(a.s * 7)).normalize()); }
            else {
              // (his line along the stream that has him, his head to her hand; wrung about it with each squeeze)
              tmp3.copy(cupAt).sub(m2()); const pl = tmp3.length() || 1; tmp3.multiplyScalar(1 / pl); leftOf(yaw, side);
              tmp3.addScaledVector(side, 0.22 * sq * Math.sin(a.s * 21)).addScaledVector(UP, 0.12 * Math.sin(a.s * 5.3));
              lay(tmp3, 'wrung', true); carry.jolt = Math.max(carry.jolt, 0.6 * sq);
            }
            W.armL = { at: [0.16, 1.5 + 0.1 * sq, 0.5 - 0.14 * sq], bend: [1, -0.3, 0.1] }; W.armR = { at: [-0.4, 1.0, -0.1], bend: [-1, -0.2, -0.6] }; W.chest = [-4, 10, 0]; W.head = [-10, 0, 0];
            // (HOLDS: all of her into each wringing: her hips and her chest turned against her hand, sunk, the other hand a fist to her side)
            if (HOLDS.snare) { W.armL = { at: [0.2 - 0.06 * sq, 1.46 + 0.08 * sq, 0.52 - 0.26 * sq], bend: [1, -0.4, 0.1] }; W.armR = { at: [-0.36, 0.96 + 0.08 * sq, -0.16 - 0.08 * sq], bend: [-1, -0.2, -0.6] }; W.chest = [-4 + 8 * sq, 10 - 22 * sq, -4 * sq]; W.hipTurn = [0, 8 * sq, 0]; W.head = [-10 + 4 * sq, 6 * sq, 0]; sunk = 0.04 + 0.1 * sq; }
            const n3 = Math.floor(a.s / 0.3);
            if (n3 > (a.sq ?? 0) && n3 <= 3) { a.sq = n3; const c = m2().clone(); Pl.takes({ kind: 'blow', phenomenon: 'blood', amount: 3 * MIGHT, at: c, dir: UP.clone(), push: 0, lift: 0, from: me }); drops(c, 8, 5); struckEye(Pl === you, 0.25, null, 0); say('spear', { p: c }); }
            j.at.copy(m2()); eyeHeld(a, Pl, 8, 2.8, 1.8, -4);
            if (a.s >= 1.05) { a.p0 = w.feet.clone(); to(a.way); }
          } else if (a.stage === 'reel') {
            // (drawn to her through the air, onto her claws)
            const u = clamp(a.s / 0.32, 0, 1), e2 = u * u; fwdOf(yaw, fwd);
            w.feet.set(lerp(a.p0.x, me.pos.x + fwd.x * 1.0, e2), lerp(a.p0.y, me.pos.y + 0.3, e2), lerp(a.p0.z, me.pos.z + fwd.z * 1.0, e2)); w.vel.set(0, 0, 0); w.grounded = false; carry.on = true;
            // (HOLDS: drawn to her head first along the stream, his head to her hand)
            if (HOLDS.snare) { tmp3.copy(cupAt).sub(m2()); if (tmp3.lengthSq() < 0.04) tmp3.set(-fwd.x, 0.3, -fwd.z); lay(tmp3, 'wrung', true); }
            snap = 30; W.armR = THROW_DONE ? { at: flow(u, THROW_REEL, keyTA), bend: flow(clamp((u - 0.7) / 0.3, 0, 1), THROW_BEND, keyTB) } : { at: [-0.5, 1.5, -0.3], bend: [-1, 0.2, -0.6] }; W.armL = { at: [0.1, 1.3, 0.4], bend: [1, -0.4, 0] }; W.chest = [-6, -30, 0];
            j.at.copy(m2()); eyeHeld(a, Pl, 7, 2.4, 1.2, -6);
            if (u >= 1) {
              const c = m2().clone(), dir = V(fwd.x, 0.35, fwd.z).normalize();
              Pl.takes({ kind: 'blow', phenomenon: 'blood', amount: 10 * MIGHT, at: me.pos, dir: dir.clone(), push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(fwd.x * 11, 6, fwd.z * 11);
              heldP = null; grabLock = false; carry.hold = 0.3; a.st.job = null; drops(c, 26, 10); struckEye(true, 0.7, c, 0.12, 1, dir.clone(), 0.5); say('hit', { p: c, big: 1 });
              if (HOLDS.snare) { lay(tmp3.set(-fwd.x, 0.5, -fwd.z), 'thrown', true); carry.untilLand = 1.4; carry.land = 'lie'; }
              if (!THROW_DONE) { W.armR = { at: [-0.1, 1.2, 0.8], bend: [-1, -0.3, 0.1] }; snap = 46; } to('done');
            }
          } else {
            // (swung over her, and down the other side)
            const u = clamp(a.s / 0.5, 0, 1), th = Math.PI * (u * u * (3 - 2 * u)), dx = a.p0.x - me.pos.x, dz = a.p0.z - me.pos.z, dl = Math.hypot(dx, dz) || 1, R = Math.max(3.2, dl);
            const x = me.pos.x + (dx / dl) * R * Math.cos(th), z = me.pos.z + (dz / dl) * R * Math.cos(th), gy = ground(x, z);
            w.feet.set(x, Math.max(gy, lerp(a.p0.y, gy, u) + Math.sin(th) * 4.2), z); w.vel.set(0, 0, 0); w.grounded = false;
            if (!HOLDS.snare) { carry.on = true; carry.want.setFromUnitVectors(UP, tmp3.set((dx / dl) * Math.cos(th), 0.4, (dz / dl) * Math.cos(th)).normalize()); }
            // (HOLDS: his head to her hand over all of the arc, so that he comes down head first beside her)
            else { tmp3.copy(cupAt).sub(tmp2.set(x, w.feet.y + 1.0, z)); if (tmp3.lengthSq() < 0.04) tmp3.set(-(dx / dl), 0.3, -(dz / dl)); lay(tmp3, 'thrown', true, 40); }
            { const dy3 = wrap(Math.atan2(x - me.pos.x, z - me.pos.z) - yaw) * Math.min(1, dt * 16), most3 = (TURN_MOST * Math.PI / 180) * dt; yaw += HOLDS.snare ? clamp(dy3, -most3, most3) : dy3; } snap = 26;
            W.armL = { at: [0.2, lerp(1.2, 1.95, Math.sin(th)), 0.4], bend: [1, 0.2, -0.3] }; W.armR = { at: [-0.44, 1.0, -0.2], bend: [-1, -0.2, -0.6] }; W.chest = [-10 * Math.sin(th), 0, 0];
            j.at.copy(m2()); eyeHeld(a, Pl, 11, 4.2, 2.4, 4, 0.14);
            if (u >= 1) {
              const c = V(x, gy + 0.5, z);
              Pl.takes({ kind: 'blow', phenomenon: 'blood', amount: 12 * MIGHT, at: c.clone().setY(gy + 3), dir: V(0, -1, 0), push: 0, lift: 0, from: me }); Pl.release(me); w.vel.set(0, 0, 0);
              heldP = null; grabLock = false; carry.hold = 0.35; a.st.job = null; drops(c, 34, 11); mist(c, 6, 0.7); struckEye(true, 0.9, c, 0.13, 1); say('land', { p: c, big: 1 }); say('bloom', { p: c }); to('done');
              // (HOLDS: down, he lies where he was slammed and is not stood up tilted)
              if (HOLDS.snare) { carry.land = 'lie'; carry.hold = 0; }
            }
          }
        }
        break;
      }
      // ---- aloft, and herself down at them: she draws up, and is through where they stand with her claws, low over
      // the floor; and up again beyond them ----
      case 'dive': {
        if (a.stage === 'start') { say('tell', { p: me.pos.clone() }); a.hits = new Set(); to('aim'); }
        emberWant = 1;
        if (a.stage === 'aim') {
          faceT(10); snap = 12; const k = smooth(a.s, 0, 0.3);
          W.armR = { at: [-0.5, 1.7, -0.3 * k], bend: [-1, 0.3, -0.5] }; W.armL = { at: [0.5, 1.7, -0.3 * k], bend: [1, 0.3, -0.5] }; W.chest = [-14 * k, 0, 0]; W.head = [10 * k, 0, 0];
          // (BODY: drawn up and back on her wings, her claw hand high behind her shoulder, the cup held in to her breast;
          // and over the last of it the gather tightens to the going: her chest curled forward over it, her knees drawn
          // up, the claw drawn further back; her head on them all through, bent down to them as they are below her)
          if (BODY.dive) {
            const g = smooth(a.s, 0.16, 0.32), bd = reachDown();
            W.armR = { at: [lerp(-0.36, -0.46, k), lerp(1.0, 1.8, k) - 0.08 * g, lerp(0.16, -0.26, k) - 0.12 * g], bend: [-1, 0.3, -0.5] };
            W.armL = { at: [lerp(0.2, 0.17, k), lerp(1.24, 1.32, k) - 0.06 * g, lerp(0.3, 0.24, k) - 0.06 * g], bend: [1, -0.6, -0.1] };
            W.chest = [-14 * k + 22 * g + 0.3 * bd, -10 * k + 6 * g, 0]; W.spine = [-5 * k + 10 * g, 0, 0]; W.head = [8 * k + 0.4 * bd - 6 * g, 6 * k, 0];
            sunk = 0.12 * g;
          }
          if (a.s >= 0.32) { const L = lead(Math.min(0.6, flatTo(foe) / 32), 0.6, tmp3); a.dir = V(L.x - me.pos.x, 0, L.z - me.pos.z); a.low = clamp(T.y - ground(T.x, T.z), 0.3, 14); a.far = Math.min(36, a.dir.length() + 8); a.dir.normalize(); a.h0 = Math.max(flight.h, 2.5); a.gone = 0; was.copy(me.pos); body.ghost(); say('lunge', { p: me.pos.clone() }); to('go'); }
        } else if (a.stage === 'go') {
          const u = clamp(a.gone / a.far, 0, 1), goneWas = a.gone; a.gone += 32 * dt; snap = 40;
          // (DIVE_EASE: over her last frames of it she is eased down, as her lunge is, so that she does not stop dead in the
          // air; where she has got to is still counted at 32 m/s, so the swoop's height and its end fall on the same frames)
          let sp = 32;
          if (DIVE_EASE !== 'old') { const left = Math.ceil((a.far - goneWas) / (32 * dt) - 1e-6), n = DIVE_EASE.frames; if (left <= n || a.dj) a.dj = Math.max(a.dj ?? 0, Math.min(n, n - left + 1)); if (a.dj) sp = 32 - (32 - DIVE_EASE.end) * smooth01(a.dj / n); }
          vel.x = a.dir.x * sp; vel.z = a.dir.z * sp; yaw = Math.atan2(a.dir.x, a.dir.z);
          flight.h = flight.hWant = lerp(a.h0, a.low ?? 0.3, Math.sin(Math.PI * u));
          if (!BODY.dive) { W.armR = { at: [-0.3, 1.45, 0.85], bend: [-1, -0.3, 0.1] }; W.armL = { at: [0.3, 1.45, 0.85], bend: [1, -0.3, 0.1] }; W.chest = [30, 0, 0]; W.head = [-22, 0, 0]; W.spine = [14, 0, 0]; }
          else {
            // (BODY: the claw hand thrown out before her and down at them, the cup held low before her hip, her right
            // shoulder leading; bowed into the swoop as deep as they are below her, her head up along it to them; and,
            // past the deepest of it, up out of it)
            const v = a.s / 0.12, e = smooth01(v), bd = reachDown(), o = smooth(u, 0.55, 1);
            W.armR = { at: [lerp(-0.46, -0.2, e), lerp(1.72, 1.22, e) + 0.2 * o, lerp(-0.38, 0.95, e) - 0.25 * o], bend: flow(v, DIVE_GO_RB, dKeyB) };
            W.armL = { at: [lerp(0.17, 0.28, e), lerp(1.26, 1.08, e), lerp(0.18, 0.06, e)], bend: [1, -0.6, -0.1] };
            W.chest = [lerp(8, 30, lagged(v, 0.1)) + 0.4 * bd - 16 * o, lerp(-4, -12, e), 6 * e]; W.spine = [14 * e - 6 * o, 0, 0]; W.head = [lerp(-4, -22, e) + 0.2 * bd + 8 * o, 0, 0];
            sunk = 0.12 * (1 - e);
          }
          // (what is struck is swept from where she was to where she is, counted at 32 m/s: over her eased last frames that
          // point runs ahead of her body by what easing has not yet covered, so the swoop strikes as far as it did)
          const wentWas = a.went ?? 0, short = goneWas - wentWas; a.went = wentWas + sp * dt;
          const from = V(was.x, was.y + 1.0, was.z), till = V(me.pos.x + a.dir.x * short, me.pos.y + 1.0, me.pos.z + a.dir.z * short);
          let hit;
          if (!DIVE_PAST) hit = deal({ kind: 'blow', phenomenon: 'blood', at: from, to: till, r: 1.5, amount: 9, dir: a.dir.clone(), push: 10, lift: 4, from: me, falloff: false, exclude: a.hits });
          else {
            // (DIVE_PAST, as her lunge goes past: whoever the swoop takes is dealt ONE blow, the same harm, struck from a
            // point beside them on her line, which throws them off it to the side they were on and a little on along it
            // (its way left to the harm); one a victim, the rest left out of it, so a ward is worn once; she goes on past.
            // Who is taken is entities' own test (segReachOf) at the swoop's own 1.5)
            hit = [];
            for (const o of entities.list) {
              if (!o.alive || a.hits.has(o) || o === me || !o.takes || !hostile(me, o) || segReachOf(o, from, till) > 1.5) continue;
              const ox = o.pos.x - me.pos.x, oz = o.pos.z - me.pos.z, off = ox * a.dir.z - oz * a.dir.x, s2 = Math.abs(off) > 0.15 ? Math.sign(off) : -1;
              const wx = a.dir.z * s2 * PAST_SIDE + a.dir.x * PAST_ALONG, wz = -a.dir.x * s2 * PAST_SIDE + a.dir.z * PAST_ALONG, wl = Math.hypot(wx, wz);
              const at = V(o.pos.x - (wx / wl) * 0.5, o.pos.y + 1, o.pos.z - (wz / wl) * 0.5), rest = new Set(entities.list); rest.delete(o);
              hit.push(...deal({ kind: 'blow', phenomenon: 'blood', at, r: reachOf(o, at) + 0.05, amount: 9, dir: null, push: wl, lift: 4, from: me, falloff: false, exclude: rest }));
            }
          }
          for (const o of hit) { a.hits.add(o); const p2 = tmp2.copy(o.pos).setY(o.pos.y + 1).clone(); drops(p2, 18, 9); struckEye(o === you, 0.55, p2, 0.09, 0.85, a.dir.clone(), 0.4); say('hit', { p: p2 }); }
          if (DIVE_EASE === 'old') was.copy(me.pos); else was.set(till.x, me.pos.y, till.z);
          a.gh = (a.gh ?? 0) - dt; if (a.gh <= 0) { a.gh = 0.05; body.ghost(); }
          if (u >= 1 || a.s > 1.4) { if (DIVE_EASE === 'old' || sp > DIVE_EASE.end * 1.5) { vel.x *= 0.2; vel.z *= 0.2; } flight.hWant = 3.3; to('up'); }
        } else {
          faceT(7); snap = 9; flight.hWant = 3.3;
          // (DIVE_EASE: what speed she came out of it with drawn out of her a little faster than the air alone would, so
          // that by the end of her rise she has covered the same ground as when she was cut to a fifth in a frame)
          if (DIVE_EASE !== 'old') { const f = Math.exp(-dt * DIVE_EASE.up); vel.x *= f; vel.z *= f; }
          // (BODY: up out of the swoop, her back arched a moment, the claw hand swung out and back to her side)
          if (BODY.dive) { const r = 1 - smooth(a.s, 0.05, 0.35); W.chest = [W.chest[0] - 14 * r, W.chest[1] - 6 * r, W.chest[2]]; W.head = [W.head[0] - 8 * r, W.head[1], W.head[2]]; const wr = W.armR; W.armR = { at: [wr.at[0] - 0.16 * r, wr.at[1] + 0.3 * r, wr.at[2] + 0.1 * r], bend: wr.bend }; }
          if (a.s >= 0.35) end(0.1);
        }
        break;
      }
      // ---- the ball. She draws all that is in her cup about her, close: a ball of it, and she in it. Out of the ball
      // go streams of it, one after another, a way apart: each flies out as it was thrown, and then turns after
      // whoever she is against, no faster than it can. Then the ball breaks, and she comes down ----
      case 'orb': {
        if (a.stage === 'start') { say('charge', { p: me.pos.clone() }); a.n = 0; a.next = 0; a.vol = 0; to('gather'); }
        faceT(4); emberWant = 1;
        if (a.stage === 'gather' || a.stage === 'burst') {
          // (curled in it: her knees up, her arms crossed on her breast, her head down)
          orbWant = 1; guard = 0.2; snap = 8; sunk = 0.2;
          W.armR = { at: [0.14, 1.3, 0.24], bend: [-1, -0.5, 0.1] }; W.armL = { at: [-0.14, 1.34, 0.22], bend: [1, -0.5, 0.1] }; W.head = [22, 0, 0]; W.chest = [14, 0, 0];
          // (BODY: alive in it. Curled tighter as it gathers; tighter again, a beat of her whole body, as each stream goes
          // out of it; and while they are out after whoever she is against, a little unfolded, breathing, her head lifted
          // and turned to follow them down there, her hands loosening on her breast; as they are drawn back, curled again)
          if (BODY.orb) {
            const cg = a.stage === 'gather' ? smooth(a.s, 0, 1.05) : 1, out = a.lastOut !== undefined ? Math.exp(-Math.max(0, a.s - a.lastOut) / 0.13) : 0;
            const watch = a.stage === 'burst' && a.n >= 12 && !a.done.back ? smooth(a.s, a.next + 0.15, a.next + 0.8) : 0;
            const curl = clamp(0.55 + 0.45 * cg - 0.5 * watch + 0.45 * out, 0, 1.4), br = Math.sin(a.t * 1.7), sw = Math.sin(a.t * 0.8 + 0.6), bd = flight.on ? reachDown() / Math.max(REACH_BODY, 0.1) : 20;
            W.armR = { at: [0.14 - 0.08 * watch + (0.035 + 0.03 * watch) * sw, 1.3 - 0.06 * curl + (0.045 + 0.01 * watch) * br + 0.06 * watch, 0.22 + 0.06 * curl], bend: [-1, -0.5, 0.1] };
            W.armL = { at: [-0.14 + 0.1 * watch - 0.04 * watch * sw, 1.32 - 0.05 * curl + (0.04 + 0.01 * watch) * br, 0.2 + 0.06 * curl - 0.04 * watch], bend: [1, -0.5, 0.1] };
            W.chest = [4 + 14 * curl + 5 * br, (7 + 7 * watch) * sw, 3 * sw]; W.spine = [8 * curl, 0, 0]; W.head = [lerp(10 + 16 * curl, 0.7 * bd, watch), (4 + 8 * watch) * sw, 0];
            sunk = 0.1 + 0.14 * curl; snap = 8 + 10 * out;
          }
        }
        if (a.stage === 'gather') { if (a.s >= 1.05) { instant(mid(V()), 0.1, 0.9); shake = Math.max(shake, 0.5); say('bang', { p: mid() }); to('burst'); } }
        else if (a.stage === 'burst') {
          if (a.n < 12 && a.s >= a.next) {
            const k = a.n, y = 0.85 - 1.25 * (k / 11), r = Math.sqrt(Math.max(0, 1 - y * y)), ph = k * 2.39996 + 0.7 + 1.3 * a.vol, dir = V(Math.cos(ph) * r, y, Math.sin(ph) * r), c = mid(V());
            homerOut(dir); c.addScaledVector(dir, 1.5); drops(c.clone(), 6, 5); say('needle', { p: c.clone(), big: 0.7 }); a.n++; a.next = a.s + 0.1; a.lastOut = a.s;
          }
          // (all of them out, and each spent or come home and drawn back: or, too long about it, called back)
          if (a.n >= 12 && !a.done.back && a.s >= a.next + 4.2) { a.done.back = true; homersBack(); }
          // (and, all drawn back, they go out of it again, three times in all: the ball stands twice as long)
          if (a.n >= 12 && a.s >= a.next + 0.3 && !homers.some((h) => h.on)) {
            if (++a.vol < ORB_TIMES) { a.n = 0; a.next = a.s + 0.35; a.done.back = false; shake = Math.max(shake, 0.3); say('bang', { p: mid() }); }
            else { say('mist', { p: mid(), big: 0.6 }); to('melt'); }
          }
        } else if (a.stage === 'melt') {
          // (and the ball is not broken: it runs off her, down and away, and she comes out of it, her wings opening)
          const m = clamp(a.s / 0.9, 0, 1), c = mid(V()); orbWant = 1; orbMelt = ease(m); guard = 0.2; snap = 6; sunk = 0.2 * (1 - m);
          W.armR = { at: [lerp(0.14, -0.5, m), 1.3, lerp(0.24, 0.1, m)], bend: [-1, -0.4, -0.2] }; W.armL = { at: [lerp(-0.14, 0.5, m), lerp(1.34, 1.3, m), lerp(0.22, 0.1, m)], bend: [1, -0.4, -0.2] }; W.head = [22 - 18 * m, 0, 0]; W.chest = [14 * (1 - m), 0, 0];
          const rr = 1.5 * (1 - 0.8 * orbMelt);
          if (Math.random() < dt * 110) { const an = Math.random() * TAU, q = Math.sqrt(Math.random()) * rr; fx.spawn({ kind: 4, x: c.x + Math.cos(an) * q, y: c.y - rr * 0.8, z: c.z + Math.sin(an) * q, vx: rnd(0.6), vy: -2 - 4 * Math.random(), vz: rnd(0.6), life: 0.8, size: [0.06, 0.13], colour: Math.random() < 0.6 ? BLOOD : DEEP, alpha: 1, grav: -14, drag: 0.15 }); }
          if (m >= 1) { orbWant = 0; flight.on = false; flight.hWant = 0; to('fall'); }
        } else if (a.stage === 'fall') {
          snap = 7; W.armR = { at: [-0.5, 1.3, 0.1], bend: [-1, -0.3, -0.4] }; W.armL = { at: [0.5, 1.3, 0.1], bend: [1, -0.3, -0.4] }; W.head = [8, 0, 0];
          // (ORB_KEPT: the ball, melted off her, stays melted while what is left of it goes: stance would set it whole again)
          if (ORB_KEPT) orbMelt = 1;
          // (BODY: coming down on her opening wings, her arms not one picture turned over: the right lifting out as she
          // falls, the left lower and coming before her; her head down to the ground she comes to, and up to them)
          if (BODY.orb) { const k = smooth(a.s, 0, 0.7), sw = Math.sin(a.t * 2.2); W.armR = { at: [-0.54, 1.26 + 0.16 * k + 0.02 * sw, 0.14 - 0.06 * k], bend: [-1, -0.3, -0.4] }; W.armL = { at: [0.44 - 0.06 * k, 1.36 - 0.14 * k, 0.04 + 0.14 * k], bend: [1, -0.4, -0.3] }; W.head = [8 + 10 * k - 14 * smooth(a.s, 0.7, 1.4), 0, 0]; W.chest = [4 * k, 4 * sw, 0]; }
          if ((grounded && a.s > 0.3) || a.s > 3) to('land');
        } else { if (ORB_KEPT) orbMelt = 1; snap = 8; const k = smooth(a.s, 0.0, 0.3) * (1 - smooth(a.s, 0.55, 0.85)); sunk = 0.3 * k; W.head = [16 * k, 0, 0]; W.armR = { at: [-0.46, 0.84, 0.16], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.4, 0.86, 0.02], bend: [1, -0.2, -0.6] }; if (a.s > 0.95) end(0.2); }
        break;
      }
      // ---- the lunge: she draws back, a blade of blood in her hand, a lane told on the ground; and she is through them.
      // As the Court: three, one after another, each from where the last left her ----
      case 'lunge': {
        // (SEEN.coil: taken once as the lunge begins, so that a dart that lifts her off the ground does not change her pose mid-tell)
        if (a.stage === 'start') { a.n = a.few ? 1 : phase2 ? 3 : 2; a.i = 0; a.kc = a.k0; a.seen = SEEN.coil && grounded && !flight.on; say('tell', { p: me.pos.clone() }); to('coil'); }
        const coil = a.i === 0 ? 0.36 : 0.28;
        if (a.stage === 'coil') {
          snap = 14; bladeWant = 1; emberWant = 1;
          // (keyed: begun from as much of the coil as what came before it had already made: the flourish, or a recovery
          // leaning toward it; its clock is its own)
          const k = KEYED.lunge ? lerp(a.kc ?? 0, 1, smooth(a.s, 0, coil * 0.6)) : smooth(a.s, 0, coil * 0.6);
          // (her aim follows them; a fifth of a second before she goes, it stops, and the lane is laid)
          if (a.s < coil - 0.2) faceT(12);
          else if (!a.done['lane' + a.i]) { a.done['lane' + a.i] = true; fwdOf(yaw, laneWay); a.far = a.farHit = clamp(d + 4, 7, 13); lane(me.pos, laneWay, a.far, 1.25, 0.2 + 0.36, 2.2); say('pin', { p: me.pos.clone() }); }
          // (keyed: her blade arm's elbow out and a little up, across the way the hand goes back, so that it does not turn over)
          sunk = 0.26 * k; W.armR = { at: [-0.34, 1.28, -0.28], bend: KEYED.lunge ? LUNGE_COIL_BEND : [-1, 0.1, -0.6] }; W.armL = { at: [0.12, 1.42, 0.5], bend: [1, -0.4, 0.2] }; W.chest = [6, -34 * k, 0]; W.hipTurn = [0, -14 * k, 0]; W.head = [0, 30 * k, 0];
          // (SEEN.coil: deeper, and her feet in it: the right stepped back under her, her hips back and low, her chest wound
          // round and bowed over her front knee, a little leant to the blade's side, the blade far behind her hip, the other
          // hand out at them, her head on them from under her brows)
          if (a.seen) {
            sunk = COIL.sunk * k; W.hips = [W.hips[0] + COIL.hips[0] * k, W.hips[1], W.hips[2] + COIL.hips[1] * k];
            W.armR = { at: COIL_R, bend: COIL_RB }; W.armL = { at: COIL_L, bend: [1, -0.4, 0.2] };
            W.chest = [COIL.chest[0] * k, COIL.chest[1] * k, COIL.chest[2] * k]; W.hipTurn = [0, COIL.hipTurn * k, 0]; W.head = [COIL.head[0] * k, COIL.head[1] * k, COIL.head[2] * k]; W.spine = [W.spine[0], W.spine[1], COIL.spine * k];
            feetAt = COIL_FEET;
          }
          bladeAim = bladeTo.copy(laneWay.lengthSq() > 0.5 && a.done['lane' + a.i] ? laneWay : fwdOf(yaw, fwd));
          // (the dart's first frame lays a ghost where she set off from, as every fifth of a tenth after it does)
          if (a.s >= coil) { a.hits = new Set(); was.copy(me.pos); a.gone = 0; a.went = 0; a.dj = 0; if (TRAVEL !== 'old') a.ghostIn = 0; a.lead = 0; say('lunge', { p: me.pos.clone() }); to('go'); }
        } else if (a.stage === 'go') {
          snap = 46; bladeWant = 1; emberWant = 1; bladeAim = bladeTo.copy(laneWay);
          // (34 m/s; over her last frames of it she is eased down, to the same ground, so that she does not stop dead:
          // where the old one went from 34 to 5.1 in one frame, the same five frames now go 32, 26, 19, 14, 11)
          // (TRAVEL: once she has begun to be eased down she is not sped up again, even if a hit late in the lane carries
          // her further: what is left of it she goes at whatever eased speed she had come down to, the end's at the least)
          let sp = 34;
          const goneWas = a.gone;
          if (TRAVEL !== 'old') { const left = Math.ceil((a.far - a.gone) / (34 * dt) - 1e-6), n = TRAVEL.frames; if (left <= n || a.dj) a.dj = Math.max(a.dj ?? 0, Math.min(n, n - left + 1)); if (a.dj) sp = 34 - (34 - TRAVEL.end) * smooth01(a.dj / n); }
          vel.x = laneWay.x * sp; vel.z = laneWay.z * sp; a.gone += 34 * dt;
          // (and, when another lunge follows, as she is eased down her head and her body begin to come round to them: a
          // dancer spotting before she stops; where she goes and what she strikes are the lane's)
          a.lead = TRAVEL !== 'old' && a.i + 1 < a.n ? smooth01((34 - sp) / (34 - TRAVEL.end)) : 0;
          if (!KEYED.lunge) { W.armR = { at: [-0.08, 1.32, 0.9], bend: [-1, -0.3, 0.1] }; W.armL = { at: [0.3, 1.1, -0.4], bend: [1, -0.2, -0.6] }; W.chest = [24, 12, 0]; W.head = [-14, 0, 0]; }
          else {
            // (the blade arm thrown from behind her hip out round her side and on forward over her first frames of it,
            // she already going; the other back past her hip; her hips round first, her chest after, her head down
            // the lane; up out of her knees; the springs stiffened over the first frames)
            const u = a.s / 0.1, u2 = a.s / 0.12, e = smooth01(u);
            W.armR = { at: flow(u, LUNGE_GO_R, keyAR), bend: flow(u, LUNGE_GO_RB, keyBR) };
            W.armL = { at: flow(u2, LUNGE_GO_L, keyAL), bend: flow(u2, LUNGE_GO_LB, keyBL) };
            W.chest = [lerp(6, 24, lagged(u, 0.1)), lerp(-34, 12, lagged(u, 0.1)), 0]; W.hipTurn = [0, lerp(-14, 6, lagged(u, 0)), 0]; W.head = [lerp(0, -14, e), lerp(30, 0, e), 0];
            sunk = 0.26 * (1 - smooth01(a.s / 0.12)); snap = lerp(30, 46, smooth01(a.s / 0.05));
            // (SEEN.coil: from the deeper coil, her hips thrown on forward of her root as she goes)
            if (a.seen) {
              W.armR = { at: flow(u, LUNGE_GO_R_SEEN, keyAR), bend: flow(u, LUNGE_GO_RB_SEEN, keyBR) }; W.armL = { at: flow(u2, LUNGE_GO_L_SEEN, keyAL), bend: W.armL.bend };
              W.chest = [lerp(COIL.chest[0], 24, lagged(u, 0.1)), lerp(COIL.chest[1], 12, lagged(u, 0.1)), lerp(COIL.chest[2], 0, lagged(u, 0.1))]; W.hipTurn = [0, lerp(COIL.hipTurn, 6, lagged(u, 0)), 0]; W.head = [lerp(COIL.head[0], -14, e), lerp(COIL.head[1], 0, e), 0];
              W.hips = [W.hips[0] + COIL.hips[0] * (1 - e), W.hips[1], W.hips[2] + lerp(COIL.hips[1], 0.08, e)]; sunk = COIL.sunk * (1 - smooth01(a.s / 0.12));
            }
          }
          // (what is struck is swept from where the blade was to where it is, counted at 34 m/s as it always was: over her
          // eased last frames that point runs ahead of her body by what easing has not yet covered, so the lane struck is
          // as long as before, to the frame)
          const wentWas = a.went ?? 0, short = goneWas - wentWas; a.went = wentWas + sp * dt;
          const from = V(was.x, was.y + 1.1, was.z), till = V(me.pos.x + laneWay.x * short, me.pos.y + 1.1, me.pos.z + laneWay.z * short);
          let hit;
          if (!LUNGE_PAST) hit = deal({ kind: 'blow', phenomenon: 'blood', at: from, to: till, r: 1.25, amount: phase2 ? 11 : 13, dir: laneWay.clone(), push: 12, lift: 3, from: me, falloff: false, exclude: a.hits });
          else {
            // (LUNGE_PAST: she goes through and stands past. Whoever the lane takes is dealt ONE blow, the same harm, that
            // throws them off her line to the side of it they stood on and a little on along it: a blow struck from a
            // point beside them on her line (its way is from there to them, `dir` left to the harm), one a victim, the
            // others left out of it; so a ward is worn once and a blow that fells them still throws them. The test of
            // who is in the lane is entities' own (segReachOf, 1.25).)
            // (only so far as the lane was laid: a hit late in it carries HER on past whoever she struck, never what is
            // struck; whoever stands behind them, where the old lane did not reach, is not touched)
            hit = [];
            if (goneWas < a.farHit) a.hitTo = [+till.x.toFixed(3), +till.z.toFixed(3)];
            if (goneWas < a.farHit) for (const o of entities.list) {
              if (!o.alive || a.hits.has(o) || o === me || !o.takes || !hostile(me, o) || segReachOf(o, from, till) > 1.25) continue;
              const ox = o.pos.x - me.pos.x, oz = o.pos.z - me.pos.z, off = ox * laneWay.z - oz * laneWay.x, s = Math.abs(off) > 0.15 ? Math.sign(off) : -1;
              const wx = laneWay.z * s * PAST_SIDE + laneWay.x * PAST_ALONG, wz = -laneWay.x * s * PAST_SIDE + laneWay.z * PAST_ALONG, wl = Math.hypot(wx, wz);
              const at = V(o.pos.x - (wx / wl) * 0.5, o.pos.y + 1, o.pos.z - (wz / wl) * 0.5), rest = new Set(entities.list); rest.delete(o);
              hit.push(...deal({ kind: 'blow', phenomenon: 'blood', at, r: reachOf(o, at) + 0.05, amount: phase2 ? 11 : 13, dir: null, push: wl, lift: 3, from: me, falloff: false, exclude: rest }));
              // (her body to end so far past them: measured from where her body is (`wentWas` along the lane), not from
              // the point the blow is counted at, which runs ahead of her as she is eased down)
              const ahead = Math.max(0, ox * laneWay.x + oz * laneWay.z);
              a.far = Math.max(a.far, wentWas + ahead + me.radius + (o.radius ?? 0.4) + PAST_GAP);
            }
          }
          for (const o of hit) {
            a.hits.add(o);
            const p = tmp2.copy(o.pos).setY(o.pos.y + 1).clone(); drops(p, 18, 9); struckEye(o === you, 0.6, p, 0.1, 0.9, laneWay.clone(), 0.25); say('hit', { p });
          }
          was.set(till.x, me.pos.y, till.z);
          a.ghostIn = (a.ghostIn ?? 0) - dt; if (a.ghostIn <= 0) { a.ghostIn = 0.05; body.ghost(); }
          if (a.gone >= a.far || a.s > 0.5) { if (TRAVEL === 'old' || sp > TRAVEL.end * 1.5) { vel.x *= 0.15; vel.z *= 0.15; } a.i++; to('flourish'); }
        } else {
          // (a turn of her wrist, her back to them a moment: this is when she can be struck)
          snap = 10; bladeWant = phase2 ? 1 : 1 - smooth(a.s, 0.1, 0.28); faceT(a.i < a.n ? 14 : 6);
          // (eased to her stop as on the ground even where the dart has lifted her off it: she does not skate on through the air)
          if (TRAVEL !== 'old' && !grounded && !flight.on) { const f = Math.exp(-dt * 9); vel.x *= f; vel.z *= f; }
          if (!KEYED.lunge) { W.armR = { at: [-0.5, 1.0, 0.2], bend: [-1, -0.4, -0.3] }; W.chest = [4, 0, 0]; }
          else if (a.i < a.n) {
            // (between two: as she comes round, the blade carried out and up over her side and drawn back behind her
            // hip, the other hand round before her: the flourish is the next coil's beginning, seven tenths of it made)
            const v = a.s / 0.16, e = smooth01(v);
            W.armR = { at: flow(v, LUNGE_TURN_R, keyAR), bend: [-1, lerp(-0.3, 0.35, e), 0.1] };
            W.armL = { at: flow(v, LUNGE_TURN_L, keyAL), bend: flow(v, LUNGE_TURN_LB, keyBL) };
            W.chest = [lerp(24, 6, e), lerp(12, -34 * 0.7, lagged(v, 0.15)), 0]; W.hipTurn = [0, lerp(6, -14 * 0.7, lagged(v, 0.3)), 0]; W.head = [lerp(-14, 0, e), lerp(0, 30 * 0.7, e), 0];
            sunk = 0.26 * 0.7 * smooth01(v / 0.8);
            // (SEEN.coil: round into the deeper coil, seven tenths of it, the back foot already stepped back for it)
            if (a.seen) {
              W.armR = { at: flow(v, LUNGE_TURN_R_SEEN, keyAR), bend: [-1, lerp(-0.3, COIL_RB[1], e), lerp(0.1, COIL_RB[2], e)] }; W.armL = { at: flow(v, LUNGE_TURN_L_SEEN, keyAL), bend: W.armL.bend };
              W.chest = [lerp(24, COIL.chest[0] * 0.7, e), lerp(12, COIL.chest[1] * 0.7, lagged(v, 0.15)), COIL.chest[2] * 0.7 * e]; W.hipTurn = [0, lerp(6, COIL.hipTurn * 0.7, lagged(v, 0.3)), 0]; W.head = [lerp(-14, COIL.head[0] * 0.7, e), lerp(0, COIL.head[1] * 0.7, e), 0];
              W.hips = [W.hips[0] + COIL.hips[0] * 0.7 * e, W.hips[1], W.hips[2] + lerp(0.08, COIL.hips[1] * 0.7, e)]; sunk = COIL.sunk * 0.7 * smooth01(v / 0.8);
              feetAt = COIL_FEET;
            }
          } else {
            // (the last: the blade folded down to her side, the other hand to her waist, her chest up; and, when the
            // next of a string is known, already toward its tell)
            const v = a.s / 0.3, e = smooth01(v);
            W.armR = { at: flow(v, LUNGE_LAST_R, keyAR), bend: [-1, lerp(-0.3, -0.4, e), lerp(0.1, -0.3, e)] };
            W.armL = { at: flow(v, LUNGE_LAST_L, keyAL), bend: [1, lerp(-0.2, -0.5, e), lerp(-0.6, -0.3, e)] };
            W.chest = [lerp(24, 4, e), lerp(12, 0, e), 0]; W.head = [lerp(-14, 0, e), 0, 0];
            // (SEEN.coil: the left elbow kept back while that hand comes past her side from behind her hip, where an elbow out
            // at the side lay along the arm and turned over in a frame (133 deg on main, into her lashes))
            if (a.seen) W.armL = { at: W.armL.at, bend: [0.4, -0.5, -1] };
            lookAhead(smooth(a.s, 0, 0.3));
          }
          if (a.s > (a.i < a.n ? 0.16 : 0.3)) { if (a.i < a.n && d < 22) { laneWay.set(0, 0, 0); a.kc = KEYED.lunge ? 0.7 : 0; to('coil'); } else end(0.15); }
        }
        // (TURN_MOST: her body comes round after where she aims, never faster than so many degrees a second, begun
        // gently in the flourish; her head and chest are round first (dress): where she aims is not changed by it)
        if (Number.isFinite(TURN_MOST) && act === a) {
          const spot = a.stage === 'go' && a.lead > 0, want = spot || (a.stage === 'flourish' && a.i < a.n) ? Math.atan2(tx, tz) : yaw;
          yawAim = want; yawHold = 0.3; yawD = turnToward(yawD, want, dt, Infinity, TURN_MOST * Math.PI / 180, spot ? a.lead : a.stage === 'flourish' ? Math.max(smooth(a.s, 0, TURN_IN), a.lead ?? 0) : 1); yawOwn = true;
        }
        break;
      }
      // ---- needles of blood: she lifts her hand; they hang over her shoulder, one, and another; and are thrown, one after another ----
      case 'needles': {
        if (a.stage === 'start') { a.n = a.few ? (phase2 ? 5 : 3) : phase2 ? 8 : 5; a.hung = []; a.i = 0; say('tell', { p: me.pos.clone() }); to('raise'); }
        faceT(7);
        const hangAt = (i, out) => bodyAt((i - (a.n - 1) / 2) * 0.42, 2.25 + 0.3 * Math.cos((i - (a.n - 1) / 2) * 0.5), -0.35, out);
        for (let i = 0; i < a.hung.length; i++) { const n = a.hung[i]; if (n?.hang) { hangAt(i, n.p); n.v.copy(tMid(tmp3)).sub(n.p).normalize(); } }
        // (BODY: the hand that throws is her left; aloft her right, her cup in her left. Its side, sx, toward the left)
        const sx = flight.on ? -1 : 1, th = sx > 0 ? 'armL' : 'armR', fr = sx > 0 ? 'armR' : 'armL', bd = reachDown();
        if (a.stage === 'raise') {
          snap = 12; emberWant = 1; W.armL = { at: [0.34, 1.92, 0.08], bend: [1, 0.2, -0.5] }; W.chest = [-8, 10, 0]; W.head = [-8, 0, 0];
          if (BODY.needles && (flight.on || !SEEN.needles)) {
            // (BODY: wound away from them: the throwing hand drawn up and back high behind her shoulder, each needle as it
            // hangs a small lift of it; her chest and her hips turned away with it, leant back, her weight back; her
            // other hand forward toward them, a sight; her head kept on them)
            const raise = 0.08 + a.n * 0.05 + 0.14, k = a.k0 + (1 - a.k0) * smooth(a.s, 0, raise * 0.7), k2 = smooth(a.s, 0, raise);
            let pulse = 0; for (let j = 0; j < a.hung.length; j++) { const q = (a.s - 0.1 - j * 0.05) / 0.03; if (q > -2 && q < 2) pulse = Math.max(pulse, Math.exp(-q * q)); }
            W[th] = { at: [sx * lerp(0.22, 0.34, k), lerp(1.2, 1.92, k) + 0.05 * pulse, lerp(0.2, -0.16, k2) - 0.03 * pulse], bend: [sx, lerp(-0.2, 0.35, k), lerp(-0.3, -0.5, k)] };
            W[fr] = { at: [-sx * lerp(0.3, 0.34, k), lerp(0.92, 1.2, k), lerp(0.14, 0.42, k)], bend: [-sx, -0.4, 0.1] };
            W.chest = [-4 - 9 * k + 0.3 * bd - 2 * pulse, sx * (10 + 24 * k2 + 3 * pulse), -sx * 4 * k]; W.hipTurn = [0, sx * (4 + 12 * k2), 0]; W.spine = [-2 - 4 * k + 0.2 * bd, sx * 4 * k2, 0];
            W.head = [-6 * k + 0.3 * bd, -sx * 0.75 * (10 + 24 * k2 + 4 * k2), 0];
            W.hips = [W.hips[0] - sx * 0.02 * k, W.hips[1], W.hips[2] - 0.05 * k]; sunk = 0.05 + 0.06 * k;
          }
          // (SEEN.needles, on the ground: wound away with all of her. The foot under the throwing hand stepped back and out,
          // down into her knees, her hips back and over it and turned away; her back arched, leant over to that side; the hand
          // drawn up behind her shoulder; the other out low before her at them; her head kept on them. Each needle as it hangs
          // a small lift of the hand and a breath of her body)
          if (SEEN.needles && !flight.on) {
            const raise = 0.08 + a.n * 0.05 + 0.14, k = a.k0 + (1 - a.k0) * smooth(a.s, 0, raise * 0.7), k2 = smooth(a.s, 0, raise);
            let pulse = 0; for (let j = 0; j < a.hung.length; j++) { const q = (a.s - 0.1 - j * 0.05) / 0.03; if (q > -2 && q < 2) pulse = Math.max(pulse, Math.exp(-q * q)); }
            const sk = 0.22 * k, w = NEEDLE_WIND_SEEN, sg = NEEDLE_SIGHT;
            sunk = sk + 0.015 * pulse;
            W.hips = [W.hips[0] + sx * 0.11 * k, W.hips[1], W.hips[2] - 0.08 * k];
            W[th] = { at: [sx * lerp(0.22, w[0], k), lerp(1.12, w[1], k) + 0.05 * pulse, lerp(0.2, w[2], k2) - 0.03 * pulse], bend: [sx, lerp(-0.2, 0.35, k), lerp(-0.3, -0.6, k)] };
            W[fr] = { at: [-sx * lerp(0.3, -sg[0], k), lerp(0.92, sg[1], k), lerp(0.14, sg[2], k)], bend: [-sx * lerp(1, 0.5, k), lerp(-0.5, -0.7, k), -0.5] };
            const cy = sx * (44 * k2 + 3 * pulse), ht = sx * 26 * k2;
            W.chest = [-16 * k - 2 * pulse, cy, sx * 12 * k]; W.hipTurn = [0, ht, 0]; W.spine = [-6 * k, sx * 4 * k2, sx * 7 * k];
            W.head = [6 * k, -0.8 * (cy + ht), -sx * 12 * k];
            feetAt = NEEDLE_FEET;
          }
          while (a.hung.length < a.n && a.s >= 0.08 + a.hung.length * 0.05) { const p = hangAt(a.hung.length, V()); a.hung.push(needles.add(p, V(0, 0, 1), { hang: true, hurt: phase2 ? 5 : 6 })); drops(p, 3, 2); say('needle', { p, big: 0.2 }); }
          if (a.s >= 0.08 + a.n * 0.05 + 0.14) to('throw');
        } else if (a.stage === 'throw') {
          snap = 36; emberWant = 1; const gap = phase2 ? 0.07 : 0.1;
          W.armL = { at: [0.16, 1.5, 0.66], bend: [1, -0.4, 0.1] }; W.chest = [8, -12, 0];
          if (BODY.needles && (flight.on || !SEEN.needles)) {
            // (BODY: the release goes through her: her hips round first, her chest after them, the shoulder and the hand
            // last, over and forward from behind her shoulder to before her, her head on them first; the other arm swept
            // back the other way; each needle after the first a beat of her body (the hand drawn back a little and thrown
            // again, the chest with it); and after the last a follow past the release, across her front, she over it)
            const last = a.n * gap, v = a.s / 0.14, fo = smooth(a.s, Math.max(0, last - gap), last + 0.12);
            let beat = 0; for (let j = 1; j < a.n; j++) { const q = (a.s - j * gap + 0.02) / 0.028; if (q > -2 && q < 2) beat = Math.max(beat, Math.exp(-q * q)); }
            const c = flow(v, NEEDLE_THROW, dKey), bk = beat * (1 - fo);
            W[th] = { at: [sx * lerp(c[0], NEEDLE_FOLLOW[0], fo) + sx * 0.04 * bk, lerp(c[1], NEEDLE_FOLLOW[1], fo) + 0.1 * bk - 0.004 * bd, lerp(c[2], NEEDLE_FOLLOW[2], fo) - 0.16 * bk], bend: [sx, lerp(0.35, -0.4, smooth01(v)), lerp(-0.5, 0.1, smooth01(v))] };
            W[fr] = { at: [-sx * lerp(0.34, 0.4, smooth01(v)), lerp(1.2, 1.0, smooth01(v)), lerp(0.42, -0.26, smooth01(v)) + 0.1 * fo], bend: [-sx, -0.3, lerp(0.1, -0.5, smooth01(v))] };
            const ch = sx * (lerp(34, -20, lagged(v, 0.12)) + 9 * bk - 12 * fo);
            W.chest = [lerp(-13, 10, lagged(v, 0.1)) + 4 * bk + 6 * fo + 0.5 * bd, ch, sx * 5 * lagged(v, 0.1)]; W.hipTurn = [0, sx * (lerp(16, -10, lagged(v, 0)) - 4 * fo), 0]; W.spine = [lerp(-6, 6, lagged(v, 0.05)) + 0.3 * bd, 0, 0];
            W.head = [lerp(-6, 4, smooth01(v)) + 0.3 * bd, -0.7 * ch, 0]; W.hips = [W.hips[0], W.hips[1], W.hips[2] + lerp(-0.05, 0.05, smooth01(v))];
            sunk = lerp(0.11, 0.16, smooth01(v)) - 0.06 * fo;
            if (fo > 0) lookAhead(fo);
          }
          // (SEEN.needles, on the ground: the throw from her legs. Her weight driven forward over the other foot, her hips round
          // first, her chest after them, the shoulder and the hand last, over and down at them, she leant the other way now; her
          // head on them first; the other arm swept back past her hip; each needle after the first a beat of her; and after the
          // last on past the release, low across her to her other hip, bowed over it, the back foot stepped through)
          if (SEEN.needles && !flight.on) {
            const last = a.n * gap, v = a.s / 0.14, fo = smooth(a.s, Math.max(0, last - gap), last + 0.12), e = smooth01(v);
            let beat = 0; for (let j = 1; j < a.n; j++) { const q = (a.s - j * gap + 0.02) / 0.028; if (q > -2 && q < 2) beat = Math.max(beat, Math.exp(-q * q)); }
            const c = flow(v, NEEDLE_THROW_SEEN, dKey), bk = beat * (1 - fo), F = NEEDLE_FOLLOW_SEEN, sg = NEEDLE_SIGHT, bb = NEEDLE_BACK;
            W[th] = { at: [sx * lerp(c[0], F[0], fo) + sx * 0.05 * bk, lerp(c[1], F[1], fo) + 0.12 * bk, lerp(c[2], F[2], fo) - 0.18 * bk], bend: [sx, lerp(0.35, -0.5, e), lerp(-0.6, 0.1, e)] };
            W[fr] = { at: [-sx * lerp(-sg[0], -bb[0], e), lerp(sg[1], bb[1], e), lerp(sg[2], bb[2], e) + 0.08 * fo], bend: [-sx * lerp(0.5, 0.4, e), lerp(-0.7, -0.3, e), lerp(-0.5, -1, e)] };
            const ht = sx * (lerp(26, -16, lagged(v, 0)) - 6 * fo), cy = sx * (lerp(44, -34, lagged(v, 0.12)) + 10 * bk - 10 * fo);
            W.hipTurn = [0, ht, 0]; W.chest = [lerp(-16, 18, lagged(v, 0.1)) + 5 * bk + 10 * fo, cy, sx * lerp(12, -14, lagged(v, 0.08))];
            W.spine = [lerp(-6, 8, lagged(v, 0.05)) + 6 * fo, 0, sx * lerp(7, -7, lagged(v, 0.05))]; W.head = [lerp(6, -4, e) - 6 * fo, -0.8 * (cy + ht), sx * lerp(-12, 8, e)];
            W.hips = [W.hips[0] + sx * lerp(0.11, -0.08, lagged(v, 0)), W.hips[1], W.hips[2] + lerp(-0.08, 0.1, lagged(v, 0))];
            sunk = lerp(0.22, 0.14, e) + 0.09 * fo;
            feetAt = a.s >= Math.max(0.06, last - gap) ? NEEDLE_FEET_THROUGH : NEEDLE_FEET;
            if (fo > 0) lookAhead(fo);
          }
          while (a.i < a.n && a.s >= a.i * gap) {
            const n = a.hung[a.i]; a.i++;
            if (!n?.on) continue;
            const sp = 36, aim = lead(n.p.distanceTo(tMid(tmp3)) / sp, 0.65, V());
            n.hang = false; n.t = 0.2; n.life = 1.9; n.v.copy(aim).sub(n.p).normalize().multiplyScalar(sp); say('needle', { p: n.p.clone(), big: 0.6 });
          }
          if (a.s >= a.n * gap + 0.12) end(0.1);
        }
        if (act !== a) for (const n of a.hung) if (n?.hang) n.on = false;
        break;
      }
      // ---- it rains: she lifts her hand; the ground about them is marked, round after round; and a spear falls on each ----
      case 'rain': {
        if (a.stage === 'start') {
          a.n = a.few ? (phase2 ? 6 : 4) : phase2 ? 9 : 6; a.tell = 0.7; say('charge2', { p: me.pos.clone() }); to('raise');
          a.first = mark(T, 1.6, a.tell);
          const v0 = tVel(V()); v0.y = 0;
          for (let i = 0; i < a.n; i++) {
            const when = a.tell + i * 0.1, own = i === 0;
            const p = own ? null : V(T.x + v0.x * 0.6 * (i % 3) + rnd(4.6), 0, T.z + v0.z * 0.6 * (i % 3) + rnd(4.6));
            if (!own) later(i * 0.1, () => { if (act === a) mark(p, 1.5, when - i * 0.1); });
            later(when, () => {
              if (act !== a && phase !== 'fight') return;
              const at = own ? a.firstAt ?? T.clone() : p; at.y = ground(at.x, at.z);
              needles.add(V(at.x, at.y + 16, at.z), V(0, -90, 0), { len: 3.2, w: 0.34, life: 1, fall: { y: at.y, fn: () => {
                const c = V(at.x, at.y + 0.7, at.z), hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: 1.6, amount: 9, push: 6, lift: 5, from: me, falloff: false });
                drops(c, 14, 8); mist(c, 3, 0.5, 1.5); say('spear', { p: c.clone() }); if (hit.length) struckEye(hit, 0.4, c, 0.07, 0.7, V(0, -1, 0), 0.6);
              } } });
            });
          }
        }
        faceT(5); snap = 9; emberWant = 1;
        // (the first of them is under whoever she is against: it follows, and then it stops)
        if (a.t < a.tell - 0.28) { moveMark(a.first, T); a.firstAt = T.clone(); }
        const k = smooth(a.t, 0, 0.32), dn = smooth(a.t, a.tell, a.tell + 0.22);
        W.armR = { at: [-0.22, lerp(1.2, 2.02, k * (1 - dn)), 0.14], bend: [-1, 0.2, -0.5] }; W.head = [lerp(0, -22, k * (1 - dn)), 0, 0]; W.chest = [-8 * k * (1 - dn), 0, 0];
        // (SEEN.rain, on the ground: she gathers low, arms crossed before her, the right foot stepped out wide; rises, the right
        // arm swept out and up over her in a great arc and still circling as she calls, the left out low the other way, her back
        // arched and leant from the raised arm, her head up to where they will fall from and down on them; and at the call cuts
        // it down across her, bowed deep, the left swung out at her side against it)
        if (SEEN.rain && !flight.on) {
          const tl = a.tell, u = a.t / tl, g = a.k0 + (1 - a.k0) * smooth(a.t, 0, 0.26), r = smooth(a.t, 0.18, 0.6), dn = smooth(a.t, tl, tl + 0.22), top = smooth(a.t, 0.45, tl) * (1 - dn);
          const cR = flow(Math.min(u, 1), RAIN_R, dKey), cL = flow(Math.min(u, 1), RAIN_L, dKey2), wob = 0.07 * top;
          const rx = cR[0] + wob * Math.cos(a.t * 9), ry = cR[1] + wob * Math.sin(a.t * 9), rz = cR[2];
          W.armR = { at: [lerp(rx, 0.08, dn), lerp(ry, 0.88, dn), lerp(rz, 0.46, dn) + 0.26 * Math.sin(Math.PI * dn)], bend: [-1, lerp(lerp(-0.5, 0.25, r), -0.5, dn), lerp(lerp(-0.2, -0.45, r), 0.1, dn)] };
          W.armL = { at: [lerp(cL[0], 0.44, dn), lerp(cL[1], 1.02, dn), lerp(cL[2], 0.1, dn)], bend: [lerp(lerp(1, 0.4, r), 0.6, dn), lerp(lerp(-0.4, -1, r), -0.6, dn), lerp(lerp(-0.2, -0.3, r), -0.6, dn)] };
          const cy = lerp(-10 * r, 20, dn), ht = lerp(-8 * r, 14, dn);
          W.chest = [lerp(lerp(20 * g, -22, r), 32, dn), cy, lerp(-14 * r, 6, dn)]; W.spine = [lerp(lerp(8 * g, -8, r), 10, dn), 0, -6 * r * (1 - dn)]; W.hipTurn = [0, ht, 0];
          W.head = [lerp(lerp(16 * g, -26, smooth(a.t, 0.25, 0.5)), -4, smooth(a.t, 0.5, tl)) + 10 * dn, -0.8 * (cy + ht), 8 * r * (1 - dn)];
          W.hips = [W.hips[0] + lerp(-0.07 * g, 0.03, dn), W.hips[1], W.hips[2] + 0.06 * dn];
          sunk = lerp(lerp(0.2 * g, 0.14, r), 0.24, dn);
          snap = dn > 0 && dn < 1 ? 24 : 12;
          feetAt = RAIN_FEET;
          // (not leant toward a crouch of hers for the air: from the arm cut down across her, that lean turned a forearm over)
          if (a.t > tl + 0.08 && !AIR_KINDS.has(comboQ[0])) lookAhead(smooth(a.t, tl + 0.08, tl + 0.24));
        }
        else if (BODY.rain) {
          // (BODY: her right hand raised up and out before her right shoulder, where whoever she is against sees it, rising
          // on through the tell and turning a little as it calls them down, her chest arched back and turned with it, up on
          // her toes, her head up to where they will fall from and then down on them, her left hand low and back; and as the
          // first falls, the hand drawn down through the front of her, she bowed over it, her chest come back across)
          const tl = a.tell, kk = a.k0 + (1 - a.k0) * k, k2 = smooth(a.t, 0.32, tl), up = kk * (1 - dn), circ = 0.04 * kk * (1 - dn), sk = smooth(a.t, tl + 0.12, tl + 0.24);
          const ux = -0.48 - 0.04 * k2 + circ * Math.cos(a.t * 8), uy = 1.98 + 0.1 * k2 + circ * Math.sin(a.t * 8), uz = 0.3 + 0.04 * k2;
          W.armR = { at: [lerp(lerp(-0.3, ux, kk), -0.06, dn), lerp(lerp(1.0, uy, kk), 0.98, dn), lerp(lerp(0.16, uz, kk), 0.48, dn) + 0.22 * Math.sin(Math.PI * dn)], bend: [-1, lerp(0.25, -0.5, dn), lerp(-0.45, 0.1, dn)] };
          W.armL = { at: [lerp(0.3, 0.36, up) - 0.06 * dn, lerp(0.98, 0.92, up) + 0.14 * dn, lerp(0.16, -0.1, up) + 0.3 * dn], bend: [1, -0.4, -0.4] };
          W.chest = [-12 * up - 4 * k2 + 18 * dn * (1 - sk), -14 * up + 16 * dn * (1 - sk), 4 * up]; W.hipTurn = [0, -12 * up + 14 * dn * (1 - sk), 0]; W.spine = [-4 * up + 6 * dn * (1 - sk), 0, 0];
          W.head = [-20 * kk * (1 - smooth(a.t, 0.36, tl)) + 8 * dn * (1 - sk), 10 * up, 0];
          sunk = -0.03 * up + 0.14 * dn * (1 - sk);
          snap = dn > 0 && dn < 1 ? 22 : 10;
          if (a.t > tl + 0.08) lookAhead(smooth(a.t, tl + 0.08, tl + 0.24));
        }
        if (a.t < a.tell && Math.random() < dt * 30) { body && drops(body.palmAt('R', tmp2).clone(), 1, 2); }
        // (her hand is down as the first of them falls, and she goes on to the next thing: the rest fall the while)
        if (a.t >= a.tell + 0.24) end(0.1);
        break;
      }
      // ---- she is mist, and somewhere else: beside them, or behind; and, near enough, her claws at once ----
      case 'mist': {
        if (a.stage === 'start') { vanish(); a.to = spot(Math.random() < 0.5 ? 'behind' : 'beside'); to('out'); }
        if (a.stage === 'out') { vel.set(0, 0, 0); if (a.s >= 0.18) { appear(a.to); yaw = Math.atan2(T.x - me.pos.x, T.z - me.pos.z); to('in'); } }
        else { faceT(12); W.chest = [6, 0, 0]; if (a.s >= 0.16) { if (flatTo(foe) < 4.6 && Math.random() < 0.75 && !still && !comboQ.length) { begin('claws', { stage: 'start' }); break; } end(0.1); } }
        break;
      }
      // ---- brought to half: the Crimson Court. Blood goes up round her; the blade is in her hand, and stays ----
      case 'court': {
        if (COURT_CLEAR && a.t < 1.2) courtSeekFrame(a);
        guard = 0.3; darkWant = 0.3 * (1 - smooth(a.t, 1.8, 2.5)); faceT(4);
        const k = smooth(a.t, 0, 0.5), up = smooth(a.t, 1.2, 1.5);
        sunk = 0.34 * k * (1 - up); snap = up > 0 ? 24 : 7;
        W.armR = { at: [lerp(-0.1, -0.62, up), lerp(1.36, 1.9, up), lerp(0.3, 0.1, up)], bend: [-1, 0.1, -0.5] }; W.armL = { at: [lerp(0.1, 0.5, up), lerp(1.3, 1.0, up), lerp(0.28, -0.1, up)], bend: [1, -0.3, -0.4] };
        W.chest = [lerp(24 * k, -12, up), 0, 0]; W.head = [lerp(22 * k, -16, up), 0, 0]; emberWant = 1;
        if (BODY.court) {
          // (BODY: knelt, her hands drawn in to her breast and lower as what rises about her gathers, a shiver in them; then
          // her arms raised unevenly, the right first and high over her, the left after it opened out wide at her breast,
          // palm up, not a picture of the right turned over; and through the hold they go on rising and opening, her back
          // arching further, up on her toes, her head thrown back)
          const kk = smooth(a.t, 0.4, 1.2), uR = smooth(a.t, 1.12, 1.45), uL = smooth(a.t, 1.26, 1.68), hold = smooth(a.t, 1.45, 2.6), u2 = Math.max(uR, uL), sh = 0.012 * Math.sin(a.t * 23) * kk * (1 - u2);
          sunk = 0.34 * k * (1 - u2) + 0.05 * kk * (1 - u2) - 0.03 * hold; snap = u2 > 0 ? 24 - 12 * hold : 7;
          W.armR = { at: [lerp(-0.1 + 0.03 * kk, -0.46 - 0.12 * hold, uR), lerp(1.36 - 0.1 * kk + sh, 2.0 + 0.14 * hold, uR), lerp(0.3 - 0.04 * kk, 0.14 - 0.12 * hold, uR)], bend: [-1, 0.1, -0.5] };
          W.armL = { at: [lerp(0.1 - 0.02 * kk, 0.62 + 0.1 * hold, uL), lerp(1.3 - 0.08 * kk - sh, 1.3 + 0.18 * hold, uL), lerp(0.28 - 0.03 * kk, 0.24 - 0.12 * hold, uL)], bend: [1, lerp(-0.3, -0.6, uL), lerp(-0.5, -0.2, uL)] };
          W.chest = [lerp(24 * k + 6 * kk, -12 - 9 * hold, u2), 7 * (uR - uL) + 3 * hold, -3 * hold]; W.spine = [lerp(4 * kk, -6 * hold, u2), 0, 0]; W.head = [lerp(22 * k + 6 * kk, -16 - 9 * hold, u2), -4 * hold, 0];
        }
        if (up <= 0 && Math.random() < dt * 60) { const an = Math.random() * TAU, r = 1.6 * (1 - a.t / 1.4) + 0.3; fx.spawn({ kind: 1, x: me.pos.x + Math.cos(an) * r, y: me.pos.y + 0.1, z: me.pos.z + Math.sin(an) * r, vx: -Math.sin(an) * 3, vy: 3 + 3 * Math.random(), vz: Math.cos(an) * 3, life: 0.6, size: [0.08, 0.03], colour: [1.5, 0.06, 0.12], grav: 0, drag: 0.5 }); }
        if (once('burst', 1.2)) {
          phase2 = true; lifeMax = LIFE * SECOND; life = lifeMax; hud?.two(true); hud?.name(HP_NAME2); if (foe === you) you.most = 300;
          // (and the night comes down, with no wall to it, and stays: what was left of her hall is gone at once)
          if (dom.on) domEnd(); domStart(true); dom.seen = 2; lastRanged = true;
          const p = mid(V()); drops(p, 50, 11); bats(p, 26, 8, 0.7); mist(p, 12, 0.8); instant(p, 0.16, 1); white = Math.max(white, 0.3); shake = Math.max(shake, 1); marksClear();
          deal({ kind: 'blow', phenomenon: 'blood', at: p, r: 5, amount: 6, push: 16, lift: 6, from: me });
          say('bloom', { p });
        }
        if (a.t >= a.dur) end(0.3);
        break;
      }
      // ---- the Court's lashes: what is in her cup, a stream at a time. One rears over her, alight; a round is marked
      // under whoever she is against (it follows them, and stops); and it comes down there. And the next, sooner. And
      // at the last all four rear together, a great round is marked, and they come down on it as one ----
      case 'lash': {
        if (a.stage === 'start') { a.n = a.few ? 3 : 6 + Math.floor(Math.random() * 3); a.i = 0; a.off = Math.floor(Math.random() * SN); a.until = 0; a.cur = null; say('tell', { p: me.pos.clone() }); to('one'); }
        faceT(7); emberWant = 1; bloodT = 0.4;
        const jb = a.cur?.job, struck = !jb || jb.t >= jb.tell, lift = jb && !struck ? clamp(jb.t / 0.3, 0, 1) : 0;
        // (she lifts the cup, and beats the time of it with her other hand: up as it rears, down as it falls)
        snap = struck ? 34 : 11;
        W.armL = { at: [0.2, 1.24 + 0.36 * (a.stage === 'all' ? 1 : 0.55), 0.3], bend: [1, -0.7, -0.2] };
        W.armR = struck ? { at: [-0.22, 0.98, 0.56], bend: [-1, -0.5, 0.1] } : { at: [-0.42, 1.2 + 0.56 * lift, -0.04], bend: [-1, 0.1, -0.6] };
        W.chest = struck ? [10, 12, 0] : [-6 * lift, -14 * lift, 0]; W.head = [struck ? 4 : -8 * lift, 0, 0];
        if (BODY.lash && (flight.on || !SEEN.lash)) {
          // (BODY: she conducts it. As each rears she leans back with it, the cup lifted, her right hand up and back over her
          // shoulder, up on her toes; as each falls, down and through: the hand swept down across the front of her, she
          // bowed over it, sunk into it; the next rearing already lifting her. At the last, all four: her whole body drawn
          // up and back with them, and down with them as one, deep. Aloft, all of it bent down to where they are)
          let up = 0, fall = 0;
          for (const st of streams) { const j = st.job; if (j?.kind !== 'lash') continue; if (j.t < j.tell) up = Math.max(up, smooth01(j.t / Math.min(0.32, j.tell))); else fall = Math.max(fall, Math.exp(-(j.t - j.tell) / 0.17)); }
          // (until the first has fallen, its rearing begins from the share a string's recovery already leant her into, `a.k0`)
          if (fall > 0) a.fell = true; else if (!a.fell) up = (a.k0 ?? 0) + (1 - (a.k0 ?? 0)) * up;
          const all = a.stage === 'all' ? 1 : 0, g = up * (1 - fall), bd = reachDown(), dn = fall * (1 + 0.6 * all);
          snap = fall > 0.55 ? 30 : 13;
          W.armL = { at: [0.2 + 0.04 * all, 1.24 + 0.2 * (all ? 0.9 : 1) + 0.1 * g * (1 - all) - 0.12 * fall, 0.3 + 0.08 * all - 0.12 * g * (1 - all) + 0.16 * fall], bend: [1, -0.7, -0.2] };
          const rx = lerp(lerp(-0.36, -0.5, g), -0.06, fall), ry = lerp(lerp(1.06, 1.9 + 0.16 * all, g), 0.94 - 0.08 * all, fall), rz = lerp(lerp(0.2, -0.12, g), 0.58, fall);
          W.armR = { at: [rx, ry - 0.004 * bd, rz], bend: [-1, lerp(lerp(-0.2, 0.2, g), -0.5, fall), lerp(lerp(-0.4, -0.6, g), 0.1, fall)] };
          W.chest = [-4 - 14 * g - 8 * all * g + 18 * dn + 0.55 * bd, -10 * g + 14 * fall, 4 * g]; W.spine = [-5 * g + 6 * dn + 0.3 * bd, 0, 0];
          W.hipTurn = [0, -10 * g + 12 * fall, 0]; W.head = [-10 * g + 4 * fall + 0.25 * bd, 4 * g, 0];
          sunk = 0.04 - 0.03 * g + 0.1 * fall + 0.12 * all * fall;
          if (all && a.s > 0.8) lookAhead(smooth(a.s, 0.8, 1.02));
        }
        // (SEEN.lash, on the ground: the right foot set back and out, her head going with each fall)
        if (SEEN.lash && BODY.lash && !flight.on) {
          let up = 0, fall = 0;
          for (const st of streams) { const j = st.job; if (j?.kind !== 'lash') continue; if (j.t < j.tell) up = Math.max(up, smooth01(j.t / Math.min(0.32, j.tell))); else fall = Math.max(fall, Math.exp(-(j.t - j.tell) / 0.17)); }
          if (fall > 0) a.fell = true; else if (!a.fell) up = (a.k0 ?? 0) + (1 - (a.k0 ?? 0)) * up;
          const all = a.stage === 'all' ? 1 : 0, g = up * (1 - fall), dn = fall * (1 + 0.6 * all), set = smooth(a.t, 0, 0.25);
          // (both hands, her chest, spine, hips and how far she is sunk as D's are, which carry her cup where it was, to the
          // millimetre, for what is in it goes out of it from there; the rest on what does not move it: her feet, her head)
          W.armL = { at: [0.2 + 0.04 * all, 1.24 + 0.2 * (all ? 0.9 : 1) + 0.1 * g * (1 - all) - 0.12 * fall, 0.3 + 0.08 * all - 0.12 * g * (1 - all) + 0.16 * fall], bend: [1, -0.7, -0.2] };
          { const rx = lerp(lerp(-0.36, -0.5, g), -0.06, fall), ry = lerp(lerp(1.06, 1.9 + 0.16 * all, g), 0.94 - 0.08 * all, fall), rz = lerp(lerp(0.2, -0.12, g), 0.58, fall); W.armR = { at: [rx, ry, rz], bend: [-1, lerp(lerp(-0.2, 0.2, g), -0.5, fall), lerp(lerp(-0.4, -0.6, g), 0.1, fall)] }; }
          W.chest = [-4 - 14 * g - 8 * all * g + 18 * dn, -10 * g + 14 * fall, 4 * g]; W.spine = [-5 * g + 6 * dn, 0, 0];
          W.hipTurn = [0, -10 * g + 12 * fall, 0]; W.head = [-10 * g + 4 * fall, 4 * g + 8 * fall, -6 * g];
          sunk = 0.04 - 0.03 * g + 0.1 * fall + 0.12 * all * fall;
          snap = fall > 0.55 ? 30 : 13;
          feetAt = LASH_FEET;
          if (all && a.s > 0.8) lookAhead(smooth(a.s, 0.8, 1.02));
        }
        if (a.stage === 'one') {
          if (a.s >= a.until) {
            if (a.i >= a.n) { if (a.few) { if (!streams.some((x) => x.job)) end(0.2); break; } to('all'); break; }
            // (one after another, and the next reared before the last has fallen: there are always two of them up)
            const st = streams.find((x) => !x.job && !x.root && !x.gone), tell = a.i === 0 ? 0.38 : Math.max(0.22, 0.34 * Math.pow(0.9, a.i));
            if (!st) { a.until = a.s + 0.04; break; }
            st.job = lashJob(T, tell, 5, 1.45); a.cur = st; a.until = a.s + tell * 0.5; a.i++;
            say('needle', { p: mid(), big: 0.5 });
          }
          // (the round under them follows; a quarter of a second before the blow, it stops)
          for (const st of streams) { const j2 = st.job; if (j2?.kind === 'lash' && j2.t < j2.tell - 0.16) j2.at.copy(fallAt(j2.tell - j2.t + 0.1)); }
        } else {
          if (!a.done.all) {
            a.done.all = true;
            streams.forEach((st, q) => { st.job = lashJob(T, 0.6, q === 0 ? 12 : 0, 2.5, q === 0, true); }); a.cur = streams[0]; say('charge2', { p: me.pos.clone() });
          }
          const j0 = streams[0].job;
          if (j0 && j0.t < j0.tell - 0.2) { const at = fallAt(j0.tell - j0.t + 0.1); for (const st of streams) st.job?.at.copy(at); }
          if (a.s >= 0.6 + 0.42) end(0.2);
        }
        break;
      }
      // ---- the cup held out, and a spear of what is in it: gathered at its mouth, alight; a lane told on the ground
      // (her aim follows them, and stops); and it is all the way down the lane. Three, each aimed anew, each sooner ----
      case 'spout': {
        if (a.stage === 'start') { a.i = 0; a.next = 0; a.cur = null; say('tell', { p: me.pos.clone() }); to('aim'); }
        emberWant = 1; snap = 14; bloodT = 0.4;
        const jb = a.cur?.job, fired = jb && jb.t >= jb.tell;
        W.armL = { at: [0.08, 1.42, fired ? 0.66 : 0.5], bend: [1, -0.6, 0.1] }; W.armR = { at: [-0.4, 1.0, -0.16], bend: [-1, -0.2, -0.6] }; W.chest = [fired ? 10 : 2, 16, 0]; W.hipTurn = [0, 8, 0];
        if (BODY.spout) {
          // (BODY: the cup held out on a line to them, her other hand back and up against it, a fencer's line, sunk a little
          // and lower each time; it breathes while it gathers, drawn in toward her as the jet swells at its mouth; as her
          // aim stops, all of it tightens; as it goes, the cup thrust down the line, her chest after it, and a recoil.
          // Tighter, and lower, as they come sooner. Aloft, all of it bent down to where they are)
          // (the first jet's gathering begins from the share a string's recovery already leant her into, `a.k0`)
          const g0 = jb && !fired ? smooth01(jb.t / jb.tell) : 0, g = a.i <= 1 && !fired ? (a.k0 ?? 0) + (1 - (a.k0 ?? 0)) * g0 : g0, fz = jb && fired ? Math.exp(-Math.max(0, jb.t - jb.tell) / 0.13) : 0, lock = jb?.locked && !fired ? 1 : 0;
          const tight = clamp(a.i / 5, 0, 1), br = Math.sin(a.t * 2.6), bd = reachDown();
          W.armL = { at: [0.1 - 0.04 * tight, 1.42 + 0.025 * br * (1 - g) - 0.005 * bd + 0.03 * g, 0.56 - 0.12 * g + 0.22 * fz], bend: [1, -0.6, 0.1] };
          W.armR = { at: [-0.44 - 0.05 * g, 1.16 + 0.14 * g - 0.1 * fz + 0.06 * tight, -0.2 - 0.08 * g + 0.06 * fz], bend: [-1, 0.15, -0.6] };
          W.chest = [2 - 7 * g + 13 * fz + 0.55 * bd + 1.4 * br, 18 + 6 * g - 6 * fz + 4 * lock, 0]; W.hipTurn = [0, 9 + 4 * tight - 6 * g + 8 * fz, 0]; W.spine = [-3 * g + 5 * fz + 0.3 * bd, 4 + 2 * lock, 0];
          W.head = [-3 * g + 2 * fz + 0.3 * bd, -8 - 2 * lock, 0];
          W.hips = [W.hips[0], W.hips[1], W.hips[2] - 0.03 * g + 0.04 * fz]; sunk = 0.05 + 0.07 * tight + 0.04 * lock + 0.03 * fz;
          snap = fz > 0.4 ? 30 : 14 + 6 * tight + 6 * lock;
        }
        // (SEEN.spout, on the ground: the back foot stepped back and out, her free arm drawn back behind her hip)
        if (SEEN.spout && BODY.spout && !flight.on) {
          const g0 = jb && !fired ? smooth01(jb.t / jb.tell) : 0, g = a.i <= 1 && !fired ? (a.k0 ?? 0) + (1 - (a.k0 ?? 0)) * g0 : g0, fz = jb && fired ? Math.exp(-Math.max(0, jb.t - jb.tell) / 0.13) : 0, lock = jb?.locked && !fired ? 1 : 0;
          const tight = clamp(a.i / 5, 0, 1), br = Math.sin(a.t * 2.6), set = smooth(a.t, 0, 0.25), B = SPOUT_BACK;
          W.armR = { at: [lerp(-0.44, B[0], set), lerp(1.16, B[1], set) + 0.06 * g - 0.12 * fz, lerp(-0.2, B[2], set) - 0.06 * g + 0.08 * fz], bend: [-1, -0.2, -0.6] };
          // (her chest, spine, hips and how far she is sunk as D's are, which carry her cup where it was, to the millimetre, for
          // the jet goes out from it; the more of her laid on what does not move her cup's shoulder: her feet, her free arm, her head)
          W.chest = [2 - 7 * g + 13 * fz + 1.4 * br, 18 + 6 * g - 6 * fz + 4 * lock, 0]; W.hipTurn = [0, 9 + 4 * tight - 6 * g + 8 * fz, 0]; W.spine = [-3 * g + 5 * fz, 4 + 2 * lock, 0];
          W.head = [-3 * g + 2 * fz, -8 - 2 * lock, -8 * set];
          // (her hips: as D's block above has already set them)
          sunk = 0.05 + 0.07 * tight + 0.04 * lock + 0.03 * fz;
          snap = fz > 0.4 ? 30 : 14 + 6 * tight + 6 * lock;
          feetAt = SPOUT_FEET;
        }
        if (a.s >= a.next && a.i < (a.few ? 2 : 5)) {
          const tell = [0.36, 0.28, 0.24, 0.21, 0.19][a.i], st = streams.find((x) => !x.job && !x.root && !x.gone) ?? streams[(a.i * 3 + 1) % SN];
          st.job = { kind: 'spear', t: 0, tell, dir: fwdOf(yaw, V()), end: V(), hurt: 8, locked: false, curl: rnd(1.8) }; a.cur = st; a.next = a.s + tell + 0.06; a.i++;
          say('needle', { p: mid(), big: 0.7 });
        }
        if (jb && !jb.locked) {
          faceT(9);
          if (jb.t >= jb.tell - 0.16) {
            jb.locked = true; fwdOf(yaw, jb.dir);
            // (from the air: at them, where they will be and at whatever height, and on through them; the lane is told
            // there, not from under her)
            if (flight.h > 1) {
              lane(tmp2.copy(T).addScaledVector(jb.dir, -3.4), jb.dir, 7.5, 1.15, 0.27 + 0.16, 1.0);
              lead(0.23, 0.6, tmp3); jb.dir.copy(tmp3).sub(cupAt).normalize(); jb.end.copy(tmp3).addScaledVector(jb.dir, 4.2);
              jb.end.y = Math.max(jb.end.y, ground(jb.end.x, jb.end.z) + 0.5); jb.dir.copy(jb.end).sub(cupAt).normalize();
            }
            else { const far = Math.min(26, d + 9); lane(me.pos, jb.dir, far, 1.15, 0.27 + 0.16, 2.4); jb.end.copy(me.pos).addScaledVector(jb.dir, far); jb.end.y = ground(jb.end.x, jb.end.z) + 1.0; }
            say('pin', { p: me.pos.clone() });
          }
          else { fwdOf(yaw, jb.dir); jb.end.copy(me.pos).addScaledVector(jb.dir, 2); }
        }
        if (a.i >= (a.few ? 2 : 5) && !streams.some((st) => st.job?.kind === 'spear')) end(0.2);
        break;
      }
      // ---- AIR: her attacks from the air as she is first (the head of the file, AIR; design-carmilla-air.md). The crouch of
      // his picture, her aim following them; one beat of her wings throws her up and SETS it; the stroke; then the next of
      // a string begun at once from the crouch in the air, or down, and her landing ----
      case 'volta': case 'stoop': case 'ronde': {
        const K = a.kind, A = ALOFT[K], D = Math.PI / 180;
        if (a.stage === 'start') {
          a.air = Boolean(a.inAir) || airH > 0.4; a.b = a.air ? ALOFT.bound : A.gather; a.h0 = a.air ? airH : 0;
          a.hits = new Set(); a.hits2 = new Set(); a.at = V(); a.way = V(); a.p0 = V(); a.yawL = yaw;
          a.turn = Math.random() < 0.5 ? 1 : -1;
          if (!a.air) { airN = 0; airTook = 0; }
          airN++;
          // (her wings, if they are not out already, from folded down her back)
          if (airOutK < 0.02) for (const s of WING_SIDES) { const o = airWing[s]; o.raise = -40; o.spread = 0; o.sweep = -30; }
          say('tell', { p: me.pos.clone() }); if (airOutK < 0.5) say('unfurl', { p: mid() });
          // (AIR-M: into the crouch from what she was doing as begin() kept it, not from her bare stance: the stage is set
          // here as to() sets it, without its hand-over, which would keep the stance instead)
          a.stage = 'gather'; a.s = 0;
          // (AIR-M2: the whirl's crouch, by chance of the four, held to its end; the next one's drawn now)
          if (AIR_CROUCH === 'mix' && K === 'volta' && !a.air) { a.cv = cvNext; cvNext = cvDraw(a.cv); }
          // (the crouch's depth, kept for the push out of it)
          a.cH = crouchOf(K, a.air).hips[1] - 0.05; airTuck = a.air ? 1 : 0;
        }
        // (none can hang: an air act older than this is let go, whatever it was doing)
        if (a.t > ALOFT.out) { airOut(); coolOf.air = ALOFT.again; end(0.1); break; }
        emberWant = 1;
        const u = a.bt === undefined ? 0 : a.t - a.bt, beat = a.bt !== undefined && u < 0.1;
        airBeat = beat; airDt = dt;
        airFurlFrame(a, dt);
        { const cv = a.stage === 'gather' ? crouchV(K, a.air) : null; if (cv) cvAt = cv; cvK += ((cv ? 1 : 0) - cvK) * Math.min(1, dt * 12); }
        // (AIR-M: the push out of the crouch, 0 to 1 over the first frames after the beat; and how far up she is, a share of
        // the rise, `x0` s into it: off the ground eased in and out (AIR_RISE), so that her legs straighten under her as she
        // leaves it, as high at the same frame; in the air thrown up by the beat, fastest at once)
        const push = a.bt === undefined ? 0 : smooth(u, 0, 0.07);
        // (her far eye shut while she crouches; opened as she rises)
        airWink(a.bt === undefined ? smooth(a.s, 0, 0.16) : 1 - smooth(u, 0.08, 0.3));
        if (a.stage === 'gather') {
          // (crouched as in his picture: down and back over her heels, bowed, her face lifted to them from under her brow;
          // her body drawn turned to her right of where she aims, her head back over her left shoulder to them, one eye
          // alight; the wings rising to their shape and still rising to the beat; sinking a little lower as it comes;
          // what is to be set follows them)
          const k = smooth(a.s, 0, 0.16), w = crouchV(K, a.air)?.wings ?? AIR_WINGS[K], up = 0.8 + 0.2 * smooth(a.s, 0, a.b), coil = smooth(a.s, a.b - 0.14, a.b);
          faceT(12); snap = k < 1 ? 20 : 14;
          if (a.air) { airAt(a.h0, dt); vel.x *= Math.max(0, 1 - dt * 6); vel.z *= Math.max(0, 1 - dt * 6); }
          else { vel.x *= Math.max(0, 1 - dt * 12); vel.z *= Math.max(0, 1 - dt * 12); }
          airCrouch(K, k, a.air, coil);
          if (a.air) airTuck = 1;
          yawOwn = true; yawD = yaw - turnOf(K, a.air) * D * k; yawAim = yawD;
          const lo = K === 'ronde' ? 8 * (a.turn > 0 ? 0 : 1) : 0, ro = K === 'ronde' ? 8 * (a.turn > 0 ? 1 : 0) : 0;
          const cb = crouchOf(K, a.air), bow = AIR_LEAN * (cb.hipTurn[0] + cb.spine[0] + cb.chest[0]) * k;
          airWings(dt, w[0][0] * up - lo, w[0][1], w[0][2] - bow, w[1][0] * up - ro, w[1][1], w[1][2] - bow, 1, 12);
          airAim(a, K, false);
          if (a.s >= a.b) {
            // (the beat: wings struck down; her eye flares; the aim is SET, and nothing is aimed anew after it)
            airAim(a, K, true); a.bt = a.t; a.p0.copy(me.pos); a.y0 = airH;
            // (AIR-M: where her hands were in the crouch, the first key of every stroke after it)
            a.r0 = W.armR.at.slice(); a.l0 = W.armL.at.slice(); a.rb0 = W.armR.bend.slice(); a.lb0 = W.armL.bend.slice(); airKeys(a, K);
            say('wing', { p: mid() }); say('pin', { p: me.pos.clone() }); body.ghost(); hitK = Math.max(hitK, 0.25);
            to(K === 'volta' ? 'turn' : K === 'stoop' ? 'rise' : 'spring');
          }
        } else if (a.stage === 'drop' || (a.stage === 'land' && K !== 'stoop')) {
          // (down, and her landing: her legs reach for the ground, her wings held up to brake; her knees take it over
          // frames and give it back, her hands come to where they rest as she stands, her wings fold; leaning, if a string
          // goes on, toward its tell)
          const dropT = A.drop ?? 0.22, landT = A.land ?? 0.22;
          if (a.stage === 'drop') {
            const x = clamp(a.s / dropT, 0, 1); airAt(Math.max(0, a.hd * (1 - x * x)), dt); vel.x *= 0.9; vel.z *= 0.9; snap = 12;
            airTuck = 0.3 * (1 - x);
            W.hips = [0, -0.04 * (1 - x), 0]; W.hipTurn = [4 * x, 0, 0]; W.spine = [4, 0, 0]; W.chest = [lerp(-2, 10, x), 0, 0]; W.neck = [4, 0, 0]; W.head = [lerp(-2, 12, x), 0, 0];
            // (ronde's are over her head from the last rake: brought down through it)
            const hx = K === 'ronde' ? smooth01(x) : 1;
            W.armR = { at: l3([-0.32, 1.85, 0.3], [-0.44, lerp(1.2, 1.04, x), 0.14], hx), bend: l3([-0.8, -0.3, -0.4], [-0.5, -1, -0.1], hx) }; W.armL = { at: l3([0.32, 1.85, 0.3], [0.44, lerp(1.24, 1.08, x), 0.12], hx), bend: l3([0.8, -0.3, -0.4], [0.5, -1, -0.1], hx) };
            dWing(48, 0.95, -10, 48, 0.95, -10, 10);
            if (x >= 1) { airAt(0, dt); say('land', { p: me.pos.clone(), big: 0.5 }); say('fold', { p: mid() }); to('land'); }
          } else {
            airAt(0, dt); snap = 14; vel.x *= 0.6; vel.z *= 0.6;
            const k = smooth(a.s, 0, landT), hit = smooth(a.s, 0, 0.05) * (1 - smooth(a.s, 0.08, landT));
            airTuck = 0; airFeetW = null;
            W.hips = [0, airLandHips(a.s, landT, 0.4), -0.06 * hit]; W.hipTurn = [10 * hit, 0, 0]; W.spine = [8 * hit, 0, 0]; W.chest = [lerp(10, -3, k) + 14 * hit, 0, 0]; W.neck = [2, 0, 0]; W.head = [lerp(12, -5, k) - 10 * hit, 0, 0];
            W.armR = { at: [lerp(-0.44, -0.3, k), lerp(1.04, 0.86, k) - 0.16 * hit, lerp(0.14, 0.1, k) + 0.1 * hit], bend: l3([-0.5, -1, -0.1], [-1, -0.5, -0.5], k) };
            W.armL = { at: [lerp(0.44, 0.1, k), lerp(1.08, 1.08, k) - 0.18 * hit, lerp(0.12, 0.2, k) + 0.12 * hit], bend: l3([0.5, -1, -0.1], [1, -0.5, -0.3], k) };
            airWings(dt, -60, 0, -30, -60, 0, -30, 0, 10);
            lookAhead(k);
            if (a.s >= landT) { airOut(); coolOf.air = ALOFT.again; end(0.1); }
          }
        } else if (K === 'volta') {
          const H = a.air ? Math.min(a.y0 + A.more, A.top) : A.high;
          if (a.stage === 'turn' || a.stage === 'hang') airAt(lerp(a.y0, H, airLift(a, u, A.rise)), dt);
          if (a.stage === 'turn') {
            // (her legs drive her up out of the crouch; one whole turn to her right, her hips ahead of it and her chest
            // behind, her head on them, then round, then on them again; the right hand flung out of across her to full reach,
            // trailing behind her as she turns, and whipped round onto the lane: the throw, read from the arm; the left off
            // the ground and curved over her head; knees drawn up in the turn and let down)
            const v = clamp((u - 0.02) / (A.throw - 0.02), 0, 1), ex = push;
            snap = lerp(30, 44, smooth01(a.s / 0.05)); yaw = a.yawL;
            const tq = turnOf(K, a.air); yawOwn = true; yawD = a.yawL - tq * D - (360 - tq) * D * smooth01(v); yawAim = yawD;
            W.armR = { at: flow(v, a.keys.R, keyAR), bend: flow(v, a.keys.RB, keyBR) }; W.armL = { at: flow(v, a.keys.L, keyAL), bend: flow(v, a.keys.LB, keyBL) };
            const c = crouchOf(K, a.air);
            W.hips = [0, lerp(a.cH, 0.05, ex) - 0.3 * smooth(v, 0.2, 0.5) * (1 - smooth(v, 0.8, 1)), lerp(c.hips[2], 0, ex)];
            // (her hands go up with her shoulders as her legs straighten, until the fling takes them: an arm left where the
            // crouch had it is pulled straight in a frame or two)
            const sh = (W.hips[1] - a.cH) * (1 - smooth(v, 0.1, 0.45)); keyAR[1] += sh; keyAL[1] += sh;
            W.hipTurn = [lerp(c.hipTurn[0], 0, ex), -14 * Math.sin(Math.PI * smooth(v, 0, 0.7)), 0]; W.spine = [lerp(c.spine[0], 4, ex), 0, 0];
            W.chest = [lerp(c.chest[0] + 5, 6, ex), lerp(c.chest[1], 0, ex) + 22 * Math.sin(Math.PI * smooth(v, 0.05, 0.8)) - 14 * smooth(v, 0.78, 1), lerp(c.chest[2], -6, ex)];
            W.neck = [lerp(6, 2, ex), lerp(18, 0, smooth(v, 0, 0.4)), 0];
            W.head = [lerp(c.head[0], -4, ex), c.head[1] * (1 - smooth(v, 0, 0.45)) - 22 * Math.sin(Math.PI * smooth(v, 0.45, 1)), lerp(c.head[2], 0, ex)];
            airTuck = smooth(v, 0.15, 0.45) * (1 - smooth(v, 0.8, 1));
            if (AIR_CLEAN) dWing(12, 0.35, -58, 12, 0.35, -58, 30); else dWing(20, 1, -20, 20, 1, -20, 30);
            if (!a.done.v1) { a.done.v1 = true; airStroke('R', { claws: 3, spread: 0.30, wide: 0.15, hold: 0.16, go: 0.5 }); }
            airFeed('R');
            if (u >= A.throw) {
              // (the throw: from 2.5 m down the lane from her hand, at its height, to where was set; it bursts on the first
              // thing built in the way and stands there)
              airLet('R');
              const b = V(palmR.x + a.way.x * A.from, palmR.y, palmR.z + a.way.z * A.from), S2 = a.at.clone();
              if (ruin) { const far = b.distanceTo(S2); for (let q = 0.6; q < far; q += 0.6) { airP.lerpVectors(b, S2, q / far); if (ruin.touches(airP, 0.6)) { S2.copy(airP); break; } } }
              whirlOut(b, S2, palmR);
              say('whirl', { p: b, big: 1 }); say('swing', { p: mid(), big: 0.9 });
              to('hang');
            }
          } else if (a.stage === 'hang') {
            // (the follow-through: her arm on past the lane and across her, arched back from the throw and carried back by
            // it, the left let down behind her; wings wide)
            snap = 14; yaw = a.yawL;
            const k = clamp(a.s / A.hang, 0, 1), e = smooth01(k);
            W.armR = { at: flow(k, VOLTA_HANG_R, keyAR), bend: l3([-0.3, -1, 0.3], [-0.6, -0.8, -0.1], e) }; W.armL = { at: flow(k, AIR_CLEAN ? VOLTA_HANG_L_CLEAN : VOLTA_HANG_L, keyAL), bend: l3(AIR_CLEAN ? [1, -0.6, -0.4] : [1, 0.3, -0.5], [0.5, -1, -0.1], e) };
            W.hips = [0, lerp(0.05, -0.05, e), 0]; W.hipTurn = [0, lerp(0, 4, e), 0]; W.spine = [lerp(4, 0, e), 0, 0];
            W.chest = [lerp(6, -10, smooth(k, 0, 0.5)) + 4 * smooth(k, 0.5, 1), lerp(-14, -4, e), lerp(-6, 0, e)]; W.neck = [2, 0, 0]; W.head = [-4, 0, 0];
            airTuck = 0;
            vel.x = -a.way.x * 0.6 / A.hang; vel.z = -a.way.z * 0.6 / A.hang;
            dWing(30, 1, -10, 30, 1, -10);
            if (a.s >= A.hang) { vel.x = vel.z = 0; if (!airNext(a, d)) { a.hd = airH; to('drop'); } break; }
          }
        } else if (K === 'stoop') {
          const riseT = a.air ? A.riseAir : A.rise, fallT = a.air ? A.fallAir : A.fall;
          if (a.stage === 'rise') {
            // (her legs drive her up out of the cat's crouch, her hands thrown down and back off the ground, then out to her
            // sides as she rises, long and straight, her head up at them; high toward them, to the point short of where was
            // set (or up and back to it))
            const e = airLift(a, a.s, riseT), ex = push, kh = clamp(a.s / riseT, 0, 1);
            airAt(lerp(a.y0, A.high, e), dt);
            airP.lerpVectors(a.p0, a.top, e); vel.x = (airP.x - me.pos.x) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); vel.z = (airP.z - me.pos.z) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0);
            yaw = a.yawL; snap = ex < 1 ? 36 : 18;
            const c = CROUCH[a.air ? 'air' : K];
            W.armL = { at: flow(kh, a.keys.L, keyAL), bend: l3(a.lb0, [1, -0.2, -0.5], ex) }; W.armR = { at: flow(kh, a.keys.R, keyAR), bend: l3(a.rb0, [-1, -0.2, -0.5], ex) };
            W.hips = [0, lerp(a.cH, 0.04, ex), lerp(c.hips[2], 0, ex)]; W.hipTurn = [lerp(c.hipTurn[0], 0, ex), 0, 0]; W.spine = [lerp(c.spine[0], 2, ex), 0, 0];
            W.chest = [lerp(c.chest[0] + 5, -8, ex), lerp(c.chest[1], 0, ex), 0]; W.neck = [lerp(6, 0, ex), lerp(16, 0, ex), 0]; W.head = [lerp(c.head[0], -6, ex), lerp(28, 0, ex), 0];
            airTuck = 0;
            dWing(60, 0.6, -10, 60, 0.6, -10);
            if (a.s >= riseT) to('top');
          } else if (a.stage === 'top') {
            // (spread on the sky: arms up and back, claws open, knees drawn up, wings wide)
            airAt(A.high, dt); vel.x = (a.top.x - me.pos.x) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); vel.z = (a.top.z - me.pos.z) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); yaw = a.yawL; snap = 18;
            const k = clamp(a.s / A.top, 0, 1), e = smooth01(k), h = flow(k, STOOP_TOP, keyAL);
            W.armL = { at: h, bend: l3([1, -0.2, -0.5], [1, 0.3, -0.5], e) }; W.armR = { at: [-h[0], h[1], h[2]], bend: l3([-1, -0.2, -0.5], [-1, 0.3, -0.5], e) };
            W.hips = [0, lerp(0.04, -0.26, e), 0]; W.hipTurn = [0, 0, 0]; W.spine = [lerp(2, -4, e), 0, 0]; W.chest = [lerp(-8, -22, e), 0, 0]; W.neck = [0, 0, 0]; W.head = [lerp(-6, -16, e), 0, 0];
            airTuck = e;
            dWing(60, 1, 0, 60, 1, 0, 20);
            if (a.s >= A.top) {
              was.copy(me.pos); say('stoop', { p: mid() });
              airStroke('L', { claws: 3, spread: 0.28, hold: 0.20, go: 0.55 }); airStroke('R', { claws: 3, spread: 0.28, hold: 0.20, go: 0.55 });
              to('fall');
            }
          } else if (a.stage === 'fall') {
            // (down claws first on the place that was set, a straight line, head down, wings swept back, her legs long
            // behind her and brought back under her at its end, so that she meets the ground on her feet; whoever is on her
            // way, or at its end, is struck once)
            const x = clamp(a.s / fallT, 0, 1);
            airAt(Math.max(0.06, A.high * (1 - x)), dt);
            airP.lerpVectors(a.top, a.down, x); vel.x = (airP.x - me.pos.x) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); vel.z = (airP.z - me.pos.z) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); yaw = a.yawL;
            snap = 40; leanOn = true; leanPivot = 1.0; leftOf(yaw, side); leanQ.setFromAxisAngle(side, flow(x, STOOP_LEAN) * D);
            const h = flow(x, STOOP_FALL, keyAL); W.armL = { at: h, bend: [1, -0.3, 0.1] }; W.armR = { at: [-h[0], h[1], h[2]], bend: [-1, -0.3, 0.1] };
            W.hips = [0, lerp(-0.26, 0, smooth(x, 0, 0.4)) - 0.12 * smooth(x, 0.6, 1), 0]; W.hipTurn = [8 * smooth(x, 0.6, 1), 0, 0]; W.spine = [lerp(-4, 6, x), 0, 0];
            W.chest = [lerp(-22, 20, smooth(x, 0, 0.5)), 0, 0]; W.neck = [0, 0, 0]; W.head = [lerp(-16, -10, x), 0, 0];
            airTuck = (1 - smooth(x, 0, 0.35)) + 0.5 * smooth(x, 0.65, 1);
            dWing(70, 0.15, -50, 70, 0.15, -50, 24);
            airFeed('L'); airFeed('R');
            a.gh = (a.gh ?? 0) - dt; if (a.gh <= 0) { a.gh = 0.05; body.ghost(); }
            // (her body strikes only once it is low enough to reach one who stands: the last of the fall)
            // (STOOP_CLAWS: what strikes on the way down is a ball about her claws, a little ahead of her along her fall, no
            // wider than they reach; not a line along her way)
            const fy = me.pos.y + 1.0, hit = airH > 2.2 ? [] : deal({ kind: 'blow', phenomenon: 'blood', at: STOOP_CLAWS ? airP.set(me.pos.x + a.fallDir.x * 0.5, me.pos.y + 0.9, me.pos.z + a.fallDir.z * 0.5) : airP.set(was.x, fy, was.z), to: STOOP_CLAWS ? null : airQ.set(me.pos.x, fy, me.pos.z), r: STOOP_CLAWS ? STOOP_R : A.rake.line / 2, amount: A.rake.hurt, dir: null, push: A.rake.push, lift: A.rake.lift, from: me, falloff: false, exclude: a.hits });
            for (const o of hit) a.hits.add(o);
            if (hit.length) airStruck(hit, 0.12, 1, a.fallDir, 0.4, 0.8);
            was.copy(me.pos);
            if (x >= 1) {
              // (where her claws are as she comes down: half a metre ahead of her along her fall; STOOP_CLAWS false: the place set)
              const cx = STOOP_CLAWS ? a.down.x + a.fallDir.x * 0.5 : a.at.x, cz = STOOP_CLAWS ? a.down.z + a.fallDir.z * 0.5 : a.at.z;
              const c = V(cx, ground(cx, cz) + 0.9, cz), cd = V(a.down.x, ground(a.down.x, a.down.z) + 0.9, a.down.z);
              const hit2 = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: STOOP_CLAWS ? STOOP_R : A.rake.r, amount: A.rake.hurt, dir: null, push: A.rake.push, lift: A.rake.lift, from: me, falloff: false, exclude: a.hits });
              for (const o of hit2) a.hits.add(o);
              if (hit2.length) airStruck(hit2, 0.12, 1, a.fallDir, 0.4, 0.8); else if (foe === you) shake = Math.max(shake, 0.6);
              blastOwn(cd, A.breaks, 0.5); airLet('L'); airLet('R');
              airAt(0, dt); vel.set(0, -2, 0); say('land', { p: cd, big: 1 });
              to('land');
            }
          } else {
            // (she meets the ground on her feet and goes down into the crouch in the ring she throws up, her hands to the
            // ground, the last of her lean given back; wings thrown up once to brake and folding; then up into a curtsey,
            // one foot drawn behind, her right hand at her skirt: open)
            open = true; snap = 14; airAt(0, dt); vel.x *= 0.5; vel.z *= 0.5;
            if (!a.done.ring && a.s >= A.ring.after) {
              a.done.ring = true; const c = V(a.down.x, ground(a.down.x, a.down.z) + 0.9, a.down.z);
              const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: A.ring.r, amount: A.ring.hurt, dir: null, push: A.ring.push, lift: A.ring.lift, from: me, falloff: false, exclude: a.hits2 });
              if (hit.length) { bleed(hit, 10, 0.5); say('hit', { p: c, big: 0.4 }); }
              gashes.whirl(c, { n: 4, r: A.ring.r, axis: UP, wide: 0.5, draw: 0.22, stagger: 0.04, turns: 0.7, hold: 0.15, go: 0.5, trail: 0 });
              say('whirl', { p: c, big: 0.5 }); aimsDrop(a);
            }
            const ln = 1 - smooth(a.s, 0, 0.1); if (ln > 0.001) { leanOn = true; leanPivot = 1.0; leftOf(yaw, side); leanQ.setFromAxisAngle(side, STOOP_LEAN[STOOP_LEAN.length - 1][1] * D * ln); }
            const k1 = smooth(a.s, 0, 0.07), k2 = smooth(a.s, 0.14, A.land), cur = AIR_CLEAN ? 0 : Math.sin(Math.PI * smooth(a.s, 0.14, A.land));
            airTuck = 0; airFeetW = [l3([0.12, 0.1, 0], [0.07, 0.06, 0], k2), l3([-0.12, -0.12, 0], [-0.05, -0.24, 0], k2)];
            W.hips = [0, lerp(-0.12, -0.5, k1) * (1 - k2) - 0.14 * cur, lerp(-0.08, 0, k2)]; W.hipTurn = [lerp(14, 0, k2), 0, 0]; W.spine = [lerp(16, 2, k2), 0, 0];
            W.chest = [lerp(20, 4, k2) + 10 * cur, 0, 0]; W.neck = [4, 0, 0]; W.head = [lerp(-8, -4, k2) + 14 * cur, 0, 0];
            W.armR = { at: [lerp(-0.26, -0.3, k2), lerp(lerp(0.5, 0.14, k1), 0.86, k2), lerp(0.46, 0.12, k2)], bend: [-1, -0.3, -0.4] };
            W.armL = { at: [lerp(0.26, 0.12, k2), lerp(lerp(0.5, 0.16, k1), 1.06, k2), lerp(0.46, 0.2, k2)], bend: [1, -0.4, -0.4] };
            if (a.s < 0.12) airWings(dt, 80, 0.9, 0, 80, 0.9, 0, 1, 30); else { if (!a.done.fold) { a.done.fold = true; say('fold', { p: mid() }); } airWings(dt, -60, 0, -30, -60, 0, -30, 0, 10); }
            lookAhead(smooth(a.s, 0.1, A.land));
            if (a.s >= A.land) { airOut(); coolOf.air = ALOFT.again; end(0.1); }
          }
        } else {
          // ronde: low round the place that was set, facing it, three rakes from three sides (in a string, two), the last
          // upward with a second beat of her wings
          const few = Boolean(a.few) && comboQ.length > 0, times = few ? A.rakesFew : A.rakes, last = times.length - 1, pass = few ? A.passFew : A.pass;
          if (a.stage === 'spring' || a.stage === 'round') {
            const th = airRound(a, u, few);
            airP.set(a.at.x + Math.sin(th) * a.R, 0, a.at.z + Math.cos(th) * a.R);
            if (a.stage === 'spring') { const x = smooth01(u / A.spring); airP.x = lerp(a.p0.x, airP.x, x); airP.z = lerp(a.p0.z, airP.z, x); }
            vel.x = (airP.x - me.pos.x) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0); vel.z = (airP.z - me.pos.z) / Math.max(dt, 1e-4) * (dt > 0 ? 1 : 0);
            yaw = Math.atan2(a.at.x - me.pos.x, a.at.z - me.pos.z);
            const rise = smooth(u, times[last] - 0.08, pass);
            airAt(lerp((RONDE_CLOSE ?? A).low[0], (RONDE_CLOSE ?? A).low[1], RONDE_CLEAN ? 0.5 : 0.5 + 0.5 * Math.sin(u * 9)) * smooth01(u / A.spring) + 0.15 * Math.sin(Math.PI * clamp(u / A.spring, 0, 1)) + (A.high - (RONDE_CLOSE ?? A).low[1]) * rise, dt);
            // (banked into the turn: over on her inner side, eased in as she leaves the ground)
            leanOn = true; leanPivot = 1.0; fwdOf(yaw, fwd); leanQ.setFromAxisAngle(fwd, -a.turn * 20 * D * smooth(u, 0, 0.16));
            // (her hands along the whole of it, keyed at the beat from where the crouch had them: wound for the first rake as
            // she springs, each rake across, the hand on round to the next, the last both from low to high)
            const kf = few ? a.keys.few : a.keys;
            W.armR = { at: flow(u, kf.R, keyAR), bend: flow(u, kf.RB, keyBR) }; W.armL = { at: flow(u, kf.L, keyAL), bend: flow(u, kf.LB, keyBL) };
          }
          if (a.stage === 'spring') {
            // (her legs drive her out of the crouch into a low leap to her circle, laid forward into it, already going round)
            const c = CROUCH[a.air ? 'air' : K], ex = push; snap = ex < 1 ? 36 : 18;
            W.hips = [0, lerp(a.cH, -0.06, ex) - 0.1 * smooth(u, 0.1, A.spring), lerp(c.hips[2], 0, ex)]; W.hipTurn = [lerp(c.hipTurn[0], 6, ex), 0, 0]; W.spine = [lerp(c.spine[0], 10, ex), 0, 0];
            const sl = (a.turn > 0 ? 'L' : 'R') === 'R' ? 1 : -1;
            W.chest = [lerp(c.chest[0] + 5, 30, ex) - 10 * smooth(u, 0.1, A.spring), lerp(c.chest[1], 0, ex) - sl * 22 * smooth(u, A.spring - 0.06, times[0] - 0.06), 0]; W.neck = [lerp(6, 2, ex), lerp(18, 0, ex), 0]; W.head = [lerp(c.head[0], -20, ex), lerp(28, 0, ex), 0];
            airTuck = 0.6 * smooth(u, 0.05, 0.2);
            a.gh = (a.gh ?? 0) - dt; if (a.gh <= 0) { a.gh = 0.05; body.ghost(); }
            dWing(a.turn > 0 ? 6 : 22, 0.9, -30, a.turn > 0 ? 22 : 6, 0.9, -30);
            if (u >= A.spring) to('round');
          } else if (a.stage === 'round') {
            // (each rake: the hips lead, the chest after, the hand last; the last from low in her knees to all of her upward)
            let i = 0; while (i < last && u > times[i] + 0.08) i++;
            if (RONDE_CLEAN) {
              // (AIR-M2, « plus clean, plus lisible »: rake `j` as her body tells it, from the wind of its hand to its stop.
              // The chest is wound toward the hand that will strike, from where the last stroke left it, while that hand
              // is drawn back; thrown across with the stroke, the hips first; and held there, stopped, until the next
              // wind. The last: down into her knees as both hands go low, then all of her upward)
              const H = RONDE_HANDS; let j = 0; while (j < last && u > times[j] + H.after + H.stop) j++;
              const up3 = j === last, s0 = times[j] - (j === 0 ? H.first : up3 ? H.last : H.next)[0], s1 = times[j] + (up3 ? H.afterUp : H.after);
              const w0 = j === 0 ? H.go : times[j - 1] + H.after, wk = smooth(u, w0, s0), v = smooth01((u - s0) / (s1 - s0));
              const lead = a.turn > 0 ? 'L' : 'R', sl = lead === 'R' ? 1 : -1, sg = up3 ? sl : !few && j === 1 ? -sl : sl;
              const pv = j === 0 ? 0 : (!few && j === 2 ? -sl : sl) * 24;
              snap = v > 0 && v < 1 ? 44 : wk > 0 && wk < 1 ? 28 : 24;
              if (up3) {
                W.hips = [0, (-0.16 - 0.22 * wk) * (1 - v) + 0.04 * v, 0]; W.hipTurn = [lerp(6 + 8 * wk, 0, v), 0.4 * pv * (1 - wk), 0]; W.spine = [lerp(10 + 4 * wk, -4, v), 0, 0];
                W.chest = [lerp(20 + 8 * wk, -12, v), pv * (1 - wk), 0]; W.neck = [0, 0, 0]; W.head = [lerp(-20, -14, v), -0.4 * pv * (1 - wk), 0];
                airTuck = 0.6 * (1 - v);
              } else {
                const ch = lerp(lerp(pv, -sg * 26, wk), sg * 26, lagged(v, 0.15));
                W.hips = [0, -0.16, 0]; W.hipTurn = [6, lerp(lerp(0.4 * pv, -sg * 10, wk), sg * 12, v), 0]; W.spine = [10, 0, 0];
                W.chest = [20, ch, 0]; W.neck = [2, 0, 0]; W.head = [-20, -0.4 * ch, 0];
                airTuck = 0.6;
              }
              if (!a.done['s' + j] && u >= s0) {
                a.done['s' + j] = true; airLet('R'); airLet('L');
                if (up3) { airStroke('L', { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); airStroke('R', { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); say('wing', { p: mid() }); say('swing', { p: mid(), big: 0.8 }); a.b3 = u; }
                else { airStroke(sg > 0 ? 'R' : 'L', { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); say('swing', { p: mid(), big: 0.4 }); }
              }
            } else {
            const up3 = i === last, t0 = times[i] - (up3 ? 0.08 : 0.06), v = clamp((u - t0) / (up3 ? 0.14 : 0.10), 0, 1);
            const lead = a.turn > 0 ? 'L' : 'R', other = lead === 'L' ? 'R' : 'L';
            const R2nd = !few && i === 1, hand = up3 ? lead : R2nd ? other : lead, sg = hand === 'R' ? 1 : -1;
            // (snap firm through the strokes, a little softer between them: the springs carry the keyed hands)
            snap = v > 0 && v < 1 ? 30 : 24;
            // (the chest wound toward where the striking hand begins and thrown across after it; the hips first; between
            // rakes, eased from one to the next; the last down into her knees and then all of her upward)
            const wnd = smooth(u, times[Math.max(0, i - 1)] + 0.04, t0), cw = -sg * 22 * (i === 0 ? smooth(u, A.spring - 0.06, t0) : wnd);
            const t30 = times[last] - 0.08, dip = smooth(u, t30 - 0.1, t30), hy = -0.16 - 0.2 * dip;
            if (up3) {
              const e = smooth01(v), sp = (few ? lead : other) === 'R' ? 1 : -1;
              W.hips = [0, hy * (1 - e) + 0.04 * e, 0]; W.hipTurn = [lerp(14, 0, e), sp * 12 * (1 - e), 0]; W.spine = [lerp(14, -4, e), 0, 0];
              W.chest = [lerp(26, -12, e), sp * 24 * (1 - e), 0]; W.neck = [0, 0, 0]; W.head = [lerp(-20, -14, e), -0.4 * sp * 24 * (1 - e), 0];
              airTuck = 0.6 * (1 - e);
            } else {
              const ch = lerp(cw, sg * 24, lagged(v, 0.1));
              W.hips = [0, hy, 0]; W.hipTurn = [6 + 8 * dip, lerp(0.5 * cw, sg * 12, lagged(v, 0)), 0]; W.spine = [10 + 4 * dip, 0, 0];
              W.chest = [20 + 6 * dip, ch, 0]; W.neck = [2, 0, 0]; W.head = [-20, -0.4 * ch, 0];
              airTuck = 0.6;
            }
            // (the strokes: begun as the hand begins, let go as it is past)
            if (!a.done['s' + i] && u >= t0) {
              a.done['s' + i] = true; airLet('R'); airLet('L');
              if (up3) { airStroke('L', { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); airStroke('R', { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); say('wing', { p: mid() }); say('swing', { p: mid(), big: 0.8 }); a.b3 = u; }
              else { airStroke(hand, { claws: 3, spread: 0.30, hold: 0.14, go: 0.5 }); say('swing', { p: mid(), big: 0.4 }); }
            }
            }
            airFeed('R', RONDE_CLOSE ? RONDE_CLOSE.reach : RONDE_REACH); airFeed('L', RONDE_CLOSE ? RONDE_CLOSE.reach : RONDE_REACH);
            // (her wings banked with her, a mantle about her as she goes round, the outer a little higher; with the last both
            // struck down and then up)
            const up3 = i === last;
            if (up3 && a.b3 !== undefined && u - a.b3 < 0.1) airWings(dt, -35, 1, 0, -35, 1, 0, 1, 40); else if (up3) airWings(dt, 60, 0.9, -10, 60, 0.9, -10, 1, 20);
            else dWing(a.turn > 0 ? 6 : 22, 0.9, -30, a.turn > 0 ? 22 : 6, 0.9, -30);
            // (each blow at its instant, on the place that was set; one struck at once by the next is spared as ever)
            if (!a.done['h' + i] && u >= times[i]) {
              a.done['h' + i] = true;
              const c = V(a.at.x, ground(a.at.x, a.at.z) + A.up[up3 ? 2 : i], a.at.z), j = up3 ? 2 : i;
              airQ.set(vel.x, 0, vel.z); if (airQ.lengthSq() < 1e-4) leftOf(yaw, airQ); airQ.normalize();
              const dir = up3 ? airQ.clone().multiplyScalar(0.6).add(tmp2.set(a.at.x - me.pos.x, 0, a.at.z - me.pos.z).normalize().multiplyScalar(0.8)).normalize() : airQ.clone();
              const hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: A.r[j], amount: A.hurt[j], dir, push: A.push[j], lift: A.lift[j], from: me, falloff: false });
              if (hit.length) airStruck(hit, up3 ? 0.08 : 0, 0.8, dir, 0.5, up3 ? 0.5 : 0.3, up3 ? 12 : 8);
              if (up3) { gashes.whirl(c.clone().setY(ground(c.x, c.z) + 1.2), { n: 3, r: 1.6, axis: UP, wide: 0.4, draw: 0.2, stagger: 0.04, turns: 0.6, hold: 0.12, go: 0.5, trail: 0 }); aimsDrop(a); }
            }
            if (u >= pass) { airLet('R'); airLet('L'); if (!airNext(a, d)) { a.hd = airH; to('drop'); } break; }
          }
        }
        // (at the beat her body unwinds from its quarter turn to where she aims over a moment, not in a frame; the whirl's
        // turn does its own unwinding)
        if (a.bt !== undefined && K !== 'volta' && u < 0.14) { yawOwn = true; yawD = yaw - AIR_TURN * D * (1 - smooth01(u / 0.14)); yawAim = yawD; }
        break;
      }
      // ---- she is behind them in mist, and bites: told under them (the mark follows, and stops); what she takes mends her ----
      case 'bite': {
        if (a.stage === 'start') { vanish(); a.mk = mark(T, 1.8, 0.64); say('tell', { p: T.clone() }); a.at = T.clone(); to('out'); }
        if (a.t < 0.42) { moveMark(a.mk, T); a.at.copy(T); }
        if (a.stage === 'out') {
          vel.set(0, 0, 0);
          if (a.s >= 0.3) { const b = tYaw() + Math.PI, p = V(T.x + Math.sin(b) * 1.5, 0, T.z + Math.cos(b) * 1.5); appear(standable(p.x, p.z) ? p : spot('behind')); yaw = Math.atan2(T.x - me.pos.x, T.z - me.pos.z); a.from = me.pos.clone(); to('reach'); }
        } else if (a.stage === 'reach') {
          snap = 20; emberWant = 1; if (a.t < 0.42) faceT(14);
          W.armR = { at: [-0.16, 1.5, 0.5], bend: [-1, -0.3, -0.2] }; W.armL = { at: [0.3, 1.2, 0.42], bend: [1, -0.4, -0.2] }; W.head = [-10, 0, 6]; W.chest = [-6, 8, 0];
          if (HOLDS.bite && BITE_NEAR > 0 && a.from && foe === you) {
            // (BITE_NEAR: out of the mist she comes in on them from behind, to stand against them, her mouth over their
            // shoulder at the side of their neck: where they were when her aim stopped; her arms opening to take them)
            const bx = a.from.x - a.at.x, bz = a.from.z - a.at.z, bl = Math.hypot(bx, bz) || 1, gx = a.at.x + (bx / bl) * BITE_NEAR * 0.84 + (bz / bl) * BITE_NEAR * 0.54, gz = a.at.z + (bz / bl) * BITE_NEAR * 0.84 - (bx / bl) * BITE_NEAR * 0.54;
            const kc = smooth(a.t, 0.36, 0.62), wx = lerp(a.from.x, gx, kc), wz = lerp(a.from.z, gz, kc);
            vel.x = (wx - me.pos.x) / Math.max(dt, 1e-3); vel.z = (wz - me.pos.z) / Math.max(dt, 1e-3); if (dt <= 0) vel.set(0, 0, 0);
            const op = smooth(a.t, 0.3, 0.5);
            W.armR = { at: [lerp(-0.16, -0.42, op), lerp(1.5, 1.44, op), lerp(0.5, 0.42, op)], bend: [-1, -0.4, -0.2] }; W.armL = { at: [lerp(0.3, 0.36, op), lerp(1.2, 1.12, op), lerp(0.42, 0.5, op)], bend: [1, -0.5, -0.1] }; W.head = [lerp(-10, 6, kc), -12 * kc, 6 + 10 * kc]; W.chest = [lerp(-6, 12, kc), 8, 0]; sunk = 0.08 * kc;
          }
          if (a.t >= 0.64) {
            const c = V(a.at.x, a.at.y + 1, a.at.z), hit = deal({ kind: 'blow', phenomenon: 'blood', at: c, r: 1.9, amount: 14, dir: fwdOf(yaw, V()), push: 11, lift: 4, from: me, falloff: false });
            if (hit.length) {
              // (BITE_NEAR: whoever plays she holds while she drinks; they are thrown as before when she lets them go)
              if (HOLDS.bite && BITE_NEAR > 0 && hit.includes(you) && foe === you && !you.felled && you.hold(me)) { heldP = you; grabLock = true; a.hold = true; a.push = fwdOf(yaw, V()).multiplyScalar(11); a.hp = V(you.pos.x - me.pos.x, 0, you.pos.z - me.pos.z); theirWalker.vel.set(0, 0, 0); }
              life = Math.min(lifeMax, life + lifeMax * 0.025 * hit.length); hud?.fed(true); later(0.4, () => hud?.fed(false));
              drops(c, 26, 9); struckEye(hit, 0.7, c, 0.14, 1, fwdOf(yaw, V()), 0.4); say('feed', { p: c.clone() }); to('fed');
            } else { say('swing', { p: mid(), big: 0.5 }); begin('stumble'); }
          }
        } else {
          snap = 30; W.armR = { at: [-0.12, 1.46, 0.5], bend: [-1, -0.5, 0] }; W.armL = { at: [0.22, 1.18, 0.46], bend: [1, -0.5, 0] }; W.head = [16, 0, 8]; W.chest = [14, 6, 0];
          if (a.hold) {
            // (held against her, her arms round them, her mouth at the side of their neck, their head turned away from it)
            if (!you.held) { a.hold = false; dropHeld(); }
            else {
              const hl = Math.hypot(a.hp.x, a.hp.z) || 1, w = theirWalker;
              if (!a.bp) a.bp = w.feet.clone(); const k2 = Math.min(1, dt * 16); a.bp.x += (me.pos.x + (a.hp.x / hl) * BITE_NEAR - a.bp.x) * k2; a.bp.z += (me.pos.z + (a.hp.z / hl) * BITE_NEAR - a.bp.z) * k2;
              w.feet.set(a.bp.x, Math.max(a.bp.y, ground(a.bp.x, a.bp.z)), a.bp.z); w.vel.set(0, 0, 0); w.grounded = true;
              const tl = Math.atan2(a.hp.x, a.hp.z); leftOf(theirWalker.yaw, side); carry.side = (me.pos.x - w.feet.x) * side.x + (me.pos.z - w.feet.z) * side.z >= 0 ? 1 : -1;
              lay(tmp3.set(-(a.hp.x / hl) * 0.22, 1, -(a.hp.z / hl) * 0.22), 'bitten', true); vel.set(0, 0, 0); yaw += wrap(tl - yaw) * Math.min(1, dt * 10);
              W.armR = { at: [-0.2, 1.3, 0.42], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.24, 1.24, 0.44], bend: [1, -0.6, 0.1] }; W.head = [24 + 4 * Math.sin(a.s * 16), -18, 18]; W.neck = [8, -8, 10]; W.chest = [18, 6, 0]; sunk = 0.1;
              leanOn = true; leanPivot = 0.15; leftOf(yaw, side); leanQ.setFromAxisAngle(side, 0.35);
              if (a.s > 0.3) { a.hold = false; you.release(me); heldP = null; grabLock = false; w.vel.set(a.push.x, 4, a.push.z); w.grounded = false; carry.hold = 0.15; }
            }
          }
          if (a.s > 0.3) end(0.1);
        }
        break;
      }
      // ---- the Masquerade ----
      case 'masquerade': {
        const filmed = ['hall', 'mask', 'join', 'crowd'].includes(a.stage);
        guard = a.stage === 'call' || filmed ? 0.3 : 0;
        // (from her to whoever she is against, and across that)
        const hx = d > 0.01 ? tx / d : 0, hz = d > 0.01 ? tz / d : 1, sx = -hz, sz = hx;
        // The eye, taken as a film takes it: a picture, held, and drawn in a little all through; then cut to the next.
        // Kept within the hall, and over its floor.
        const shot = (ex, ey, ez, lx, ly, lz, z0, z1, dur) => {
          eyeV.set(ex, ey, ez);
          const rx = eyeV.x - dom.C.x, rz = eyeV.z - dom.C.z, rr = Math.hypot(rx, rz), most = BALL.wall - 1.8;
          if (rr > most) { eyeV.x = dom.C.x + (rx / rr) * most; eyeV.z = dom.C.z + (rz / rr) * most; }
          eyeV.y = Math.max(eyeV.y, ground(eyeV.x, eyeV.z) + 0.9); tgtV.set(lx, ly, lz);
          cineFov = lerp(z0, z1, clamp(a.s / dur, 0, 1));
          if (a.cut) { a.cut = false; view.eye.copy(eyeV); view.target.copy(tgtV); viewT = 1; fovShown = cineFov; }
          else { view.eye.lerp(eyeV, Math.min(1, dt * 5)); view.target.lerp(tgtV, Math.min(1, dt * 6)); }
          viewWant = 1; view.loose = true; lockK = true; filmOn = true;
        };
        const cutTo = (stage) => { to(stage); a.cut = true; };
        if (a.stage === 'call') {
          // (too far from them, or too near: she is mist, and stands where it is to be said from)
          if (!a.done.near) { a.done.near = true; a.quick = dom.seen >= 2; if (d > 11 || d < 5) { vanish(); appear(spot('away', V(), 8)); gone = 0.6; } }
          // (she holds out her hand to them, and says it)
          faceT(6); snap = 6; emberWant = 1;
          const k = smooth(a.s, 0, 0.6);
          // (her hand held out to them, as to be taken; the other out from her side, low)
          W.armR = { at: [lerp(-0.3, -0.2, k), lerp(0.86, 1.24, k), lerp(0.1, 0.62, k)], bend: [-1, -0.6, 0.1] }; W.armL = { at: [lerp(0.1, 0.58, k), lerp(1.08, 0.98, k), lerp(0.2, 0.04, k)], bend: [1, -0.4, -0.5] }; W.head = [-6 * k, 0, 4 * k]; W.chest = [5 * k, 0, 0];
          if (once('word', 0.2)) { hud?.words(['Shall we dance?'], 0, ['boom']); say('pin', { p: mid() }); }
          if (once('said', 0.45)) { hud?.words(['Shall we dance?'], 1, ['boom']); domStart(); struckEye(true, 0, mid(V()), 0.1, 0.8); }
          if (a.s >= 1.0) cutTo(a.quick ? 'join' : 'hall');
          break;
        }
        if (!dom.on || dom.endAt !== null) { if (gone > 0.3) appear(); if (filmed) viewT = 0; hud?.quiet(); end(0.4); break; }
        if (a.stage === 'veil') {
          // (as the Court: she is mist, and is the nearest of them)
          let best = -1, bd = 1e9; for (const x of D) { if (!x.alive || x.st || x.fade < 0.5) continue; const far2 = Math.hypot(x.at.x - me.pos.x, x.at.z - me.pos.z); if (far2 < bd) { bd = far2; best = x.i; } }
          if (best < 0) { end(0.2); break; }
          vanish(); dom.her = best; a.next = 0.35 + 0.5 * Math.random(); a.tries = 0; to('hidden');
        }
        if (a.stage === 'hall') {
          // (the hall going up about them: from behind whoever she is against and over them, the two of them small in it)
          faceT(6); snap = 6; emberWant = 1;
          W.armR = { at: [-0.2, 1.24, 0.62], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.58, 0.98, 0.04], bend: [1, -0.4, -0.5] }; W.head = [-6, 0, 4]; W.chest = [5, 0, 0];
          shot(T.x + hx * 7 + sx * 3.4, T.y + 5.2 + 0.7 * a.s, T.z + hz * 7 + sz * 3.4, dom.C.x, dom.C.y + 4.4, dom.C.z, -2, -8, 2.1);
          if (!a.done.quiet && a.s >= 1.5) { a.done.quiet = true; hud?.quiet(); }
          // (HALL_ROUND: the hall is built whole in this shot: the cut to her mask at act 3.60)
          if (a.s >= (hallB ? 2.6 : 2.1)) cutTo('mask');
        } else if (a.stage === 'mask') {
          // (she, close: a curtsey to them; and a mask is in her hand, and she lifts it to her face)
          snap = 7; emberWant = 1; faceT(3);
          const bow = smooth(a.s, 0.05, 0.45) * (1 - smooth(a.s, 0.6, 0.95)), lift = smooth(a.s, 0.75, 1.4), give = smooth(a.s, 1.3, 1.8);
          sunk = 0.3 * bow; W.head = [18 * bow - 5 * lift, 0, 0]; W.chest = [8 * bow, 0, 0];
          W.armL = { at: [lerp(0.1, 0.06, lift), lerp(1.08, 1.6, lift), lerp(0.2, 0.2, lift)], bend: [1, -0.5, -0.3] };
          W.armR = { at: [lerp(-0.3, -0.62, give), lerp(0.86, 1.22, give), lerp(0.1, 0.34, give)], bend: [-1, -0.4, -0.4] };
          maskWant = a.s > 0.55 ? 1 : 0; maskOn = smooth(a.s, 1.05, 1.42);
          if (!a.done.took && a.s >= 0.55) { a.done.took = true; drops(palmL.clone(), 6, 1.4); say('mist', { p: palmL.clone(), big: 0.2 }); }
          if (!a.done.masked && a.s >= 1.42) { a.done.masked = true; instant(bodyAt(0, 1.62, 0.1, V()), 0.07, 0.6); say('pin', { p: mid() }); }
          shot(me.pos.x + hx * 2.5 + sx * 1.05, me.pos.y + 1.66, me.pos.z + hz * 2.5 + sz * 1.05, me.pos.x, me.pos.y + 1.6, me.pos.z, -12, -17, 2.0);
          if (a.s >= 2.0) cutTo('join');
        } else if (a.stage === 'join') {
          // (and she turns into the dance: to the nearest of them, round and round as she goes; mist about her; and she
          // is not there, and one of them is)
          if (!a.done.join) {
            a.done.join = true; let best = -1, bd = 1e9;
            for (const x of D) { if (!x.alive) continue; const far = Math.hypot(x.at.x - me.pos.x, x.at.z - me.pos.z); if (far < bd) { bd = far; best = x.i; } }
            dom.her = best; a.from = me.pos.clone(); a.side = Math.random() < 0.5 ? 1 : -1; say('swing', { p: mid(), big: 0.6 });
          }
          const her2 = D[dom.her], u = ease(a.s / 1.25);
          me.pos.lerpVectors(a.from, her2.at, u); me.pos.y = ground(me.pos.x, me.pos.z); vel.set(0, 0, 0); grounded = true;
          yaw += dt * (2.5 + 5.5 * u); snap = 14; emberWant = 1; maskWant = 1; maskOn = 1;
          W.armR = { at: [-0.5, 1.36, 0.3], bend: [-1, -0.2, -0.4] }; W.armL = { at: [0.34, 1.2, 0.38], bend: [1, -0.5, -0.2] }; W.chest = [-4, 14, 0]; W.head = [-6, -20, 0];
          if (a.s > 1.0) { goneWant = 1; me.solid = false; }
          if (a.s > 0.8 && Math.random() < dt * 40) mist(mid(V()), 1, 0.5, 1.2);
          if (!a.done.merged && a.s >= 1.25) { a.done.merged = true; struckEye(true, 0, mid(V()), 0.08, 0.7); bats(mid(V()), 8, 3, 0.4); say('mist', { p: mid(V()) }); }
          const mx = (a.from.x + her2.at.x) / 2, mz = (a.from.z + her2.at.z) / 2, wx = her2.at.x - a.from.x, wz = her2.at.z - a.from.z, wl = Math.hypot(wx, wz) || 1;
          shot(mx - (wz / wl) * 5.4 * a.side, me.pos.y + 1.9, mz + (wx / wl) * 5.4 * a.side, me.pos.x, me.pos.y + 1.2, me.pos.z, -5, -11, 2.0);
          if (a.s >= 2.0) cutTo('crowd');
        } else if (a.stage === 'crowd') {
          // (the floor, from over the shoulder of whoever she is against: all of them alike. And the eye is given back)
          const her2 = D[dom.her]; goneWant = 1; me.solid = false; vel.set(0, 0, 0); me.pos.copy(her2.at); grounded = true; yaw = her2.yaw;
          const ox = T.x - dom.C.x, oz = T.z - dom.C.z, ol = Math.hypot(ox, oz), cx = ol > 0.5 ? ox / ol : hx, cz = ol > 0.5 ? oz / ol : hz;
          shot(T.x + cx * 4.4 - cz * 1.7, T.y + 2.9, T.z + cz * 4.4 + cx * 1.7, dom.C.x, dom.C.y + 1.3, dom.C.z, 2, -4, 1.4);
          if (a.s >= 1.4) { viewT = 0; fovShown = 0; dom.stabIn = 2.6; a.next = 3.2; to('hidden'); }
        }
        if (['hall', 'mask', 'join', 'crowd'].includes(a.stage) || act !== a) break;
        const her = D[dom.her];
        if (a.stage === 'hidden') {
          // (she is one of them: where it is, there she is; nothing of herself shown)
          goneWant = 1; me.solid = false; vel.set(0, 0, 0); me.pos.copy(her.at); grounded = true; yaw = her.yaw;
          // (it has stood its time: the dance ends of itself, and she is mended by it)
          if (!dom.open && (dom.t > BALL.hush + BALL.rise + BALL.lasts || !D.some((x) => x.alive && x.i !== dom.her))) { appear(); life = Math.min(lifeMax, life + lifeMax * BALL.mends); hud?.fed(true); later(0.5, () => hud?.fed(false)); domBreak(me.pos); say('bow', { p: me.pos.clone() }); to('curtain'); break; }
          a.next -= dt;
          // (under the Court's night she goes through them unseen: the one that draws is one near whoever she is against, to one side of them or behind)
          if (dom.open && a.next <= 0) {
            const ok = D.filter((x) => x.alive && !x.st && x.fade > 0.6 && Math.hypot(x.at.x - T.x, x.at.z - T.z) > 3.6 && Math.hypot(x.at.x - T.x, x.at.z - T.z) < 9.5);
            if (ok.length) { dom.her = ok[Math.floor(Math.random() * ok.length)].i; me.pos.copy(D[dom.her].at); }
            else if (++a.tries > 12) { appear(spot('beside', V(), 5)); end(0.2); break; }
            else { a.next = 0.3; break; }
          }
          const her1 = D[dom.her], d1 = Math.hypot(her1.at.x - T.x, her1.at.z - T.z);
          if (a.next <= 0 && dom.moving <= 0 && d1 < 17 && d1 > 2.5 && foe === you && !you.felled && her1.st === 0) {
            a.tl = phase2 ? 0.55 : 0.8; stab(dom.her, { tell: a.tl, hers: true });
            // (as the Court: two of the others come at them with her)
            if (phase2) { let n = 0; for (const x of D) if (n < 2 && x.alive && !x.st && x.i !== dom.her && Math.hypot(x.at.x - T.x, x.at.z - T.z) < 13) { stab(x.i, { tell: a.tl, hurt: 7 }); n++; } }
            a.mk = mark(T, 1.3, a.tl); a.at = T.clone(); to('step');
          }
        } else if (a.stage === 'step') {
          goneWant = 1; me.solid = false; me.pos.copy(her.at); yaw = her.yaw; vel.set(0, 0, 0);
          const tl = a.tl ?? 0.8;
          if (a.s < tl - 0.26) { moveMark(a.mk, T); a.at.copy(T); }
          if (a.s >= tl) {
            // (and it is she: the cloak thrown off, bats out of it; there, plainly, all of her at once. And how she will
            // come is told now: a lane, or, close, a ring about her)
            const hd = D[dom.her]; me.pos.copy(hd.at); hd.fade = 0; goneWant = 0; gone = 0; me.solid = true; settleFeet(); body.settle();
            const p = mid(V()); bats(p, 18, 6, 0.6); mist(p, 5, 0.5, 1.4); drops(p, 10, 6); body.ghost(); struckEye(true, 0, p, 0.06, 0.6); say('mist', { p, big: 0.9 });
            laneWay.set(a.at.x - me.pos.x, 0, a.at.z - me.pos.z); const far0 = laneWay.length(); a.far = clamp(far0 + 2.5, 4, 19); laneWay.normalize(); yaw = Math.atan2(laneWay.x, laneWay.z);
            a.spin = far0 < 3.6;
            if (a.spin) mark(me.pos, 3.2, 0.36, 1.2); else lane(me.pos, laneWay, a.far, 1.2, 0.36, 2.0);
            to('reveal');
          }
        } else if (a.stage === 'reveal') {
          // (a breath: seen, drawn back to strike)
          snap = 22; emberWant = 1; vel.set(0, 0, 0);
          if (a.spin) { sunk = 0.16; W.armR = { at: [0.12, 1.3, 0.34], bend: [-1, -0.3, -0.3] }; W.armL = { at: [0.3, 1.52, 0.16], bend: [1, 0.1, -0.5] }; W.chest = [8, -34, 0]; W.hipTurn = [0, -16, 0]; }
          else { bladeWant = 1; bladeAim = bladeTo.copy(laneWay); sunk = 0.26; W.armR = { at: [-0.34, 1.28, -0.28], bend: [-1, 0.1, -0.6] }; W.armL = { at: [0.12, 1.42, 0.5], bend: [1, -0.4, 0.2] }; W.chest = [6, -34, 0]; W.hipTurn = [0, -14, 0]; W.head = [0, 30, 0]; }
          if (a.s >= 0.32) { a.hits = new Set(); was.copy(me.pos); a.gone = 0; say(a.spin ? 'swing' : 'lunge', { p: me.pos.clone(), big: 0.9 }); to(a.spin ? 'spin' : 'thrust'); }
        } else if (a.stage === 'spin') {
          // (close: her claws, all the way round)
          snap = 44; emberWant = 1; const u = clamp(a.s / 0.28, 0, 1); yaw += dt * (TAU / 0.28) * (u < 1 ? 1 : 0);
          W.armR = { at: [-0.7, 1.02, 0.22], bend: [-1, -0.5, -0.2] }; W.armL = { at: [0.2, 1.72, 0.12], bend: [1, 0.3, -0.5] }; W.chest = [8, 0, -6]; W.head = [-4, 30, 0];
          if (!a.done.all && a.s > 0.13) { a.done.all = true; const c = mid(V()), hit = deal({ kind: 'blow', phenomenon: 'masquerade', at: c, r: 3.2, amount: phase2 ? 13 : 11, push: 13, lift: 4, from: me, falloff: false }); if (hit.length) { drops(c, 18, 9); struckEye(hit, 0.5, c, 0.08, 0.8, toFoe(), 0.9); say('hit', { p: c.clone() }); } body.ghost(); }
          if (a.s >= 0.4) to('curtsey');
        } else if (a.stage === 'thrust') {
          snap = 46; bladeWant = 1; emberWant = 1; bladeAim = bladeTo.copy(laneWay);
          vel.x = laneWay.x * 34; vel.z = laneWay.z * 34; a.gone += 34 * dt;
          W.armR = { at: [-0.08, 1.32, 0.9], bend: [-1, -0.3, 0.1] }; W.armL = { at: [0.3, 1.1, -0.4], bend: [1, -0.2, -0.6] }; W.chest = [24, 12, 0]; W.head = [-14, 0, 0];
          const from = V(was.x, was.y + 1.1, was.z), till = V(me.pos.x, me.pos.y + 1.1, me.pos.z);
          let hit;
          if (!(THRUST_PAST && HOLDS.masquerade)) hit = deal({ kind: 'blow', phenomenon: 'masquerade', at: from, to: till, r: 1.25, amount: phase2 ? 14 : 12, dir: laneWay.clone(), push: 12, lift: 3, from: me, falloff: false, exclude: a.hits });
          else {
            // (THRUST_PAST, as her lunge goes past (LUNGE_PAST): whoever the lane takes is dealt ONE blow, the same harm, from a
            // point on her line beside them, which throws them off it to their side; she goes on past them; what is struck is
            // only so far as the lane was laid (`a.farHit`))
            // (each thrust of the act its own lane: `a.hits` is made anew for each, as she is revealed)
            if (a.farFor !== a.hits) { a.farFor = a.hits; a.farHit = a.far; }
            hit = []; const goneWas2 = a.gone - 34 * dt;
            if (goneWas2 < a.farHit) for (const o of entities.list) {
              if (!o.alive || a.hits.has(o) || o === me || !o.takes || !hostile(me, o) || segReachOf(o, from, till) > 1.25) continue;
              const ox = o.pos.x - me.pos.x, oz = o.pos.z - me.pos.z, off = ox * laneWay.z - oz * laneWay.x, sg = Math.abs(off) > 0.15 ? Math.sign(off) : -1;
              const wx = laneWay.z * sg * PAST_SIDE + laneWay.x * PAST_ALONG, wz = -laneWay.x * sg * PAST_SIDE + laneWay.z * PAST_ALONG, wl = Math.hypot(wx, wz);
              const at = V(o.pos.x - (wx / wl) * 0.5, o.pos.y + 1, o.pos.z - (wz / wl) * 0.5), rest = new Set(entities.list); rest.delete(o);
              hit.push(...deal({ kind: 'blow', phenomenon: 'masquerade', at, r: reachOf(o, at) + 0.05, amount: phase2 ? 14 : 12, dir: null, push: wl, lift: 3, from: me, falloff: false, exclude: rest }));
              const ahead = Math.max(0, ox * laneWay.x + oz * laneWay.z);
              a.far = Math.max(a.far, Math.max(0, goneWas2) + ahead + me.radius + (o.radius ?? 0.4) + PAST_GAP);
            }
          }
          for (const o of hit) { a.hits.add(o); const p = tmp2.copy(o.pos).setY(o.pos.y + 1).clone(); drops(p, 18, 9); struckEye(o === you, 0.6, p, 0.1, 0.9, laneWay.clone(), 0.25); say('hit', { p }); }
          was.copy(me.pos);
          a.ghostIn = (a.ghostIn ?? 0) - dt; if (a.ghostIn <= 0) { a.ghostIn = 0.05; body.ghost(); }
          if (a.gone >= a.far || a.s > 0.6) { vel.x *= 0.15; vel.z *= 0.15; to('curtsey'); }
        } else if (a.stage === 'curtsey') {
          // (a curtsey to them, her blade down: she is to be struck now, if at all)
          faceT(5); snap = 8; bladeWant = 1 - smooth(a.s, 0.3, 0.7);
          const cs = phase2 ? 0.55 : 1, k = smooth(a.s, 0.1 * cs, 0.5 * cs) * (1 - smooth(a.s, 0.85 * cs, 1.15 * cs));
          sunk = 0.3 * k; W.head = [16 * k, 0, 0]; W.chest = [8 * k, 0, 0]; W.armR = { at: [-0.46, 0.84, 0.16], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.4, 0.86, 0.02], bend: [1, -0.2, -0.6] };
          // (under the Court's night that is the end of it: what she does next, she does; in her hall she is another of them)
          if (a.s >= (phase2 ? 0.62 : 1.3)) { if (dom.open) end(0.1); else { vanish(); to('melt'); } }
        } else if (a.stage === 'melt') {
          vel.set(0, 0, 0);
          if (a.s >= 0.25) {
            // (and she is another of them: one far from whoever she is against)
            const ok = D.filter((x) => x.alive && x.i !== dom.her && !x.st), farOk = ok.filter((x) => Math.hypot(x.at.x - T.x, x.at.z - T.z) > 8);
            const pick = (farOk.length ? farOk : ok)[Math.floor(Math.random() * (farOk.length || ok.length))];
            if (pick) { D[dom.her].alive = false; dom.her = pick.i; }
            a.next = (phase2 ? 2.4 : 3.3) + 1.2 * Math.random(); to('hidden');
          }
        } else { faceT(5); snap = 7; const k = smooth(a.s, 0, 0.5) * (1 - smooth(a.s, 0.9, 1.3)); sunk = 0.3 * k; W.head = [16 * k, 0, 0]; if (a.s >= 1.4) end(0.3); }
        break;
      }
      // ---- found: on her knees, her head down, a hand to her face; open to whatever is done ----
      case 'unmasked': {
        open = true; snap = 10; goneWant = 0; me.solid = true;
        const k = smooth(a.t, 0, 0.3) * (1 - smooth(a.t, a.dur - 0.5, a.dur));
        sunk = 0.56 * k; W.chest = [26 * k, 0, 0]; W.head = [24 * k, 0, 0]; W.armR = { at: [-0.08, lerp(1.0, 1.52, k), 0.2], bend: [-1, -0.6, 0.1] }; W.armL = { at: [0.3, lerp(0.95, 0.6, k), 0.3], bend: [1, -0.3, -0.3] };
        if (once('quiet', 0.1)) hud?.quiet();
        if (a.t >= a.dur) end(0.2);
        break;
      }
      default: end();
    }
    if (act === a && a.t > 60) { if (gone > 0.3) appear(); end(); }
  }

  // ===================================================================================== how she stands
  function stance(dt) {
    const br = Math.sin(t * 1.2), sp = Math.hypot(vel.x, vel.z), going = grounded && sp > 0.5 ? clamp(sp / (phase2 ? GLIDE : WALK), 0, 1.3) : 0;
    // (PLANT: her hips and chest go by her steps as they are, the side whose foot swings carried forward with it; her
    // weight over the foot that is down; her hips let down as she gets going, and dipping into each footfall)
    // (not in what she does with another: her held poses there were set to the centimetre by her hands, as they were;
    // and her hips let down only as she goes between things: in a thing of hers, her hands are placed from her root,
    // and to drop her shoulders under them would fold her elbows)
    const plant = PLANT && !(act && PAIRED.has(act.kind)), s = plant ? steps.beat : Math.sin(gait * TAU), low = plant && grounded && !act ? (LOW + 0.025 * steps.dip) * smooth01(sp / 3) : 0;
    snap = 9; sunk = 0; bladeAim = null; bladeWant = 0; maskWant = 0; leanOn = false; orbWant = 0; orbMelt = 0;
    if (!phase2) {
      // (upright, her chin up; one hand at her waist, the other loose at her side, its fingers a little open)
      W.hips = [(plant ? -0.014 : 0.006) * s * going, -0.012 * going - low, 0]; W.hipTurn = [0, 3 * s * going, 0]; W.spine = [-2, 0, 0]; W.chest = [-3 + 0.7 * br + 9 * Math.min(1, going), -3 * s * going, 0]; W.neck = [-2, 0, 0]; W.head = [-5 - 5 * Math.min(1, going), 0, 0];
      W.armR = { at: [-0.3, 0.86 + 0.006 * br, 0.1 + 0.06 * s * going], bend: [-1, -0.5, -0.5] }; W.armL = { at: [0.1, 1.08 + 0.004 * br, 0.2], bend: [1, -0.5, -0.3] };
      feetAt = [[0.09, 0.03], [-0.09, -0.04]];
    } else {
      // (her hands empty, one at her waist; aloft, her cup held before her in her left hand, at the height of her breast)
      W.hips = [(plant ? -0.014 : 0.01) * s * going, -0.03 - 0.03 * going - low, 0]; W.hipTurn = [0, 5 * s * going, 0]; W.spine = [0, 0, 0]; W.chest = [2 + 0.9 * br + 8 * Math.min(1, going), -10 - 6 * s * going, 0]; W.neck = [-2, 0, 0]; W.head = [-6 - 4 * Math.min(1, going), 8, 0];
      W.armR = { at: [-0.34, 0.9 + 0.01 * br, 0.16], bend: [-1, -0.4, -0.5] }; W.armL = flight.on ? { at: [0.2, 1.24 + 0.012 * br, 0.3], bend: [1, -0.7, -0.2] } : { at: [0.12, 1.06 + 0.004 * br, 0.2], bend: [1, -0.5, -0.3] };
      if (flight.on) { W.chest = [-6 + 0.9 * br, -6, 0]; W.head = [4, 6, 0]; W.hips = [0, 0, 0]; }
      feetAt = [[0.1, 0.1], [-0.1, -0.12]];
    }
    void dt;
  }
  // (PLANT: her feet held where they come down (src/feet.js), laid by her heading as drawn (`yawD`), not by where she
  // aims: in a lunge's flourish the two were 60 to 80 degrees apart and her legs twisted. Turning round on them fast (a
  // spin of her claws), she takes no step: she turns on them. Put somewhere at a stroke, they are under her at once.
  // Otherwise (false) the old way: laid by `yaw`, a sine about her.)
  function feetFrame(dt) {
    // (AIR-M: in her attacks from the air her feet go by her drawn heading, planted, hung under her, landed on)
    if (AIR_FEET && AIR_KINDS.has(act?.kind)) { airFeetFrame(dt); airFeet = true; posWas.copy(me.pos); return; }
    // (B: out of an attack from the air, her feet are taken as down where she landed on them, and stepped from there)
    if (airFeet) { airFeet = false; if (PLANT) { posWas.copy(me.pos); steps.adopt(go); } }
    if (PLANT) {
      // (the old gait's clock still kept, for the sway of her hips in what she does with another)
      if (grounded && Math.hypot(vel.x, vel.z) > 0.5) gait += dt * clamp(Math.hypot(vel.x, vel.z) / 2.6, 0.7, 3);
      // (her heading as it will be drawn this frame: `dress` makes `yawD` her aim after this, unless her lunge holds it)
      go.yaw = yawOwn || yawHold > 0 ? yawD : yaw; go.grounded = grounded;
      // (a dart's legs only for a dart of her own: thrown, her legs are not a dart's)
      go.dart = Boolean(act && (act.kind === 'lunge' || act.kind === 'dive' || act.kind === 'claws')); go.drop = Math.max(0, -P.hips[1]); go.rest = feetAt;
      // (told how far she has REALLY gone this frame, not her `vel`: some of what she does places her by where she is to
      // be (the masquerade's join, a pair's turn), and her feet must go with her there too; put somewhere at a stroke
      // (over 2 m in a frame), they are put under her)
      if (dt > 0) { go.turn = Math.abs(wrap(go.yaw - yawFeet)) / dt; yawFeet = go.yaw; go.vel.set((me.pos.x - posWas.x) / dt, 0, (me.pos.z - posWas.z) / dt); if (go.vel.lengthSq() * dt * dt > 4) feetDue = true; }
      posWas.copy(me.pos);
      if (feetDue) { feetDue = false; go.yaw = yaw; yawFeet = yaw; steps.settle(go); }
      steps.step(dt, go);
      return;
    }
    fwdOf(yaw, fwd); leftOf(yaw, side);
    const sp = Math.hypot(vel.x, vel.z), along = sp > 0.05 ? tmp.set(vel.x / sp, 0, vel.z / sp) : fwd;
    if (grounded && sp > 0.5) gait += dt * clamp(sp / 2.6, 0.7, 3);
    for (const f of feet) {
      const base = tmp2.copy(me.pos).addScaledVector(side, f.k * 0.1 * S);
      if (!grounded) f.want.copy(base).addScaledVector(fwd, f.k > 0 ? 0.1 : -0.16).setY(me.pos.y + 0.14 * S + (f.k > 0 ? 0.14 : 0));
      else if (sp > 0.5) {
        const ph = (gait + (f.k > 0 ? 0 : 0.5)) % 1, stride = clamp(sp * 0.17, 0.14, 0.62) * S;
        base.addScaledVector(along, -Math.cos(ph * TAU) * stride);
        f.want.copy(base).setY(ground(base.x, base.z) + ANKLE * S + Math.max(0, Math.sin(ph * TAU)) * 0.08 * S);
      } else {
        const fa = feetAt[f.k > 0 ? 0 : 1]; base.copy(me.pos).addScaledVector(side, fa[0] * S).addScaledVector(fwd, fa[1] * S);
        const g0 = ground(base.x, base.z); f.want.copy(base).setY((me.pos.y < g0 - 0.05 ? me.pos.y : g0) + ANKLE * S);
      }
      f.at.lerp(f.want, Math.min(1, dt * 24));
    }
  }
  // What is alive in her whatever she does, laid over it: she breathes, and sways a little; she leans into the way
  // she sets off and against what stops her; and her head keeps to them, a moment behind.
  let sunkP = 0;
  const velWas = V(), bent = { x: 0, z: 0, head: 0 }, hand = { f: 0, l: 0 };
  // (D: how far what she does is holding still, eased (ALIVE_HELD); what she was doing kept, to lay a flinch or a stumble
  // over (FLINCH_OVER); scratch for keys)
  let heldK = 0;
  const overW = makePose(), overMix = makePose(), dKey = [0, 0, 0], dKey2 = [0, 0, 0], dKey3 = [0, 0, 0], dKeyB = [0, 0, 0];
  /** D (REACH_BODY): aloft, degrees her body is bent down toward whoever she is against (the angle down to their middle
   * from her breast, by REACH_BODY); on the ground, nothing. */
  function reachDown() {
    if (!(REACH_BODY > 0) || !flight.on) return 0;
    const T2 = tPos(), dh = Math.max(1.5, Math.hypot(T2.x - me.pos.x, T2.z - me.pos.z)), dy = me.pos.y + 1.3 - (T2.y + 1.0);
    return clamp(Math.atan2(dy, dh) * 57.3, 0, 55) * REACH_BODY;
  }
  function alive(dt) {
    fwdOf(yaw, dFwd); leftOf(yaw, dSide);
    const ax = (vel.x - velWas.x) / Math.max(dt, 1e-3), az = (vel.z - velWas.z) / Math.max(dt, 1e-3); velWas.copy(vel);
    const af = clamp((ax * dFwd.x + az * dFwd.z) / 70, -1, 1), al = clamp((ax * dSide.x + az * dSide.z) / 70, -1, 1), vf = clamp((vel.x * dFwd.x + vel.z * dFwd.z) / 16, -1, 1), vl = clamp((vel.x * dSide.x + vel.z * dSide.z) / 16, -1, 1);
    bent.x += (5 * af + 5 * vf - bent.x) * Math.min(1, dt * 4.5); bent.z += (5 * al + 4 * vl - bent.z) * Math.min(1, dt * 4.5);
    // (D, ALIVE_HELD: where what she does holds still a while (a stage older than 0.4 s, and she not going), all of it
    // louder: a deeper breath, her hands drifting wider, her head kept finer on them; never in a blow, nor with another)
    const holds = ALIVE_HELD > 0 && act && !PAIRED.has(act.kind) && !striking(act) && act.s > 0.4 && Math.hypot(vel.x, vel.z) < 0.8 ? 1 : 0;
    heldK += (holds - heldK) * Math.min(1, dt * (holds > heldK ? 2.5 : 12));
    const loud = 1 + ALIVE_HELD * heldK;
    const br = Math.sin(t * 1.2), slow = Math.sin(t * 0.43 + 1.3), T2 = tPos();
    const turn = phase === 'fight' ? clamp(wrap(Math.atan2(T2.x - me.pos.x, T2.z - me.pos.z) - yaw) * 57.3, -55, 55) : 0;
    bent.head += (turn - bent.head) * Math.min(1, dt * (3.5 + 4 * heldK));
    const add = (key, x, y, z) => { const w = W[key] ?? [0, 0, 0]; W[key] = [w[0] + x, (w[1] ?? 0) + y, (w[2] ?? 0) + z]; };
    add('spine', 0.5 * bent.x + 0.4 * br * (loud - 1), 0, -0.5 * bent.z); add('chest', bent.x + 1.0 * br * loud, 1.6 * slow * loud, -bent.z);
    add('neck', 0, 0.3 * bent.head, 0); add('head', -0.3 * bent.x - 0.8 * br * (loud - 1), 0.55 * bent.head, 2 * slow * loud);
    // (her weight goes from one hip to the other, slowly; her hands are never held: each drifts in its own time, and
    // trails behind her as she goes, to come after her when she stops)
    add('hips', 0.007 * slow * loud, 0, 0); add('hipTurn', 0, 2.2 * slow * loud, 1.4 * slow);
    hand.f += (vf - hand.f) * Math.min(1, dt * 5); hand.l += (vl - hand.l) * Math.min(1, dt * 5);
    for (const [arm, ph] of [['armR', 0.3], ['armL', 1.9]]) { const w = W[arm]; if (w?.at) W[arm] = { ...w, at: [w.at[0] + 0.012 * loud * Math.sin(t * 0.9 + ph) - 0.05 * hand.l, w.at[1] + 0.01 * loud * Math.sin(t * 1.3 + ph * 2), w.at[2] + 0.012 * loud * Math.sin(t * 0.7 + ph * 3) - 0.09 * hand.f] }; }
  }
  function dress(dt, at = me.pos) {
    // (her body's heading as drawn: where she faces, but in her lunge (TURN_MOST) coming round after it, her head and
    // chest round first by what is not yet made up, her hips after; and the springs' stiffness carried across a change,
    // up at once into a blow (SNAP_UP, SNAP_DOWN), never in what she does with another)
    // (a lunge cut short (struck, brought to half, felled) still brings her body round under the same ceiling, a moment)
    if (!yawOwn) { if (yawHold > 0) { yawHold -= dt; yawD = turnToward(yawD, yaw, dt, Infinity, TURN_MOST * Math.PI / 180); if (Math.abs(wrap(yaw - yawD)) < 1e-4) yawHold = 0; } else yawD = yaw; yawAim = yaw; }
    yawOwn = false;
    const behind = clamp(wrap(yawAim - yawD) * 57.3, -75, 75);
    if (Math.abs(behind) > 0.01) { W.hipTurn = [W.hipTurn[0], W.hipTurn[1] + 0.15 * behind, W.hipTurn[2]]; W.chest = [W.chest[0], W.chest[1] + 0.5 * behind, W.chest[2]]; W.head = [W.head[0], W.head[1] + 0.2 * behind, W.head[2]]; }
    if (phase === 'fight') alive(dt);
    const free = phase === 'fight' && !(act && PAIRED.has(act.kind));
    snapD = free ? easeSnap(snapD, snap, dt, SNAP_UP, SNAP_DOWN, striking(act)) : snap;
    const k = snapD, damp = 2 * k * 0.8, n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    const spring = (c, v, w) => { for (let s = 0; s < n; s++) for (let i = 0; i < 3; i++) { v[i] += (k * k * (w[i] - c[i]) - damp * v[i]) * h; c[i] += v[i] * h; } };
    sunkP += (sunk - sunkP) * Math.min(1, dt * 10); W.hips = [W.hips[0], W.hips[1] - sunkP, W.hips[2]];
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) spring(P[key], PV[key], W[key]);
    for (const arm of ['armL', 'armR']) { spring(P[arm].at, PV[arm].at, W[arm].at); spring(P[arm].bend, PV[arm].bend, W[arm].bend ?? [0, -0.3, -1]); }
    emberK += (emberWant - emberK) * Math.min(1, dt * 5); body.ember = emberK;
    // (and it drips: from the hem of her cape, now and again, more as she is roused)
    if (phase === 'fight' && gone < 0.5 && Math.random() < dt * (0.8 + 5 * emberK)) { const q = bodyAt(rnd(0.42), 0.4, -0.24 + rnd(0.1), tmp2); fx.spawn({ kind: 4, x: q.x, y: q.y, z: q.z, vx: rnd(0.2), vy: -0.3, vz: rnd(0.2), life: 0.6, size: [0.04, 0.07], colour: Math.random() < 0.6 ? BLOOD : DEEP, alpha: 1, grav: -12, drag: 0.2 }); }
    gone += (goneWant - gone) * Math.min(1, dt * 13); body.own.uGone.value = endFor ? Math.max(gone, body.own.uGone.value) : gone;
    body.root.visible = gone < 0.985 || Boolean(endFor);
    // (turned over: her legs go over with her)
    let lL = feet[0].at, lR = feet[1].at;
    if (leanOn) { legQ.set(at.x, at.y + leanPivot, at.z); lL = legA.copy(feet[0].at).sub(legQ).applyQuaternion(leanQ).add(legQ); lR = legB.copy(feet[1].at).sub(legQ).applyQuaternion(leanQ).add(legQ); }
    body.pose({
      dt, at, yaw: yawD, lean: leanOn ? leanQ : undefined, pivot: leanPivot, hips: P.hips, hipTurn: P.hipTurn, spine: P.spine, chest: P.chest, neck: P.neck, head: P.head,
      armL: { at: P.armL.at, bend: P.armL.bend }, armR: { at: P.armR.at, bend: P.armR.bend },
      legL: { at: lL, bend: [0.2, 0, 1] }, legR: { at: lR, bend: [-0.2, 0, 1] },
    });
    body.palmAt('R', palmR); body.palmAt('L', palmL);
    // (her claws' gashes: fed where her fingers' ends are, a little out past her palm along her forearm; let go of if
    // the blow was cut off by something else)
    if (clawRake && act?.kind !== 'claws') { gashes.end(clawRake); clawRake = null; }
    if (clawRake) { const pm = clawHand === 'R' ? palmR : palmL; body.at(clawHand + 'Fore', clawTip); clawTip.subVectors(pm, clawTip).normalize().multiplyScalar(0.16 * S).add(pm); mid(tmp3); clawTip.sub(tmp3).multiplyScalar(CLAW_REACH).add(tmp3); gashes.feed(clawRake, clawTip, me.pos); }
    // (the blade: out of her right palm, along her forearm, or where she points it)
    bladeK += (bladeWant - bladeK) * Math.min(1, dt * 12);
    if (bladeK > 0.03 && gone < 0.8) {
      body.at('RFore', tmp2); dDir.copy(palmR).sub(tmp2).normalize(); if (bladeAim) dDir.lerp(bladeAim, 0.8).normalize();
      blade.position.copy(palmR).addScaledVector(dDir, -0.08); blade.quaternion.setFromUnitVectors(ZED, dDir); blade.scale.set(0.1, 0.1, 1.55 * bladeK); blade.visible = true;
      bladeTip.copy(palmR).addScaledVector(dDir, 1.45 * bladeK);
      if (Math.random() < dt * 14) drops(bladeTip.clone(), 1, 1);
    } else blade.visible = false;
    // (her cup: upright in her left hand, by its stem; and what stands out of it)
    cupK += ((flight.on && phase === 'fight' && gone < 0.7 ? 1 : 0) - cupK) * Math.min(1, dt * 5);
    if (cupK > 0.02) { const sc = 1.5 * S * cupK; cup.position.copy(palmL).setY(palmL.y - 0.085 * sc); cup.scale.setScalar(sc); cup.quaternion.setFromAxisAngle(UP, yaw); cup.visible = true; cupAt.copy(cup.position).setY(cup.position.y + 0.214 * sc); }
    else { cup.visible = false; cupAt.copy(palmL); }
    streamsFrame(dt);
    // (her wings: out of her back, between her shoulders; beating; folded away when she is down)
    // (flight.wing set back to nothing from outside (a new fight, her going): hers are in at once with it)
    if (WINGED && flight.wing === 0) flight.ramp = 0;
    const wingTo = (flight.on && act?.kind !== 'orb') || (act?.kind === 'orb' && (act.stage === 'fall' || act.stage === 'melt')) ? 1 : 0;
    flight.wing += (wingTo - flight.wing) * Math.min(1, dt * 4.5);
    // (hers, of her file: out as far as flight.wing and beating while they are; raised over her as far as flight.raise
    // (0 to 1: the crouch before she springs, his picture); or each as flight.pose.L / .R says ({ raise, spread, sweep, out,
    // roll, span }): what an act wants of them is asked so, and given up by setting it back to null / 0 as it ends)
    if (WINGED) {
      // (W: out of her back over WING_OPEN s and back into it over WING_SHUT, eased at both ends, by the same rule as
      // flight.wing; the right beating WING_LAG s after the left; in her dive drawn up over her as she aims, swept back
      // along her through the swoop; raised as in his picture, larger and each turned about its arm so that it shows its face)
      // (and going to mist, or come to her end, they are drawn in in a third of the time they fold in: so wide a skin is not left
      // to come apart in the air at its full size)
      const going = WING_OPEN > 0 && (goneWant > 0.5 || gone > 0.02 || endFor > 0), toW = going ? 0 : wingTo;
      if (WING_OPEN > 0) flight.ramp = toW ? Math.min(1, flight.ramp + dt / WING_OPEN) : Math.max(0, flight.ramp - dt / (WING_SHUT * (going ? 0.35 : 1)));
      const r = flight.ramp, wk = WING_OPEN > 0 ? r * r * (3 - 2 * r) : flight.wing;
      const dv = WING_DIVE && act?.kind === 'dive' ? act.stage : '';
      // (each over 0.2 s, eased at both ends: no wing arm whipped round in the first frame of the swoop)
      flight.aim = clamp(flight.aim + (dv === 'aim' ? dt : -dt) / 0.2, 0, 1); flight.dive = clamp(flight.dive + (dv === 'go' ? dt : -dt) / 0.2, 0, 1);
      const up = flight.raise ?? 0, k = Math.max(wk, up), out = k > 0.03 && gone < 0.8 ? k : 0, P = flight.pose, ga = smooth(flight.aim, 0, 1), gd = smooth(flight.dive, 0, 1), free = 1 - Math.max(ga, gd), all = free + ga + gd;
      for (const s of WING_SIDES) {
        const o = P?.[s], beat = Math.sin((t - (s === 'R' ? WING_LAG : 0)) * 9.5), i = s === 'L' ? 0 : 1;
        const raise = ((20 + 30 * beat) * free + (s === 'L' ? 66 : 62) * ga + (s === 'L' ? -4 : -8) * gd) / all * (1 - up) + (s === 'L' ? 75 : 60) * up;
        const sweep = (-15 * free - 22 * ga - 62 * gd) / all * (1 - up) + -8 * up, spread = 1 - 0.55 * gd / all;
        wingSet(body.bones, s, o?.raise ?? raise, o?.spread ?? spread, o?.sweep ?? sweep, o?.out ?? out, o?.roll ?? WING_ROLL[i] * up, o?.span ?? 1 + (WING_SPAN - 1) * up);
      }
      // (what she leaves of herself along a fast way (body.ghost: her dive, her flip, her mist) is her body and not her
      // wings: a skin so wide left in ash is a pale net hung in the air, filling the eye. A ghost made since the last
      // frame has its wing joints drawn in to nothing at her chest, before it is ever drawn)
      if (WING_GHOSTLESS && body.ghosts) {
        if (!wingIx) {
          const sk = body.bones.LWingRoot && body.root.getObjectsByProperty('isSkinnedMesh', true).find((m) => m.skeleton.bones.includes(body.bones.LWingRoot))?.skeleton;
          wingIx = sk ? { chest: sk.bones.indexOf(body.bones.Chest), root: sk.bones.indexOf(body.bones.LWingRoot), all: sk.bones.map((b, j) => (/^[LR]Wing/.test(b.name) ? j : -1)).filter((j) => j >= 0) } : { all: [] };
        }
        if (wingIx.all.length) for (const g of body.ghosts.children) {
          const fb = g.skeleton?.bones; if (!g.visible || !fb) continue;
          const e = fb[wingIx.root].matrixWorld.elements; if (e[0] * e[0] + e[1] * e[1] + e[2] * e[2] < 1e-6) continue;
          wingM.copy(fb[wingIx.chest].matrixWorld).scale(wV.set(1e-4, 1e-4, 1e-4));
          for (const j of wingIx.all) fb[j].matrixWorld.copy(wingM);
          g.skeleton.update();
        }
      }
    } else if (flight.wing > 0.03 && gone < 0.8) {
      body.at('Chest', tmp2); fwdOf(yaw, dFwd); leftOf(yaw, dSide);
      tmp2.addScaledVector(dFwd, -0.13 * S).setY(tmp2.y + 0.08 * S);
      wingQ.setFromRotationMatrix(wingM.makeBasis(dSide, UP, dFwd));
      const flap = 0.16 + 0.48 * Math.sin(t * 9.5), sweep = 0.3 + 1.1 * (1 - flight.wing), sc = 1.3 * S * flight.wing;
      wings.forEach((m, q) => {
        const sg = q ? -1 : 1;
        m.position.copy(tmp2).addScaledVector(dSide, 0.06 * sg);
        m.quaternion.copy(wingQ).multiply(q2.setFromAxisAngle(UP, sg * sweep)).multiply(qY.setFromAxisAngle(ZED, sg * flap));
        m.scale.set(sg * sc, sc, sc); m.visible = true;
      });
    } else for (const m of wings) m.visible = false;
    // (the ball of it about her)
    orbK += (orbWant - orbK) * Math.min(1, dt * (orbWant > orbK ? 2.6 : 9));
    for (const q of orbHits) if (q.w >= 0) { q.w += dt; if (q.w > 0.95) q.w = -1; }
    if (orbK > 0.03) { mid(orb.position); orb.position.y += 0.1 - 0.9 * orbMelt; orb.scale.setScalar(1.5 * orbK * (1 - 0.86 * orbMelt)); orb.visible = true; } else orb.visible = false;
    // (her mask: in her left hand, or on her face)
    if (maskWant > 0 && gone < 0.85) {
      body.at('Head', tmp2); body.at('HeadEnd', tmp3); fwdOf(yaw, dFwd);
      tmp2.lerp(tmp3, 0.4).addScaledVector(dFwd, 0.112 * S);
      maskM.position.copy(palmL).lerp(tmp2, maskOn); maskM.quaternion.setFromAxisAngle(UP, yaw); maskM.scale.setScalar(S * 0.9); maskM.visible = true;
    } else maskM.visible = false;
    body.ghostsFrame(dt);
  }

  // ===================================================================================== moving
  function physics(dt) {
    const g = ground(me.pos.x, me.pos.z), hov = flight.h > 0.05;
    // (aloft: she is kept so high over the ground under her, rising and falling a little as her wings beat)
    if (hov) { vel.y = (g + flight.h + 0.14 * Math.sin(t * 2.1) - me.pos.y) * 7; grounded = false; }
    else if (!grounded) vel.y -= GRAV * dt;
    me.pos.addScaledVector(vel, dt);
    if (hov) { if (me.pos.y < g + 0.05) me.pos.y = g + 0.05; }
    else if (me.pos.y <= g) {
      if (!grounded && vel.y < -8) { const p = me.pos.clone().setY(g); say('land', { p, big: Math.min(1, -vel.y / 26) }); }
      me.pos.y = g; if (vel.y < 0) vel.y = 0; grounded = true;
    } else if (grounded && me.pos.y > g + 0.35) grounded = false;
    else if (grounded) me.pos.y = g;
    if (grounded) { const f = Math.exp(-dt * 9); vel.x *= f; vel.z *= f; } else { const f = Math.exp(-dt * (hov ? 1.6 : 0.25)); vel.x *= f; vel.z *= f; }
    const hx = me.pos.x - world.home[0], hz = me.pos.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 6;
    if (hd > edge) { me.pos.x = world.home[0] + (hx / hd) * edge; me.pos.z = world.home[1] + (hz / hd) * edge; vel.x *= -0.3; vel.z *= -0.3; }
  }
  function walkToward(T, speed, dt) {
    const to = tmp3.set(T.x - me.pos.x, 0, T.z - me.pos.z); if (to.lengthSq() < 1e-4) return; to.normalize().multiplyScalar(speed);
    if (grounded) { vel.x += (to.x - vel.x) * Math.min(1, dt * 14); vel.z += (to.z - vel.z) * Math.min(1, dt * 14); }
  }
  // Coming on toward a place, to stand so far (`near`) from it. ARRIVE: the pace let down as she nears it, by as much
  // ground as the ground itself takes to stop her from the speed she has, so that she arrives instead of being braked
  // there; FACE_FIRST: no faster than she faces it, so that what has left her turned away turns her first, where she
  // stands, and then she goes (H7, H23).
  function comeOn(T, d, speed, near, dt) {
    if (d <= near) return;
    let k = 1;
    if (ARRIVE) k = smooth01((d - near) / (0.3 + Math.hypot(vel.x, vel.z) / 9));
    if (Number.isFinite(FACE_FIRST)) k *= 1 - FACE_SLOW * smooth01((Math.abs(wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw)) - FACE_FIRST) / 1.2);
    walkToward(T, speed * k, dt);
  }
  // CARRY, her claws' going. A shadow of her goes the old way frame by frame (followed as she winds, braked within
  // 2.4 m of them, a step at once at the wind's end, the ground to stop it), so that where the old step put her when
  // each blow is judged is known, and where it would put her at the next; her body is taken there by one going: the
  // speed she came with, let go of gently till 0.12 s after the blow, and a step-in that swells over the last 0.12 s of
  // the wind and dies away over the same after the blow, its size made afresh each frame so that she is THERE on the
  // frame before it is judged (what is judged is where she stood as the frame began). So the reach and the moment of
  // each blow are the old ones (H12, H4). STEP: the meant step under the first two is set from that same place.
  const shP = V(), shV = V(), shF = V(), carriedV = V();
  let carryOn = false;
  // (the step-in's swell, at t s from now: up over the 0.12 s before the wind's end at tE, down to none `fall` after it)
  const bumpAt = (t, tE, fall) => smooth01((t - tE + 0.12) / 0.12) * (1 - smooth01((t - tE) / fall));
  function shadowStep(p, v, Tx, Tz, kind, aim, speed, dt) {
    const dx = Tx - p.x, dz = Tz - p.z, dd = Math.hypot(dx, dz);
    if (kind === 0) { if (dd > 2.4 && !still) { if (dd >= 1e-2) { const k = Math.min(1, dt * 14); v.x += ((dx / dd) * speed - v.x) * k; v.z += ((dz / dd) * speed - v.z) * k; } } else { const k = Math.max(0, 1 - dt * 12); v.x *= k; v.z *= k; } }
    else if (kind === 1) { const s = clamp(dd - 1.4, 0, 3.2) / 0.14; v.x = Math.sin(aim) * s; v.z = Math.cos(aim) * s; }
    p.x += v.x * dt; p.z += v.z * dt; const f = Math.exp(-dt * 9); v.x *= f; v.z *= f;
    // (kept within the world's edge as her body is)
    const hx = p.x - world.home[0], hz = p.z - world.home[1], hd = Math.hypot(hx, hz), edge = world.edge - 6;
    if (hd > edge) { p.x = world.home[0] + (hx / hd) * edge; p.z = world.home[1] + (hz / hd) * edge; v.x *= -0.3; v.z *= -0.3; }
  }
  function clawGoing(a, wind, T, dt) {
    if (!(dt > 0)) return;
    carryOn = false;
    const sh = a.sh, cut = a.stage === 'cut', atE = !cut && a.s >= wind, hitAt = a.i === 2 ? 0.1 : 0.05, speed = phase2 ? GLIDE : WALK;
    // (CARRY off, the meant step on: her body goes the old way itself)
    if (!CARRY && !cut && !atE) { if (Math.hypot(T.x - me.pos.x, T.z - me.pos.z) > 2.4 && !still) walkToward(T, speed, dt); else { vel.x *= Math.max(0, 1 - dt * 12); vel.z *= Math.max(0, 1 - dt * 12); } }
    shadowStep(sh.p, sh.v, T.x, T.z, cut ? 2 : atE ? 1 : 0, yaw, speed, dt);
    // (frames from this one to the one before the blow is judged: what is left of the wind, then of the cut)
    let w = 0, c = 0, s;
    // (no more than 90 frames looked ahead: in slow motion stacked deep, she simply keeps to the shadow)
    if (!cut) { if (!atE) { s = a.s; do { s += dt; w++; } while (s < wind && w < 90); } s = 0; do { s += dt; c++; } while (!(s > hitAt) && c < 90); }
    else if (a.s <= hitAt) { s = a.s; do { s += dt; c++; } while (!(s > hitAt) && c < 90); }
    const n = w + c;
    if (n < 1) return;
    if (n >= 90) { if (CARRY) { vel.x = (sh.p.x - me.pos.x) / dt; vel.z = (sh.p.z - me.pos.z) / dt; } return; }
    // (where the old way has her then: its shadow carried on, they going on as they go)
    shP.copy(sh.p); shV.copy(sh.v); tVel(shF);
    for (let j = 1; j < n; j++) {
      const Tx = T.x + shF.x * j * dt, Tz = T.z + shF.z * j * dt, kind = !cut && !atE ? (j < w ? 0 : j === w ? 1 : 2) : 2;
      shadowStep(shP, shV, Tx, Tz, kind, Math.atan2(Tx - shP.x, Tz - shP.z), speed, dt);
    }
    if (CARRY) {
      // (a stroke begun going AWAY from where it must end (out of a lunge that went past them) is not carried: her body
      // keeps to the old way's shadow itself, which turns her round as the old one did, instead of being hauled back late)
      if (sh.i !== a.i) { sh.i = a.i; sh.C.set(vel.x, 0, vel.z); sh.j = 0; sh.H = n + Math.max(1, Math.round(0.12 / dt)); sh.follow = a.i === 0 && sh.C.x * (shP.x - me.pos.x) + sh.C.z * (shP.z - me.pos.z) < -0.5 * Math.hypot(shP.x - me.pos.x, shP.z - me.pos.z); }
      if (sh.follow) { vel.x = (sh.p.x - me.pos.x) / dt; vel.z = (sh.p.z - me.pos.z) / dt; sh.j++; }
      else {
        const H = sh.H, tE = !cut ? (atE ? dt : (w + 1) * dt) : dt - a.s, fall = n * dt + 0.12 - tE;
        let sc = 0, sb = 0;
        for (let k = 0; k < n; k++) { sc += 1 - smooth01((sh.j + k + 1) / H); sb += bumpAt((k + 1) * dt, tE, fall); }
        const c0 = 1 - smooth01((sh.j + 1) / H), b0 = bumpAt(dt, tE, fall);
        const ex = shP.x - me.pos.x - sh.C.x * sc * dt, ez = shP.z - me.pos.z - sh.C.z * sc * dt;
        const Ax = sb > 1e-4 ? ex / (sb * dt) : 0, Az = sb > 1e-4 ? ez / (sb * dt) : 0;
        vel.x = sh.C.x * c0 + Ax * b0; vel.z = sh.C.z * c0 + Az * b0;
        // (what this going adds to the old way's own speed this frame: taken back off if a blow stops her claws (a flinch))
        { const f = Math.exp(-dt * 9); carriedV.set(vel.x - sh.v.x / f, 0, vel.z - sh.v.z / f); carryOn = true; }
        const vv = Math.hypot(vel.x, vel.z); if (vv > 32) { vel.x *= 32 / vv; vel.z *= 32 / vv; }
        sh.j++;
      }
    }
    // (STEP: the foot across from the striking hand set down past where she will be as it strikes, as it strikes)
    // (none where there is no step-in: they are within reach before her, and a foot set past her would be in them)
    if (STEP && PLANT && a.i < 2 && !((a.stepped ?? 0) & (1 << a.i)) && n * dt <= 0.17 && Math.hypot(shP.x - me.pos.x, shP.z - me.pos.z) > 0.3) {
      a.stepped = (a.stepped ?? 0) | (1 << a.i); const i = a.i % 2 === 0 ? 0 : 1, k = i === 0 ? 1 : -1;
      fwdOf(yaw, fwd); leftOf(yaw, side);
      goV.copy(shP).addScaledVector(fwd, 0.35 * S).addScaledVector(side, k * 0.1 * S);
      steps.meant(i, goV, n * dt, go);
    }
  }

  // ===================================================================================== the button
  function placeFor(feet0, way) {
    for (const turn of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2, 3.14]) for (const d of [AHEAD, AHEAD - 3, AHEAD + 4]) {
      const ang = way + turn, x = feet0.x + Math.sin(ang) * d, z = feet0.z + Math.cos(ang) * d, g = world.ground(x, z);
      if (g < world.water + 0.1 || Math.hypot(x - world.home[0], z - world.home[1]) > world.edge - 6) continue;
      if (ruin && (ruin.touches(V(x, g + 1, z), 1.6) || ruin.touches(V(x, g + 2.6, z), 1.6))) continue;
      if (world.colliders.some((c) => !c.tree?.down && Math.hypot(c.x - x, c.z - z) < c.r + 1.4)) continue;
      return V(x, g, z);
    }
    const x = feet0.x + Math.sin(way) * AHEAD, z = feet0.z + Math.cos(way) * AHEAD;
    return V(x, ground(x, z), z);
  }
  function start(feet0, way) {
    phase = 'ritual'; held = 0; step = 0; t = 0;
    caster.copy(feet0); spawn.copy(placeFor(feet0, way));
    hud?.words(WORDS, 0, ['', '', 'name']);
    say('begin');
  }
  function fizzle() { phase = 'idle'; hud?.quiet(); say('fizzle'); cool = 0.4; }
  function commit() { phase = 'summon'; t = 0; for (const k in cine) delete cine[k]; say('commit', { p: caster.clone() }); }
  /** She is there, at the place, facing whoever called her. */
  function manifest(at = spawn) {
    me.pos.copy(at); yaw = Math.atan2(caster.x - at.x, caster.z - at.z); vel.set(0, 0, 0); grounded = true; act = null; sunk = sunkP = 0;
    flight.on = false; flight.h = flight.hWant = 0; flight.wing = 0; flight.ramp = flight.aim = flight.dive = flight.raise = 0; flight.pose = null; airOutK = airN = airTook = airH = 0; airLet('R'); airLet('L'); whirlsClear(); lastRanged = true; comboQ.length = 0; bloodT = 0; leanOn = false; dropHeld(); carry.k = 0;
    life = LIFE; lifeMax = LIFE; phase2 = false; dom.seen = 0; gone = goneWant = 0; hitK = 0; guard = 0; dark = darkWant = 0; emberK = emberWant = 0.1; open = false; bladeK = bladeWant = 0; held3.left = 0; endFor = 0;
    hud?.two(false); hud?.name(HP_NAME);
    for (const k in coolOf) delete coolOf[k];
    body.own.uGone.value = 0; body.own.uFuse.value = 0; me.solid = true; foe = you;
    // (nothing of a film of the wink carried into a new coming: skip() comes here with no clear() before it)
    exitP.on = false; exitP.win = false; body.wink = 0;
    // (SEEN: no passage of hers carried over a new coming; AIR-M2: her wings' furling and crouch's turn given up)
    authoredEnd(auth); endedAt = -9; furl.n = furl.c = furl.L = furl.R = furl.v = 0; cvK = 0; cvAt = null; cvSeed = CV_SEED; cvNext = cvDraw('');
    settleFeet(); stance(0);
    for (const key of ['hips', 'hipTurn', 'spine', 'chest', 'neck', 'head']) P[key] = [...W[key]];
    P.armL = { at: [...W.armL.at], bend: [...W.armL.bend] }; P.armR = { at: [...W.armR.at], bend: [...W.armR.bend] }; PV = zero();
    body.settle();
  }
  /** Her coming, beat by beat (after the last word). */
  function summonFrame(dt) {
    t += dt;
    lockK = true; viewWant = 1;
    const toC = tmp.set(caster.x - spawn.x, 0, caster.z - spawn.z).normalize().clone(), sideC = V(-toC.z, 0, toC.x);
    const eyeAt = (base, back, across, up) => { view.eye.copy(base).addScaledVector(toC, back).addScaledVector(sideC, across); view.eye.y = Math.max(base.y, ground(view.eye.x, view.eye.z)) + up; };
    const g = ground(spawn.x, spawn.z);
    // (the ground ahead darkens, and is wet: a round of it; what is in it goes up, a little)
    if (!cine.pool) { cine.pool = true; mark(spawn, 2.6, BEAT.risen, 0); say('charge', { p: spawn.clone() }); }
    if (t < BEAT.risen && Math.random() < dt * 30) { const an = Math.random() * TAU, r = 2.4 * Math.sqrt(Math.random()); fx.spawn({ kind: 1, x: spawn.x + Math.cos(an) * r, y: g + 0.1, z: spawn.z + Math.sin(an) * r, vx: 0, vy: 1.5 + 3 * Math.random(), vz: 0, life: 0.7, size: [0.07, 0.03], colour: [1.4, 0.05, 0.1], grav: 0, drag: 0.4 }); }
    if (t < BEAT.pool) { eyeAt(caster, 3.4, 1.4, 2.4); view.target.copy(caster).lerp(spawn, 0.75).setY(spawn.y + 0.6); return; }
    if (!cine.broke) { cine.broke = true; manifest(spawn); me.alive = false; mist(V(spawn.x, g + 0.4, spawn.z), 14, 1.2, 1.5); say('rise', { p: spawn.clone() }); }
    // her: lifted out of it, her arms crossed on her breast, her head bowed; her head lifts, and her eyes; the word;
    // her arms thrown open, and what was round her goes up
    stance(dt); snap = 5;
    const up = ease((t - BEAT.rise) / (BEAT.risen - BEAT.rise)), eyes = smooth(t, BEAT.eyes - 0.5, BEAT.eyes), flung = smooth(t, BEAT.burst - 0.06, BEAT.burst + 0.1);
    me.pos.set(spawn.x, g - 2.1 * (1 - up), spawn.z); grounded = true; vel.set(0, 0, 0);
    // (her arms thrown open: out and down from her, her palms turned up; not straight out from her shoulders)
    if (!OPEN_ARMS) { W.armR = { at: [lerp(0.13, -0.66, flung), lerp(1.34, 1.06, flung), lerp(0.2, 0.26, flung)], bend: [-1, -0.6, lerp(0.1, -0.3, flung)] }; W.armL = { at: [lerp(-0.13, 0.66, flung), lerp(1.3, 1.06, flung), lerp(0.22, 0.26, flung)], bend: [1, -0.6, lerp(0.1, -0.3, flung)] }; }
    else {
      // (OPEN_ARMS: her right hand flung first, out and down and a little before her, its palm up; her left after it,
      // lifted over her shoulder in a curve, its elbow out: each its own way, as a dancer opens, and neither
      // still while she holds it: they drift, each in its own time, and her chest turns a little toward the higher)
      const fR = flung, fL = smooth(t, BEAT.burst + 0.02, BEAT.burst + 0.24), o = Math.max(0, t - BEAT.burst);
      const dR = 0.035 * Math.sin(o * 1.9) * fR, dL = 0.03 * Math.sin(o * 1.4 + 1.1) * fL;
      W.armR = { at: [lerp(0.13, -0.62, fR) + dR, lerp(1.34, 0.98, fR) + 0.5 * dR, lerp(0.2, 0.36, fR) - dR], bend: [-1, -0.6, lerp(0.1, -0.35, fR)] };
      W.armL = { at: [lerp(-0.13, 0.34, fL) - 0.5 * dL, lerp(1.3, 1.62, fL) + dL, lerp(0.22, 0.12, fL) + dL], bend: [1, lerp(-0.6, 0.2, fL), lerp(0.1, -0.5, fL)] };
    }
    W.head = [lerp(26, -8, eyes), 0, 0]; W.chest = [lerp(6, -4, eyes) - 8 * flung, 0, 0]; if (flung > 0) snap = 30;
    if (OPEN_ARMS && flung > 0) { const fL = smooth(t, BEAT.burst + 0.02, BEAT.burst + 0.24); W.chest = [W.chest[0], 7 * fL - 3 * flung, 3 * fL]; W.head = [W.head[0], -4 * fL, -3 * fL]; W.hipTurn = [0, -3 * flung, 0]; }
    emberWant = eyes;
    if (t < BEAT.risen && Math.random() < dt * 14) mist(V(spawn.x + rnd(0.6), g + 0.3, spawn.z + rnd(0.6)), 1, 0.3, 1.2);
    if (t >= BEAT.word - 0.3 && !cine.word) { cine.word = true; hud?.words(['Kneel.'], 0, ['boom']); say('pin', { p: mid() }); }
    if (t >= BEAT.word && t < BEAT.burst) hud?.words(['Kneel.'], 1, ['boom']);
    if (t >= BEAT.burst && !cine.burst) {
      cine.burst = true; hud?.quiet();
      const p = mid(V()); bats(p, 46, 9, 0.9); drops(p, 30, 9); mist(p, 10, 1); white = Math.max(white, 0.28); shake = Math.max(shake, 0.8); instant(p, 0.12, 0.9); say('bang', { p });
    }
    if (t >= BEAT.pose) { hud?.show(true); hud?.life(1); }
    feetFrame(dt);
    dress(dt);
    // the eye: low before the place as she is lifted; round to her side; on her face for her eyes and the word; wide
    // as her arms open; back on her as she stands
    if (t < BEAT.risen) { const k = ease((t - BEAT.pool) / (BEAT.risen - BEAT.pool)); eyeAt(spawn, lerp(6.2, 4.4, k), lerp(1.6, 0.9, k), lerp(0.7, 1.3, k)); view.target.copy(spawn).setY(g + lerp(0.5, 1.4, k)); cineFov += (-8 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.eyes - 0.5) { const k = ease((t - BEAT.risen) / (BEAT.eyes - 0.5 - BEAT.risen)); eyeAt(spawn, lerp(4.4, 3.2, k), lerp(0.9, -1.5, k), lerp(1.3, 1.6, k)); view.target.copy(spawn).setY(g + 1.6); cineFov += (0 - cineFov) * Math.min(1, dt * 3); }
    else if (t < BEAT.burst - 0.2) { eyeAt(spawn, 1.9, 0.4, 1.74); view.target.copy(spawn).setY(g + 1.72); cineFov += (-18 - cineFov) * Math.min(1, dt * 4); }
    else if (t < BEAT.pose) { eyeAt(spawn, 6.2, 1.2, 1.5); view.target.copy(spawn).setY(g + 1.5); cineFov += (6 - cineFov) * Math.min(1, dt * 7); }
    else { const k = smooth(t, BEAT.pose, BEAT.free); eyeAt(spawn, lerp(5.6, 5.0, k), 0.4, TALL * 0.62); view.target.copy(spawn).setY(g + TALL * 0.66); cineFov += (-12 - cineFov) * Math.min(1, dt * 3); }
    if (t >= BEAT.free) {
      phase = 'fight'; pass.t = pass.long = 9; lockK = false; viewWant = 0; cineFov = 0; me.alive = true; entities.add(me); idleFor = 0.7; emberWant = 0.1;
      hud?.show(true); hud?.life(1);
      say('fight', { p: me.pos.clone() });
    }
  }
  /** Brought down: she kneels; looks up once; and is bats. */
  // Her end. The ball is over: her dancers stop and go out together, a crowd of them, toward the far side of the floor
  // from whoever beat her, and she goes with them. It is shown as a film shows it: all of them going, she among them;
  // then the eye close on her from behind, she looks back over her shoulder at whoever it was, and winks; and she is
  // one of her dancers again, and nobody could say which. They are gone at the floor's edge, and the night lifts.
  // (With no Court about her, which should not be, she kneels and is bats, as she did at first.)
  // The same film when it is SHE who has won, in the Court (WINK_AT): the ball is over for whoever plays, lying where she
  // brought them down. Her dancers stop and go out together, away from them, and she with them, not kneeling, not
  // brought down: walking. The eye is low beside them, on her going; then close on her from behind, between her and them,
  // and she looks back over her left shoulder at them where they lie, and winks; then over them, from above, she is one
  // of her dancers again among the rest, and the night lets go quietly. No card: it is not her end that is said, and the
  // page that asks what next is main.js's. Within the time they lie, and a breath (WIN).
  const exitP = { on: false, win: false, way: V(), side: V(), gate: V(), at: V(), P: V(), done: {} };
  function fall() {
    if (phase !== 'fight') return;
    if (gone > 0.3) appear();
    dropHeld(); flight.on = false; flight.hWant = 0; orbWant = 0; for (const h of homers) if (h.on && !h.dead) h.dead = 0.001;
    if (AIR_KINDS.has(act?.kind)) airOut();
    phase = 'fall'; t = 0; act = null; viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); life = 0; open = false;
    marksClear(); needles.clear(); crescentsClear(); for (const st of streams) st.job = null;
    hud?.life(0); hud?.quiet(); say('fall', { p: me.pos.clone() });
    exitP.on = WINK_AT !== 'his' && dom.on && dom.open && dom.endAt === null; exitP.win = false; exitP.done = {};
    if (exitP.on) {
      const T = tPos(), E = exitP;
      E.way.set(me.pos.x - T.x, 0, me.pos.z - T.z); if (E.way.lengthSq() < 0.01) fwdOf(yaw, E.way); E.way.setY(0).normalize();
      // (not into the seats: with the floor's edge near before her, they go across the floor instead)
      if ((me.pos.x - dom.C.x) * E.way.x + (me.pos.z - dom.C.z) * E.way.z > ARENA - 15) { E.way.set(dom.C.x - me.pos.x, 0, dom.C.z - me.pos.z); if (E.way.lengthSq() < 1) E.way.set(1, 0, 0); E.way.normalize(); }
      // (her left, as she goes that way: the side the eye is on, and the shoulder she looks back over)
      E.side.set(E.way.z, 0, -E.way.x);
      E.gate.set(dom.C.x + E.way.x * (ARENA + 2), 0, dom.C.z + E.way.z * (ARENA + 2));
      dom.leave = { at: me.pos.clone(), way: E.way, side: E.side, adv: 0 };
      hud?.show(false);
    }
  }
  function exitFrame(dt) {
    const E = exitP, way = E.way, left = E.side;
    t += dt;
    stance(dt); bladeWant = 0; goneWant = 0; emberWant = 0.2; maskWant = 0; snap = 6;
    const filming = t < 9.2;
    lockK = filming; filmOn = filming; viewWant = filming ? 1 : 0; view.loose = false;
    // (she: a moment where she stands; then with them, at their pace; and not past her turning)
    const go = smooth(t, 0.8, 1.5) * (1 - smooth(t, 5.9, 6.2));
    if (dom.leave) dom.leave.adv += 1.5 * smooth(t, 0.8, 1.5) * dt;
    tmp3.copy(way);
    yaw += wrap(Math.atan2(tmp3.x, tmp3.z) - yaw) * Math.min(1, dt * 3.5);
    if (grounded) { vel.x += (tmp3.x * 1.5 * go - vel.x) * Math.min(1, dt * 10); vel.z += (tmp3.z * 1.5 * go - vel.z) * Math.min(1, dt * 10); }
    // (the look back over her left shoulder; and the wink)
    const g = smooth(t, 3.5, 4.15) * (1 - smooth(t, 5.45, 5.9)), wink = smooth(t, 4.5, 4.64) * (1 - smooth(t, 4.92, 5.1));
    W.chest = [2, 30 * g, 0]; W.neck = [0, 24 * g, 4 * g]; W.head = [-2 + 5 * g, 54 * g, 6 * g]; W.hipTurn = [0, 8 * g, 0]; W.spine = [0, 8 * g, 0];
    W.armR = { at: [-0.3, 0.92, 0.1], bend: [-1, -0.3, -0.4] }; W.armL = { at: [0.34 - 0.1 * g, 0.96 + 0.1 * g, 0.02 - 0.12 * g], bend: [1, -0.3, -0.5] };
    body.wink = wink;
    // (and she is one of them again: gone to mist where she walks, and a dancer there, going on with the rest)
    if (!E.done.turn && t >= 6.0) { E.done.turn = true; endFor = 1; intoDancer(E); }
    if (E.done.turn) body.own.uGone.value = Math.min(1, body.own.uGone.value + dt * 3.2);
    physics(dt); feetFrame(dt); dress(dt);
    // (the eye: all of them going, she among them; then on her, close; then all of them again, from over the floor)
    const at = E.done.turn ? E.at : me.pos, gy = at.y, shot = t < 3.3 ? 0 : t < 6.45 ? 1 : 2;
    if (shot === 0) { eyeV.set(at.x - way.x * (8.5 - 0.5 * t) + left.x * 3.6, gy + 3.4, at.z - way.z * (8.5 - 0.5 * t) + left.z * 3.6); tgtV.set(at.x + way.x * 5, gy + 1.3, at.z + way.z * 5); cineFov = -4; }
    else if (shot === 1) { const u = (t - 3.3) / 3.15; eyeV.set(at.x - way.x * (1.25 - 0.2 * u) + left.x * 0.66, gy + 1.63 * S, at.z - way.z * (1.25 - 0.2 * u) + left.z * 0.66); tgtV.set(at.x + way.x * 0.08, gy + 1.57 * S, at.z + way.z * 0.08); cineFov = -22 - 6 * u; sightT = 0.25; }
    else { const u = t - 6.45; eyeV.set(at.x - way.x * (9 + 0.6 * u) - left.x * 4.5, gy + 5.6 + 0.3 * u, at.z - way.z * (9 + 0.6 * u) - left.z * 4.5); tgtV.set(at.x + way.x * 9, gy + 1.0, at.z + way.z * 9); cineFov = -2; }
    if (shot !== 1) { const ex = eyeV.x - dom.C.x, ez = eyeV.z - dom.C.z, ed = Math.hypot(ex, ez); if (ed > ARENA + 0.4) { eyeV.x = dom.C.x + (ex / ed) * (ARENA + 0.4); eyeV.z = dom.C.z + (ez / ed) * (ARENA + 0.4); } }
    view.eye.copy(eyeV); view.target.copy(tgtV);
    if (E.done.shot !== shot) { E.done.shot = shot; viewT = 1; fovShown = cineFov; }
    // (the last of them gone, the night lifts; and it is said)
    if (!E.done.broke && t >= 8.6) { E.done.broke = true; domBreak(me.pos, true); }
    if (!E.done.said && t >= 9.2) { E.done.said = true; viewT = 0; fovShown = 0; cineFov = 0; hud?.show(false); hud?.end(true); say('gone', { p: E.at.clone() }); }
    if (t > 13.4) { hud?.end(false); api.clear(); }
  }
  /** She is one of her dancers again: mist where she walks, and a dancer there, going on with the rest. */
  function intoDancer(E) {
    E.at.copy(me.pos); const p = mid(V()); body.ghost(); mist(p, 14, 0.5); bats(p, 8, 3, 0.4); say('mist', { p });
    const d = D.find((x) => !x.alive && x.fade < 0.05) ?? D[0];
    d.alive = true; d.fade = 0.35; d.at.copy(me.pos); d.st = 5; d.tt = 9; d.wait = 0; d.yaw = yaw; d.blade = 0; d.mark = null;
    if (dom.leave) { const L = dom.leave, rx = me.pos.x - L.at.x, rz = me.pos.z - L.at.z; d.al0 = rx * L.way.x + rz * L.way.z - L.adv; d.lat = rx * L.side.x + rz * L.side.z; }
  }
  /** She has won, in the Court: her film of the wink, set going (from depart()). */
  function winStart() {
    const E = exitP; E.on = true; E.win = true; E.done = {}; E.P.copy(you.pos);
    // (away from them where they lie; not into the seats, as at her fall)
    E.way.set(me.pos.x - you.pos.x, 0, me.pos.z - you.pos.z); if (E.way.lengthSq() < 0.01) fwdOf(yaw, E.way); E.way.setY(0).normalize();
    if ((me.pos.x - dom.C.x) * E.way.x + (me.pos.z - dom.C.z) * E.way.z > ARENA - 15) { E.way.set(dom.C.x - me.pos.x, 0, dom.C.z - me.pos.z); if (E.way.lengthSq() < 1) E.way.set(1, 0, 0); E.way.normalize(); }
    E.side.set(E.way.z, 0, -E.way.x);
    E.gate.set(dom.C.x + E.way.x * (ARENA + 2), 0, dom.C.z + E.way.z * (ARENA + 2));
    dom.leave = { at: me.pos.clone(), way: E.way, side: E.side, adv: 0 };
    for (const st of streams) st.job = null; for (const h of homers) if (h.on && !h.dead) h.dead = 0.001;
    vel.set(0, 0, 0); hud?.show(false); hud?.quiet();
  }
  const winTo = V(), winAcross = V();
  function winFrame(dt) {
    const E = exitP, way = E.way, left = E.side;
    t += dt;
    stance(dt); bladeWant = 0; goneWant = 0; emberWant = 0.3; maskWant = 0; snap = 6;
    const filming = t < WIN.back;
    lockK = filming; filmOn = filming; viewWant = filming ? 1 : 0; view.loose = false;
    // (she: at once with them, at their pace, away from them; and not past her turning)
    const go = smooth(t, 0.15, 0.6) * (1 - smooth(t, WIN.c - 0.3, WIN.c));
    if (dom.leave) dom.leave.adv += 1.5 * smooth(t, 0.15, 0.6) * dt;
    yaw += wrap(Math.atan2(way.x, way.z) - yaw) * Math.min(1, dt * 3.5);
    if (grounded) { vel.x += (way.x * 1.5 * go - vel.x) * Math.min(1, dt * 10); vel.z += (way.z * 1.5 * go - vel.z) * Math.min(1, dt * 10); }
    // (the look back over her left shoulder, at them; and the wink: her fall's, sooner)
    const L4 = WIN.look, w0 = WIN.wink, g = smooth(t, L4[0], L4[1]) * (1 - smooth(t, L4[2], L4[3])), wink = smooth(t, w0, w0 + 0.14) * (1 - smooth(t, w0 + 0.42, w0 + 0.6));
    W.chest = [2, 30 * g, 0]; W.neck = [0, 24 * g, 4 * g]; W.head = [-2 + 5 * g, 54 * g, 6 * g]; W.hipTurn = [0, 8 * g, 0]; W.spine = [0, 8 * g, 0];
    W.armR = { at: [-0.3, 0.92, 0.1], bend: [-1, -0.3, -0.4] }; W.armL = { at: [0.34 - 0.1 * g, 0.96 + 0.1 * g, 0.02 - 0.12 * g], bend: [1, -0.3, -0.5] };
    body.wink = wink;
    if (!E.done.turn && t >= WIN.turn) { E.done.turn = true; endFor = 1; intoDancer(E); }
    if (E.done.turn) body.own.uGone.value = Math.min(1, body.own.uGone.value + dt * 3.2);
    physics(dt); feetFrame(dt); dress(dt);
    // (the eye: low beside them, on her going; close on her from between her and them; over them, from above, on all of
    // them going. Always on her left, the side she looks back over: no cut crosses the line)
    E.P.lerp(you.pos, Math.min(1, dt * 3));
    const at = E.done.turn ? E.at : me.pos, gy = at.y, P = E.P, gp = ground(P.x, P.z), shot = t < WIN.b ? 0 : t < WIN.c ? 1 : 2;
    winTo.set(at.x - P.x, 0, at.z - P.z); if (winTo.lengthSq() < 0.09) winTo.copy(way); else winTo.normalize();
    winAcross.set(winTo.z, 0, -winTo.x);
    if (shot === 0) { eyeV.set(P.x - winTo.x * 3.2 + winAcross.x * 0.9, gp + 1.7, P.z - winTo.z * 3.2 + winAcross.z * 0.9); tgtV.set(P.x + winTo.x * 1.0, gp + 0.45, P.z + winTo.z * 1.0); cineFov = -6; }
    else if (shot === 1) { const u = (t - WIN.b) / (WIN.c - WIN.b); eyeV.set(at.x - way.x * (1.25 - 0.2 * u) + left.x * 0.66, gy + 1.63 * S, at.z - way.z * (1.25 - 0.2 * u) + left.z * 0.66); tgtV.set(at.x + way.x * 0.08, gy + 1.57 * S, at.z + way.z * 0.08); cineFov = -22 - 6 * u; }
    else { const u = t - WIN.c; eyeV.set(P.x - winTo.x * (3.4 + 0.4 * u) + winAcross.x * 1.4, gp + 3.0 + 0.25 * u, P.z - winTo.z * (3.4 + 0.4 * u) + winAcross.z * 1.4); tgtV.set(P.x + winTo.x * 1.4, gp + 0.4, P.z + winTo.z * 1.4); cineFov = filming ? -2 : 0; }
    sightT = 0.25;
    if (shot !== 1) { const ex = eyeV.x - dom.C.x, ez = eyeV.z - dom.C.z, ed = Math.hypot(ex, ez); if (ed > ARENA + 0.4) { eyeV.x = dom.C.x + (ex / ed) * (ARENA + 0.4); eyeV.z = dom.C.z + (ez / ed) * (ARENA + 0.4); } eyeV.y = Math.max(eyeV.y, ground(eyeV.x, eyeV.z) + 0.6); }
    view.eye.copy(eyeV); view.target.copy(tgtV);
    // (and at a cut, none of them is there where the eye now is, not even for its first frame; between cuts domFrame
    // fades them away from it, so that one stepping near is not put out at once)
    if (E.done.shot !== shot) { E.done.shot = shot; viewT = 1; fovShown = cineFov; for (const d of D) if (d.alive && Math.hypot(d.at.x - eyeV.x, d.at.z - eyeV.z) < 1.8) d.fade = 0; }
    // (the night let go quietly: none of them bursts; gone by her end, so that nothing of it is cut)
    if (!E.done.broke && t >= WIN.broke) { E.done.broke = true; domBreak(me.pos, true); }
    // (and the land kept level under them till the night is gone and the eye is theirs again: it rose or sank under a
    // lying figure and an eye held on her, and the eye was pulled in through the bank that came between)
    if (E.done.broke && dom.on && flat.on) flat.want = 1;
    if (t >= WIN.end) api.clear();
  }
  function fallFrame(dt) {
    if (exitP.on) { exitFrame(dt); return; }
    t += dt;
    stance(dt); bladeWant = 0; goneWant = 0;
    const k = smooth(t, 0, 0.9), look = smooth(t, 1.5, 2.2);
    sunk = 0.56 * k; W.chest = [lerp(4, 20, k) - 14 * look, 0, 0]; W.head = [lerp(0, 26, k) - 44 * look, 0, 0]; snap = 5; emberWant = look;
    W.armR = { at: [-0.3, 0.6, 0.3], bend: [-1, -0.3, -0.3] }; W.armL = { at: [0.22, 0.72, 0.36], bend: [1, -0.3, -0.3] };
    physics(dt); feetFrame(dt); dress(dt);
    if (t > 2.8 && !endFor) { endFor = 1; const p = mid(V()); bats(p, 70, 9, 0.9); mist(p, 16, 0.8); white = Math.max(white, 0.2); hud?.show(false); hud?.end(true); say('gone', { p }); }
    if (endFor) { body.own.uGone.value = Math.min(1, body.own.uGone.value + dt * 2.2); if (Math.random() < dt * 30 && body.own.uGone.value < 0.9) bats(bodyAt(rnd(0.4), Math.random() * 1.6, rnd(0.3)), 1, 3, 0.1); }
    if (t > 7.2) { hud?.end(false); api.clear(); }
  }
  /** She has felled whoever called her: a curtsey to them, and she is mist. */
  let departH = 0;
  function depart() {
    if (phase !== 'fight') return;
    // (WINK_AT: in the Court, her film of the wink in place of her curtsey, and the Court is not burst; read before
    // anything below is changed)
    const wink = WINK_AT !== 'hers' && dom.on && dom.open && dom.endAt === null;
    if (gone > 0.3) appear();
    dropHeld(); flight.on = false; flight.h = flight.hWant = 0; orbWant = 0;
    // (AIR: from the air she is brought down over 0.3 s, her wings folding, not set on the ground in a frame)
    departH = AIR_KINDS.has(act?.kind) ? Math.max(0, me.pos.y - ground(me.pos.x, me.pos.z)) : 0; if (AIR_KINDS.has(act?.kind)) airOut();
    phase = 'depart'; t = 0; act = null; grounded = departH < 0.05; me.pos.y = ground(me.pos.x, me.pos.z) + departH; viewWant = 0; cineFov = 0; darkWant = 0; me.alive = false; entities.remove(me); body.root.visible = true; open = false;
    marksClear(); needles.clear(); crescentsClear();
    say('depart', { p: me.pos.clone() }); cine.went = false;
    exitP.on = false; exitP.win = false; if (wink) winStart();
  }
  function departFrame(dt) {
    if (exitP.on) { winFrame(dt); return; }
    t += dt;
    stance(dt); bladeWant = 0;
    const k = smooth(t, 0.1, 0.6) * (1 - smooth(t, 1.0, 1.3));
    sunk = 0.3 * k; W.head = [16 * k, 0, 0]; W.chest = [8 * k, 0, 0]; W.armR = { at: [-0.46, 0.84, 0.16], bend: [-1, -0.2, -0.6] }; W.armL = { at: [0.4, 0.86, 0.02], bend: [1, -0.2, -0.6] };
    if (t > 1.4 && !cine.went) { cine.went = true; vanish(); }
    if (departH > 0) { me.pos.y = ground(me.pos.x, me.pos.z) + departH * (1 - ease(t / 0.3)); if (t >= 0.3) { departH = 0; grounded = true; } }
    vel.set(0, 0, 0); feetFrame(dt); dress(dt);
    if (t > 2.0) hud?.show(false);
    if (t > 2.6) api.clear();
  }

  // ===================================================================================== each frame
  const api = {
    entity: me,
    get phase() { return phase; },
    get ready() { return Boolean(body); }, whenReady: ready,
    get busy() { return phase !== 'idle'; },
    get label() { return 'Carmilla'; }, get tip() { return ''; },
    toggle() { return false; },
    get life() { return life / lifeMax; },
    get charge() { return phase === 'ritual' ? clamp(held / COMMIT, 0, 1) : 0; },
    get locked() { return lockK || (grabLock && foe === you); },
    /** The Masquerade is being shown as a film shows it: black bars over and under the view (main.js). */
    get filmed() { return filmOn && (phase === 'fight' || phase === 'fall' || (phase === 'depart' && exitP.on)); },
    /** Whoever plays, in her hands: { lean } how they lie, turned so about their middle; null when she has not got them. */
    get carried() { if (carry.k <= 0.002) return null; carry.hand = carry.handOn && body ? body.palmAt('R', carry.handAt) : null; return carry; },
    get chained() { return false; },
    get pace() { return 1; }, get fov() { return fovShown; },
    get shake() { return Math.min(1.2, foe === you ? shake : shake * 0.6 * Math.max(0, 1 - camera.position.distanceTo(me.pos) / 32)); }, get white() { return foe === you ? white : 0; },
    /** The instant held, in her colours (main.js gives it to the page). */
    get frame() { return held3.left > 0 ? held3 : null; },
    /** How dim the day is by what she does (the Court's coming; the Masquerade), 0 to 1; and its colour: a night with wine in it. */
    get dark() { return Math.max(dark, dom.dark); },
    get tint() { return dom.dark > dark ? (dom.open ? [0.05, 0.01, 0.08, 0.5] : [0.2, 0.06, 0.28, 0.2]) : [0.4, 0.03, 0.08, 0.3]; },
    /** The Masquerade: where it is, how wide, how far risen, how many still dance. */
    get ball() { return dom.on ? { centre: dom.C, radius: BALL.R, k: dom.k, live: dom.live, dancers: D.filter((d) => d.alive).length, her: dom.her, found: dom.found } : null; },
    /** (for the tools: her hall as it is built, carmilla-hall.js) */
    get hallDebug() { return hallB ? { ...hallB.debug, lift: dom.lift ?? null, endHow: dom.endHow ?? null, spot: dom.hallSpot ?? null } : null; },
    /** A blow landed at p in her hall (k 0..1): its lights hung near it sway, and settle. */
    hallSway(p, k = 1) { hallB?.sway(p, k); },
    /** (for the tools: where her hall would be raised about whoever plays at (ax, az) and her at (bx, bz), and how crowded) */
    /** (for the tools: where HALL_CARRY would raise her hall about the two, looked for to its end at once) */
    hallSeekAll(ax, az, bx, bz) { if (!hallB || flat.on) return null; const low = Math.min(world.ground(ax, az), world.ground(bx, bz)), keep = dom.search; hallSeek(ax, az, bx, bz, low); const S = dom.search; while (!S.done) hallSeekStep(S); hallAnchor(S); hallLeast(S); dom.search = keep; const pick = S.found ?? S.carry ?? S.best; return { x: pick?.x, z: pick?.z, carried: !S.found && S.carry ? +Math.hypot(S.carry.x - S.mx, S.carry.z - S.mz).toFixed(2) : 0, fell: !S.found && !S.carry, anchor: Boolean(S.anchor), blocked: S.found || S.carry ? 0 : S.bestN, tried: S.tried }; },
    hallSpot(ax, az, bx, bz) { if (!hallB) return null; const was = flat.on; if (was) return null; return hallPlace(ax, az, bx, bz, Math.min(world.ground(ax, az), world.ground(bx, bz))); },
    /** (for the tools: her hall ended one of its four ways, as the fight would end it: 'found', 'time', 'half', 'felled') */
    hallBreak(how) { if (hallB && hallB.ENDS[how] && dom.on && !dom.open && dom.endAt === null) { dom.endHow = how; domBreak(me.pos); } },
    get at() { return me.pos; },
    view,
    get debug() { return { passage: pass.long < 0 ? -1 : pass.t < pass.long ? +pass.long.toFixed(3) : 0, aloft: flight.on ? +flight.h.toFixed(1) : 0, left: flight.left, orb: +orbK.toFixed(2), homers: homers.filter((h) => h.on).length, open: dom.open, held: Boolean(heldP), cup: +cupK.toFixed(2), streams: streams.filter((st) => st.job).length, foe: foe === you ? 'you' : foe.name, phase, act: act ? `${act.kind} ${act.t.toFixed(2)}` : '-', h: +airH.toFixed(2), airN, open, lean: leanOn ? +(2 * Math.acos(Math.min(1, Math.abs(leanQ.w))) * 57.3).toFixed(1) : 0, stage: act?.stage ?? '', yaw: +yaw.toFixed(3), yawD: +yawD.toFixed(3), lane: act?.kind === 'lunge' ? act.hitTo ?? [+was.x.toFixed(3), +was.z.toFixed(3)] : null, life: Math.round(life), y: +me.pos.y.toFixed(2), grounded, two: phase2, gone: +gone.toFixed(2), solid: me.solid, needles: needles.list.filter((n) => n.on).length, marks: marks.filter((k) => k.on).length, ball: dom.on ? +dom.t.toFixed(1) : 0, dancers: D.filter((d) => d.alive).length, her: dom.her, dark: +Math.max(dark, dom.dark).toFixed(2) }; },
    /** (COURT, for the tools: where her Court was last laid, how wide a round about it nothing solid stands in (m; the world may hide
     * what can be collided with no further), how far the two were taken, how it was found ('near', 'far', 'anchor', 'widest'), how many
     * spots were weighed, in how many ms) */
    get courtAt() { return courtAt; },
    /** How many times whoever plays has been taken elsewhere in one frame by her (main.js: its eye cuts with them). */
    get taken() { return cutN; },
    get body() { return body; },
    /** (for the tools, AIR: what her attacks from the air have set or are following: what, where, how wide, whether set, s to its harm) */
    get aims() { return aims.filter((s) => s.on).map((s) => ({ kind: s.kind, at: [+s.at.x.toFixed(2), +s.at.y.toFixed(2), +s.at.z.toFixed(2)], r: s.r, settled: s.settled, in: +(s.harmAt - clockT).toFixed(3) })); },
    /** (for the tools: where each dancer is, and whether it still dances) */
    get dancers() { return D.map((d) => ({ i: d.i, alive: d.alive, at: [+d.at.x.toFixed(2), +d.at.y.toFixed(2), +d.at.z.toFixed(2)], st: d.st, her: d.i === dom.her })); },
    hold(down, dt, realDt, feet0, way) {
      if (phase === 'idle') { if (!down || cool > 0 || !prepared) return; start(feet0, way); }
      if (phase !== 'ritual') return;
      if (!down) { fizzle(); return; }
      held += realDt; caster.copy(feet0);
      while (step < SAID.length && held >= SAID[step]) { say('word', { n: step }); step++; hud?.words(WORDS, step, ['', '', 'name']); }
      if (held >= COMMIT) commit();
    },
    cancel() { if (phase === 'ritual') fizzle(); },
    attach() {},
    sunder(sheet, kind, amount) { return sunder(sheet, kind, amount); },
    /** One cut of the Cleave's barrage, from a to b as the eye sees it: her dancers are cut by it wherever it crosses them. Says how many. */
    cut(eye, a, b) {
      if (!dom.live) return 0;
      const va = a.clone().sub(eye), vb = b.clone().sub(eye), n = V().crossVectors(va, vb); if (n.lengthSq() < 1e-8) return 0; n.normalize();
      const e1 = va.clone().normalize(), e2 = V().crossVectors(n, e1).normalize(), la = va.length(), lb = vb.length();
      return popSheet({ eye: eye.clone(), n, e1, e2, theta: Math.atan2(vb.dot(e2), vb.dot(e1)), reach: Math.max(la, lb) + 1, near: Math.min(la, lb) - 1.8 }, 0.1);
    },
    gash(a, b, deep) { gash(a, b, deep); },
    slashed() { return false; },
    shrine(C, R) { shrineAt = C; shrineR = R; shrineFor = 0.15; },
    /** What a spell of theirs does to her. Among her dancers, what is not done where she is, is done to the dancer that is there. */
    harm(kind, amount, at = null, dir = null, push = 0, lift = 0) {
      if (hidden()) { if (!at || Math.hypot(at.x - me.pos.x, at.z - me.pos.z) > 2.3) { if (at && amount > 0) popNear(at, 2.4); return; } }
      takes({ kind, amount, at, dir, push, lift });
    },
    /** Where she can be struck. Among her dancers: one of the others, for whatever finds its own way. */
    marks() {
      if (!me.alive || !body) return [];
      if (hidden()) { const d = D[dom.decoy] ?? D[0]; return [V(d.at.x, d.at.y + 0.95, d.at.z), V(d.at.x, d.at.y + 1.3, d.at.z), V(d.at.x, d.at.y + 1.65, d.at.z)]; }
      return gone > 0.5 ? [] : [body.at('Hips', V()), body.at('Chest', V()), body.at('Head', V())];
    },
    /** (for trying it: what she does next) */
    force(kind, o = {}) { if (phase !== 'fight') return; if (kind === 'veil') begin('masquerade', { stage: 'veil', ...o }); else if (kind === 'second') { life = LIFE * 0.5; takes({ kind: 'slash', amount: 1 }); } else if (kind === 'masquerade') { dom.seen = phase2 ? 2 : 1; begin('masquerade', { stage: 'call', ...o }); } else if (kind === 'seen') dom.seen = 2; else if (kind === 'found') { if (hidden()) unmask(); } else { const { next, ...rest } = o; if (next) { comboQ.length = 0; comboQ.push(...next); } begin(kind, { stage: 'start', ...rest }); } },
    set still(v) { still = Boolean(v); },
    /** (for trying it: straight to the fight, there) */
    skip(at, faceTo) { if (!body) return; spawn.copy(at); caster.copy(faceTo); manifest(); phase = 'fight'; pass.t = pass.long = 9; me.alive = true; entities.add(me); hud?.show(true); hud?.life(1); },
    clear() {
      // (COURT: cut off in her words, her coming or her fight (a reset), her sound let go as when her words are let go: it
      // ends her room and gives the day's air back at once and plays nothing (sound.js `domeCue`); after her own end, nothing)
      if (phase === 'ritual' || phase === 'summon' || phase === 'fight') say('fizzle');
      courtS = null; courtCut = null;
      me.alive = false; entities.remove(me);
      exitP.on = false; exitP.win = false; dom.leave = null; if (body) body.wink = 0;
      phase = 'idle'; t = 0; act = null; lockK = false; filmOn = false; maskWant = 0; maskM.visible = false; view.loose = false; viewWant = 0; viewT = 0; fovShown = 0; view.k = 0; cineFov = 0; endFor = 0; gone = goneWant = 0; white = 0; dark = darkWant = 0; open = false; bladeK = bladeWant = 0; blade.visible = false;
      queue.length = 0; me.solid = true; held3.left = 0;
      marksClear(); needles.clear(); crescentsClear(); streamsClear(); homersClear(); gashes.clear(); clawRake = null; for (const m of wings) m.visible = false; dropHeld(); carry.k = 0; carry.hold = 0; carry.untilLand = 0; carry.kind = null; carry.land = null; carry.eased = false; carry.jolt = 0; carry.handOn = false; flight.on = false; flight.h = flight.hWant = 0; flight.wing = 0; flight.ramp = flight.aim = flight.dive = flight.raise = 0; flight.pose = null; airOutK = airN = airTook = airH = 0; airLet('R'); airLet('L'); whirlsClear(); departH = 0; leanOn = false; domEnd(); dom.seen = 0; partner.want = 0; partner.fade = 0; ball.partnerM.visible = false;
      if (body) { body.root.visible = false; body.own.uGone.value = 0; body.own.uFuse.value = 0; body.own.uWink.value.y = 1; body.ghostsClear(); }
      phase2 = false; lifeMax = LIFE; foe = you; foeFor = 9; struckBy = null; if (you.most !== 100) you.most = 100;
      hud?.two(false); hud?.name(HP_NAME); hud?.show(false); hud?.quiet(); hud?.end(false); hud?.fed(false);
      for (const k in cine) delete cine[k];
      authoredEnd(auth); endedAt = -9; furl.n = furl.c = furl.L = furl.R = furl.v = 0; cvK = 0; cvAt = null; cvSeed = CV_SEED; cvNext = cvDraw('');
      // (nothing of the fight before handed to the next: her last pose, a string's lean, her body's heading)
      passT = 9; passLong = 0; pass.t = pass.long = 9; lookK = 0; lookKind = ''; yawHold = 0; snapD = 9;
      // (D: nor how long what she did had held still)
      heldK = 0;
      api.goTo = null;
      cool = 0.6;
    },
    get gashes() { return gashes; },
    update(dt, realDt) { clock.value += dt; clockT += dt; held3.left = Math.max(0, held3.left - realDt); frame(dt, realDt); },
  };
  function frame(dt, realDt) {
    levelFrame(realDt ?? dt);
    worldClearFrame(realDt ?? dt);
    cool = Math.max(0, cool - realDt);
    carry.hold = Math.max(0, carry.hold - realDt); if (carry.hold > 0) carry.on = true;
    // (thrown down from her hands: still laid as she threw them till they are on the ground, or a moment has gone)
    if (carry.untilLand > 0) { carry.untilLand = Math.max(0, carry.untilLand - realDt); if (foe === you && !you.held && !theirWalker.grounded && carry.untilLand > 0) carry.on = true; else carry.untilLand = 0; }
    carry.k = clamp(carry.k + (carry.on ? realDt * 9 : -realDt * 3), 0, 1); carry.on = false;
    if (!carry.eased || carry.k <= 0.002) carry.shown.copy(carry.want); else if (realDt > 0) carry.shown.slerp(carry.want, 1 - Math.exp(-realDt * carry.rate));
    carry.lean.identity().slerp(carry.eased ? carry.shown : carry.want, ease(carry.k));
    carry.jolt = Math.max(0, carry.jolt - realDt * 6); carry.handOn = false; carry.dip = 0; carry.rate = LAY_RATE; if (carry.k <= 0.002) { carry.kind = null; carry.land = null; carry.eased = false; }
    shake = Math.max(0, shake - realDt * 2.2); white = Math.max(0, white - realDt * 2.5); hitK = Math.max(0, hitK - dt * 5); guard = Math.max(0, guard - dt);
    dark += (darkWant - dark) * Math.min(1, realDt * (darkWant > dark ? 1.6 : 2.4));
    viewT = clamp(viewT + (viewWant > viewT ? realDt / 0.8 : -realDt / 0.95), 0, 1); view.k = viewT * viewT * (3 - 2 * viewT);
    fovShown += (cineFov - fovShown) * Math.min(1, realDt * 5);
    queueFrame(dt); marksFrame(dt); needles.frame(dt); crescentsFrame(dt); domFrame(dt, realDt ?? dt); partnerFrame(dt); homersFrame(dt); whirlsFrame(dt); gashes.frame(dt);
    if (!body) return;
    body.own.uHit.value = hitK;
    if (phase === 'ritual') { viewWant = 0; return; }
    if (phase === 'summon') { summonFrame(dt); return; }
    if (phase === 'fall') { fallFrame(dt); return; }
    if (phase === 'depart') { departFrame(dt); return; }
    if (phase !== 'fight') return;
    t += dt;
    hud?.life(clamp(life / lifeMax, 0, 1));
    if (you.felled) { depart(); return; }
    chooseFoe(dt);
    shrineFrame(dt);
    for (const k in coolOf) coolOf[k] -= dt;
    emberWant = phase2 ? 0.45 : 0.1; open = false;
    if (filmOn || wideOn) { lockK = false; viewWant = 0; cineFov = 0; view.loose = false; filmOn = false; wideOn = false; }
    stance(dt);
    const T = tPos(), d = flatTo(foe);
    // (for the tools only, never set in play: `lab.carmilla.goTo = [x, z, speed]` has her come on to that place and stand
    // there as she would come on to them, choosing nothing: her going, setting off and stopping, looked at alone)
    const goTo = api.goTo;
    if (!act && goTo) { const G = goV.set(goTo[0], me.pos.y, goTo[1]), dg = Math.hypot(G.x - me.pos.x, G.z - me.pos.z); if (dg > 0.4) yaw += wrap(Math.atan2(G.x - me.pos.x, G.z - me.pos.z) - yaw) * Math.min(1, dt * 7); comeOn(G, dg, goTo[2] ?? WALK, 0.25, dt); }
    // (held still for a tool: she turns to them and begins nothing, but the rest of a string she was handed)
    else if (!act && still && !comboQ.length) yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 6);
    else if (!act) {
      idleFor -= dt;
      // (between one thing and the next: she turns to them, and comes on, quickly, as she is first and as the Court)
      yaw += wrap(Math.atan2(T.x - me.pos.x, T.z - me.pos.z) - yaw) * Math.min(1, dt * 7);
      // (aloft she keeps her distance from them, and goes slowly round them)
      if (flight.on) { const want = d < 10 ? -1 : d > 16 ? 1 : 0; fwdOf(yaw, fwd); leftOf(yaw, side); vel.x += (fwd.x * want * 4.5 + side.x * 1.7 * Math.sin(t * 0.4) - vel.x) * Math.min(1, dt * 2); vel.z += (fwd.z * want * 4.5 + side.z * 1.7 * Math.sin(t * 0.4) - vel.z) * Math.min(1, dt * 2); }
      else comeOn(T, d, phase2 ? GLIDE : WALK, 3.2, dt);
      if (idleFor <= 0 && (grounded || flight.on)) { idleFor = 0.1 + 0.12 * Math.random(); choose(); }
    }
    // (CARRY: her claws stopped by a blow: her speed is what the blow gave her and the old way's, not the step-in's)
    if (carryOn && !(act && act.kind === 'claws')) { const f = Math.exp(-dt * 9); vel.x -= carriedV.x * f; vel.z -= carriedV.z * f; carryOn = false; }
    if (act) actFrame(dt);
    passFrame(dt);
    // (SEEN.passages: laid over the tell after its fade; ended where it stands into a blow, a thing with another, the air)
    if (authoredOn(auth)) { if ((act && (striking(act) || PAIRED.has(act.kind) || act.kind !== auth.into && act.authored !== true)) || flight.on || !grounded) authoredEnd(auth); else sunk += authoredFrame(auth, W, dt); }
    copyPose(lastW, W);
    flight.h += (flight.hWant - flight.h) * Math.min(1, dt * (flight.hWant > flight.h ? 2.4 : 3)); if (!flight.on && flight.h < 0.08) flight.h = 0;
    if (act?.kind !== 'court' && darkWant > 0) darkWant = 0;
    physics(dt);
    feetFrame(dt);
    dress(dt);
  }
  return api;
}
