// The screenshot scenes behind ?shot=combat|map|reward|victory. Each one plays
// the real rules forward from a fresh run — no mocked state, no fake frames —
// so the screenshot is what a real game looks like, and the same seed always
// gives the same frame.

import { availableNodes } from './map.js';
import { autoplayCombat, autoplayRun, chooseNode, createRun, endTurn, playCard } from './world.js';
import { cardDef } from './cards.js';

/** Start a fresh run and open its first combat node. */
function openFirstCombat(seed) {
  const run = createRun(seed);
  run.screen = 'map';
  const options = availableNodes(run.map, run.currentNode);
  chooseNode(run, options[0]);
  return run;
}

/** The combat cover: play two attacks, let the enemy answer, start turn two. */
function stageCombat(seed) {
  const run = openFirstCombat(seed);
  if (run.screen !== 'combat') return run;
  const combat = run.combat;
  let played = 0;
  // Play up to two attack cards at the first living enemy, then end the turn.
  for (let i = 0; i < combat.hand.length && played < 2; i += 1) {
    const card = combat.hand[i];
    const def = cardDef(card);
    if (def.type !== 'attack' || def.target !== 'enemy') continue;
    const living = combat.enemies.findIndex((e) => !e.dead);
    if (living < 0) break;
    const result = playCard(run, i, living);
    if (result.ok) {
      played += 1;
      i -= 1; // the hand shrank; re-check this index
    }
  }
  if (run.screen === 'combat' && !combat.over) endTurn(run);
  return run;
}

/** The reward scene: win the first combat and show the card reward. */
function stageReward(seed) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const run = openFirstCombat(seed + attempt);
    if (run.screen !== 'combat') continue;
    if (autoplayCombat(run) === 'won' && run.screen === 'reward') return run;
  }
  return openFirstCombat(seed);
}

/** The victory scene: play whole runs until one wins, and show its ending. */
function stageVictory(seed) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const run = createRun(seed + attempt);
    const outcome = autoplayRun(run);
    if (outcome.outcome === 'won') return run;
  }
  // Fallback: a fresh run on the map (never a fake victory screen).
  const run = createRun(seed);
  run.screen = 'map';
  return run;
}

/** Build the run for a named shot. Returns the run to render. */
export function stageShot(name, seed) {
  if (name === 'combat') return stageCombat(seed);
  if (name === 'map') {
    const run = createRun(seed);
    run.screen = 'map';
    return run;
  }
  if (name === 'reward') return stageReward(seed);
  if (name === 'victory') return stageVictory(seed);
  return createRun(seed);
}
