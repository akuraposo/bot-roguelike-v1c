// Tideworn Tarot — 9. Main loop, input, screen flow and screenshot staging.
// A fortune-teller sails an inverted sea: chart a branching course, fight
// turn-based card battles where the TIDE empowers FLOOD and EBB cards,
// flip tarot cards to their reversed faces, and face THE SUNKEN ORACLE.

import { CARDS } from './2-card-library.js';
import { ENEMIES } from './3-enemy-bestiary.js';
import {
  newRun, startCombat, playCard, flipCard, endTurn, updateCombat,
  makeCardInstance, flashMessage, logLine, ENEMY_SLOTS, BOSS_POS,
} from './5-combat-engine.js';
import {
  RELICS, hasRelic, randomRelic, grantRelic, rollCardChoices, shopStock, EVENTS,
} from './6-relics-and-rewards.js';
import { drawBattle } from './7-render-battle.js';
import {
  drawTitle, drawMap, drawReward, drawShop, drawRest, drawEvent, drawEnd, drawDeckOverlay,
} from './8-render-map-and-cards.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot');

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let G = newRun(seed);
const ui = { mouse: { x: -99, y: -99 }, buttons: [], hoverCardUid: null };
let resultTimer = 0;
let framesRendered = 0;

// ---------- screen flow ----------
function enterNode(nodeId) {
  const node = G.map.byId[nodeId];
  node.visited = true;
  G.currentNodeId = nodeId;
  G.floor = node.row + 1;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') {
    startCombat(G, node);
    G.screen = 'battle';
  } else if (node.type === 'rest') G.screen = 'rest';
  else if (node.type === 'shop') { G.shop = shopStock(G.rng, G); G.screen = 'shop'; }
  else if (node.type === 'event') {
    G.event = G.rng.pick(EVENTS);
    G.eventOutcome = null;
    G.screen = 'event';
  }
}

function combatWon() {
  const C = G.combat;
  if (C.nodeType === 'boss') { G.screen = 'victory'; return; }
  let gold = C.nodeType === 'elite' ? G.rng.int(45, 70) : G.rng.int(18, 34);
  if (hasRelic(G, 'doubloonPurse')) gold = Math.round(gold * 1.4);
  G.player.gold += gold;
  G.score.goldEarned += gold;
  if (hasRelic(G, 'sirenPearl')) G.player.hp = Math.min(G.player.maxHp, G.player.hp + 6);
  let relicLine = '';
  if (C.nodeType === 'elite') {
    G.score.elites++;
    const relic = randomRelic(G.rng, G.player.relics);
    if (relic) { grantRelic(G, relic); relicLine = ` · Relic found: ${RELICS[relic].name}`; }
  }
  G.reward = {
    title: C.nodeType === 'elite' ? 'ELITE SLAIN!' : 'THE CHANNEL IS CLEAR!',
    subtitle: `+${gold} gold${relicLine} — choose a card for your deck:`,
    choices: rollCardChoices(G.rng, C.nodeType),
  };
  G.screen = 'reward';
}

function toMap() { G.screen = 'map'; G.combat = null; }

const ACTIONS = {
  begin: () => { G.screen = 'map'; },
  restart: () => { G = newRun(G.seed + 1); G.screen = 'map'; },
  node: (id) => enterNode(id),
  card: (uid) => { playCard(G, uid); },
  flip: (uid) => { flipCard(G, uid); },
  enemy: (index) => {
    if (G.combat?.selectedUid) playCard(G, G.combat.selectedUid, index);
  },
  endTurn: () => endTurn(G),
  rewardCard: (id) => {
    G.player.deck.push(makeCardInstance(id));
    flashMessage(G, `${CARDS[id].name} added to your deck.`);
    toMap();
  },
  rewardSkip: () => {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + 6);
    toMap();
  },
  buyCard: (i) => {
    const item = G.shop.cards[i];
    if (item.sold || G.player.gold < item.price) return;
    G.player.gold -= item.price; item.sold = true;
    G.player.deck.push(makeCardInstance(item.id));
  },
  buyRelic: (i) => {
    const item = G.shop.relics[i];
    if (item.sold || G.player.gold < item.price) return;
    G.player.gold -= item.price; item.sold = true;
    grantRelic(G, item.id);
  },
  removeCard: () => { G.pickMode = 'remove'; },
  restHeal: () => {
    G.player.hp = Math.min(G.player.maxHp, G.player.hp + Math.round(G.player.maxHp * 0.3));
    toMap();
  },
  restUpgrade: () => { G.pickMode = 'upgrade'; },
  upgradePick: (i) => {
    G.player.deck[i].up = true;
    G.pickMode = null;
    toMap();
  },
  removePick: (i) => {
    G.player.gold -= G.shop.removePrice;
    G.shop.removed = true;
    G.player.deck.splice(i, 1);
    G.pickMode = null;
  },
  eventChoice: (i) => {
    const choice = G.event.choices[i];
    if (!choice.can(G)) return;
    G.eventOutcome = choice.apply(G, G.rng);
    if (G.player.hp <= 0) { G.player.hp = 0; G.screen = 'gameover'; }
  },
  leave: () => toMap(),
  deck: () => { G.showDeck = !G.showDeck; },
  mapView: () => { G.mapView = !G.mapView; },
  closeOverlay: () => { G.showDeck = false; G.pickMode = null; },
};

// ---------- input ----------
function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (1280 / rect.width),
    y: (event.clientY - rect.top) * (720 / rect.height),
  };
}
canvas.addEventListener('mousemove', (e) => { ui.mouse = toGameCoords(e); });
canvas.addEventListener('click', (e) => {
  const { x, y } = toGameCoords(e);
  for (let i = ui.buttons.length - 1; i >= 0; i--) {
    const b = ui.buttons[i];
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      ACTIONS[b.action]?.(b.data);
      return;
    }
  }
  if (G.combat) G.combat.selectedUid = null;
});
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  const C = G.combat;
  if (e.key === 'Enter' && G.screen === 'title') ACTIONS.begin();
  else if (e.key === 'Enter' && (G.screen === 'victory' || G.screen === 'gameover')) ACTIONS.restart();
  else if ((e.code === 'Space' || e.key === 'e' || e.key === 'E') && G.screen === 'battle') endTurn(G);
  else if ((e.key === 'f' || e.key === 'F') && C && ui.hoverCardUid) flipCard(G, ui.hoverCardUid);
  else if (e.key === 'd' || e.key === 'D') G.showDeck = !G.showDeck;
  else if (e.key === 'Escape') {
    if (C) C.selectedUid = null;
    G.showDeck = false; G.pickMode = null; G.mapView = false;
  } else if (/^[1-9]$/.test(e.key) && G.screen === 'battle' && C) {
    const card = C.hand[Number(e.key) - 1];
    if (card) playCard(G, card.uid);
  }
});

// ---------- screenshot staging (?shot=play|map|reward|title|boss) ----------
function stagedEnemy(kind, hp, intent, slot) {
  const def = ENEMIES[kind];
  const pos = def.boss ? BOSS_POS : ENEMY_SLOTS[slot];
  return {
    kind, name: def.name, hp, maxHp: def.hp[1], block: 0, strength: 0,
    weak: 0, vuln: 0, poison: 0, x: pos.x, y: pos.y,
    flash: 0, lunge: 0, dead: false, charging: intent.kind === 'charge', intent,
  };
}

function stageShot(name) {
  G.player.relics = ['sirenPearl', 'moonDial', 'whetstone'];
  G.player.gold = 143;
  if (name === 'title') { G.screen = 'title'; return; }
  if (name === 'map') {
    G.floor = 4; G.player.hp = 51;
    let node = G.map.rows[0][1];
    for (let r = 0; r < 4; r++) {
      node.visited = true; G.currentNodeId = node.id;
      if (r < 3) node = G.map.byId[node.next[0]];
    }
    G.screen = 'map';
    return;
  }
  if (name === 'reward') {
    G.floor = 5; G.player.hp = 47;
    G.player.relics.push('bottledStorm');
    G.reward = {
      title: 'ELITE SLAIN!',
      subtitle: '+64 gold · Relic found: Bottled Storm — choose a card for your deck:',
      choices: ['tsunami', 'sunkenOracle', 'maelstrom'],
    };
    G.screen = 'reward';
    return;
  }
  // play / boss: a rich mid-battle tableau
  G.floor = name === 'boss' ? 9 : 4;
  G.player.hp = name === 'boss' ? 41 : 58;
  for (const id of ['twinCurrents', 'floodgate', 'krakenGrip', 'reading']) G.player.deck.push(makeCardInstance(id));
  startCombat(G, { type: name === 'boss' ? 'boss' : 'battle', row: G.floor - 1 });
  const C = G.combat;
  C.enemies = name === 'boss'
    ? [stagedEnemy('sunkenOracle', 121, { kind: 'charge', label: 'The Deep Inhales…' }, 0)]
    : [
        stagedEnemy('reefSiren', 27, { kind: 'attack', amt: 8, label: 'Siren Shriek' }, 0),
        stagedEnemy('hermitCrab', 38, { kind: 'block', amt: 12, label: 'Shell Up' }, 1),
        stagedEnemy('ghostCaptain', 31, { kind: 'buff', strength: 2, label: 'Rally the Drowned' }, 2),
      ];
  C.enemies[0].vuln = 2;
  if (C.enemies[1]) C.enemies[1].poison = 4;
  C.hand = ['ninthWave', 'saltWidow', 'floodgate', 'twinCurrents', 'drownedBell'].map((id) => makeCardInstance(id));
  C.drawPile = C.drawPile.slice(0, 7);
  C.discard = ['saltCut', 'canvasGuard', 'ebbLantern', 'saltCut'].map((id) => makeCardInstance(id));
  C.energy = 3; C.block = 9; C.turn = 3;
  C.tide = name === 'boss' ? 2 : 8;
  C.tideDir = name === 'boss' ? 1 : -1;
  C.log = ['Ghost Captain: Rally the Drowned.', 'You play Brine Vial on Giant Hermit Crab.', 'Turn 3 — the tide is FLOODING (8/10).'];
  if (name === 'boss') C.log = ['THE SUNKEN ORACLE: Three Fates.', 'You play Floodgate.', 'Turn 4 — the tide is EBBING (2/10).'];
  C.floaters = [{ x: C.enemies[0].x + 66, y: C.enemies[0].y - 84, text: '-12', color: '#ffd166', size: 34, t: 0.25 }];
  G.screen = 'battle';
}
if (shot) stageShot(shot);

// ---------- state snapshot for tooling / playtests ----------
function snapshot() {
  const C = G.combat;
  return {
    screen: G.screen, seed: G.seed, floor: G.floor,
    hp: G.player.hp, maxHp: G.player.maxHp, gold: G.player.gold,
    deckSize: G.player.deck.length, relics: [...G.player.relics],
    combat: C ? {
      energy: C.energy, tide: C.tide, turn: C.turn, phase: C.phase, block: C.block,
      hand: C.hand.map((c) => c.id), draw: C.drawPile.length, discard: C.discard.length,
      enemies: C.enemies.map((e) => ({ name: e.name, hp: e.hp, intent: e.intent.kind, dead: e.dead })),
      result: C.result,
    } : null,
    buttons: ui.buttons.map((b) => ({ action: b.action, x: Math.round(b.x + b.w / 2), y: Math.round(b.y + b.h / 2), data: b.data })),
  };
}

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  G.time += dt;
  if (G.messageT > 0) G.messageT -= dt;
  if (G.screen === 'battle' && G.combat) {
    updateCombat(G, dt);
    if (G.combat.result && !shot) {
      resultTimer += dt;
      if (resultTimer > 1.15) {
        resultTimer = 0;
        if (G.combat.result === 'won') combatWon();
        else G.screen = 'gameover';
      }
    }
  }
  ui.buttons = [];
  if (G.mapView && G.screen !== 'map' && G.screen !== 'title') drawMap(ctx, G, ui, true);
  else if (G.screen === 'title') drawTitle(ctx, G, ui);
  else if (G.screen === 'map') drawMap(ctx, G, ui);
  else if (G.screen === 'battle') drawBattle(ctx, G, ui);
  else if (G.screen === 'reward') drawReward(ctx, G, ui);
  else if (G.screen === 'shop') drawShop(ctx, G, ui);
  else if (G.screen === 'rest') drawRest(ctx, G, ui);
  else if (G.screen === 'event') drawEvent(ctx, G, ui);
  else if (G.screen === 'victory') drawEnd(ctx, G, ui, true);
  else if (G.screen === 'gameover') drawEnd(ctx, G, ui, false);
  if (G.pickMode === 'upgrade') drawDeckOverlay(ctx, G, ui, 'Choose a card to UPGRADE ✦', 'upgradePick');
  else if (G.pickMode === 'remove') drawDeckOverlay(ctx, G, ui, 'Choose a card to REMOVE ✂', 'removePick');
  else if (G.showDeck) drawDeckOverlay(ctx, G, ui, `Your Deck — ${G.player.deck.length} cards`, null);
  window.__gameState = snapshot();
  if (shot && ++framesRendered >= 4) window.__shotReady = true;
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
