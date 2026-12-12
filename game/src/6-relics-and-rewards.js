// Tideworn Tarot — 6. Relics, rewards, shop stock and mystery events.

import { CARDS, REWARD_POOL } from './2-card-library.js';

export const RELICS = {
  brassCompass: { name: 'Brass Compass', icon: 'compass', text: 'Start each battle with 6 Block.' },
  bottledStorm: { name: 'Bottled Storm', icon: 'storm', text: '+1 Energy on your first turn.' },
  sirenPearl:   { name: 'Siren Pearl', icon: 'pearl', text: 'Heal 6 HP after every battle.' },
  doubloonPurse:{ name: 'Doubloon Purse', icon: 'coin', text: 'Gain 40% more gold.' },
  captainsLog:  { name: 'Captain\u2019s Log', icon: 'book', text: 'Draw 2 extra cards on turn 1.' },
  whetstone:    { name: 'Coral Whetstone', icon: 'coral', text: 'Start each battle with 1 Strength.' },
  krakenHeart:  { name: 'Kraken Heart', icon: 'heart', text: '+14 Max HP. Heal 14 now.' },
  merchantsMark:{ name: 'Merchant\u2019s Mark', icon: 'mark', text: 'Shop prices are 25% lower.' },
  moonDial:     { name: 'Moon Dial', icon: 'moon', text: 'Battles begin at FLOOD tide.' },
  venomSac:     { name: 'Venom Sac', icon: 'vial', text: 'Your Poison deals +2 damage.' },
};

export const hasRelic = (G, id) => G.player.relics.includes(id);

export function randomRelic(rng, owned) {
  const pool = Object.keys(RELICS).filter((id) => !owned.includes(id));
  return pool.length ? rng.pick(pool) : null;
}

export function grantRelic(G, id) {
  if (!id || G.player.relics.includes(id)) return;
  G.player.relics.push(id);
  if (id === 'krakenHeart') {
    G.player.maxHp += 14;
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 14);
  }
}

// One reward card, rarity weighted by where it was earned.
export function rollRewardCard(rng, source) {
  const rarity = source === 'elite' || source === 'boss'
    ? rng.weighted([[2, 'common'], [5, 'uncommon'], [3, 'rare']])
    : rng.weighted([[6, 'common'], [3, 'uncommon'], [1, 'rare']]);
  const pool = REWARD_POOL.filter((id) => CARDS[id].rarity === rarity);
  return rng.pick(pool.length ? pool : REWARD_POOL);
}

export function rollCardChoices(rng, source, count = 3) {
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < 60) {
    const id = rollRewardCard(rng, source);
    if (!out.includes(id)) out.push(id);
  }
  return out;
}

export const CARD_PRICE = { common: 45, uncommon: 75, rare: 130, starter: 30 };

export function shopStock(rng, G) {
  const discount = hasRelic(G, 'merchantsMark') ? 0.75 : 1;
  const cards = rollCardChoices(rng, 'shop', 3).map((id) => ({
    kind: 'card', id, price: Math.round(CARD_PRICE[CARDS[id].rarity] * discount), sold: false,
  }));
  const relics = [];
  let guard = 0;
  while (relics.length < 2 && guard++ < 40) {
    const id = randomRelic(rng, [...G.player.relics, ...relics.map((r) => r.id)]);
    if (!id) break;
    relics.push({ kind: 'relic', id, price: Math.round(150 * discount), sold: false });
  }
  return { cards, relics, removePrice: Math.round(60 * discount), removed: false };
}

// Mystery events: a small story, 2-3 choices, each with a real consequence.
// apply(G, rng) returns the outcome line shown to the player.
export const EVENTS = [
  {
    id: 'drownedShrine', title: 'The Drowned Shrine',
    body: 'A shrine to the Salt Widow stands waist-deep in black water.\nCoins glint in her stone hands.',
    choices: [
      { label: 'Leave an offering (pay 30 gold)', can: (G) => G.player.gold >= 30,
        apply: (G) => { G.player.gold -= 30; G.player.hp = Math.min(G.player.maxHp, G.player.hp + 18); return 'Warmth spreads through you. Healed 18 HP.'; } },
      { label: 'Steal the coins', can: () => true,
        apply: (G, rng) => { const g = rng.int(45, 75); G.player.gold += g; G.player.hp -= 6; return `You pry out ${g} gold. The water bites back: -6 HP.`; } },
      { label: 'Sail on', can: () => true, apply: () => 'The Widow watches you go. Nothing happens.' },
    ],
  },
  {
    id: 'messageBottle', title: 'A Bottle With Your Name',
    body: 'A bottle bobs against the hull. Inside, a tarot card you\nhave never seen — and your own handwriting.',
    choices: [
      { label: 'Take the card', can: () => true,
        apply: (G, rng) => { const id = rollRewardCard(rng, 'elite'); G.player.deck.push({ id, up: false }); return `Added ${CARDS[id].name} to your deck.`; } },
      { label: 'Throw it back', can: () => true,
        apply: (G) => { G.player.hp = Math.min(G.player.maxHp, G.player.hp + 10); return 'Some futures are better unread. Healed 10 HP.'; } },
    ],
  },
  {
    id: 'ghostGambler', title: 'The Ghost Gambler',
    body: '"One hand of cards, fortune-teller. Win, and the pot is\nyours. Lose, and I take a little of your luck."',
    choices: [
      { label: 'Play (50% chance)', can: () => true,
        apply: (G, rng) => rng.chance(0.5)
          ? (G.player.gold += 90, 'A royal flush of drowned kings! +90 gold.')
          : (G.player.hp -= 9, 'He was cheating for a century. -9 HP.') },
      { label: 'Refuse politely', can: () => true, apply: () => 'He shrugs and deals to the empty sea.' },
    ],
  },
  {
    id: 'beachedWhale', title: 'The Beached Leviathan',
    body: 'A whale the size of a chapel lies in the shallows,\nbreathing slowly. Something glitters in its teeth.',
    choices: [
      { label: 'Climb in and search', can: () => true,
        apply: (G, rng) => { const id = randomRelic(rng, G.player.relics); if (id) { grantRelic(G, id); return `You found the ${RELICS[id].name}!`; } G.player.gold += 60; return 'Only gold: +60.'; } },
      { label: 'Push it back to sea', can: () => true,
        apply: (G) => { G.player.maxHp += 6; G.player.hp += 6; return 'It sings as it leaves. +6 Max HP.'; } },
    ],
  },
];
