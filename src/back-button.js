// A page's way back to the title, to click, at its top left (Esc does the same): for the pages that draw themselves
// (the boss fights, your profile), which have no list of lines with a Back at its foot.
export const BACK_BUTTON = '<button type="button" class="back-btn" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M14.5 5 7.5 12l7 7"/></svg><span>Back</span></button>';

export const BACK_CSS = `
  #lobby .back-btn { all: unset; position: absolute; z-index: 3; top: 3.6vh; left: 4vh; display: flex; align-items: center; gap: 1vh; padding: 1vh 2.2vh 1vh 1.4vh; border-radius: 99px; cursor: pointer; font-size: 1.9vh; letter-spacing: .3em; text-transform: uppercase; color: #f1d9a4; opacity: .72; text-shadow: 0 .2vh 1vh rgba(8,4,14,.9); transition: opacity .2s, background .2s, box-shadow .2s; }
  #lobby .back-btn::before { content: none; }
  #lobby .back-btn svg { width: 2.4vh; height: 2.4vh; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round; }
  #lobby .back-btn:hover, #lobby .back-btn:focus-visible { opacity: 1; background: rgba(10,7,22,.5); box-shadow: inset 0 0 0 .14vh rgba(241,217,164,.5); }`;
