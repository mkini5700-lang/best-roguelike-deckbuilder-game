// The creatures of the margins: every enemy Wren can meet, with the intent
// it shows before it acts. An enemy's move is a function of the turn and the
// seeded RNG, so the same seed always plays the same fight.

export const ENEMIES = {
  blotling: {
    id: 'blotling', name: 'Blotling', hp: [12, 16], art: 'blot',
    flavor: 'A spilled drop that learned to walk.',
    moves(rng, self, turn) {
      if (turn % 3 === 2) return { kind: 'debuff', status: 'weak', amount: 1, text: 'Smudge' };
      return { kind: 'attack', damage: 3 + (turn > 4 ? 2 : 0), text: 'Splatter' };
    },
  },
  'margin-moth': {
    id: 'margin-moth', name: 'Margin Moth', hp: [18, 22], art: 'moth',
    flavor: 'It eats the edges of the story.',
    moves(rng, self, turn) {
      if (turn % 2 === 0) return { kind: 'attack', damage: 4, text: 'Wing Buffet' };
      return { kind: 'debuff', status: 'weak', amount: 2, text: 'Dust Cloud' };
    },
  },
  'gutter-wisp': {
    id: 'gutter-wisp', name: 'Gutter Wisp', hp: [14, 18], art: 'wisp',
    flavor: 'A gutter flame that never went out.',
    moves(rng, self, turn) {
      if (turn % 2 === 1) return { kind: 'debuff', status: 'vulnerable', amount: 2, text: 'Flicker' };
      return { kind: 'attack', damage: 3, text: 'Ember Nip' };
    },
  },
  'inkblot-hound': {
    id: 'inkblot-hound', name: 'Inkblot Hound', hp: [24, 28], art: 'hound',
    flavor: 'It hunts by the smell of fresh ink.',
    moves(rng, self, turn) {
      if (turn % 3 === 1) return { kind: 'buff', status: 'strength', amount: 2, text: 'Snarl' };
      return { kind: 'attack', damage: 5, text: 'Ink Bite' };
    },
  },
  'folded-knight': {
    id: 'folded-knight', name: 'Folded Knight', hp: [30, 36], art: 'knight',
    flavor: 'A page folded into a soldier, creased and proud.',
    moves(rng, self, turn) {
      if (turn % 2 === 0) return { kind: 'attack-block', damage: 5, block: 8, text: 'Shield Bash' };
      return { kind: 'attack', damage: 7, text: 'Crease Cut' };
    },
  },
  'quill-serpent': {
    id: 'quill-serpent', name: 'Quill Serpent', hp: [26, 32], art: 'serpent',
    flavor: 'Its scales are sharpened nibs.',
    moves(rng, self, turn) {
      if (turn % 3 === 0) return { kind: 'debuff', status: 'poison', amount: 3, text: 'Venom Ink' };
      return { kind: 'attack', damage: 4, hits: 2, text: 'Double Strike' };
    },
  },
  'unbound-editor': {
    id: 'unbound-editor', name: 'The Unbound Editor', hp: [44, 44], art: 'editor', elite: true,
    flavor: 'It redacts whatever it cannot abide.',
    moves(rng, self, turn) {
      const cycle = turn % 3;
      if (cycle === 1) return { kind: 'attack', damage: 7, hits: 2, text: 'Redact Twice' };
      if (cycle === 2) return { kind: 'attack-block', damage: 8, block: 10, text: 'Strike Through' };
      return { kind: 'debuff', status: 'weak', amount: 2, extraStatus: 'vulnerable', extraAmount: 2, text: 'Marginal Fury' };
    },
  },
  'atlas-eater': {
    id: 'atlas-eater', name: 'The Atlas Eater', hp: [72, 72], art: 'eater', boss: true,
    flavor: 'It has swallowed whole chapters. Yours is next.',
    moves(rng, self, turn) {
      const cycle = turn % 4;
      if (cycle === 1) return { kind: 'attack', damage: 10, text: 'Devour Page' };
      if (cycle === 2) return { kind: 'attack', damage: 5, hits: 2, text: 'Twin Maws' };
      if (cycle === 3) return { kind: 'block', block: 15, text: 'Hide in the Binding' };
      return { kind: 'attack-debuff', damage: 7, status: 'weak', amount: 3, text: 'Bitter Ending' };
    },
  },
};

/** Enemy groups by floor and room type. */
export function encounterFor(rng, floor, kind) {
  if (kind === 'boss') return ['atlas-eater'];
  if (kind === 'elite') {
    return floor === 3 ? ['unbound-editor', 'folded-knight'] : ['unbound-editor'];
  }
  const pool = {
    1: [['blotling'], ['margin-moth'], ['gutter-wisp'], ['blotling', 'blotling'], ['margin-moth', 'blotling']],
    2: [['inkblot-hound'], ['folded-knight'], ['quill-serpent'], ['margin-moth'], ['gutter-wisp'], ['inkblot-hound', 'blotling']],
    3: [['folded-knight'], ['quill-serpent'], ['inkblot-hound'], ['folded-knight', 'gutter-wisp'], ['quill-serpent', 'margin-moth']],
  }[floor] ?? [['blotling']];
  return rng.pick(pool);
}

/** Spawn a live enemy instance from its definition. */
export function spawnEnemy(rng, id, floor) {
  const def = ENEMIES[id];
  const hpScale = 1 + (floor - 1) * 0.1;
  const maxHp = Math.round(rng.int(def.hp[0], def.hp[1]) * hpScale);
  return {
    id: def.id, name: def.name, art: def.art, flavor: def.flavor,
    maxHp, hp: maxHp, block: 0,
    strength: 0, weak: 0, vulnerable: 0, poison: 0, thorns: 0,
    turn: 0, intent: null, dead: false, hitFlash: 0,
  };
}

/** Roll the enemy's next intent and store it on the instance. */
export function rollIntent(rng, enemy) {
  enemy.turn += 1;
  enemy.intent = ENEMIES[enemy.id].moves(rng, enemy, enemy.turn);
  return enemy.intent;
}

/** Human-readable intent label, shown above the enemy before it acts. */
export function intentLabel(intent) {
  if (!intent) return '';
  switch (intent.kind) {
    case 'attack': return `⚔ ${intent.damage}${intent.hits > 1 ? ` ×${intent.hits}` : ''}`;
    case 'attack-block': return `⚔ ${intent.damage} · 🛡 ${intent.block}`;
    case 'attack-debuff': return `⚔ ${intent.damage} · ${intent.status} ${intent.amount}`;
    case 'block': return `🛡 ${intent.block}`;
    case 'buff': return `▲ ${intent.status} +${intent.amount}`;
    case 'debuff': return `▼ ${intent.status} ${intent.amount}`;
    default: return intent.text ?? '';
  }
}
