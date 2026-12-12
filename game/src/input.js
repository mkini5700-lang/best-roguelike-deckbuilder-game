// Keyboard controls for Inkbound Atlas: number keys play hand cards,
// E ends the turn, D opens the deck, M mutes, Esc closes or deselects.
// Mouse clicks are wired by render.js through the actions object.

/** Attach keyboard handling. `actions` is the same object render.js uses. */
export function attachKeyboard(actions) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === 'm' || key === 'M') {
      actions.handle('toggle-mute');
      return;
    }
    if (key === 'Escape') {
      actions.handle('escape');
      return;
    }
    if (key === 'e' || key === 'E' || key === 'Enter') {
      actions.handle('end-turn');
      return;
    }
    if (key === 'd' || key === 'D') {
      actions.handle('show-deck');
      return;
    }
    const digit = Number.parseInt(key, 10);
    if (digit >= 1 && digit <= 9) {
      actions.handle('play-card', null, digit - 1);
    }
  });
}
