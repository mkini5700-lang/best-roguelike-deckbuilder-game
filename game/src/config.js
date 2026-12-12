// Every tuning number, colour and label for Inkbound Atlas in one place,
// so balance can be adjusted without touching the rules.
export const CONFIG = {
  player: {
    maxHp: 72,
    startGold: 40,
    energyPerTurn: 3,
    cardsPerTurn: 5,
    startDeck: [
      'ink-slash', 'ink-slash', 'ink-slash', 'ink-slash',
      'quill-jab', 'quill-jab',
      'guard-page', 'guard-page', 'guard-page', 'guard-page',
      'crosshatch',
      'sketch',
    ],
  },
  combat: {
    weakFactor: 0.75, // attacker with Weak deals 25% less
    vulnerableFactor: 1.5, // target with Vulnerable takes 50% more
    frailFactor: 0.75, // blocker with Frail gains 25% less block
    poisonTick: 1, // poison loses 1 stack after ticking each turn
  },
  rewards: {
    combatGold: [8, 15],
    eliteGold: [20, 30],
    bossGold: [40, 60],
    cardChoices: 3,
    shopCards: 3,
    cardRemoveCost: 75,
  },
  run: {
    floors: 3,
    mapRows: 4,
    mapCols: 3,
    restHealPercent: 0.4,
  },
};

// Parchment-and-ink palette. Cards, enemies and the map all draw from these.
export const PALETTE = {
  paper: '#f3e9d2',
  paperDark: '#e6d7b8',
  ink: '#2b2118',
  inkSoft: '#5a4a38',
  gold: '#b8860b',
  goldBright: '#e0a92e',
  crimson: '#a33327',
  teal: '#2e6b62',
  indigo: '#4a4a7a',
  attack: '#a33327',
  skill: '#2e6b62',
  power: '#7a5aa0',
  block: '#4a7a9e',
  energy: '#2e6b62',
};
