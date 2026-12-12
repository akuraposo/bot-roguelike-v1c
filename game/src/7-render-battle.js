// Tideworn Tarot — 7. The battle scene: ship deck, tide gauge, the
// fortune-teller, procedural sea-monsters with readable intent badges,
// and the fanned hand of tarot cards.

import { cardDef } from './2-card-library.js';
import { ENEMIES } from './3-enemy-bestiary.js';
import { PLAYER_POS } from './5-combat-engine.js';
import { PAL, SERIF, SANS, rr, label, drawSeaBackdrop, drawCardFace, drawButton, drawTopBar } from './8-render-map-and-cards.js';

export function drawBattle(ctx, G, ui) {
  const C = G.combat;
  ctx.save();
  if (C.shake > 0.2) ctx.translate(Math.sin(G.time * 83) * C.shake, Math.cos(G.time * 97) * C.shake * 0.6);
  drawSeaBackdrop(ctx, G);
  drawDeckPlatform(ctx, G);
  drawTideGauge(ctx, G);
  drawFortuneTeller(ctx, G);
  for (const [i, enemy] of C.enemies.entries()) if (!enemy.dead) drawEnemy(ctx, G, ui, enemy, i);
  drawPlayerPlate(ctx, G);
  drawCombatLog(ctx, G);
  drawHandAndControls(ctx, G, ui);
  // floating combat text
  for (const f of C.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.25);
    label(ctx, f.text, f.x, f.y - f.t * 56, f.size, f.color);
    ctx.globalAlpha = 1;
  }
  if (C.selectedUid) label(ctx, 'Choose a target — click an enemy (Esc to cancel)', 640, 84, 22, PAL.gold);
  if (G.messageT > 0) {
    rr(ctx, 490, 96, 300, 46, 12); ctx.fillStyle = 'rgba(120,30,20,0.92)'; ctx.fill();
    label(ctx, G.message, 640, 120, 21, PAL.cream);
  }
  ctx.restore();
  drawTopBar(ctx, G, ui);
}

function drawDeckPlatform(ctx, G) {
  // wooden deck planks the duel is fought on
  ctx.beginPath();
  ctx.moveTo(70, 428); ctx.lineTo(1230, 428); ctx.lineTo(1280, 502); ctx.lineTo(20, 502); ctx.closePath();
  ctx.fillStyle = '#5a3d26'; ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,10,0.55)'; ctx.lineWidth = 3;
  for (let i = 0; i < 9; i++) {
    const y = 436 + i * 8;
    ctx.beginPath(); ctx.moveTo(60 - i * 4, y); ctx.lineTo(1240 + i * 4, y); ctx.stroke();
  }
  ctx.fillStyle = '#7a5636'; ctx.fillRect(70, 416, 1160, 14);
  // mast + rigging behind the player, lantern swinging
  ctx.fillStyle = '#3d2a1a'; ctx.fillRect(196, 92, 12, 330);
  ctx.strokeStyle = 'rgba(232,213,163,0.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(202, 100); ctx.lineTo(96, 420); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(202, 100); ctx.lineTo(430, 420); ctx.stroke();
  const sway = Math.sin(G.time * 1.7) * 10;
  ctx.beginPath(); ctx.moveTo(202, 150); ctx.lineTo(202 + sway, 206); ctx.stroke();
  const glow = ctx.createRadialGradient(202 + sway, 222, 2, 202 + sway, 222, 74);
  glow.addColorStop(0, 'rgba(255,209,102,0.85)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(202 + sway, 222, 74, 0, Math.PI * 2); ctx.fill();
  rr(ctx, 190 + sway, 206, 24, 32, 5); ctx.fillStyle = '#2b2d42'; ctx.fill();
  rr(ctx, 195 + sway, 212, 14, 20, 3); ctx.fillStyle = PAL.gold; ctx.fill();
  // tentacle curling over the rail on the right
  ctx.strokeStyle = '#8e5a7a'; ctx.lineWidth = 17; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(1268, 478);
  ctx.quadraticCurveTo(1218, 392 + Math.sin(G.time * 1.3) * 8, 1246, 322);
  ctx.quadraticCurveTo(1262, 280, 1224, 268); ctx.stroke();
  ctx.fillStyle = '#e8c8d8';
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(1244 - i * 2, 448 - i * 30, 5.5, 0, Math.PI * 2); ctx.fill(); }
}

// The signature TIDE gauge: flood zone up top, ebb zone below.
function drawTideGauge(ctx, G) {
  const C = G.combat;
  const x = 30, y = 150, w = 46, h = 300;
  label(ctx, 'TIDE', x + w / 2, y - 34, 19, PAL.sand, 'center', SERIF);
  label(ctx, C.tideDir > 0 ? '▲ rising' : '▼ falling', x + w / 2, y - 12, 14, PAL.aqua);
  rr(ctx, x, y, w, h, 14); ctx.fillStyle = 'rgba(4,30,40,0.85)'; ctx.fill();
  // flood / ebb zones
  ctx.save(); rr(ctx, x, y, w, h, 14); ctx.clip();
  ctx.fillStyle = 'rgba(76,201,240,0.30)'; ctx.fillRect(x, y, w, h * 0.3);
  ctx.fillStyle = 'rgba(233,196,106,0.30)'; ctx.fillRect(x, y + h * 0.7, w, h * 0.3);
  const fillH = (C.tide / 10) * h;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#0e6a72'); grad.addColorStop(1, PAL.aqua);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.moveTo(x, y + h);
  for (let px = 0; px <= w; px += 6) ctx.lineTo(x + px, y + h - fillH + Math.sin(px * 0.3 + G.time * 5) * 3.5);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  ctx.restore();
  rr(ctx, x, y, w, h, 14); ctx.lineWidth = 3; ctx.strokeStyle = PAL.sand; ctx.stroke();
  label(ctx, 'FLOOD', x + w + 38, y + h * 0.15, 15, C.tide >= 7 ? PAL.aqua : 'rgba(160,200,210,0.7)');
  label(ctx, 'EBB', x + w + 30, y + h * 0.85, 15, C.tide <= 3 ? PAL.gold : 'rgba(200,190,160,0.7)');
  // big current value
  ctx.beginPath(); ctx.arc(x + w / 2, y + h + 34, 27, 0, Math.PI * 2);
  ctx.fillStyle = C.tide >= 7 ? '#12707e' : C.tide <= 3 ? '#8a6d1f' : '#3a4a50'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PAL.sand; ctx.stroke();
  label(ctx, String(C.tide), x + w / 2, y + h + 36, 30, PAL.cream);
}

function drawFortuneTeller(ctx, G) {
  const { x, y } = PLAYER_POS;
  const bob = Math.sin(G.time * 2) * 4;
  ctx.save(); ctx.translate(x, y + bob);
  ctx.beginPath(); ctx.ellipse(0, 96 - bob, 74, 15, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  // cloak
  ctx.beginPath(); ctx.moveTo(0, -108);
  ctx.quadraticCurveTo(58, -60, 66, 92); ctx.quadraticCurveTo(0, 108, -66, 92);
  ctx.quadraticCurveTo(-58, -60, 0, -108); ctx.closePath();
  const cloak = ctx.createLinearGradient(0, -110, 0, 100);
  cloak.addColorStop(0, '#14666e'); cloak.addColorStop(1, '#07303c');
  ctx.fillStyle = cloak; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.stroke();
  // star pattern on the cloak
  ctx.fillStyle = 'rgba(255,209,102,0.8)';
  for (const [sx, sy] of [[-30, 30], [24, 52], [-8, 74], [34, -6], [-38, -22]]) label(ctx, '✦', sx, sy, 15, 'rgba(255,209,102,0.85)');
  // coral scarf
  ctx.beginPath(); ctx.moveTo(-30, -52); ctx.quadraticCurveTo(0, -34, 30, -52);
  ctx.quadraticCurveTo(26, -18, 8, -2); ctx.quadraticCurveTo(-6, -22, -30, -52); ctx.closePath();
  ctx.fillStyle = PAL.coral; ctx.fill();
  // face + wide sailor-fortune hat
  ctx.beginPath(); ctx.arc(0, -84, 29, 0, Math.PI * 2); ctx.fillStyle = '#e8c39a'; ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -104, 56, 14, -0.06, 0, Math.PI * 2); ctx.fillStyle = '#2b2d42'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(-30, -104); ctx.quadraticCurveTo(-24, -148, 6, -150);
  ctx.quadraticCurveTo(34, -146, 30, -104); ctx.closePath(); ctx.fillStyle = '#34375a'; ctx.fill();
  label(ctx, '☾', 2, -126, 24, PAL.gold);
  ctx.fillStyle = '#22303a';
  ctx.beginPath(); ctx.arc(-10, -88, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(11, -88, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a4a3a'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(1, -76, 8, 0.25, Math.PI - 0.25); ctx.stroke();
  // crystal ball in the left hand, fanned cards in the right
  const glow = ctx.createRadialGradient(-62, -18, 2, -62, -18, 52);
  glow.addColorStop(0, 'rgba(124,220,240,0.95)'); glow.addColorStop(1, 'rgba(124,220,240,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-62, -18, 52, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-62, -18, 24, 0, Math.PI * 2); ctx.fillStyle = '#bdeffc'; ctx.fill();
  label(ctx, '🌊', -62, -16, 24, '#0e6a72');
  for (let i = -1; i <= 1; i++) {
    ctx.save(); ctx.translate(58, -26); ctx.rotate(i * 0.34);
    rr(ctx, -17, -52, 34, 52, 5); ctx.fillStyle = PAL.parchment; ctx.fill();
    ctx.strokeStyle = PAL.coral; ctx.lineWidth = 2.5; ctx.stroke();
    label(ctx, '✦', 0, -26, 20, PAL.purple);
    ctx.restore();
  }
  ctx.restore();
  // block bubble
  if (G.combat.block > 0) {
    ctx.beginPath(); ctx.arc(x, y - 16, 104, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(168,218,220,0.75)'; ctx.lineWidth = 4; ctx.setLineDash([14, 10]); ctx.stroke(); ctx.setLineDash([]);
  }
}

function drawPlayerPlate(ctx, G) {
  const C = G.combat, p = G.player;
  const x = PLAYER_POS.x - 92, y = PLAYER_POS.y + 100;
  rr(ctx, x, y, 184, 30, 9); ctx.fillStyle = 'rgba(4,30,40,0.88)'; ctx.fill();
  rr(ctx, x + 4, y + 4, 176 * Math.max(0, p.hp / p.maxHp), 22, 7);
  ctx.fillStyle = p.hp <= p.maxHp * 0.3 ? '#c1442a' : '#d1495b'; ctx.fill();
  label(ctx, `♥ ${p.hp}/${p.maxHp}`, PLAYER_POS.x, y + 16, 19, PAL.cream);
  const chips = [];
  if (C.block > 0) chips.push([`BLOCK ${C.block}`, '#12707e']);
  if (C.strength > 0) chips.push([`STR ${C.strength}`, '#c1442a']);
  if (C.weak > 0) chips.push([`Weak ${C.weak}`, '#7b5ea7']);
  if (C.vuln > 0) chips.push([`Vuln ${C.vuln}`, '#9d4edd']);
  if (C.poison > 0) chips.push([`☠ ${C.poison}`, '#5a8a3a']);
  for (const name of Object.keys(C.powers)) chips.push([`✦ ${name}`, '#5e4785']);
  chips.forEach(([text, color], i) => {
    const cx = PLAYER_POS.x - (chips.length - 1) * 52 + i * 104;
    rr(ctx, cx - 48, y + 33, 96, 23, 11); ctx.fillStyle = color; ctx.fill();
    label(ctx, text, cx, y + 45, 14.5, PAL.cream);
  });
}

function intentText(move) {
  switch (move.kind) {
    case 'attack': return [`⚔ ${move.amt}`, '#c1442a'];
    case 'multi': return [`⚔ ${move.amt}×${move.hits}`, '#c1442a'];
    case 'block': return [`🛡 ${move.amt}`, '#12707e'];
    case 'buff': return [`↑ STR+${move.strength || 0}`, '#b8860b'];
    case 'debuff': return ['↓ CURSE', '#7b5ea7'];
    case 'poison': return [`☠ ${move.amt}`, '#5a8a3a'];
    case 'charge': return ['⚠ CHARGING', '#9d0208'];
    default: return ['?', '#555'];
  }
}

function drawEnemy(ctx, G, ui, enemy, index) {
  const def = ENEMIES[enemy.kind];
  const lungeX = enemy.lunge > 0 ? -Math.sin((0.4 - enemy.lunge) / 0.4 * Math.PI) * 46 : 0;
  const bob = Math.sin(G.time * 2.2 + index * 1.7) * 5;
  const x = enemy.x + lungeX, y = enemy.y + bob;
  const s = def.scale;
  ctx.beginPath(); ctx.ellipse(enemy.x, enemy.y + 96 * s, 72 * s, 14, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fill();
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  drawMonsterBody(ctx, G, enemy.kind, def.hue);
  if (enemy.flash > 0) {
    ctx.globalAlpha = enemy.flash * 1.8;
    ctx.beginPath(); ctx.arc(0, -20, 78, 0, Math.PI * 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  // name + intent badge (big and readable — the planning layer)
  const nameY = Math.max(88, enemy.y - 142 * s - 46);
  label(ctx, enemy.name, enemy.x, nameY, def.boss ? 27 : 20, def.boss ? PAL.gold : PAL.cream, 'center', SERIF, 'bold', true);
  const [text, color] = intentText(enemy.intent);
  const pulse = enemy.intent.kind === 'charge' ? 1 + Math.sin(G.time * 7) * 0.09 : 1;
  rr(ctx, enemy.x - 66 * pulse, nameY + 16, 132 * pulse, 40, 20);
  ctx.fillStyle = color; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PAL.parchment; ctx.stroke();
  label(ctx, text, enemy.x, nameY + 37, 23, PAL.cream);
  label(ctx, enemy.intent.label, enemy.x, nameY + 68, 14.5, 'rgba(253,243,216,0.95)', 'center', SANS, 'italic', true);
  // HP bar + block + status chips
  const bw = def.boss ? 260 : 156, bx = enemy.x - bw / 2, by = Math.min(enemy.y + 104 * s, 424);
  rr(ctx, bx, by, bw, 26, 9); ctx.fillStyle = 'rgba(4,30,40,0.9)'; ctx.fill();
  rr(ctx, bx + 3, by + 3, (bw - 6) * Math.max(0, enemy.hp / enemy.maxHp), 20, 7);
  ctx.fillStyle = '#d1495b'; ctx.fill();
  label(ctx, `${enemy.hp}/${enemy.maxHp}`, enemy.x, by + 14, 17, PAL.cream);
  const chips = [];
  if (enemy.block > 0) chips.push([`BLOCK ${enemy.block}`, '#12707e']);
  if (enemy.strength > 0) chips.push([`STR ${enemy.strength}`, '#c1442a']);
  if (enemy.weak > 0) chips.push([`Weak ${enemy.weak}`, '#7b5ea7']);
  if (enemy.vuln > 0) chips.push([`Vuln ${enemy.vuln}`, '#9d4edd']);
  if (enemy.poison > 0) chips.push([`☠ ${enemy.poison}`, '#5a8a3a']);
  chips.forEach(([t, c], i) => {
    const cx = enemy.x - (chips.length - 1) * 44 + i * 88;
    rr(ctx, cx - 40, by + 30, 80, 24, 12); ctx.fillStyle = c; ctx.fill();
    label(ctx, t, cx, by + 43, 14.5, PAL.cream);
  });
  if (G.combat.selectedUid) {
    ctx.beginPath(); ctx.arc(enemy.x, enemy.y - 16, 96 * s, 0, Math.PI * 2);
    ctx.strokeStyle = PAL.coral; ctx.lineWidth = 4; ctx.setLineDash([12, 9]); ctx.stroke(); ctx.setLineDash([]);
  }
  ui.buttons.push({ x: enemy.x - 84 * s, y: enemy.y - 120 * s, w: 168 * s, h: 230 * s, action: 'enemy', data: index });
}

// Stylised procedural monsters — one silhouette per species.
function drawMonsterBody(ctx, G, kind, hue) {
  ctx.lineCap = 'round';
  const eye = (x, y, r = 5) => { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = '#1d1d2b'; ctx.fill(); };
  switch (kind) {
    case 'reefSiren': {
      ctx.beginPath(); ctx.moveTo(0, -52); ctx.quadraticCurveTo(40, 6, 22, 66);
      ctx.quadraticCurveTo(52, 84, 30, 96); ctx.quadraticCurveTo(0, 76, -30, 96);
      ctx.quadraticCurveTo(-52, 84, -22, 66); ctx.quadraticCurveTo(-40, 6, 0, -52); ctx.closePath();
      ctx.fillStyle = '#1b998b'; ctx.fill();
      ctx.strokeStyle = hue; ctx.lineWidth = 11;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 13, -90); ctx.quadraticCurveTo(i * 26, -38, i * 19, 8); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(0, -66, 25, 0, Math.PI * 2); ctx.fillStyle = '#f2c9a4'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -80, 25, Math.PI * 1.05, Math.PI * 1.95); ctx.lineTo(0, -80); ctx.closePath(); ctx.fillStyle = hue; ctx.fill();
      ctx.fillStyle = '#1b998b';
      ctx.beginPath(); ctx.ellipse(-44, 6, 20, 10, -0.7, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(44, 6, 20, 10, 0.7, 0, Math.PI * 2); ctx.fill();
      eye(-9, -68); eye(9, -68);
      ctx.strokeStyle = '#8a4a3a'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, -56, 7, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'hermitCrab': {
      ctx.beginPath(); ctx.arc(6, -6, 62, Math.PI * 0.95, Math.PI * 2.05); ctx.closePath();
      ctx.fillStyle = hue; ctx.fill();
      ctx.strokeStyle = '#a85a28'; ctx.lineWidth = 6;
      for (const r of [46, 30, 15]) { ctx.beginPath(); ctx.arc(6, -6, r, Math.PI, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#e88a4a';
      ctx.beginPath(); ctx.ellipse(-62, 26, 30, 22, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(70, 34, 22, 16, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = hue; ctx.lineWidth = 8;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.moveTo(-44 + i * 8, 52); ctx.lineTo(-72 + i * 10, 92); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(48 - i * 8, 52); ctx.lineTo(76 - i * 10, 92); ctx.stroke();
      }
      ctx.strokeStyle = '#7a3f16'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(-14, -40); ctx.lineTo(-22, -78); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(16, -42); ctx.lineTo(26, -80); ctx.stroke();
      ctx.beginPath(); ctx.arc(-23, -84, 10, 0, Math.PI * 2); ctx.fillStyle = '#fdf3d8'; ctx.fill();
      ctx.beginPath(); ctx.arc(27, -86, 10, 0, Math.PI * 2); ctx.fill();
      eye(-23, -84, 5); eye(27, -86, 5);
      break;
    }
    case 'ghostCaptain': case 'admiralWraith': {
      ctx.globalAlpha = 0.92;
      ctx.beginPath(); ctx.moveTo(0, -78); ctx.quadraticCurveTo(52, -40, 44, 40);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(34 - i * 22, 78, 22 - i * 22, 44);
      ctx.quadraticCurveTo(-52, -40, 0, -78); ctx.closePath();
      ctx.fillStyle = kind === 'admiralWraith' ? '#d8f3f5' : '#a8dadc'; ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#2b2d42';
      ctx.beginPath(); ctx.ellipse(0, -84, 52, 13, 0, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-30, -84); ctx.quadraticCurveTo(0, -126, 30, -84); ctx.closePath(); ctx.fill();
      label(ctx, '☠', 0, -98, 26, PAL.cream);
      eye(-14, -52, 6); eye(14, -52, 6);
      ctx.strokeStyle = '#457b9d'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, -32, 12, 0.3, Math.PI - 0.3); ctx.stroke();
      ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(46, 6); ctx.quadraticCurveTo(86, -24, 92, -62); ctx.stroke();
      break;
    }
    case 'tideWitch': case 'drownedPriest': {
      ctx.beginPath(); ctx.moveTo(0, -84); ctx.quadraticCurveTo(48, -30, 54, 90);
      ctx.lineTo(-54, 90); ctx.quadraticCurveTo(-48, -30, 0, -84); ctx.closePath();
      ctx.fillStyle = hue; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -58, 24, 0, Math.PI * 2); ctx.fillStyle = '#cfe8d8'; ctx.fill();
      if (kind === 'tideWitch') {
        ctx.beginPath(); ctx.moveTo(-42, -76); ctx.lineTo(42, -76); ctx.lineTo(8, -138); ctx.closePath();
        ctx.fillStyle = '#3a2a5a'; ctx.fill();
      } else {
        label(ctx, '🔔', 0, -96, 40, PAL.gold);
      }
      eye(-9, -60); eye(9, -60);
      ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(48, 88); ctx.lineTo(62, -64); ctx.stroke();
      ctx.beginPath(); ctx.arc(64, -76, 13, 0, Math.PI * 2); ctx.fillStyle = PAL.aqua; ctx.fill();
      break;
    }
    case 'lanternEel': {
      ctx.strokeStyle = '#2a7a5e'; ctx.lineWidth = 30;
      ctx.beginPath(); ctx.moveTo(-66, 70);
      ctx.quadraticCurveTo(-30, -6 + Math.sin(G.time * 3) * 10, 8, 26);
      ctx.quadraticCurveTo(40, 52, 52, -6); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(56, -18, 26, 20, -0.4, 0, Math.PI * 2); ctx.fillStyle = '#35a07a'; ctx.fill();
      eye(64, -26, 5);
      ctx.strokeStyle = '#1d5a44'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(40, -34); ctx.quadraticCurveTo(20, -74, -6, -78); ctx.stroke();
      const glow = ctx.createRadialGradient(-12, -78, 2, -12, -78, 46);
      glow.addColorStop(0, 'rgba(255,230,150,0.95)'); glow.addColorStop(1, 'rgba(255,230,150,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-12, -78, 46, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(-12, -78, 11, 0, Math.PI * 2); ctx.fillStyle = '#ffe69a'; ctx.fill();
      break;
    }
    case 'barnacleKnight': {
      rr(ctx, -44, -58, 88, 128, 26); ctx.fillStyle = hue; ctx.fill();
      ctx.strokeStyle = '#3d6a58'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -84, 34, Math.PI, 0); ctx.closePath(); ctx.fillStyle = '#6fae97'; ctx.fill();
      ctx.fillStyle = '#1d2b33'; ctx.fillRect(-26, -84, 52, 9);
      ctx.fillStyle = '#e8d5a3';
      for (const [bx, by] of [[-30, -20], [26, 6], [-14, 38], [32, -38]]) {
        ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(bx, by, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#8a7a55'; ctx.fill(); ctx.fillStyle = '#e8d5a3';
      }
      ctx.strokeStyle = '#3d6a58'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(48, -20); ctx.lineTo(84, 44); ctx.stroke();
      ctx.strokeStyle = '#5a6a70'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(84, 44); ctx.lineTo(84, -52); ctx.stroke();
      ctx.beginPath(); ctx.arc(84, -60, 13, 0, Math.PI * 2); ctx.stroke();
      break;
    }
    case 'kelpHorror': {
      for (let i = -3; i <= 3; i++) {
        ctx.strokeStyle = i % 2 ? '#1f7a5e' : hue; ctx.lineWidth = 15;
        ctx.beginPath(); ctx.moveTo(i * 20, 92);
        ctx.quadraticCurveTo(i * 30 + Math.sin(G.time * 2 + i) * 14, 0, i * 16, -72 - Math.abs(i) * -8);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, -34, 42, 36, 0, 0, Math.PI * 2); ctx.fillStyle = '#14532d'; ctx.fill();
      eye(-16, -44, 7); eye(16, -44, 7);
      ctx.fillStyle = PAL.cream;
      for (let i = 0; i < 5; i++) {
        ctx.beginPath(); ctx.moveTo(-26 + i * 13, -16); ctx.lineTo(-20 + i * 13, -2); ctx.lineTo(-14 + i * 13, -16); ctx.closePath(); ctx.fill();
      }
      break;
    }
    case 'motherOfPearls': {
      ctx.beginPath(); ctx.arc(0, 26, 82, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath();
      ctx.fillStyle = '#c97b8a'; ctx.fill();
      ctx.strokeStyle = '#a85a6a'; ctx.lineWidth = 6;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(i * 24, -52 + Math.abs(i) * 9); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(0, 34, 76, 40, 0, 0, Math.PI * 2); ctx.fillStyle = '#f7dbe0'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 8, 34, 0, Math.PI * 2);
      const pearl = ctx.createRadialGradient(-12, -6, 4, 0, 8, 36);
      pearl.addColorStop(0, '#ffffff'); pearl.addColorStop(1, '#d8b8d8');
      ctx.fillStyle = pearl; ctx.fill();
      eye(-11, 2, 5.5); eye(11, 2, 5.5);
      ctx.strokeStyle = '#a85a6a'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(0, 16, 9, 0.3, Math.PI - 0.3); ctx.stroke();
      break;
    }
    case 'sunkenOracle': {
      // a colossal eye ringed by tentacles and a drowned halo
      ctx.strokeStyle = '#8e5a7a'; ctx.lineWidth = 15;
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2 + Math.sin(G.time * 1.4 + i) * 0.08;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 52, Math.sin(a) * 44);
        ctx.quadraticCurveTo(Math.cos(a) * 104, Math.sin(a) * 88, Math.cos(a + 0.5) * 118, Math.sin(a + 0.5) * 100);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.ellipse(0, 0, 84, 58, 0, 0, Math.PI * 2); ctx.fillStyle = '#fdf3d8'; ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#b39b5e'; ctx.stroke();
      const iris = ctx.createRadialGradient(0, 0, 4, 0, 0, 42);
      iris.addColorStop(0, '#ffd166'); iris.addColorStop(0.6, '#e4572e'); iris.addColorStop(1, '#7a1f10');
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); ctx.fillStyle = iris; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 30, 0, 0, Math.PI * 2); ctx.fillStyle = '#14081c'; ctx.fill();
      ctx.beginPath(); ctx.arc(-14, -16, 8, 0, Math.PI * 2); ctx.fillStyle = 'rgba(255,255,255,0.85)'; ctx.fill();
      label(ctx, '✦', 0, -96, 34, PAL.gold);
      break;
    }
    default:
      ctx.beginPath(); ctx.arc(0, 0, 56, 0, Math.PI * 2); ctx.fillStyle = hue; ctx.fill();
      eye(-16, -12, 7); eye(16, -12, 7);
  }
}

function drawCombatLog(ctx, G) {
  const lines = G.combat.log;
  if (!lines.length) return;
  rr(ctx, 128, 66, 392, 26 + lines.length * 21, 12);
  ctx.fillStyle = 'rgba(4,30,40,0.78)'; ctx.fill();
  lines.forEach((line, i) => {
    label(ctx, line, 144, 88 + i * 21, 14.5, i === lines.length - 1 ? PAL.cream : 'rgba(207,232,226,0.75)', 'left', SANS, 'normal');
  });
}

function drawHandAndControls(ctx, G, ui) {
  const C = G.combat;
  // draw / discard piles
  drawPile(ctx, ui, 18, 566, C.drawPile.length, 'DRAW', '#12707e');
  drawPile(ctx, ui, 1160, 566, C.discard.length, 'DISCARD', '#5a4a6a');
  // energy orb
  const ex = 170, ey = 616;
  const glow = ctx.createRadialGradient(ex, ey, 4, ex, ey, 66);
  glow.addColorStop(0, 'rgba(255,209,102,0.8)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(ex, ey, 66, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(ex, ey, 44, 0, Math.PI * 2);
  ctx.fillStyle = C.energy > 0 ? '#b8860b' : '#5a5a4a'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PAL.sand; ctx.stroke();
  label(ctx, `${C.energy}`, ex - 12, ey + 2, 46, PAL.cream);
  label(ctx, `/${C.maxEnergy}`, ex + 24, ey + 10, 22, 'rgba(253,243,216,0.85)');
  label(ctx, 'ENERGY', ex, ey + 60, 15, PAL.sand);
  // end turn
  const myTurn = C.phase === 'player' && !C.result;
  drawButton(ctx, ui, 1046, 424, 204, 60, myTurn ? 'END TURN ▸' : 'Enemy turn…', 'endTurn', null,
    { size: 24, disabled: !myTurn, fill: PAL.coral });
  label(ctx, 'Space / E', 1148, 498, 14, 'rgba(253,243,216,0.7)', 'center', SANS, 'normal');
  // the hand
  const n = C.hand.length;
  if (!n) {
    if (myTurn) label(ctx, 'Your hand is empty — End Turn.', 640, 600, 22, PAL.sand);
    return;
  }
  const cw = 168, ch = 224;
  const spacing = Math.min(172, 800 / n);
  const startX = 660 - ((n - 1) * spacing) / 2 - cw / 2;
  // find hovered card (topmost = last drawn wins)
  let hoverIdx = -1;
  C.hand.forEach((card, i) => {
    const x = startX + i * spacing, y = 486 + Math.abs(i - (n - 1) / 2) * 6;
    if (ui.mouse.x > x && ui.mouse.x < x + cw && ui.mouse.y > y && ui.mouse.y < y + ch) hoverIdx = i;
  });
  ui.hoverCardUid = hoverIdx >= 0 ? C.hand[hoverIdx].uid : null;
  C.hand.forEach((card, i) => {
    const def = cardDef(card);
    const hover = i === hoverIdx && myTurn;
    const x = startX + i * spacing;
    const y = 486 + Math.abs(i - (n - 1) / 2) * 6 - (hover ? 34 : 0) - (C.selectedUid === card.uid ? 20 : 0);
    drawCardFace(ctx, card, x, y, cw, ch, {
      angle: hover ? 0 : (i - (n - 1) / 2) * 0.022,
      tide: C.tide, oracleBonus: C.powers.oracle ? 2 : 0,
      selected: C.selectedUid === card.uid, unaffordable: def.cost > C.energy,
    });
    label(ctx, String(i + 1), x + 15, y + ch - 13, 14, 'rgba(90,70,40,0.8)');
    if (myTurn) {
      ui.buttons.push({ x, y, w: cw, h: ch, action: 'card', data: card.uid });
      if (def.flip) ui.buttons.push({ x: x + cw - 38, y: y + 4, w: 36, h: 36, action: 'flip', data: card.uid });
    }
  });
}

function drawPile(ctx, ui, x, y, count, name, color) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, x + i * 3, y - i * 3, 84, 118, 10);
    ctx.fillStyle = color; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.sand; ctx.stroke();
  }
  label(ctx, '✦', x + 42, y + 46, 40, 'rgba(253,243,216,0.85)');
  label(ctx, '☾', x + 42, y + 84, 26, 'rgba(255,209,102,0.9)');
  ctx.beginPath(); ctx.arc(x + 84, y - 4, 21, 0, Math.PI * 2);
  ctx.fillStyle = PAL.coral; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PAL.parchment; ctx.stroke();
  label(ctx, String(count), x + 84, y - 2, 21, PAL.cream);
  label(ctx, name, x + 42, y + 134, 15, PAL.sand);
  ui.buttons.push({ x, y: y - 10, w: 96, h: 132, action: 'deck', data: null });
}
