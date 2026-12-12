// The card library of Inkbound Atlas: every card Wren can draw, earn or buy.
// A card is data only; world.js applies the fields below when the card is played.
// `up` holds the upgraded values (a card upgraded at a rest site uses them).
// rarity drives card rewards and shop prices; `target` tells the UI what to click.

export const CARDS = {
  'ink-slash': {
    id: 'ink-slash', name: 'Ink Slash', cost: 1, type: 'attack', rarity: 'starter',
    target: 'enemy', damage: 6, text: 'Deal 6 damage.',
    flavor: 'One clean stroke across the page.',
    up: { damage: 9, text: 'Deal 9 damage.' },
  },
  'quill-jab': {
    id: 'quill-jab', name: 'Quill Jab', cost: 0, type: 'attack', rarity: 'starter',
    target: 'enemy', damage: 4, draw: 1, text: 'Deal 4 damage. Draw 1 card.',
    flavor: 'Quick as a footnote.',
    up: { damage: 6, draw: 1, text: 'Deal 6 damage. Draw 1 card.' },
  },
  'crosshatch': {
    id: 'crosshatch', name: 'Crosshatch', cost: 2, type: 'attack', rarity: 'starter',
    target: 'enemy', damage: 10, text: 'Deal 10 damage.',
    flavor: 'Shade it in until it stays down.',
    up: { damage: 14, text: 'Deal 14 damage.' },
  },
  'guard-page': {
    id: 'guard-page', name: 'Guard Page', cost: 1, type: 'skill', rarity: 'starter',
    target: 'self', block: 6, text: 'Gain 6 Block.',
    flavor: 'A blank page stops a blade.',
    up: { block: 9, text: 'Gain 9 Block.' },
  },
  sketch: {
    id: 'sketch', name: 'Quick Sketch', cost: 1, type: 'skill', rarity: 'starter',
    target: 'self', draw: 2, text: 'Draw 2 cards.',
    flavor: 'Rough lines, fast hands.',
    up: { draw: 3, text: 'Draw 3 cards.' },
  },
  'paper-cut': {
    id: 'paper-cut', name: 'Paper Cut', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', damage: 5, vulnerable: 2, text: 'Deal 5 damage. Apply 2 Vulnerable.',
    flavor: 'It stings out of all proportion.',
    up: { damage: 7, vulnerable: 3, text: 'Deal 7 damage. Apply 3 Vulnerable.' },
  },
  splatter: {
    id: 'splatter', name: 'Ink Splatter', cost: 1, type: 'attack', rarity: 'common',
    target: 'all', damage: 4, text: 'Deal 4 damage to ALL enemies.',
    flavor: 'The bottle goes everywhere.',
    up: { damage: 7, text: 'Deal 7 damage to ALL enemies.' },
  },
  'blot-burst': {
    id: 'blot-burst', name: 'Blot Burst', cost: 2, type: 'attack', rarity: 'common',
    target: 'enemy', damage: 4, hits: 2, text: 'Deal 4 damage twice.',
    flavor: 'Two blots, one bad day.',
    up: { damage: 6, hits: 2, text: 'Deal 6 damage twice.' },
  },
  'margin-note': {
    id: 'margin-note', name: 'Margin Note', cost: 0, type: 'attack', rarity: 'common',
    target: 'enemy', damage: 2, block: 3, text: 'Deal 2 damage. Gain 3 Block.',
    flavor: 'Scribbled in the corner, just in time.',
    up: { damage: 4, block: 5, text: 'Deal 4 damage. Gain 5 Block.' },
  },
  'gilded-edge': {
    id: 'gilded-edge', name: 'Gilded Edge', cost: 1, type: 'attack', rarity: 'common',
    target: 'enemy', damage: 7, bonusVsVulnerable: 5, text: 'Deal 7 damage. +5 if the target is Vulnerable.',
    flavor: 'Gold leaf, sharp leaf.',
    up: { damage: 9, bonusVsVulnerable: 7, text: 'Deal 9 damage. +7 if the target is Vulnerable.' },
  },
  'steady-hand': {
    id: 'steady-hand', name: 'Steady Hand', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', block: 4, draw: 1, text: 'Gain 4 Block. Draw 1 card.',
    flavor: 'Breathe. Draw. Hold.',
    up: { block: 7, draw: 1, text: 'Gain 7 Block. Draw 1 card.' },
  },
  binding: {
    id: 'binding', name: 'Reinforced Binding', cost: 2, type: 'skill', rarity: 'common',
    target: 'self', block: 11, text: 'Gain 11 Block.',
    flavor: 'Stitched, glued and clamped shut.',
    up: { block: 15, text: 'Gain 15 Block.' },
  },
  focus: {
    id: 'focus', name: 'Deep Focus', cost: 1, type: 'skill', rarity: 'common',
    target: 'self', strength: 1, text: 'Gain 1 Strength.',
    flavor: 'The next line lands harder.',
    up: { strength: 2, text: 'Gain 2 Strength.' },
  },
  marginalia: {
    id: 'marginalia', name: 'Marginalia', cost: 0, type: 'skill', rarity: 'uncommon',
    target: 'self', energy: 1, exhaust: true, text: 'Gain 1 Energy. Exhaust.',
    flavor: 'A note to yourself, paid in full.',
    up: { energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
  },
  'tear-page': {
    id: 'tear-page', name: 'Tear Page', cost: 1, type: 'attack', rarity: 'uncommon',
    target: 'enemy', damage: 9, discard: 1, text: 'Deal 9 damage. Discard 1 random card.',
    flavor: 'Some pages are worth tearing out.',
    up: { damage: 13, discard: 1, text: 'Deal 13 damage. Discard 1 random card.' },
  },
  'smudge-step': {
    id: 'smudge-step', name: 'Smudge Step', cost: 1, type: 'skill', rarity: 'uncommon',
    target: 'self', block: 7, weak: 1, weakTarget: 'all', text: 'Gain 7 Block. Apply 1 Weak to ALL enemies.',
    flavor: 'Slip sideways through the wet ink.',
    up: { block: 10, weak: 2, weakTarget: 'all', text: 'Gain 10 Block. Apply 2 Weak to ALL enemies.' },
  },
  'poison-ink': {
    id: 'poison-ink', name: 'Poison Ink', cost: 1, type: 'attack', rarity: 'uncommon',
    target: 'enemy', damage: 3, poison: 4, text: 'Deal 3 damage. Apply 4 Poison.',
    flavor: 'It was never meant for writing.',
    up: { damage: 5, poison: 6, text: 'Deal 5 damage. Apply 6 Poison.' },
  },
  'inkwell': {
    id: 'inkwell', name: 'Inkwell', cost: 2, type: 'power', rarity: 'uncommon',
    target: 'self', power: 'inkwell', text: 'At the start of your turn, gain 1 Energy.',
    flavor: 'Never runs dry. Mostly.',
    up: { cost: 1, power: 'inkwell', text: 'At the start of your turn, gain 1 Energy.' },
  },
  'sharp-quill': {
    id: 'sharp-quill', name: 'Sharp Quill', cost: 2, type: 'power', rarity: 'uncommon',
    target: 'self', power: 'sharp-quill', text: 'Your attacks deal +3 damage.',
    flavor: 'A point honed on spite.',
    up: { cost: 1, power: 'sharp-quill', text: 'Your attacks deal +3 damage.' },
  },
  'thick-paper': {
    id: 'thick-paper', name: 'Thick Paper', cost: 1, type: 'power', rarity: 'common',
    target: 'self', power: 'thick-paper', text: 'At the start of your turn, gain 4 Block.',
    flavor: 'Card stock, not copy paper.',
    up: { cost: 0, power: 'thick-paper', text: 'At the start of your turn, gain 4 Block.' },
  },
  'second-draft': {
    id: 'second-draft', name: 'Second Draft', cost: 1, type: 'power', rarity: 'uncommon',
    target: 'self', power: 'second-draft', text: 'At the start of your turn, draw 1 extra card.',
    flavor: 'Every story deserves a rewrite.',
    up: { cost: 0, power: 'second-draft', text: 'At the start of your turn, draw 1 extra card.' },
  },
  'thorn-binding': {
    id: 'thorn-binding', name: 'Thorn Binding', cost: 1, type: 'skill', rarity: 'uncommon',
    target: 'self', thorns: 3, text: 'Gain 3 Thorns. Attackers take 3 damage when they hit you.',
    flavor: 'The cover bites back.',
    up: { thorns: 5, text: 'Gain 5 Thorns. Attackers take 5 damage when they hit you.' },
  },
  'illuminate': {
    id: 'illuminate', name: 'Illuminate', cost: 1, type: 'skill', rarity: 'rare',
    target: 'self', draw: 2, energy: 1, text: 'Draw 2 cards. Gain 1 Energy.',
    flavor: 'Gold leaf catches the light.',
    up: { draw: 3, energy: 1, text: 'Draw 3 cards. Gain 1 Energy.' },
  },
  'grand-illumination': {
    id: 'grand-illumination', name: 'Grand Illumination', cost: 3, type: 'attack', rarity: 'rare',
    target: 'all', damage: 12, text: 'Deal 12 damage to ALL enemies.',
    flavor: 'The whole page catches fire with light.',
    up: { damage: 16, text: 'Deal 16 damage to ALL enemies.' },
  },
  'final-chapter': {
    id: 'final-chapter', name: 'Final Chapter', cost: 2, type: 'attack', rarity: 'rare',
    target: 'enemy', damage: 18, exhaust: true, text: 'Deal 18 damage. Exhaust.',
    flavor: 'Every story ends. Some end loudly.',
    up: { damage: 24, exhaust: true, text: 'Deal 24 damage. Exhaust.' },
  },
  'blood-ink': {
    id: 'blood-ink', name: 'Blood Ink', cost: 0, type: 'skill', rarity: 'rare',
    target: 'self', strength: 2, hpLoss: 3, text: 'Lose 3 HP. Gain 2 Strength.',
    flavor: 'The ink remembers what it cost.',
    up: { strength: 3, hpLoss: 3, text: 'Lose 3 HP. Gain 3 Strength.' },
  },
};

/** The effective card (base values overlaid with upgrades when upgraded). */
export function cardDef(card) {
  const base = CARDS[card.id];
  if (!base) throw new Error(`unknown card ${card.id}`);
  if (!card.upgraded) return base;
  return { ...base, ...base.up, cost: base.up.cost ?? base.cost, name: `${base.name}+` };
}

/** Rarity weights for card rewards and shop stock. */
export const RARITY_WEIGHTS = { common: 55, uncommon: 32, rare: 13 };

/** All non-starter card ids, for rewards and the shop. */
export function rewardPool() {
  return Object.values(CARDS).filter((c) => c.rarity !== 'starter');
}

/** Price of a card in the shop by rarity. */
export function cardPrice(card) {
  return { common: 45, uncommon: 68, rare: 95 }[card.rarity] ?? 45;
}
