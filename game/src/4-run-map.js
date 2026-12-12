// Tideworn Tarot — 4. The run map: a branching chart of the inverted sea.
// Eight rows of choices climb to the boss. You sail bottom to top, picking
// one reachable node per row; paths are drawn so routes can be planned.

export const MAP_ROWS = 8; // rows 0..7, then the boss above row 7

const ROW_TYPES = [
  ['battle', 'battle', 'battle'],
  ['battle', 'event', 'battle', 'shop'],
  ['battle', 'elite', 'battle', 'event'],
  ['shop', 'battle', 'rest', 'battle'],
  ['battle', 'elite', 'event', 'battle'],
  ['battle', 'shop', 'battle', 'elite'],
  ['rest', 'battle', 'event', 'rest'],
  ['rest', 'rest', 'shop', 'rest'],
];

export function generateMap(rng) {
  const rows = [];
  for (let r = 0; r < MAP_ROWS; r++) {
    const count = r === 0 ? 3 : rng.int(3, 4);
    const types = rng.shuffle(ROW_TYPES[r]).slice(0, count);
    if (r === 0) types.fill('battle');
    const row = types.map((type, i) => ({
      id: `r${r}n${i}`, row: r, col: i, type,
      // spread across the chart with a little seeded jitter
      x: 264 + (636 * (count === 1 ? 0.5 : i / (count - 1))) + rng.int(-40, 40),
      y: 636 - r * 58,
      next: [], visited: false,
    }));
    rows.push(row);
  }
  // Connect each node to the 1-2 nearest nodes in the row above.
  for (let r = 0; r < MAP_ROWS - 1; r++) {
    for (const node of rows[r]) {
      const sorted = rows[r + 1].slice().sort((a, b) => Math.abs(a.x - node.x) - Math.abs(b.x - node.x));
      node.next = [sorted[0].id];
      if (sorted[1] && Math.abs(sorted[1].x - node.x) < 300 && rng.chance(0.55)) node.next.push(sorted[1].id);
    }
    // Guarantee every node above is reachable from somewhere below.
    for (const above of rows[r + 1]) {
      if (!rows[r].some((n) => n.next.includes(above.id))) {
        const nearest = rows[r].slice().sort((a, b) => Math.abs(a.x - above.x) - Math.abs(b.x - above.x))[0];
        nearest.next.push(above.id);
      }
    }
  }
  const boss = { id: 'boss', row: MAP_ROWS, col: 0, type: 'boss', x: 582, y: 152, next: [], visited: false };
  for (const node of rows[MAP_ROWS - 1]) node.next = ['boss'];
  return { rows, boss, byId: Object.fromEntries([...rows.flat(), boss].map((n) => [n.id, n])) };
}

// Nodes the player may sail to right now.
export function reachableNodes(map, currentId) {
  if (!currentId) return map.rows[0];
  return map.byId[currentId].next.map((id) => map.byId[id]);
}

export const NODE_LABEL = {
  battle: 'Battle', elite: 'ELITE', rest: 'Rest', shop: 'Shop', event: 'Mystery', boss: 'THE SUNKEN ORACLE',
};
