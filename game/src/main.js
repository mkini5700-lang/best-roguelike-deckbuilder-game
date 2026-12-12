// Boot and the action wiring for Inkbound Atlas: what every click and key
// does, the floater cleanup, and the debug handle the play-tests use.
import { createRun, chooseNode, playCard, endTurn, takeRewardCard, takeRelic, restHeal, restUpgrade, removeDeckCard, shopBuyCard, shopBuyRelic, shopRemoveCard, leaveShop, chooseEvent, leaveEvent, endRun, autoplayRun, startCombat } from './world.js';
import { render } from './render.js';
import { attachKeyboard } from './input.js';
import { playSound, toggleMute } from './audio.js';
import { stageShot } from './shots.js';
import { cardDef } from './cards.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 1000000000);
const shot = params.get('shot');

let run;
if (shot) {
  run = stageShot(shot, seed);
} else {
  run = createRun(seed);
}

function saveBestRun() {
  try {
    const result = run.result;
    if (!result) return;
    const prev = JSON.parse(window.localStorage.getItem('inkbound-best') ?? 'null');
    const score = (result.won ? 1000 : 0) + run.floor * 10 + run.stats.combatsWon;
    const prevScore = prev ? (prev.won ? 1000 : 0) + prev.floor * 10 + prev.combatsWon : -1;
    if (score > prevScore) {
      window.localStorage.setItem('inkbound-best', JSON.stringify({
        floor: run.floor, won: result.won, seconds: result.stats.seconds, combatsWon: run.stats.combatsWon,
      }));
    }
  } catch {
    // Storage may be unavailable; the game plays on regardless.
  }
}

function bestRun() {
  try {
    return JSON.parse(window.localStorage.getItem('inkbound-best') ?? 'null');
  } catch {
    return null;
  }
}

/** Refresh the screen and, on a finished run, remember the best one. */
function refresh() {
  if (run.result) saveBestRun();
  render(run, actions);
}

const actions = {
  bestRun,
  /** Every button in the game funnels through here. */
  handle(action, el, arg) {
    const combat = run.combat;
    switch (action) {
      case 'start-run': {
        run = createRun(Math.floor(Math.random() * 1000000000));
        run.screen = 'map';
        playSound('click');
        break;
      }
      case 'choose-node': {
        const id = el.dataset.node;
        const all = [...run.map.rows.flat(), run.map.boss];
        const node = all.find((n) => n.id === id);
        if (node) chooseNode(run, node);
        playSound('click');
        break;
      }
      case 'play-card': {
        const index = el ? Number(el.dataset.index) : arg;
        if (!combat || combat.over) break;
        const card = combat.hand[index];
        if (!card) break;
        const def = cardDef(card);
        if (combat.selected === index) {
          combat.selected = null;
        } else if (def.target === 'enemy') {
          combat.selected = index;
          playSound('click');
        } else {
          const result = playCard(run, index, null);
          if (result.ok) playSound(result.won ? 'victory' : 'card');
          if (result.ended) playSound('defeat');
        }
        break;
      }
      case 'target-enemy': {
        const index = Number(el.dataset.index);
        if (!combat || combat.over || combat.selected === null) break;
        const enemy = combat.enemies[index];
        if (!enemy || enemy.dead) break;
        const result = playCard(run, combat.selected, index);
        if (result.ok) playSound(result.won ? 'victory' : 'hit');
        if (result.ended) playSound('defeat');
        break;
      }
      case 'end-turn': {
        if (run.screen !== 'combat' || !combat || combat.over) break;
        const result = endTurn(run);
        if (result.ok) playSound('click');
        if (result.ended) playSound('defeat');
        break;
      }
      case 'show-deck': run.overlay = 'deck'; break;
      case 'show-draw': if (combat) run.overlay = 'draw'; break;
      case 'show-discard': if (combat) run.overlay = 'discard'; break;
      case 'show-exhaust': if (combat) run.overlay = 'exhaust'; break;
      case 'close-overlay': run.overlay = null; break;
      case 'escape': {
        if (run.overlay) run.overlay = null;
        else if (combat) combat.selected = null;
        break;
      }
      case 'reward-card': {
        const cardId = run.reward.cards[Number(el.dataset.index)];
        takeRewardCard(run, cardId);
        playSound('coin');
        break;
      }
      case 'skip-reward': takeRewardCard(run, null); break;
      case 'take-relic': takeRelic(run, run.relicChoice ? run.relicChoice[0] : null); playSound('coin'); break;
      case 'skip-relic': takeRelic(run, null); break;
      case 'rest-heal': restHeal(run); playSound('heal'); break;
      case 'rest-upgrade': run.overlay = 'upgrade'; break;
      case 'leave-rest': run.screen = 'map'; break;
      case 'overlay-remove': {
        const index = Number(el.dataset.index);
        if (run.overlayContext === 'shop') shopRemoveCard(run, index);
        else removeDeckCard(run, index);
        run.overlayContext = null;
        break;
      }
      case 'overlay-upgrade': {
        restUpgrade(run, Number(el.dataset.index));
        playSound('power');
        break;
      }
      case 'shop-buy-card': shopBuyCard(run, Number(el.dataset.index)); playSound('coin'); break;
      case 'shop-buy-relic': shopBuyRelic(run); playSound('coin'); break;
      case 'shop-remove': run.overlay = 'remove'; run.overlayContext = 'shop'; break;
      case 'leave-shop': leaveShop(run); break;
      case 'event-choice': chooseEvent(run, Number(el.dataset.index)); playSound('click'); break;
      case 'leave-event': leaveEvent(run); break;
      case 'toggle-mute': toggleMute(); break;
      default: break;
    }
    refresh();
  },
};

attachKeyboard(actions);
refresh();

// Floating damage numbers fade out; prune them so they do not linger.
window.setInterval(() => {
  const combat = run.combat;
  if (!combat || combat.floaters.length === 0) return;
  const now = Date.now();
  const before = combat.floaters.length;
  combat.floaters = combat.floaters.filter((f) => now - f.born < 1500);
  if (combat.floaters.length !== before) render(run, actions);
}, 400);

// Debug handle for the play-tests: the live run, the actions, and a
// whole-run autoplay that returns its outcome.
window.__ink = {
  get run() { return run; },
  actions,
  autoplay(seedValue) {
    const fresh = createRun(seedValue);
    return autoplayRun(fresh);
  },
};

if (shot) window.__shotReady = true;
