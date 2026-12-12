// The visible game: every screen of Inkbound Atlas rendered as DOM, with
// cards you can click, enemies that show their intents, and a map of rooms.
// render() rebuilds the screen after every action; main.js calls it.

import { CONFIG } from './config.js';
import { CARDS, cardDef } from './cards.js';
import { intentLabel } from './enemies.js';
import { NODE_TYPES, availableNodes } from './map.js';
import { RELICS } from './relics.js';
import { canPlay } from './world.js';

const TYPE_GLYPH = { attack: '⚔', skill: '✦', power: '✧' };
const STATUS_LABEL = { strength: 'STR', weak: 'WEAK', vulnerable: 'VULN', frail: 'FRAIL', poison: 'POISON', thorns: 'THORNS' };

/** Inline SVG portraits for the enemies — original art, drawn in code. */
export function enemyArt(art, seed) {
  const arts = {
    blot: `<svg viewBox="0 0 100 100"><circle cx="50" cy="55" r="30" fill="#2b2118"/><circle cx="32" cy="38" r="10" fill="#2b2118"/><circle cx="70" cy="34" r="8" fill="#2b2118"/><circle cx="78" cy="62" r="7" fill="#2b2118"/><circle cx="40" cy="50" r="6" fill="#f3e9d2"/><circle cx="60" cy="50" r="6" fill="#f3e9d2"/><circle cx="41" cy="51" r="2.5" fill="#2b2118"/><circle cx="61" cy="51" r="2.5" fill="#2b2118"/><path d="M42 68 Q50 74 58 68" stroke="#f3e9d2" stroke-width="3" fill="none"/></svg>`,
    moth: `<svg viewBox="0 0 100 100"><ellipse cx="28" cy="45" rx="22" ry="26" fill="#8a6d3b" transform="rotate(-25 28 45)"/><ellipse cx="72" cy="45" rx="22" ry="26" fill="#8a6d3b" transform="rotate(25 72 45)"/><ellipse cx="28" cy="45" rx="10" ry="14" fill="#e0a92e" transform="rotate(-25 28 45)"/><ellipse cx="72" cy="45" rx="10" ry="14" fill="#e0a92e" transform="rotate(25 72 45)"/><ellipse cx="50" cy="55" rx="10" ry="22" fill="#4a3a28"/><circle cx="50" cy="32" r="8" fill="#4a3a28"/><circle cx="46" cy="30" r="2" fill="#f3e9d2"/><circle cx="54" cy="30" r="2" fill="#f3e9d2"/></svg>`,
    wisp: `<svg viewBox="0 0 100 100"><path d="M50 12 C68 34 74 48 74 62 A24 24 0 1 1 26 62 C26 48 32 34 50 12Z" fill="#e0a92e"/><path d="M50 34 C60 46 64 54 64 64 A14 14 0 1 1 36 64 C36 54 40 46 50 34Z" fill="#a33327"/><circle cx="44" cy="62" r="3" fill="#2b2118"/><circle cx="56" cy="62" r="3" fill="#2b2118"/></svg>`,
    hound: `<svg viewBox="0 0 100 100"><ellipse cx="50" cy="60" rx="30" ry="24" fill="#3a3a4a"/><path d="M28 44 L22 18 L40 34 Z" fill="#3a3a4a"/><path d="M72 44 L78 18 L60 34 Z" fill="#3a3a4a"/><circle cx="38" cy="52" r="4" fill="#e0a92e"/><circle cx="62" cy="52" r="4" fill="#e0a92e"/><ellipse cx="50" cy="72" rx="10" ry="6" fill="#f3e9d2"/><circle cx="50" cy="66" r="4" fill="#2b2118"/></svg>`,
    knight: `<svg viewBox="0 0 100 100"><path d="M50 12 L74 30 L66 78 L34 78 L26 30 Z" fill="#b8b0a0" stroke="#2b2118" stroke-width="2"/><path d="M50 12 L50 78" stroke="#2b2118" stroke-width="2"/><path d="M26 30 L74 30" stroke="#2b2118" stroke-width="2"/><rect x="42" y="40" width="16" height="5" fill="#2b2118"/><rect x="42" y="52" width="16" height="5" fill="#2b2118"/><path d="M34 78 L66 78 L70 92 L30 92 Z" fill="#8a6d3b"/></svg>`,
    serpent: `<svg viewBox="0 0 100 100"><path d="M20 70 Q35 40 50 58 Q65 76 80 48" stroke="#2e6b62" stroke-width="12" fill="none" stroke-linecap="round"/><path d="M20 70 Q35 40 50 58 Q65 76 80 48" stroke="#7ab8a8" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="80" cy="46" r="10" fill="#2e6b62"/><circle cx="83" cy="43" r="2.5" fill="#f3e9d2"/><path d="M88 52 L94 58 L86 56 Z" fill="#a33327"/></svg>`,
    editor: `<svg viewBox="0 0 100 100"><circle cx="50" cy="38" r="20" fill="#a33327"/><rect x="44" y="8" width="12" height="10" fill="#2b2118"/><circle cx="43" cy="36" r="3" fill="#f3e9d2"/><circle cx="57" cy="36" r="3" fill="#f3e9d2"/><path d="M42 48 Q50 54 58 48" stroke="#f3e9d2" stroke-width="3" fill="none"/><path d="M30 62 L70 62 L66 92 L34 92 Z" fill="#4a4a7a"/><rect x="46" y="62" width="8" height="30" fill="#f3e9d2"/></svg>`,
    eater: `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="34" fill="#2b2118"/><ellipse cx="50" cy="58" rx="22" ry="14" fill="#a33327"/><path d="M32 52 L38 62 L44 52 L50 62 L56 52 L62 62 L68 52" stroke="#f3e9d2" stroke-width="3" fill="none"/><circle cx="38" cy="36" r="4" fill="#e0a92e"/><circle cx="62" cy="36" r="4" fill="#e0a92e"/><path d="M50 18 L56 30 L44 30 Z" fill="#e0a92e"/></svg>`,
  };
  return arts[art] ?? arts.blot;
}

function esc(text) {
  return String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function statusChips(fighter) {
  const chips = [];
  for (const key of ['strength', 'weak', 'vulnerable', 'frail', 'poison', 'thorns']) {
    if (fighter[key] > 0) chips.push(`<span class="chip ${key}">${STATUS_LABEL[key]} ${fighter[key]}</span>`);
  }
  return chips.join('');
}

function hpBar(fighter, label) {
  const pct = Math.max(0, Math.round((fighter.hp / fighter.maxHp) * 100));
  return `<div class="hpbar"><div class="hpfill" style="width:${pct}%"></div><span class="hptext">${label ?? ''} ${fighter.hp}/${fighter.maxHp}</span></div>`;
}

/** One card in the hand, the deck view or a reward row. */
export function renderCard(card, opts = {}) {
  const def = cardDef(card);
  const classes = ['card', def.type, def.rarity];
  if (opts.selected) classes.push('selected');
  if (opts.playable === false) classes.push('unplayable');
  if (card.upgraded) classes.push('upgraded');
  const indexAttr = opts.index !== undefined ? ` data-index="${opts.index}"` : '';
  const clickAttr = opts.onClick ? ` data-action="${opts.onClick}"` : '';
  return `<div class="${classes.join(' ')}"${indexAttr}${clickAttr}>
    <div class="card-cost">${def.cost}</div>
    <div class="card-glyph">${TYPE_GLYPH[def.type]}</div>
    <div class="card-name">${esc(def.name)}</div>
    <div class="card-type">${def.type.toUpperCase()}${card.upgraded ? ' · UPGRADED' : ''}</div>
    <div class="card-text">${esc(def.text)}</div>
    <div class="card-flavor">${esc(def.flavor)}</div>
  </div>`;
}

function renderTopBar(run) {
  const p = run.player;
  const combat = run.combat;
  const deckCount = p.deck.length;
  const drawCount = combat ? combat.drawPile.length : 0;
  const discardCount = combat ? combat.discardPile.length : 0;
  return `<header class="topbar">
    <div class="brand">✒ INKBOUND ATLAS</div>
    <div class="topstats">
      <span class="topstat">❤ ${p.hp}/${p.maxHp}</span>
      <span class="topstat">◆ ${p.gold} gold</span>
      <span class="topstat">Floor ${run.floor}/${CONFIG.run.floors}</span>
      <span class="topstat" data-action="show-deck" title="View deck (D)">▤ Deck ${deckCount}</span>
      ${combat ? `<span class="topstat">Draw ${drawCount} · Discard ${discardCount}</span>` : ''}
    </div>
    <div class="toprelics">${p.relics.map((id) => `<span class="relic" title="${esc(RELICS[id].text)}">${esc(RELICS[id].name)}</span>`).join('') || '<span class="norelics">No relics yet</span>'}</div>
  </header>`;
}

function renderTitle(run, actions) {
  const best = actions.bestRun();
  return `<main class="screen title-screen">
    <div class="title-art">${enemyArt('eater')}</div>
    <h1>INKBOUND<br>ATLAS</h1>
    <p class="tagline">A roguelike deckbuilder in a living book. Wren, the ink-cartographer,
    must cross three floors of the Shifting Atlas and unbind the Atlas Eater —
    one hand of cards at a time.</p>
    <button class="bigbtn" data-action="start-run">Begin the Run</button>
    ${best ? `<p class="best">Best run: floor ${best.floor}, ${best.won ? 'victory' : 'defeat'} — ${best.seconds}s</p>` : ''}
    <div class="howto">
      <div><b>⚔ Combat</b><br>Play cards with mouse or keys 1–9. Click a card, then an enemy. End turn with E.</div>
      <div><b>✦ Deck</b><br>Win fights to earn new cards. Rest sites heal or upgrade. Shops sell cards and relics.</div>
      <div><b>👑 Map</b><br>Choose your road: combat, elite, rest, shop, treasure, event — then the boss.</div>
    </div>
  </main>`;
}

function renderMap(run) {
  const map = run.map;
  const available = availableNodes(map, run.currentNode);
  const isAvail = (n) => available.some((a) => a.id === n.id);
  const W = 700, H = 500, topPad = 50;
  const xFor = (col) => 100 + col * 250;
  const yFor = (row) => H - topPad - row * 100;
  let lines = '';
  const allNodes = [...map.rows.flat(), map.boss];
  for (const n of allNodes) {
    const nextRow = n.row + 1 < map.rows.length ? map.rows[n.row + 1] : [map.boss];
    for (const m of nextRow) {
      if (n.row + 1 < map.rows.length && Math.abs(m.col - n.col) > 1) continue;
      const cls = n.cleared ? 'line-cleared' : (isAvail(n) ? 'line-avail' : 'line');
      lines += `<line x1="${xFor(n.col)}" y1="${yFor(n.row)}" x2="${xFor(m.col)}" y2="${yFor(m.row)}" class="${cls}"/>`;
    }
  }
  let nodes = '';
  for (const n of allNodes) {
    const type = NODE_TYPES[n.type];
    const cls = ['mapnode', n.type, n.cleared ? 'cleared' : '', isAvail(n) ? 'available' : 'locked'].join(' ');
    nodes += `<button class="${cls}" style="left:${xFor(n.col) - 34}px;top:${yFor(n.row) - 34}px" data-action="choose-node" data-node="${n.id}" ${isAvail(n) ? '' : 'disabled'} title="${type.label} — ${type.blurb}"><span class="node-icon">${type.icon}</span><span class="node-label">${type.label}</span></button>`;
  }
  const legend = Object.entries(NODE_TYPES).filter(([k]) => k !== 'boss').map(([k, v]) => `<span>${v.icon} ${v.label}</span>`).join(' ');
  return `<main class="screen map-screen">
    <h2>Floor ${run.floor} — The Shifting Atlas</h2>
    <p class="screen-sub">Choose your next room. The road only runs forward, one column at a time.</p>
    <div class="mapwrap"><svg class="maplines" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${lines}</svg>${nodes}</div>
    <p class="legend">${legend} · 👑 Boss ends the floor</p>
  </main>`;
}

function renderCombat(run) {
  const combat = run.combat;
  const p = run.player;
  const enemies = combat.enemies.map((enemy, idx) => {
    const intent = enemy.intent;
    return `<div class="enemy ${enemy.dead ? 'dead' : ''} ${enemy.hitFlash ? 'hit' : ''}" data-action="target-enemy" data-index="${idx}">
      <div class="intent" title="${intent ? esc(intent.text ?? '') : ''}">${intent ? intentLabel(intent) : ''}</div>
      <div class="enemy-art">${enemyArt(enemy.art)}</div>
      <div class="enemy-name">${esc(enemy.name)}</div>
      ${enemy.block > 0 ? `<div class="enemy-block">🛡 ${enemy.block}</div>` : ''}
      ${hpBar(enemy)}
      <div class="chips">${statusChips(enemy)}</div>
      <div class="enemy-flavor">${esc(enemy.flavor)}</div>
      ${combat.floaters.filter((f) => f.target === enemy).map((f) => `<div class="floater ${f.kind}">${esc(f.text)}</div>`).join('')}
    </div>`;
  }).join('');
  const hand = combat.hand.map((card, i) => renderCard(card, {
    index: i,
    selected: combat.selected === i,
    playable: canPlay(run, card),
    onClick: 'play-card',
  })).join('');
  const lastLog = run.log.slice(-2).join(' · ');
  return `<main class="screen combat-screen">
    <div class="enemies">${enemies}</div>
    <div class="combat-mid">
      <div class="player-panel">
        <div class="player-art">✒</div>
        <div class="player-info">
          <div class="player-name">${esc(p.name)}</div>
          ${hpBar(p)}
          <div class="player-block">${p.block > 0 ? `🛡 Block ${p.block}` : ''}</div>
          <div class="chips">${statusChips(p)}</div>
        </div>
        <div class="combat-log">${esc(lastLog)}</div>
      </div>
      <div class="energy-wrap">
        <div class="energy" title="Energy — each card costs this much">${combat.energy}</div>
        <div class="energy-label">ENERGY</div>
        <button class="endbtn" data-action="end-turn">End Turn (E)</button>
      </div>
    </div>
    <div class="hand">${hand}</div>
    <div class="piles">
      <span data-action="show-draw" class="pile">Draw ${combat.drawPile.length}</span>
      <span data-action="show-discard" class="pile">Discard ${combat.discardPile.length}</span>
      <span data-action="show-exhaust" class="pile">Exhaust ${combat.exhaustPile.length}</span>
      <span class="hint">Keys 1–9 play cards · E ends turn · D deck · click a card, then an enemy</span>
    </div>
    ${combat.floaters.filter((f) => f.target === 'player').map((f) => `<div class="floater player-floater ${f.kind}">${esc(f.text)}</div>`).join('')}
  </main>`;
}

function renderReward(run) {
  const reward = run.reward;
  const cards = reward.cards.map((id) => renderCard({ id, upgraded: false }, { onClick: 'reward-card', index: reward.cards.indexOf(id) })).join('');
  return `<main class="screen reward-screen">
    <h2>Victory!</h2>
    <p class="screen-sub">The page is yours. +${reward.gold} gold. Choose one card to add to your deck.</p>
    <div class="reward-cards">${cards}</div>
    <button class="bigbtn" data-action="skip-reward">Skip — keep the deck as it is</button>
    ${reward.relic ? `<p class="screen-sub">An elite fell: a relic awaits after you choose.</p>` : ''}
  </main>`;
}

function renderTreasure(run) {
  const relicId = run.relicChoice ? run.relicChoice[0] : null;
  if (!relicId) return `<main class="screen"><h2>Treasure</h2><p class="screen-sub">Nothing left but dust.</p><button class="bigbtn" data-action="take-relic">Continue</button></main>`;
  const relic = RELICS[relicId];
  return `<main class="screen treasure-screen">
    <h2>Treasure</h2>
    <div class="relic-card"><div class="relic-glyph">◆</div><div class="relic-name">${esc(relic.name)}</div><div class="relic-text">${esc(relic.text)}</div><div class="relic-flavor">${esc(relic.flavor)}</div></div>
    <button class="bigbtn" data-action="take-relic">Take the ${esc(relic.name)}</button>
    <button class="ghostbtn" data-action="skip-relic">Leave it</button>
  </main>`;
}

function renderRest(run, actions) {
  const heal = Math.round(run.player.maxHp * CONFIG.run.restHealPercent);
  return `<main class="screen rest-screen">
    <h2>Rest Site</h2>
    <p class="screen-sub">A quiet margin, far from the fighting. The ink here is still.</p>
    <div class="rest-choices">
      <button class="restbtn" data-action="rest-heal">❤ Rest<br><span>Heal ${heal} HP</span></button>
      <button class="restbtn" data-action="rest-upgrade">✦ Sharpen a Card<br><span>Upgrade one card in your deck</span></button>
    </div>
    <button class="ghostbtn" data-action="leave-rest">Leave without resting</button>
  </main>`;
}

function renderShop(run) {
  const shop = run.shop;
  const cards = shop.cards.map((item, i) => {
    const sold = shop.sold.includes(`card${i}`);
    return `<div class="shop-item ${sold ? 'sold' : ''}">${renderCard({ id: item.id, upgraded: false }, {})}
      <button class="buybtn" data-action="shop-buy-card" data-index="${i}" ${sold || run.player.gold < item.price ? 'disabled' : ''}>${sold ? 'SOLD' : `Buy — ${item.price} gold`}</button></div>`;
  }).join('');
  const relic = shop.relic ? RELICS[shop.relic.id] : null;
  const relicSold = shop.sold.includes('relic');
  return `<main class="screen shop-screen">
    <h2>Ink Shop</h2>
    <p class="screen-sub">The peddler smiles. “Every card a bargain, every relic a steal.” You hold ${run.player.gold} gold.</p>
    <div class="shop-cards">${cards}</div>
    ${relic ? `<div class="shop-relic"><div class="relic-card"><div class="relic-glyph">◆</div><div class="relic-name">${esc(relic.name)}</div><div class="relic-text">${esc(relic.text)}</div></div>
    <button class="buybtn" data-action="shop-buy-relic" ${relicSold || run.player.gold < shop.relic.price ? 'disabled' : ''}>${relicSold ? 'SOLD' : `Buy — ${shop.relic.price} gold`}</button></div>` : ''}
    <div class="shop-actions">
      <button class="ghostbtn" data-action="shop-remove">Remove a card — ${shop.removeCost} gold</button>
      <button class="bigbtn" data-action="leave-shop">Leave the shop</button>
    </div>
  </main>`;
}

function renderEvent(run) {
  const event = run.event;
  return `<main class="screen event-screen">
    <h2>${esc(event.title)}</h2>
    <p class="event-text">${esc(event.text)}</p>
    ${event.result
      ? `<p class="event-result">${esc(event.result)}</p><button class="bigbtn" data-action="leave-event">Continue</button>`
      : `<div class="event-choices">${event.choices.map((c, i) => `<button class="eventbtn" data-action="event-choice" data-index="${i}"><b>${esc(c.label)}</b><span>${esc(c.detail)}</span></button>`).join('')}</div>`}
  </main>`;
}

function renderEnd(run, actions) {
  const result = run.result;
  const s = result.stats;
  return `<main class="screen end-screen ${result.won ? 'won' : 'lost'}">
    <h2>${result.won ? 'THE ATLAS IS YOURS' : 'THE ATLAS CLOSES'}</h2>
    <p class="screen-sub">${esc(result.reason)}</p>
    <div class="end-stats">
      <div><b>${s.floorsCleared + (result.won ? 1 : 0)}</b><span>floors cleared</span></div>
      <div><b>${s.combatsWon}</b><span>combats won</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.damageDealt}</b><span>damage dealt</span></div>
      <div><b>${s.goldEarned}</b><span>gold earned</span></div>
      <div><b>${s.turnsPlayed}</b><span>turns played</span></div>
    </div>
    <button class="bigbtn" data-action="start-run">Begin a New Run</button>
  </main>`;
}

function renderOverlay(run, actions) {
  if (!run.overlay) return '';
  const p = run.player;
  const mode = run.overlay;
  const title = { deck: 'Your Deck', draw: 'Draw Pile', discard: 'Discard Pile', exhaust: 'Exhaust Pile', remove: 'Choose a Card to Remove', upgrade: 'Choose a Card to Upgrade' }[mode] ?? 'Cards';
  let cards = [];
  if (mode === 'deck' || mode === 'remove' || mode === 'upgrade') cards = p.deck;
  else if (mode === 'draw') cards = run.combat ? run.combat.drawPile : [];
  else if (mode === 'discard') cards = run.combat ? run.combat.discardPile : [];
  else if (mode === 'exhaust') cards = run.combat ? run.combat.exhaustPile : [];
  const body = cards.length === 0
    ? '<p class="screen-sub">Empty.</p>'
    : `<div class="deck-grid">${cards.map((card, i) => renderCard(card, { index: i, onClick: mode === 'remove' ? 'overlay-remove' : mode === 'upgrade' ? 'overlay-upgrade' : null })).join('')}</div>`;
  return `<div class="overlay"><div class="overlay-panel">
    <div class="overlay-head"><h3>${title} (${cards.length})</h3><button class="closebtn" data-action="close-overlay">✕ Close (Esc)</button></div>
    ${body}
  </div></div>`;
}

/** Render the whole game into #app. `actions` are callbacks from main.js. */
export function render(run, actions) {
  const app = document.getElementById('app');
  let screen = '';
  if (run.screen === 'title') screen = renderTitle(run, actions);
  else if (run.screen === 'map') screen = renderMap(run);
  else if (run.screen === 'combat') screen = renderCombat(run);
  else if (run.screen === 'reward') screen = renderReward(run);
  else if (run.screen === 'treasure') screen = renderTreasure(run);
  else if (run.screen === 'rest') screen = renderRest(run, actions);
  else if (run.screen === 'shop') screen = renderShop(run);
  else if (run.screen === 'event') screen = renderEvent(run);
  else if (run.screen === 'victory' || run.screen === 'defeat') screen = renderEnd(run, actions);
  app.innerHTML = `${renderTopBar(run)}${screen}${renderOverlay(run, actions)}`;
  // Wire every [data-action] element to its handler.
  app.querySelectorAll('[data-action]').forEach((el) => {
    el.addEventListener('click', (ev) => {
      ev.stopPropagation();
      actions.handle(el.dataset.action, el);
    });
  });
}
