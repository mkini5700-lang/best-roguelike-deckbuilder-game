// The branching map of Inkbound Atlas: three floors of rooms, each floor a
// lattice of nodes the player climbs, ending in a boss that closes the run.
// A node is reachable only from a node in the row below within one column.

import { CONFIG } from './config.js';

export const NODE_TYPES = {
  combat: { icon: '⚔', label: 'Combat', blurb: 'A creature of the margins blocks the page.' },
  elite: { icon: '💀', label: 'Elite', blurb: 'Something old and angry guards this spread.' },
  rest: { icon: '❤', label: 'Rest Site', blurb: 'A quiet margin. Heal, or sharpen a card.' },
  shop: { icon: '$', label: 'Ink Shop', blurb: 'The peddler sells cards, relics and erasures.' },
  treasure: { icon: '◆', label: 'Treasure', blurb: 'A relic glints between the lines.' },
  event: { icon: '✦', label: 'Event', blurb: 'The atlas turns a page on its own.' },
  boss: { icon: '👑', label: 'Boss', blurb: 'The Atlas Eater waits at the end of the book.' },
};

/** Roll a room type for a normal map row, weighted toward combat. */
function rollRoomType(rng, floor, row) {
  if (row === 0) return 'combat';
  const roll = rng.next();
  if (roll < 0.52) return 'combat';
  if (roll < 0.64) return 'event';
  if (roll < 0.74) return 'rest';
  if (roll < 0.84) return 'shop';
  if (roll < 0.92) return 'treasure';
  return floor === 1 ? 'combat' : 'elite';
}

/** Build one floor's map: rows of nodes plus a boss node at the top. */
export function buildFloorMap(rng, floor) {
  const rows = [];
  for (let row = 0; row < CONFIG.run.mapRows; row += 1) {
    const nodes = [];
    for (let col = 0; col < CONFIG.run.mapCols; col += 1) {
      nodes.push({
        id: `f${floor}r${row}c${col}`,
        floor, row, col,
        type: rollRoomType(rng, floor, row),
        cleared: false,
      });
    }
    // No two elites in one row: demote extras to combat.
    const elites = nodes.filter((n) => n.type === 'elite');
    for (let i = 1; i < elites.length; i += 1) elites[i].type = 'combat';
    rows.push(nodes);
  }
  const boss = { id: `f${floor}boss`, floor, row: CONFIG.run.mapRows, col: 1, type: 'boss', cleared: false };
  return { floor, rows, boss };
}

/** Columns in the next row reachable from `node` (adjacent columns only). */
export function nextRowOptions(map, node) {
  if (node.row + 1 < map.rows.length) return map.rows[node.row + 1];
  return [map.boss];
}

/** All nodes the player may currently choose (the frontier of the map). */
export function availableNodes(map, current) {
  if (!current) return map.rows[0];
  const next = nextRowOptions(map, current);
  if (current.row + 1 < map.rows.length) {
    return next.filter((n) => Math.abs(n.col - current.col) <= 1);
  }
  return next;
}

/** Is `node` reachable from `current` right now? */
export function isAvailable(map, current, node) {
  return availableNodes(map, current).some((n) => n.id === node.id);
}
