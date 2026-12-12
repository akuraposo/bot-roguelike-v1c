// Tideworn Tarot — 3. The bestiary of the inverted sea.
// Each foe has a readable move list; the combat engine rolls the next intent
// from it (weighted) and shows it above the enemy before it acts, so every
// enemy turn can be planned around. Move kinds: attack, multi, block, buff
// (gains Strength), debuff (Weak/Vulnerable on you), poison, summon, charge
// (telegraphs a huge hit next turn).

export const ENEMIES = {
  reefSiren: {
    name: 'Reef Siren', hp: [34, 40], scale: 1.0, hue: '#e4572e',
    moves: [
      { w: 3, kind: 'attack', amt: 8, label: 'Siren Shriek' },
      { w: 2, kind: 'debuff', weak: 1, label: 'Lulling Song' },
      { w: 2, kind: 'attack', amt: 6, poison: 2, label: 'Coral Kiss' },
    ],
  },
  hermitCrab: {
    name: 'Giant Hermit Crab', hp: [42, 50], scale: 1.15, hue: '#d97b3f',
    moves: [
      { w: 3, kind: 'attack', amt: 9, label: 'Claw Snap' },
      { w: 2, kind: 'block', amt: 12, label: 'Shell Up' },
      { w: 1, kind: 'multi', amt: 4, hits: 2, label: 'Double Pinch' },
    ],
  },
  ghostCaptain: {
    name: 'Ghost Captain', hp: [38, 46], scale: 1.05, hue: '#9fd8d2',
    moves: [
      { w: 3, kind: 'attack', amt: 10, label: 'Cutlass Arc' },
      { w: 2, kind: 'buff', strength: 2, label: 'Rally the Drowned' },
      { w: 2, kind: 'debuff', vuln: 1, label: 'Dead Man\u2019s Stare' },
    ],
  },
  tideWitch: {
    name: 'Tide Witch', hp: [30, 36], scale: 0.95, hue: '#7b5ea7',
    moves: [
      { w: 3, kind: 'attack', amt: 7, label: 'Brine Bolt' },
      { w: 2, kind: 'poison', amt: 3, label: 'Venom Spit' },
      { w: 1, kind: 'buff', strength: 3, label: 'Storm Blessing' },
    ],
  },
  lanternEel: {
    name: 'Lantern Eel', hp: [26, 32], scale: 0.9, hue: '#e9c46a',
    moves: [
      { w: 4, kind: 'multi', amt: 3, hits: 3, label: 'Volt Coils' },
      { w: 1, kind: 'attack', amt: 11, label: 'Lunge' },
    ],
  },
  barnacleKnight: {
    name: 'Barnacle Knight', hp: [48, 56], scale: 1.1, hue: '#5b8e7d',
    moves: [
      { w: 3, kind: 'attack', amt: 11, label: 'Anchor Slam' },
      { w: 2, kind: 'block', amt: 14, label: 'Hull Guard' },
      { w: 1, kind: 'attack', amt: 8, weak: 1, label: 'Rusty Sweep' },
    ],
  },
  drownedPriest: {
    name: 'Drowned Priest', hp: [36, 44], scale: 1.0, hue: '#4361ee',
    moves: [
      { w: 2, kind: 'attack', amt: 9, label: 'Bell Toll' },
      { w: 2, kind: 'buff', strength: 2, block: 8, label: 'Deep Liturgy' },
      { w: 2, kind: 'debuff', weak: 1, vuln: 1, label: 'Curse of Salt' },
    ],
  },
  kelpHorror: {
    name: 'Kelp Horror', hp: [44, 52], scale: 1.12, hue: '#2a9d8f',
    moves: [
      { w: 3, kind: 'multi', amt: 5, hits: 2, label: 'Strangle Vines' },
      { w: 2, kind: 'attack', amt: 12, label: 'Crushing Bloom' },
    ],
  },
  // ---- elites ----
  admiralWraith: {
    name: 'Admiral Wraith', hp: [86, 96], scale: 1.3, hue: '#caf0f8', elite: true,
    moves: [
      { w: 3, kind: 'attack', amt: 14, label: 'Flagship Broadside' },
      { w: 2, kind: 'multi', amt: 6, hits: 3, label: 'Cannon Salvo' },
      { w: 2, kind: 'buff', strength: 3, label: 'Hoist the Black Flag' },
      { w: 1, kind: 'debuff', weak: 2, label: 'Fog of Dread' },
    ],
  },
  motherOfPearls: {
    name: 'Mother of Pearls', hp: [92, 104], scale: 1.35, hue: '#f4acb7', elite: true,
    moves: [
      { w: 3, kind: 'attack', amt: 13, label: 'Pearl Barrage' },
      { w: 2, kind: 'block', amt: 18, label: 'Close the Shell' },
      { w: 2, kind: 'poison', amt: 4, label: 'Nacre Venom' },
    ],
  },
  // ---- boss ----
  sunkenOracle: {
    name: 'THE SUNKEN ORACLE', hp: [168, 168], scale: 1.9, hue: '#ffd166', boss: true,
    moves: [
      { w: 3, kind: 'attack', amt: 16, label: 'Prophecy of Ruin' },
      { w: 2, kind: 'multi', amt: 7, hits: 3, label: 'Three Fates' },
      { w: 2, kind: 'debuff', weak: 1, vuln: 1, label: 'Your Card Is Drawn' },
      { w: 1, kind: 'charge', label: 'The Deep Inhales\u2026' },
      { w: 2, kind: 'buff', strength: 2, block: 12, label: 'Tide of Ages' },
    ],
    chargeHit: { kind: 'attack', amt: 30, label: 'THE DEEP EXHALES' },
  },
};

// Encounter tables by depth: early rows are gentle, later rows mix pairs.
export function encounterFor(rng, nodeType, row) {
  if (nodeType === 'boss') return ['sunkenOracle'];
  if (nodeType === 'elite') return [rng.pick(['admiralWraith', 'motherOfPearls'])];
  if (row <= 1) return [rng.pick(['lanternEel', 'reefSiren', 'tideWitch'])];
  if (row <= 3) return rng.pick([
    ['hermitCrab'], ['ghostCaptain'], ['reefSiren', 'lanternEel'],
    ['tideWitch', 'lanternEel'], ['barnacleKnight'],
  ]);
  return rng.pick([
    ['ghostCaptain', 'reefSiren'], ['kelpHorror'], ['drownedPriest', 'lanternEel'],
    ['barnacleKnight', 'tideWitch'], ['hermitCrab', 'reefSiren'], ['kelpHorror', 'lanternEel'],
  ]);
}
