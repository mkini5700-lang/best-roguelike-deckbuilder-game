// Relics of Inkbound Atlas: lasting treasures Wren finds in treasure rooms,
// buys in the shop, or earns from elites and events. Each relic hooks into
// the combat engine at a named moment; world.js calls the hooks.

export const RELICS = {
  'brass-compass': {
    id: 'brass-compass', name: 'Brass Compass', price: 120,
    text: 'At the start of combat, gain 3 Block.',
    flavor: 'It always points toward the next page.',
  },
  'gilded-bookmark': {
    id: 'gilded-bookmark', name: 'Gilded Bookmark', price: 110,
    text: 'After each combat, heal 4 HP.',
    flavor: 'It remembers where you stopped.',
  },
  inkstone: {
    id: 'inkstone', name: 'Inkstone', price: 100,
    text: 'At the start of your first turn, draw 2 extra cards.',
    flavor: 'Ground fresh every morning.',
  },
  'lucky-quill': {
    id: 'lucky-quill', name: 'Lucky Quill', price: 130,
    text: 'Your first attack each turn deals +3 damage.',
    flavor: 'It only ever writes good luck.',
  },
  whetstone: {
    id: 'whetstone', name: 'Whetstone', price: 115,
    text: 'At the start of combat, gain 1 Strength.',
    flavor: 'A dull nib is a dead nib.',
  },
  'pocket-atlas': {
    id: 'pocket-atlas', name: 'Pocket Atlas', price: 105,
    text: 'At the start of your turn, gain 1 Block.',
    flavor: 'Small, but it knows the way.',
  },
};

/** All relic ids, for treasure and elite rewards. */
export function relicPool() {
  return Object.values(RELICS);
}
