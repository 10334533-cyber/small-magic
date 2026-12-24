import { LIFE } from './duo.js';
import { FRIEND_COLOURS } from './colours.js';

// Reuse the wizard already made for the other player. The loaded wizard
// factory clones a fresh skeleton, paint, mixer and staff for each extra
// seat without loading another GLB or duplicating its skin texture.
export function createFriendModels({ wizards, model, me, vale }) {
  const slots = new Map();
  if (model) model.body.visible = false;

  function local(i) {
    me?.wear?.(FRIEND_COLOURS[i]);
  }

  function get(i) {
    if (!slots.has(i)) {
      const wizard = !slots.size && model ? model : wizards?.make();
      if (!wizard) throw new Error('Unable to load a friend’s wizard.');
      wizard.body.visible = false;
      wizard.wear?.(FRIEND_COLOURS[i]);
      // Vale reserves actor zero for this screen's own boots and wake.
      slots.set(i, { id: slots.size + 1, model: wizard, get hp() { return wizard.is.dead ? 0 : LIFE; } });
    }
    return slots.get(i).model;
  }

  function show(i, walker, joined) {
    const actor = slots.get(i);
    if (!actor) return;
    const index = vale.players.indexOf(actor);
    if (joined) {
      actor.w = walker;
      actor.p = walker.feet;
      if (index === -1) vale.players.push(actor);
    } else {
      actor.model.body.visible = false;
      if (index !== -1) vale.players.splice(index, 1);
    }
  }

  function dispose() {
    // Never dispose the template geometry, atlas or skin shared by all rigs.
    for (const [i, actor] of slots) {
      show(i, actor.w, false);
      const wizard = actor.model;
      wizard.body.removeFromParent();
      wizard.mixer.stopAllAction();
      const owned = new Set();
      wizard.figure.traverse(part => {
        if (part.isSkinnedMesh) owned.add(part.skeleton);
        if (part.material?.own?.tFigure) owned.add(part.material);
      });
      for (const item of owned) item.dispose();
    }
    slots.clear();
  }

  return { local, get, show, dispose };
}
