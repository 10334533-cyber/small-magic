// A visit starts on Click to begin, not when the loading screen finishes.
// Keep just totals and first actions. Patch's budget spans page navigations,
// and closing a tab can race the host's final flush. Milestones survive that.
import { secs, track } from './events.js';

// Take the first performance sample early enough to include players who
// switch away before half a minute. No repeating per-frame or per-cast sends.
const marks = [10, 30, 120, 300, 600];

// Phone funnel (including direct links and map switches):
// sandbox_loading → game_ready → sandbox_started → sandbox_first_cast.
// launch_seconds uses the navigation clock, including time waiting for input.
// seconds on sandbox_* remains visible play time. Milestone and exit totals
// can already fill Patch's 12 fields. Attribute them to the preceding start
// in the same Patch session and map, stopping at the next load or exit.
export function createSandboxEvents({ map, grade, mobile = false, automaticPerformance = false, friendsRole }) {
  const spells = new Set(), stops = new Set();
  let playing = false, ended = false, elapsed = 0, mark = 0;
  let casts = 0, opens = 0, travels = 0;
  let tier, sampled = 0, frames = 0, slow = 0;
  let controls, reported = false;

  function send(name, props) {
    const detail = name !== 'sandbox_milestone' && name !== 'sandbox_ended';
    track(name, {
      sandbox_map: map, quality_level: grade.name,
      friends_role: detail ? friendsRole : undefined,
      ...(mobile && detail ? { mobile: true, controls, launch_seconds: secs(performance.now() / 1000) } : {}),
      seconds: Math.floor(elapsed / 100) / 10, ...props,
    });
  }

  if (mobile) send('sandbox_loading');

  // Totals cover the whole visit. Frame statistics cover just the current
  // quality since the previous report or last grade change, whichever is later.
  function snapshot() {
    const enough = sampled >= 1000 && tier === grade.name;
    const totals = {
      casts, distinct_spells: spells.size, map_opens: opens, travels, destinations: stops.size,
      fps: enough ? Math.round(10000 * frames / sampled) / 10 : null,
      slow_frame_pct: enough ? Math.round(1000 * slow / frames) / 10 : null,
    };
    frames = sampled = slow = 0;
    return totals;
  }

  return {
    map,
    start(pad, touch = false) {
      if (playing || ended) return;
      playing = true;
      controls = pad ? 'pad' : touch ? 'touch' : 'keys';
      send('sandbox_started', { controls, auto: automaticPerformance || grade.auto });
    },
    // One diagnostic per page. A recoverable error is not proof of a crash.
    // Never forward the error text, URL, stack, or a device identifier.
    failure(where) {
      if (!mobile || reported || ended) return;
      reported = true;
      const reason = ['load', 'gpu', 'quality', 'frame', 'unhandledrejection'].includes(where) ? where : 'error';
      send('sandbox_issue', { reason, playing });
    },
    // Only actual, visible animation frames. The renderer resets its clock
    // after a pause. Use real intervals before spell slowdown and physics caps.
    frame(ms) {
      if (!playing || !Number.isFinite(ms) || ms <= 0) return;
      if (tier !== grade.name) {
        tier = grade.name;
        frames = sampled = slow = 0;
      }
      elapsed += ms;
      sampled += ms;
      frames++;
      if (ms > 33.5) slow++;
      if (mark < marks.length && elapsed >= marks[mark] * 1000) {
        send('sandbox_milestone', { milestone: marks[mark++], auto: automaticPerformance || grade.auto, ...snapshot() });
      }
    },
    cast(spell) {
      if (!playing) return;
      spells.add(spell);
      if (++casts === 1) send('sandbox_first_cast', { spell });
    },
    open(shortcut) {
      if (playing && ++opens === 1) send('sandbox_map_opened', { via: shortcut ? 'shortcut' : 'pause' });
    },
    travel(destination) {
      if (!playing) return;
      stops.add(destination);
      if (++travels === 1) send('sandbox_travel', { destination });
    },
    end(why) {
      if (!playing) return;
      ended = true;
      playing = false;
      const to_map = why === 'switch' ? (map === 'bellwater' ? 'meadow' : 'bellwater') : null;
      send('sandbox_ended', { why, to_map, ...snapshot() });
    },
  };
}
