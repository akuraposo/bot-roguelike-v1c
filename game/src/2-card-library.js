// Tideworn Tarot — 2. The card library: an original tarot of the drowned sea.
//
// The signature mechanic is the TIDE. A tide gauge (0..10) rises and falls
// every turn. FLOOD cards surge when the tide is high (>= 7); EBB cards
// surge when it is low (<= 3). Timing a card to the water is the strategy.
// Some cards can be FLIPPED (hover + F, or click the flip corner) into their
// reversed tarot face — a different effect for the same slot in hand.
//
// Effect fields are read by the combat engine: dmg (per hit), hits, block,
// draw, energy, poison, vuln, weak, heal, tideShift, allEnemies, strength,
// power (persistent), exhaust. `up` overrides fields for the upgraded copy.

export const TIDE_FLOOD_AT = 7;
export const TIDE_EBB_AT = 3;

export const CARDS = {
  // ---- starter deck ----
  saltCut:    { name: 'Salt Cut', cost: 1, type: 'Attack', rarity: 'starter', target: 'enemy', dmg: 6,
                text: 'Deal 6 damage.', up: { dmg: 9, text: 'Deal 9 damage.' }, art: 'blade' },
  canvasGuard:{ name: 'Canvas Guard', cost: 1, type: 'Skill', rarity: 'starter', block: 5,
                text: 'Gain 5 Block.', up: { block: 8, text: 'Gain 8 Block.' }, art: 'sail' },
  ninthWave:  { name: 'The Ninth Wave', cost: 2, type: 'Attack', rarity: 'starter', target: 'enemy', dmg: 9, tide: 'flood', tideBonus: { dmg: 7 },
                text: 'Deal 9 damage. FLOOD: +7 damage.', up: { dmg: 12, tideBonus: { dmg: 9 }, text: 'Deal 12 damage. FLOOD: +9 damage.' }, art: 'wave' },
  ebbLantern: { name: 'Ebb Lantern', cost: 1, type: 'Skill', rarity: 'starter', block: 4, tide: 'ebb', tideBonus: { draw: 2 },
                text: 'Gain 4 Block. EBB: draw 2 cards.', up: { block: 7, text: 'Gain 7 Block. EBB: draw 2 cards.' }, art: 'lantern' },
  drownedBell:{ name: 'The Drowned Bell', cost: 1, type: 'Attack', rarity: 'starter', target: 'enemy', dmg: 5, flip: 'bellReversed',
                text: 'Deal 5 damage. Flip: reversed face.', up: { dmg: 8, text: 'Deal 8 damage. Flip: reversed face.' }, art: 'bell' },
  bellReversed:{ name: 'Bell, Reversed', cost: 1, type: 'Skill', rarity: 'starter', block: 7, flip: 'drownedBell',
                text: 'Gain 7 Block. Flip: upright face.', up: { block: 10, text: 'Gain 10 Block. Flip: upright face.' }, art: 'bellDown' },

  // ---- common ----
  harpoon:    { name: 'Harpoon Throw', cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', dmg: 8,
                text: 'Deal 8 damage.', up: { dmg: 11, text: 'Deal 11 damage.' }, art: 'harpoon' },
  barnacleWall:{ name: 'Barnacle Wall', cost: 1, type: 'Skill', rarity: 'common', block: 8,
                text: 'Gain 8 Block.', up: { block: 11, text: 'Gain 11 Block.' }, art: 'shell' },
  undertow:   { name: 'Undertow', cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', dmg: 4, tideShift: 2,
                text: 'Deal 4 damage. Raise the tide by 2.', up: { dmg: 6, text: 'Deal 6 damage. Raise the tide by 2.' }, art: 'spiral' },
  lowWater:   { name: 'Low Water', cost: 0, type: 'Skill', rarity: 'common', tideShift: -3, draw: 1,
                text: 'Lower the tide by 3. Draw 1 card.', up: { draw: 2, text: 'Lower the tide by 3. Draw 2 cards.' }, art: 'moon' },
  gullStrike: { name: 'Gull Strike', cost: 0, type: 'Attack', rarity: 'common', target: 'enemy', dmg: 4,
                text: 'Deal 4 damage.', up: { dmg: 7, text: 'Deal 7 damage.' }, art: 'gull' },
  brineVial:  { name: 'Brine Vial', cost: 1, type: 'Skill', rarity: 'common', target: 'enemy', poison: 5,
                text: 'Apply 5 Poison.', up: { poison: 8, text: 'Apply 8 Poison.' }, art: 'vial' },
  saltWidow:  { name: 'The Salt Widow', cost: 1, type: 'Attack', rarity: 'common', target: 'enemy', dmg: 5, weak: 2, flip: 'widowReversed',
                text: 'Deal 5 damage, apply 2 Weak. Flip me.', up: { dmg: 7, weak: 3, text: 'Deal 7 damage, apply 3 Weak. Flip me.' }, art: 'widow' },
  widowReversed:{ name: 'Widow, Reversed', cost: 1, type: 'Skill', rarity: 'common', heal: 5, flip: 'saltWidow',
                text: 'Heal 5 HP. Flip me.', up: { heal: 8, text: 'Heal 8 HP. Flip me.' }, art: 'widowDown' },
  rigging:    { name: 'Rigging Sprint', cost: 0, type: 'Skill', rarity: 'common', energy: 1, exhaust: true,
                text: 'Gain 1 Energy. Exhaust.', up: { energy: 2, text: 'Gain 2 Energy. Exhaust.' }, art: 'rope' },
  reefShards: { name: 'Reef Shards', cost: 1, type: 'Attack', rarity: 'common', dmg: 5, allEnemies: true,
                text: 'Deal 5 damage to ALL enemies.', up: { dmg: 8, text: 'Deal 8 damage to ALL enemies.' }, art: 'coral' },

  // ---- uncommon ----
  twinCurrents:{ name: 'Twin Currents', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', dmg: 4, hits: 2,
                text: 'Deal 4 damage twice.', up: { dmg: 6, text: 'Deal 6 damage twice.' }, art: 'currents' },
  floodgate:  { name: 'Floodgate', cost: 2, type: 'Skill', rarity: 'uncommon', block: 10, tide: 'flood', tideBonus: { block: 8 },
                text: 'Gain 10 Block. FLOOD: +8 Block.', up: { block: 14, text: 'Gain 14 Block. FLOOD: +8 Block.' }, art: 'gate' },
  ebbtideHex: { name: 'Ebbtide Hex', cost: 1, type: 'Attack', rarity: 'uncommon', target: 'enemy', dmg: 6, tide: 'ebb', tideBonus: { vuln: 2 },
                text: 'Deal 6 damage. EBB: apply 2 Vulnerable.', up: { dmg: 9, text: 'Deal 9 damage. EBB: apply 2 Vulnerable.' }, art: 'hex' },
  reading:    { name: 'Cold Reading', cost: 1, type: 'Skill', rarity: 'uncommon', draw: 3,
                text: 'Draw 3 cards.', up: { draw: 4, text: 'Draw 4 cards.' }, art: 'eye' },
  krakenGrip: { name: 'Kraken Grip', cost: 2, type: 'Attack', rarity: 'uncommon', target: 'enemy', dmg: 11, weak: 1, vuln: 1,
                text: 'Deal 11 damage. Apply 1 Weak and 1 Vulnerable.', up: { dmg: 15, text: 'Deal 15 damage. Apply 1 Weak and 1 Vulnerable.' }, art: 'tentacle' },
  moonTide:   { name: 'Moonpull', cost: 1, type: 'Power', rarity: 'uncommon', power: 'moonpull',
                text: 'Power: the tide swings 1 step further each turn.', up: { cost: 0, text: 'Power: the tide swings 1 step further each turn.' }, art: 'moon' },
  chartRoom:  { name: 'Chart Room', cost: 1, type: 'Power', rarity: 'uncommon', power: 'foresight',
                text: 'Power: draw 1 extra card each turn.', up: { cost: 0, text: 'Power: draw 1 extra card each turn.' }, art: 'chart' },
  ironHull:   { name: 'Iron Hull', cost: 2, type: 'Power', rarity: 'uncommon', power: 'hull',
                text: 'Power: gain 4 Block at the start of your turn.', up: { cost: 1, text: 'Power: gain 4 Block at the start of your turn.' }, art: 'hull' },
  poisonTide: { name: 'Venom Tide', cost: 2, type: 'Skill', rarity: 'uncommon', poison: 4, allEnemies: true,
                text: 'Apply 4 Poison to ALL enemies.', up: { poison: 6, text: 'Apply 6 Poison to ALL enemies.' }, art: 'vial' },
  secondWind: { name: 'Second Wind', cost: 1, type: 'Skill', rarity: 'uncommon', heal: 7, exhaust: true,
                text: 'Heal 7 HP. Exhaust.', up: { heal: 11, text: 'Heal 11 HP. Exhaust.' }, art: 'wind' },

  // ---- rare ----
  tsunami:    { name: 'TSUNAMI', cost: 3, type: 'Attack', rarity: 'rare', dmg: 16, allEnemies: true, tide: 'flood', tideBonus: { dmg: 10 },
                text: 'Deal 16 damage to ALL. FLOOD: +10.', up: { dmg: 21, text: 'Deal 21 damage to ALL. FLOOD: +10.' }, art: 'tsunami' },
  sunkenOracle:{ name: 'The Sunken Oracle', cost: 2, type: 'Power', rarity: 'rare', power: 'oracle',
                text: 'Power: FLOOD and EBB trigger 2 steps sooner.', up: { cost: 1, text: 'Power: FLOOD and EBB trigger 2 steps sooner.' }, art: 'oracle' },
  deadCalm:   { name: 'Dead Calm', cost: 2, type: 'Skill', rarity: 'rare', block: 14, draw: 2,
                text: 'Gain 14 Block. Draw 2 cards.', up: { block: 18, draw: 3, text: 'Gain 18 Block. Draw 3 cards.' }, art: 'calm' },
  leviathan:  { name: 'Leviathan Bite', cost: 3, type: 'Attack', rarity: 'rare', target: 'enemy', dmg: 26,
                text: 'Deal 26 damage.', up: { dmg: 34, text: 'Deal 34 damage.' }, art: 'jaw' },
  stormHeart: { name: 'Storm Heart', cost: 2, type: 'Power', rarity: 'rare', power: 'storm',
                text: 'Power: gain 2 Strength. Attacks hit harder.', up: { cost: 1, text: 'Power: gain 2 Strength. Attacks hit harder.' }, art: 'heart' },
  maelstrom:  { name: 'Maelstrom', cost: 2, type: 'Attack', rarity: 'rare', dmg: 7, hits: 3, target: 'enemy',
                text: 'Deal 7 damage 3 times.', up: { dmg: 9, text: 'Deal 9 damage 3 times.' }, art: 'spiral' },
};

export const STARTER_DECK = [
  'saltCut', 'saltCut', 'saltCut', 'saltCut',
  'canvasGuard', 'canvasGuard', 'canvasGuard',
  'ninthWave', 'ebbLantern', 'drownedBell',
];

// Cards that can be offered as rewards / shop stock (reversed faces excluded:
// you earn the upright card and flip it in hand).
export const REWARD_POOL = Object.keys(CARDS).filter(
  (id) => CARDS[id].rarity !== 'starter' && !id.endsWith('Reversed'),
);

export function cardDef(instance) {
  const base = CARDS[instance.id];
  if (!instance.up || !base.up) return base;
  return { ...base, ...base.up };
}

export function tideState(tide, oracleBonus = 0) {
  if (tide >= TIDE_FLOOD_AT - oracleBonus) return 'flood';
  if (tide <= TIDE_EBB_AT + oracleBonus) return 'ebb';
  return 'slack';
}

export function tideSurgeActive(def, tide, oracleBonus = 0) {
  return !!def.tide && tideState(tide, oracleBonus) === def.tide;
}
