// The browser owns fullscreen and can revoke the screen lock at any time.
// A denied request (including a restrictive embedding page) must be harmless.
export function createMobileSession() {
  const root = document.documentElement;
  const query = new URLSearchParams(location.search);
  let entered = false, playing = false, pending = false, lock = null;

  // Keep this synchronous with the tap on the title. Never take fullscreen
  // back from someone who left it with a system gesture or the back button.
  function enter(event) {
    if (entered || !event.isTrusted || event.pointerType !== 'touch' || !playing) return;
    entered = true;
    if (query.has('mobtest') || query.get('fullscreen') === '0' ||
        !document.fullscreenEnabled || !root.requestFullscreen || document.fullscreenElement ||
        navigator.standalone || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches) return;
    root.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
  }

  async function acquire() {
    if (!navigator.wakeLock || pending || lock || document.hidden) return;
    pending = true;
    try {
      const ticket = await navigator.wakeLock.request('screen');
      // Pause, switch tabs or go back while the system is deciding.
      if (!playing || document.hidden) {
        ticket.release().catch(() => {});
        return;
      }
      if (ticket.released) return;
      lock = ticket;
      ticket.addEventListener('release', () => {
        if (lock === ticket) lock = null;
      }, { once: true });
    } catch { /* Power saving or permissions policy. Retry only on a new play session. */ }
    finally { pending = false; }
  }

  function setPlaying(active) {
    if (active === playing) return;
    playing = active;
    if (playing) acquire();
    else if (lock) {
      const ticket = lock;
      lock = null;
      ticket.release().catch(() => {});
    }
  }
  // The game handles pausing and calls setPlaying again on explicit resume.
  document.addEventListener('visibilitychange', () => { if (document.hidden) setPlaying(false); });
  window.addEventListener('pagehide', () => setPlaying(false));

  // Guard the entire game document, including loading, transitions and HUD
  // text. Leave editing, link copying and one-finger menu scrolling available.
  function guard(e) {
    if (!root.classList.contains('touch-mode') || !e.cancelable) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], a[href], p.link')) return;
    e.preventDefault();
  }
  for (const type of ['selectstart', 'dragstart', 'contextmenu', 'gesturestart', 'gesturechange']) {
    document.addEventListener(type, guard, { capture: true, passive: false });
  }
  return { enter, setPlaying };
}
