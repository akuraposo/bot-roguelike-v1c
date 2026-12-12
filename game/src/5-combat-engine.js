// Tideworn Tarot — 5. Run state and the turn-based combat engine.
// Pure rules, no drawing: the renderers read this state, input calls these
// functions. Enemy turns run through a timed queue so each intent is seen
// landing before the next foe moves.

import { makeRng, clamp } from './1-seeded-random.js';
import { CARDS, STARTER_DECK, cardDef, tideSurgeActive } from './2-card-library.js';
import { ENEMIES, encounterFor } from './3-enemy-bestiary.js';
import { generateMap } from './4-run-map.js';
import { hasRelic } from './6-relics-and-rewards.js';

export const PLAYER_POS = { x: 318, y: 330 };
export const ENEMY_SLOTS = [
  { x: 742, y: 338 }, { x: 958, y: 314 }, { x: 1152, y: 346 },
];
export const BOSS_POS = { x: 930, y: 322 };

let uidCounter = 1;
export const makeCardInstance = (id, up = false) => ({ uid: uidCounter++, id, up });

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: 'title', time: 0,
    player: {
      hp: 72, maxHp: 72, gold: 99,
      deck: STARTER_DECK.map((id) => makeCardInstance(id)),
      relics: [],
    },
    map: generateMap(rng), currentNodeId: null, floor: 0,
    combat: null, reward: null, shop: null, event: null, eventOutcome: null,
    score: { kills: 0, goldEarned: 0, cardsPlayed: 0, elites: 0 },
    message: '', messageT: 0, showDeck: false, pickMode: null,
  };
}

function rollIntent(G, enemy) {
  const def = ENEMIES[enemy.kind];
  if (enemy.charging) { enemy.charging = false; return { ...def.chargeHit }; }
  const move = G.rng.weighted(def.moves.map((m) => [m.w, m]));
  return { ...move };
}

export function startCombat(G, node) {
  const kinds = encounterFor(G.rng, node.type, node.row);
  const enemies = kinds.map((kind, i) => {
    const def = ENEMIES[kind];
    const hp = G.rng.int(def.hp[0], def.hp[1]) + (node.row >= 5 && !def.boss ? 6 : 0);
    const pos = def.boss ? BOSS_POS : kinds.length === 1 ? { x: 930, y: 330 } : ENEMY_SLOTS[i];
    return {
      kind, name: def.name, hp, maxHp: hp, block: 0, strength: 0,
      weak: 0, vuln: 0, poison: 0, x: pos.x, y: pos.y,
      flash: 0, lunge: 0, dead: false, charging: false, intent: null,
    };
  });
  const C = {
    nodeType: node.type, row: node.row, enemies,
    drawPile: G.rng.shuffle(G.player.deck.map((c) => makeCardInstance(c.id, c.up))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, block: 0, turn: 0,
    tide: hasRelic(G, 'moonDial') ? 8 : 5, tideDir: 1,
    strength: hasRelic(G, 'whetstone') ? 1 : 0,
    weak: 0, vuln: 0, poison: 0, powers: {},
    phase: 'player', queue: [], queueT: 0, result: null,
    floaters: [], log: [], selectedUid: null, shake: 0,
  };
  if (hasRelic(G, 'brassCompass')) C.block += 6;
  G.combat = C;
  for (const e of enemies) e.intent = rollIntent(G, e);
  logLine(G, node.type === 'boss' ? 'The Oracle opens its eye.' : `${enemies.map((e) => e.name).join(' & ')} block the channel!`);
  startPlayerTurn(G, true);
}

export function logLine(G, text) {
  if (!G.combat) return;
  G.combat.log.push(text);
  if (G.combat.log.length > 4) G.combat.log.shift();
}

export function addFloater(G, x, y, text, color = '#ffe8b3', size = 30) {
  G.combat?.floaters.push({ x, y, text, color, size, t: 0 });
}

function drawCards(G, n) {
  const C = G.combat;
  for (let i = 0; i < n; i++) {
    if (C.hand.length >= 10) return;
    if (!C.drawPile.length) {
      if (!C.discard.length) return;
      C.drawPile = G.rng.shuffle(C.discard);
      C.discard = [];
      logLine(G, 'The discard is reshuffled into the deck.');
    }
    C.hand.push(C.drawPile.pop());
  }
}

function startPlayerTurn(G, first = false) {
  const C = G.combat;
  C.turn++;
  C.phase = 'player';
  if (!first) C.block = 0;
  if (C.powers.hull) C.block += 4;
  C.energy = C.maxEnergy + (first && hasRelic(G, 'bottledStorm') ? 1 : 0);
  if (C.poison > 0) {
    hurtPlayer(G, C.poison, true);
    C.poison = Math.max(0, C.poison - 1);
    if (checkResult(G)) return;
  }
  drawCards(G, 5 + (C.powers.foresight ? 1 : 0) + (first && hasRelic(G, 'captainsLog') ? 2 : 0));
  logLine(G, `Turn ${C.turn} — the tide is ${C.tide >= 7 ? 'FLOODING' : C.tide <= 3 ? 'EBBING' : 'slack'} (${C.tide}/10).`);
}

export function flipCard(G, uid) {
  const C = G.combat;
  const card = C.hand.find((c) => c.uid === uid);
  if (!card || !CARDS[card.id].flip) return false;
  card.id = CARDS[card.id].flip;
  addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 190, 'REVERSED!', '#cdb4f0', 24);
  logLine(G, `You flip the card: now ${CARDS[card.id].name}.`);
  return true;
}

function damageEnemy(G, enemy, raw, isAttack) {
  const C = G.combat;
  let dmg = raw;
  if (isAttack) {
    dmg += C.strength;
    if (C.weak > 0) dmg = Math.floor(dmg * 0.75);
    if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  }
  dmg = Math.max(0, dmg);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  enemy.hp -= dmg - blocked;
  enemy.flash = 0.35;
  addFloater(G, enemy.x, enemy.y - 150, blocked === dmg && dmg > 0 ? 'BLOCKED' : `-${dmg - blocked}`, '#ffd166', 34);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0;
    G.score.kills++;
    addFloater(G, enemy.x, enemy.y - 110, 'SUNK!', '#7bf1d3', 30);
    logLine(G, `${enemy.name} sinks beneath the inverted sea.`);
  }
}

export function hurtPlayer(G, raw, ignoreBlock = false) {
  const C = G.combat;
  let dmg = raw;
  if (!ignoreBlock && C && C.vuln > 0) dmg = Math.floor(dmg * 1.5);
  let through = dmg;
  if (C && !ignoreBlock) {
    const blocked = Math.min(C.block, dmg);
    C.block -= blocked;
    through = dmg - blocked;
  }
  G.player.hp -= through;
  if (C) {
    C.shake = Math.min(10, 3 + through * 0.4);
    addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 170, through > 0 ? `-${through}` : 'BLOCKED', through > 0 ? '#ff7b6b' : '#a8dadc', 34);
  }
  if (G.player.hp <= 0) { G.player.hp = 0; if (C) C.result = 'lost'; }
}

export function playCard(G, uid, targetIndex = -1) {
  const C = G.combat;
  if (!C || C.phase !== 'player' || C.result) return false;
  const idx = C.hand.findIndex((c) => c.uid === uid);
  if (idx < 0) return false;
  const card = C.hand[idx];
  const def = cardDef(card);
  if (def.cost > C.energy) { flashMessage(G, 'Not enough Energy!'); return false; }
  const alive = C.enemies.filter((e) => !e.dead);
  let target = null;
  if (def.target === 'enemy') {
    target = targetIndex >= 0 ? C.enemies[targetIndex] : alive.length === 1 ? alive[0] : null;
    if (!target || target.dead) { C.selectedUid = uid; return 'needsTarget'; }
  }
  C.energy -= def.cost;
  C.hand.splice(idx, 1);
  C.selectedUid = null;
  G.score.cardsPlayed++;

  const surge = tideSurgeActive(def, C.tide, C.powers.oracle ? 2 : 0);
  const fx = { ...def, ...(surge && def.tideBonus ? mergeBonus(def, def.tideBonus) : {}) };
  if (surge) addFloater(G, PLAYER_POS.x + 40, PLAYER_POS.y - 215, def.tide === 'flood' ? 'FLOOD SURGE!' : 'EBB SURGE!', def.tide === 'flood' ? '#4cc9f0' : '#e9c46a', 27);

  const targets = fx.allEnemies ? alive : target ? [target] : [];
  if (fx.dmg) for (const t of targets) for (let h = 0; h < (fx.hits || 1); h++) if (!t.dead) damageEnemy(G, t, fx.dmg, true);
  if (fx.poison) for (const t of targets) { t.poison += fx.poison; addFloater(G, t.x, t.y - 185, `☠ ${fx.poison}`, '#95d95e', 26); }
  if (fx.vuln) for (const t of targets) t.vuln += fx.vuln;
  if (fx.weak && def.type === 'Attack') for (const t of targets) t.weak += fx.weak;
  if (fx.block) { C.block += fx.block; addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 150, `🛡 +${fx.block}`, '#a8dadc', 28); }
  if (fx.heal) { G.player.hp = Math.min(G.player.maxHp, G.player.hp + fx.heal); addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 150, `+${fx.heal} HP`, '#95d95e', 28); }
  if (fx.energy) C.energy += fx.energy;
  if (fx.tideShift) shiftTide(G, fx.tideShift);
  if (fx.power) {
    C.powers[fx.power] = true;
    if (fx.power === 'storm') C.strength += 2;
    logLine(G, `${def.name} takes hold for the battle.`);
  }
  if (fx.draw) drawCards(G, fx.draw);
  logLine(G, `You play ${def.name}${target ? ` on ${target.name}` : ''}.`);

  if (def.type === 'Power' || fx.exhaust) C.exhaust.push(card); else C.discard.push(card);
  checkResult(G);
  return true;
}

function mergeBonus(def, bonus) {
  const out = {};
  for (const [k, v] of Object.entries(bonus)) out[k] = (def[k] || 0) + v;
  return out;
}

export function shiftTide(G, delta) {
  const C = G.combat;
  C.tide = clamp(C.tide + delta, 0, 10);
  if (C.tide >= 10) C.tideDir = -1;
  if (C.tide <= 0) C.tideDir = 1;
}

export function endTurn(G) {
  const C = G.combat;
  if (!C || C.phase !== 'player' || C.result) return;
  C.discard.push(...C.hand);
  C.hand = [];
  C.selectedUid = null;
  C.phase = 'enemy';
  C.queue = C.enemies.filter((e) => !e.dead);
  C.queueT = 0.45;
  logLine(G, 'The sea answers…');
}

function enemyAct(G, enemy) {
  const C = G.combat;
  if (enemy.poison > 0) {
    const tick = enemy.poison + (hasRelic(G, 'venomSac') ? 2 : 0);
    enemy.hp -= tick;
    addFloater(G, enemy.x, enemy.y - 185, `☠ -${tick}`, '#95d95e', 28);
    enemy.poison = Math.max(0, enemy.poison - 1);
    if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; G.score.kills++; logLine(G, `Poison sinks ${enemy.name}.`); return; }
  }
  enemy.block = 0;
  const move = enemy.intent;
  enemy.lunge = 0.4;
  logLine(G, `${enemy.name}: ${move.label}.`);
  const hit = (amt) => {
    let dmg = amt + enemy.strength;
    if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
    hurtPlayer(G, dmg);
  };
  switch (move.kind) {
    case 'attack': hit(move.amt); break;
    case 'multi': for (let i = 0; i < move.hits; i++) hit(move.amt); break;
    case 'block': enemy.block += move.amt; addFloater(G, enemy.x, enemy.y - 150, `🛡 +${move.amt}`, '#a8dadc', 26); break;
    case 'buff':
      enemy.strength += move.strength || 0;
      if (move.block) enemy.block += move.block;
      addFloater(G, enemy.x, enemy.y - 150, `STR +${move.strength || 0}`, '#ff9e6b', 26);
      break;
    case 'debuff':
      C.weak += move.weak || 0; C.vuln += move.vuln || 0;
      addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 190, 'CURSED!', '#cdb4f0', 26);
      break;
    case 'poison': C.poison += move.amt; addFloater(G, PLAYER_POS.x, PLAYER_POS.y - 190, `☠ +${move.amt}`, '#95d95e', 26); break;
    case 'charge': enemy.charging = true; addFloater(G, enemy.x, enemy.y - 200, '⚠ CHARGING!', '#ff7b6b', 30); break;
  }
  if (move.poison && move.kind === 'attack') C.poison += move.poison;
  if (move.weak && move.kind === 'attack') C.weak += move.weak;
  if (enemy.weak > 0) enemy.weak--;
  if (enemy.vuln > 0) enemy.vuln--;
  enemy.intent = rollIntent(G, enemy);
}

function checkResult(G) {
  const C = G.combat;
  if (!C || C.result) return !!C?.result;
  if (G.player.hp <= 0) { C.result = 'lost'; return true; }
  if (C.enemies.every((e) => e.dead)) { C.result = 'won'; return true; }
  return false;
}

export function flashMessage(G, text) { G.message = text; G.messageT = 2.2; }

// Advance timers: floaters, flashes, and the enemy queue.
export function updateCombat(G, dt) {
  const C = G.combat;
  if (!C) return;
  for (const f of C.floaters) f.t += dt;
  C.floaters = C.floaters.filter((f) => f.t < 1.25);
  for (const e of C.enemies) { e.flash = Math.max(0, e.flash - dt); e.lunge = Math.max(0, e.lunge - dt); }
  C.shake = Math.max(0, C.shake - dt * 26);
  if (C.phase !== 'enemy' || C.result) return;
  C.queueT -= dt;
  if (C.queueT > 0) return;
  const next = C.queue.shift();
  if (next && !next.dead) enemyAct(G, next);
  C.queueT = 0.62;
  if (checkResult(G)) return;
  if (!C.queue.length) {
    if (C.weak > 0) C.weak--;
    if (C.vuln > 0) C.vuln--;
    // The tide turns: it swings two steps, bouncing off the gauge ends.
    shiftTide(G, C.tideDir * (2 + (C.powers.moonpull ? 1 : 0)));
    startPlayerTurn(G);
  }
}
