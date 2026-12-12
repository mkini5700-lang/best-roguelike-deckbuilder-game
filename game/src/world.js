// The rules of Inkbound Atlas: the run, the map, the combat engine, rewards,
// the shop, rest sites and events — plus an autopilot that plays the real
// rules forward (used by the staged screenshots and the balance probe).
import { CONFIG } from './config.js';
import { CARDS, RARITY_WEIGHTS, cardDef, cardPrice, rewardPool } from './cards.js';
import { ENEMIES, encounterFor, intentLabel, rollIntent, spawnEnemy } from './enemies.js';
import { availableNodes, buildFloorMap, isAvailable } from './map.js';
import { RELICS, relicPool } from './relics.js';
import { createRng } from './random.js';

/** A fresh run: Wren, her starter deck, and the first floor's map. */
export function createRun(seed) {
  const rng = createRng(seed);
  const run = {
    seed,
    rng,
    screen: 'title',
    overlay: null,
    floor: 1,
    map: buildFloorMap(rng, 1),
    currentNode: null,
    player: {
      name: 'Wren, the Ink Cartographer',
      hp: CONFIG.player.maxHp,
      maxHp: CONFIG.player.maxHp,
      block: 0,
      strength: 0, weak: 0, vulnerable: 0, frail: 0, poison: 0, thorns: 0,
      gold: CONFIG.player.startGold,
      energy: 0,
      deck: CONFIG.player.startDeck.map((id) => ({ id, upgraded: false })),
      relics: [],
      powers: [],
    },
    combat: null,
    reward: null,
    shop: null,
    event: null,
    relicChoice: null,
    stats: {
      combatsWon: 0, elitesWon: 0, goldEarned: 0, cardsPlayed: 0,
      damageDealt: 0, turnsPlayed: 0, floorsCleared: 0, startedAt: Date.now(),
    },
    log: [],
    result: null,
  };
  return run;
}

/** Append a line to the combat log (the UI shows the last few). */
export function log(run, text) {
  run.log.push(text);
  if (run.log.length > 6) run.log.shift();
}

/** Does the player own this relic? */
export function hasRelic(run, id) {
  return run.player.relics.includes(id);
}

/** Does the player have this power active in the current combat? */
function hasPower(run, id) {
  return run.player.powers.includes(id);
}

// ---- damage and block -------------------------------------------------------

/** Raw attack damage before block: strength, Weak, Vulnerable, powers, relics. */
export function attackDamage(run, attacker, base, isPlayer, firstAttackThisTurn) {
  let amount = base + (attacker.strength ?? 0);
  if (isPlayer) {
    if (hasPower(run, 'sharp-quill')) amount += 3;
    if (firstAttackThisTurn && hasRelic(run, 'lucky-quill')) amount += 3;
  }
  if (attacker.weak > 0) amount = Math.floor(amount * CONFIG.combat.weakFactor);
  return Math.max(0, amount);
}

/** Deal damage to a fighter, block absorbing first; returns HP damage dealt. */
export function dealDamage(run, target, amount, source) {
  let remaining = amount;
  if (target.block > 0) {
    const absorbed = Math.min(target.block, remaining);
    target.block -= absorbed;
    remaining -= absorbed;
  }
  if (remaining > 0) target.hp = Math.max(0, target.hp - remaining);
  if (source === 'player') run.stats.damageDealt += remaining;
  return remaining;
}

/** Apply a status to a fighter (stacks, except Thorns which also stacks). */
function applyStatus(target, status, amount) {
  if (amount <= 0) return;
  target[status] = (target[status] ?? 0) + amount;
}

/** Block gained, reduced by Frail. */
function gainBlock(target, amount) {
  let gained = amount;
  if (target.frail > 0) gained = Math.floor(gained * CONFIG.combat.frailFactor);
  target.block += gained;
  return gained;
}

// ---- combat ----------------------------------------------------------------

/** Open a combat against the given enemy ids. */
export function startCombat(run, enemyIds, kind) {
  const rng = run.rng;
  const enemies = enemyIds.map((id) => spawnEnemy(rng, id, run.floor));
  const drawPile = rng.shuffle(run.player.deck.map((c) => ({ ...c })));
  run.combat = {
    kind,
    enemies,
    drawPile,
    discardPile: [],
    exhaustPile: [],
    hand: [],
    energy: 0,
    turn: 0,
    selected: null,
    firstAttackThisTurn: true,
    floaters: [],
    over: false,
    won: false,
    floaterSeq: 0,
  };
  run.player.block = 0;
  run.player.powers = [];
  run.player.strength = 0;
  run.player.weak = 0;
  run.player.vulnerable = 0;
  run.player.frail = 0;
  run.player.poison = 0;
  run.player.thorns = 0;
  // Relic hooks at the start of combat.
  if (hasRelic(run, 'brass-compass')) gainBlock(run.player, 3);
  if (hasRelic(run, 'whetstone')) run.player.strength += 1;
  for (const enemy of enemies) rollIntent(rng, enemy);
  run.screen = 'combat';
  startTurn(run);
  log(run, `Combat begins — ${enemies.map((e) => e.name).join(', ')}`);
  return run.combat;
}

/** Draw `n` cards, reshuffling the discard pile when the draw pile runs out. */
export function drawCards(run, n) {
  const combat = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (combat.drawPile.length === 0) {
      if (combat.discardPile.length === 0) return;
      combat.drawPile = run.rng.shuffle(combat.discardPile);
      combat.discardPile = [];
      log(run, 'The discard pile is shuffled back into the deck.');
    }
    combat.hand.push(combat.drawPile.pop());
  }
}

/** Begin the player's turn: energy, powers, draw, poison tick. */
export function startTurn(run) {
  const combat = run.combat;
  combat.turn += 1;
  combat.firstAttackThisTurn = true;
  run.player.block = 0;
  combat.energy = CONFIG.player.energyPerTurn + (hasPower(run, 'inkwell') ? 1 : 0);
  if (hasPower(run, 'thick-paper')) gainBlock(run.player, 4);
  if (hasRelic(run, 'pocket-atlas')) gainBlock(run.player, 1);
  let draw = CONFIG.player.cardsPerTurn + (hasPower(run, 'second-draft') ? 1 : 0);
  if (combat.turn === 1 && hasRelic(run, 'inkstone')) draw += 2;
  if (run.player.poison > 0) {
    const tick = run.player.poison;
    run.player.hp = Math.max(0, run.player.hp - tick);
    run.player.poison = Math.max(0, run.player.poison - CONFIG.combat.poisonTick);
    addFloater(run, 'player', `-${tick} poison`, 'poison');
    if (run.player.hp <= 0) return endRun(run, false, 'The poison ink finished the story.');
  }
  drawCards(run, draw);
  run.stats.turnsPlayed += 1;
}

/** Add a floating damage/status number for the renderer. */
export function addFloater(run, target, text, kind) {
  const combat = run.combat;
  if (!combat) return;
  combat.floaters.push({ id: combat.floaterSeq += 1, target, text, kind, born: Date.now() });
  if (combat.floaters.length > 12) combat.floaters.shift();
}

/** Can this card be played right now? */
export function canPlay(run, card) {
  const combat = run.combat;
  if (!combat || combat.over) return false;
  const def = cardDef(card);
  return combat.energy >= def.cost;
}

/** Play the card at `handIndex`, targeting enemy `targetIndex` when needed. */
export function playCard(run, handIndex, targetIndex) {
  const combat = run.combat;
  if (!combat || combat.over) return { ok: false, reason: 'no combat' };
  const card = combat.hand[handIndex];
  if (!card) return { ok: false, reason: 'no card' };
  const def = cardDef(card);
  if (combat.energy < def.cost) return { ok: false, reason: 'not enough energy' };
  if (def.target === 'enemy' && (targetIndex === null || targetIndex === undefined)) {
    return { ok: false, reason: 'needs a target' };
  }
  const target = def.target === 'enemy' ? combat.enemies[targetIndex] : null;
  if (target && target.dead) return { ok: false, reason: 'target is down' };

  combat.energy -= def.cost;
  combat.hand.splice(handIndex, 1);
  if (def.exhaust) combat.exhaustPile.push(card);
  else combat.discardPile.push(card);
  run.stats.cardsPlayed += 1;

  const firstAttack = combat.firstAttackThisTurn;
  if (def.type === 'attack') combat.firstAttackThisTurn = false;

  // Damage.
  if (def.damage) {
    const hits = def.hits ?? 1;
    const victims = def.target === 'all' ? combat.enemies.filter((e) => !e.dead)
      : def.target === 'enemy' ? [target] : [];
    for (const victim of victims) {
      for (let h = 0; h < hits; h += 1) {
        let amount = attackDamage(run, run.player, def.damage, true, firstAttack);
        if (def.bonusVsVulnerable && victim.vulnerable > 0) amount += def.bonusVsVulnerable;
        if (victim.vulnerable > 0) amount = Math.floor(amount * CONFIG.combat.vulnerableFactor);
        const dealt = dealDamage(run, victim, amount, 'player');
        addFloater(run, victim, `-${dealt}`, 'damage');
        if (victim.thorns > 0 && dealt > 0) {
          // Thorns bite back through block.
          run.player.hp = Math.max(0, run.player.hp - victim.thorns);
          addFloater(run, 'player', `-${victim.thorns} thorns`, 'damage');
        }
        if (victim.hp <= 0) {
          victim.dead = true;
          victim.hp = 0;
          log(run, `${victim.name} is erased from the page.`);
        }
      }
    }
  }
  // Block, draw, energy, statuses, healing.
  if (def.block) {
    const gained = gainBlock(run.player, def.block);
    addFloater(run, 'player', `+${gained} block`, 'block');
  }
  if (def.draw) drawCards(run, def.draw);
  if (def.energy) combat.energy += def.energy;
  if (def.strength) {
    run.player.strength += def.strength;
    addFloater(run, 'player', `+${def.strength} strength`, 'buff');
  }
  if (def.thorns) {
    run.player.thorns += def.thorns;
    addFloater(run, 'player', `+${def.thorns} thorns`, 'buff');
  }
  if (def.hpLoss) {
    run.player.hp = Math.max(0, run.player.hp - def.hpLoss);
    addFloater(run, 'player', `-${def.hpLoss} HP`, 'damage');
  }
  if (def.weak) {
    const victims = def.weakTarget === 'all' ? combat.enemies.filter((e) => !e.dead) : [target];
    for (const v of victims) applyStatus(v, 'weak', def.weak);
  }
  if (def.vulnerable && target) applyStatus(target, 'vulnerable', def.vulnerable);
  if (def.poison && target) applyStatus(target, 'poison', def.poison);
  if (def.discard) {
    for (let i = 0; i < def.discard; i += 1) {
      if (combat.hand.length === 0) break;
      const idx = Math.floor(run.rng.next() * combat.hand.length);
      combat.discardPile.push(combat.hand.splice(idx, 1)[0]);
    }
  }
  if (def.power) {
    run.player.powers.push(def.power);
    log(run, `${def.name} takes hold.`);
  }
  combat.selected = null;

  if (run.player.hp <= 0) return endRun(run, false, 'Wren falls, and the atlas closes.');
  if (combat.enemies.every((e) => e.dead)) return winCombat(run);
  return { ok: true };
}

/** End the player's turn: enemies act, then a new turn begins. */
export function endTurn(run) {
  const combat = run.combat;
  if (!combat || combat.over) return { ok: false };
  combat.discardPile.push(...combat.hand);
  combat.hand = [];
  combat.selected = null;

  // The enemies act, one by one.
  for (const enemy of combat.enemies) {
    if (enemy.dead) continue;
    // Poison ticks before the enemy acts.
    if (enemy.poison > 0) {
      const tick = enemy.poison;
      enemy.hp = Math.max(0, enemy.hp - tick);
      enemy.poison = Math.max(0, enemy.poison - CONFIG.combat.poisonTick);
      addFloater(run, enemy, `-${tick} poison`, 'poison');
      if (enemy.hp <= 0) {
        enemy.dead = true;
        log(run, `${enemy.name} dissolves in its own ink.`);
        continue;
      }
    }
    const intent = enemy.intent;
    if (!intent) continue;
    actEnemy(run, enemy, intent);
    if (run.player.hp <= 0) return endRun(run, false, `${enemy.name} writes the final line.`);
  }
  if (combat.enemies.every((e) => e.dead)) return winCombat(run);

  // Fresh intents for the next turn, then the player draws again.
  for (const enemy of combat.enemies) if (!enemy.dead) rollIntent(run.rng, enemy);
  startTurn(run);
  if (run.result) return { ok: true, ended: true };
  return { ok: true };
}

/** One enemy carries out its intent against the player. */
function actEnemy(run, enemy, intent) {
  const player = run.player;
  const label = ENEMIES[enemy.id].name;
  if (intent.kind === 'block' || intent.kind === 'attack-block') {
    enemy.block += intent.block;
    addFloater(run, enemy, `+${intent.block} block`, 'block');
  }
  if (intent.kind === 'buff') {
    enemy.strength += intent.amount;
    addFloater(run, enemy, `+${intent.amount} strength`, 'buff');
    log(run, `${label} ${intent.text} — strength +${intent.amount}.`);
  }
  if (intent.kind === 'debuff' || intent.kind === 'attack-debuff') {
    applyStatus(player, intent.status, intent.amount);
    if (intent.extraStatus) applyStatus(player, intent.extraStatus, intent.extraAmount);
    log(run, `${label} ${intent.text} — ${intent.status} ${intent.amount}.`);
  }
  if (intent.kind === 'attack' || intent.kind === 'attack-block' || intent.kind === 'attack-debuff') {
    const hits = intent.hits ?? 1;
    for (let h = 0; h < hits; h += 1) {
      let amount = intent.damage + enemy.strength;
      if (enemy.weak > 0) amount = Math.floor(amount * CONFIG.combat.weakFactor);
      if (player.vulnerable > 0) amount = Math.floor(amount * CONFIG.combat.vulnerableFactor);
      const dealt = dealDamage(run, player, Math.max(0, amount), 'enemy');
      addFloater(run, 'player', `-${dealt}`, 'damage');
      if (player.thorns > 0 && dealt > 0) {
        enemy.hp = Math.max(0, enemy.hp - player.thorns);
        addFloater(run, enemy, `-${player.thorns} thorns`, 'damage');
        if (enemy.hp <= 0) {
          enemy.dead = true;
          log(run, `${enemy.name} is cut down by its own attack.`);
        }
      }
    }
    log(run, `${label} ${intent.text} — hits Wren for ${intent.damage}${hits > 1 ? ` ×${hits}` : ''}.`);
  }
  // Statuses wear down at the end of the enemy's turn.
  enemy.weak = Math.max(0, enemy.weak - 1);
  enemy.vulnerable = Math.max(0, enemy.vulnerable - 1);
  player.weak = Math.max(0, player.weak - 1);
  player.vulnerable = Math.max(0, player.vulnerable - 1);
  player.frail = Math.max(0, player.frail - 1);
}

/** Combat won: hand out gold, card choices and maybe a relic. */
function winCombat(run) {
  const combat = run.combat;
  combat.over = true;
  combat.won = true;
  run.stats.combatsWon += 1;
  const isBoss = combat.kind === 'boss';
  const isElite = combat.kind === 'elite';
  if (isElite) run.stats.elitesWon += 1;
  const goldRange = isBoss ? CONFIG.rewards.bossGold : isElite ? CONFIG.rewards.eliteGold : CONFIG.rewards.combatGold;
  const gold = run.rng.int(goldRange[0], goldRange[1]);
  run.player.gold += gold;
  run.stats.goldEarned += gold;
  if (hasRelic(run, 'gilded-bookmark')) {
    run.player.hp = Math.min(run.player.maxHp, run.player.hp + 4);
  }
  // Card reward: three distinct cards, weighted by rarity.
  const pool = rewardPool();
  const choices = [];
  const seen = new Set();
  while (choices.length < CONFIG.rewards.cardChoices && seen.size < pool.length) {
    const pick = weightedCard(run.rng, pool);
    if (seen.has(pick.id)) continue;
    seen.add(pick.id);
    choices.push(pick.id);
  }
  const relic = (isElite || isBoss) ? pickRelic(run) : null;
  run.reward = { gold, cards: choices, relic, kind: combat.kind };
  run.screen = 'reward';
  log(run, `Victory! +${gold} gold.`);
  return { ok: true, won: true };
}

/** Pick a weighted random card id from the pool. */
function weightedCard(rng, pool) {
  const total = pool.reduce((s, c) => s + (RARITY_WEIGHTS[c.rarity] ?? 10), 0);
  let roll = rng.next() * total;
  for (const card of pool) {
    roll -= RARITY_WEIGHTS[card.rarity] ?? 10;
    if (roll <= 0) return card;
  }
  return pool[pool.length - 1];
}

/** Pick a relic the player does not already own. */
function pickRelic(run) {
  const owned = new Set(run.player.relics);
  const available = relicPool().filter((r) => !owned.has(r.id));
  if (available.length === 0) return null;
  return run.rng.pick(available).id;
}

// ---- map, rooms and the run -----------------------------------------------

/** Step onto a map node and open its room. */
export function chooseNode(run, node) {
  if (!isAvailable(run.map, run.currentNode, node)) return { ok: false, reason: 'not reachable' };
  run.currentNode = node;
  node.cleared = true;
  const rng = run.rng;
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    const kind = node.type;
    const ids = encounterFor(rng, run.floor, kind);
    startCombat(run, ids, kind);
    return { ok: true, room: kind };
  }
  if (node.type === 'rest') {
    run.screen = 'rest';
    return { ok: true, room: 'rest' };
  }
  if (node.type === 'shop') {
    openShop(run);
    return { ok: true, room: 'shop' };
  }
  if (node.type === 'treasure') {
    const relic = pickRelic(run);
    run.relicChoice = relic ? [relic] : null;
    run.screen = 'treasure';
    return { ok: true, room: 'treasure' };
  }
  if (node.type === 'event') {
    openEvent(run);
    return { ok: true, room: 'event' };
  }
  return { ok: false, reason: 'unknown room' };
}

/** Take a card reward, then return to the map (or the next floor). */
export function takeRewardCard(run, cardId) {
  if (cardId) run.player.deck.push({ id: cardId, upgraded: false });
  const wasBoss = run.reward && run.reward.kind === 'boss';
  const relic = run.reward ? run.reward.relic : null;
  run.reward = null;
  if (relic) {
    run.relicChoice = [relic];
    run.screen = 'treasure';
    return { ok: true, relic: true };
  }
  return afterRoom(run, wasBoss);
}

/** Take a relic from a treasure or elite reward, then move on. */
export function takeRelic(run, relicId) {
  if (relicId && !run.player.relics.includes(relicId)) run.player.relics.push(relicId);
  run.relicChoice = null;
  const wasBoss = run.currentNode && run.currentNode.type === 'boss';
  return afterRoom(run, wasBoss);
}

/** After a room: boss of floor 1-2 opens the next floor; floor-3 boss wins. */
function afterRoom(run, wasBoss) {
  if (!wasBoss) {
    run.screen = 'map';
    return { ok: true };
  }
  if (run.floor >= CONFIG.run.floors) {
    return endRun(run, true, 'The Atlas Eater is unbound. The book is yours.');
  }
  // Surviving a floor boss is worth a breather: heal a fifth of max HP.
  const heal = Math.round(run.player.maxHp * 0.2);
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + heal);
  run.floor += 1;
  run.stats.floorsCleared += 1;
  run.map = buildFloorMap(run.rng, run.floor);
  run.currentNode = null;
  run.screen = 'map';
  log(run, `Floor ${run.floor} — the atlas turns to a darker chapter.`);
  return { ok: true, floor: run.floor };
}

/** Rest site: heal a third of max HP, or upgrade a card instead. */
export function restHeal(run) {
  const amount = Math.round(run.player.maxHp * CONFIG.run.restHealPercent);
  run.player.hp = Math.min(run.player.maxHp, run.player.hp + amount);
  log(run, `Wren rests. +${amount} HP.`);
  run.screen = 'map';
  return { ok: true, healed: amount };
}

/** Upgrade a deck card at a rest site (consumes the rest). */
export function restUpgrade(run, deckIndex) {
  const card = run.player.deck[deckIndex];
  if (!card || card.upgraded) return { ok: false };
  card.upgraded = true;
  log(run, `${CARDS[card.id].name} is sharpened to ${CARDS[card.id].name}+.`);
  run.screen = 'map';
  return { ok: true };
}

// ---- shop -------------------------------------------------------------------

/** Stock the shop: three cards and one relic, priced by rarity. */
function openShop(run) {
  const rng = run.rng;
  const pool = rewardPool();
  const cards = [];
  const seen = new Set();
  while (cards.length < CONFIG.rewards.shopCards && seen.size < pool.length) {
    const pick = weightedCard(rng, pool);
    if (seen.has(pick.id)) continue;
    seen.add(pick.id);
    cards.push({ id: pick.id, price: cardPrice(pick) });
  }
  const relic = pickRelic(run);
  run.shop = {
    cards,
    relic: relic ? { id: relic, price: RELICS[relic].price } : null,
    removeCost: CONFIG.rewards.cardRemoveCost,
    sold: [],
  };
  run.screen = 'shop';
}

/** Buy a shop card. */
export function shopBuyCard(run, index) {
  const item = run.shop.cards[index];
  if (!item || run.shop.sold.includes(`card${index}`)) return { ok: false };
  if (run.player.gold < item.price) return { ok: false, reason: 'not enough gold' };
  run.player.gold -= item.price;
  run.player.deck.push({ id: item.id, upgraded: false });
  run.shop.sold.push(`card${index}`);
  return { ok: true };
}

/** Buy the shop relic. */
export function shopBuyRelic(run) {
  const item = run.shop.relic;
  if (!item || run.shop.sold.includes('relic')) return { ok: false };
  if (run.player.gold < item.price) return { ok: false, reason: 'not enough gold' };
  run.player.gold -= item.price;
  run.player.relics.push(item.id);
  run.shop.sold.push('relic');
  return { ok: true };
}

/** Pay to remove a card from the deck at the shop. */
export function shopRemoveCard(run, deckIndex) {
  if (run.player.gold < run.shop.removeCost) return { ok: false, reason: 'not enough gold' };
  const card = run.player.deck[deckIndex];
  if (!card) return { ok: false };
  run.player.gold -= run.shop.removeCost;
  run.player.deck.splice(deckIndex, 1);
  return { ok: true, removed: card.id };
}

/** Leave the shop and return to the map. */
export function leaveShop(run) {
  run.shop = null;
  run.screen = 'map';
  return { ok: true };
}

// ---- events -----------------------------------------------------------------

const EVENTS = [
  {
    id: 'ink-spring',
    title: 'Ink Spring',
    text: 'A spring bubbles up between the pages, black as midnight and sweet as rain. Drink, or bottle it for the road?',
    choices: [
      { label: 'Drink deep', detail: 'Heal 12 HP', apply: (run) => { run.player.hp = Math.min(run.player.maxHp, run.player.hp + 12); return 'You drink. The ink tastes of rain and old stories. +12 HP.'; } },
      { label: 'Bottle it', detail: 'Max HP +6', apply: (run) => { run.player.maxHp += 6; run.player.hp = Math.min(run.player.maxHp, run.player.hp + 6); return 'You bottle the spring. Max HP +6.'; } },
    ],
  },
  {
    id: 'lost-bookmark',
    title: 'Lost Bookmark',
    text: 'A brass bookmark lies in the gutter, still warm. Someone lost it in a hurry — and left a purse beside it.',
    choices: [
      { label: 'Take the purse', detail: 'Gain 50 gold', apply: (run) => { run.player.gold += 50; return 'Fifty gold, no owner in sight. The atlas provides.'; } },
      { label: 'Take the bookmark', detail: 'Gain a relic, lose 8 HP', apply: (run) => { const relic = pickRelic(run); run.player.hp = Math.max(1, run.player.hp - 8); if (relic) { run.player.relics.push(relic); return `The bookmark hums as you take it: ${RELICS[relic].name}. It costs you 8 HP.`; } return 'The bookmark crumbles to dust. You lose 8 HP for nothing.'; } },
    ],
  },
  {
    id: 'smudged-page',
    title: 'Smudged Page',
    text: 'A page is smeared beyond reading. The smudge could be scrubbed out — or sold to a collector of accidents.',
    choices: [
      { label: 'Scrub the page', detail: 'Remove a card from your deck', apply: (run) => { run.overlay = 'remove'; return 'Choose a card to scrub from your deck.'; } },
      { label: 'Sell the smudge', detail: 'Gain 25 gold', apply: (run) => { run.player.gold += 25; return 'A collector pays 25 gold for the accident. Artists.'; } },
    ],
  },
];

/** Open a random event. */
function openEvent(run) {
  const event = run.rng.pick(EVENTS);
  run.event = { ...event, result: null };
  run.screen = 'event';
}

/** Choose an event option; returns its result text. */
export function chooseEvent(run, index) {
  const event = run.event;
  if (!event || event.result) return { ok: false };
  const choice = event.choices[index];
  if (!choice) return { ok: false };
  const result = choice.apply(run);
  event.result = result;
  return { ok: true, result };
}

/** Leave an event (or a finished event result) for the map. */
export function leaveEvent(run) {
  run.event = null;
  run.overlay = null;
  run.screen = 'map';
  return { ok: true };
}

/** Remove a card from the deck (event or shop removal flow). */
export function removeDeckCard(run, deckIndex) {
  const card = run.player.deck[deckIndex];
  if (!card) return { ok: false };
  run.player.deck.splice(deckIndex, 1);
  run.overlay = null;
  return { ok: true, removed: card.id };
}

// ---- run end ------------------------------------------------------------------

/** End the run, won or lost, and show the final screen. */
export function endRun(run, won, reason) {
  run.result = { won, reason, at: Date.now(), stats: { ...run.stats, seconds: Math.round((Date.now() - run.stats.startedAt) / 1000) } };
  run.combat = null;
  run.screen = won ? 'victory' : 'defeat';
  return { ok: true, ended: true, won };
}

/** Intent text for the UI (re-exported for render). */
export function intentText(intent) {
  return intentLabel(intent);
}

// ---- autopilot (screenshots, play-tests, balance) ------------------------------

/** Priority of a card in the autopilot's hand: powers and card draw first,
 *  attacks next, block only when an enemy is about to hit, the rest last. */
function autopilotPriority(run, card) {
  const def = cardDef(card);
  const combat = run.combat;
  if (def.type === 'power') return 50;
  if (def.draw || def.energy) return 45;
  if (def.type === 'attack') return 40;
  if (def.block) {
    const threatened = combat.enemies.some((e) => !e.dead && e.intent && e.intent.kind.startsWith('attack'));
    return threatened ? 35 : 5;
  }
  if (def.strength || def.thorns) return 30;
  return 20;
}

/** Play one combat with a simple heuristic until it ends. Returns 'won' | 'lost'. */
export function autoplayCombat(run) {
  const combat = run.combat;
  let guard = 0;
  while (combat && !combat.over && guard < 400) {
    guard += 1;
    // Play the best card in hand, re-evaluating after each play, until nothing
    // playable remains worth playing; then end the turn.
    for (;;) {
      if (combat.over || run.result) break;
      let best = -1;
      let bestScore = -1;
      for (let i = 0; i < combat.hand.length; i += 1) {
        const card = combat.hand[i];
        if (!canPlay(run, card)) continue;
        const score = autopilotPriority(run, card);
        if (score > bestScore) {
          bestScore = score;
          best = i;
        }
      }
      if (best < 0 || bestScore < 10) break;
      const card = combat.hand[best];
      const def = cardDef(card);
      if (def.target === 'enemy') {
        const living = combat.enemies.map((e, idx) => ({ e, idx })).filter((x) => !x.e.dead);
        if (living.length === 0) break;
        living.sort((a, b) => a.e.hp - b.e.hp);
        playCard(run, best, living[0].idx);
      } else {
        playCard(run, best, null);
      }
    }
    if (combat.over) break;
    if (run.result) return 'lost';
    endTurn(run);
  }
  if (run.result) return 'lost';
  return combat.won ? 'won' : 'stuck';
}

/** The autopilot's map choice: rest when hurt, dodge elites when weak. */
function autopilotNode(run, options) {
  const hpRatio = run.player.hp / run.player.maxHp;
  const rest = options.find((n) => n.type === 'rest');
  if (rest && hpRatio < 0.45) return rest;
  const safe = options.filter((n) => n.type !== 'elite' && n.type !== 'boss');
  if (hpRatio < 0.5 && safe.length > 0) return safe[0];
  return options[0];
}

/** The autopilot's card reward: the rarest on offer, as a player would. */
function autopilotRewardCard(run, ids) {
  const rank = { rare: 3, uncommon: 2, common: 1, starter: 0 };
  let best = ids[0];
  for (const id of ids) {
    if ((rank[CARDS[id].rarity] ?? 0) > (rank[CARDS[best].rarity] ?? 0)) best = id;
  }
  return best;
}

/** Play a whole run with the heuristic. Returns { outcome, run }. */
export function autoplayRun(run) {
  let guard = 0;
  while (!run.result && guard < 400) {
    guard += 1;
    if (run.screen === 'title') run.screen = 'map';
    else if (run.screen === 'map') {
      const options = availableNodes(run.map, run.currentNode);
      if (options.length === 0) break;
      chooseNode(run, autopilotNode(run, options));
    } else if (run.screen === 'combat') {
      if (autoplayCombat(run) === 'lost') break;
    } else if (run.screen === 'reward') {
      takeRewardCard(run, autopilotRewardCard(run, run.reward.cards));
      if (run.relicChoice) takeRelic(run, run.relicChoice[0]);
    } else if (run.screen === 'treasure') {
      takeRelic(run, run.relicChoice ? run.relicChoice[0] : null);
    } else if (run.screen === 'rest') {
      restHeal(run);
    } else if (run.screen === 'shop') {
      leaveShop(run);
    } else if (run.screen === 'event') {
      if (!run.event.result) chooseEvent(run, 0);
      else leaveEvent(run);
    } else break;
  }
  return { outcome: run.result ? (run.result.won ? 'won' : 'lost') : 'stuck', run };
}
