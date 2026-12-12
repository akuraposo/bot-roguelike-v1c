// Tideworn Tarot — 8. Card faces and every non-combat screen:
// title, branching map, reward, shop, rest, mystery event, endings.
// All art is procedural canvas drawing — no image files, no web fonts.

import { decorRng, clamp } from './1-seeded-random.js';
import { CARDS, cardDef, tideSurgeActive } from './2-card-library.js';
import { NODE_LABEL, reachableNodes } from './4-run-map.js';
import { RELICS } from './6-relics-and-rewards.js';

export const PAL = {
  deep: '#052730', sea: '#0a4a56', seaLight: '#12707e', foam: '#cdeac0',
  sand: '#e8d5a3', parchment: '#f7ead0', ink: '#22303a', coral: '#e4572e',
  gold: '#ffd166', aqua: '#4cc9f0', cream: '#fdf3d8', purple: '#7b5ea7',
};
export const SERIF = 'Georgia, "Times New Roman", serif';
export const SANS = '"Segoe UI", system-ui, sans-serif';

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function label(ctx, text, x, y, size, color, align = 'center', font = SANS, weight = 'bold', outline = false) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (outline) {
    ctx.lineWidth = Math.max(3, size / 5); ctx.strokeStyle = 'rgba(4,30,40,0.9)';
    ctx.strokeText(text, x, y);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function wrapText(ctx, text, x, y, maxW, lineH, size, color) {
  ctx.font = `${size}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  const words = text.split(' ');
  const lines = []; let line = '';
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) { lines.push(line); line = w + ' '; }
    else line += w + ' ';
  }
  lines.push(line);
  lines.forEach((l, i) => ctx.fillText(l.trim(), x, y + i * lineH));
  return lines.length;
}

export function drawButton(ctx, ui, x, y, w, h, text, action, data = null, opts = {}) {
  const hover = ui.mouse.x >= x && ui.mouse.x <= x + w && ui.mouse.y >= y && ui.mouse.y <= y + h;
  const disabled = !!opts.disabled;
  rr(ctx, x, y, w, h, 12);
  ctx.fillStyle = disabled ? '#3a4a50' : hover ? PAL.coral : (opts.fill || '#0e5a66');
  ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = disabled ? '#5a6a70' : PAL.sand; ctx.stroke();
  label(ctx, text, x + w / 2, y + h / 2 + 1, opts.size || 21, disabled ? '#8a9a9e' : PAL.cream);
  if (!disabled) ui.buttons.push({ x, y, w, h, action, data });
  return hover;
}

// ---------- shared sea backdrop ----------
export function drawSeaBackdrop(ctx, G, mood = 'night') {
  const grad = ctx.createLinearGradient(0, 0, 0, 720);
  if (mood === 'dawn') { grad.addColorStop(0, '#2a6f7e'); grad.addColorStop(0.55, '#e9a05b'); grad.addColorStop(1, '#0a4a56'); }
  else { grad.addColorStop(0, '#041e2e'); grad.addColorStop(0.5, '#07384a'); grad.addColorStop(1, '#0a4a56'); }
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 720);
  // stars
  const rng = decorRng(7);
  ctx.fillStyle = 'rgba(253,243,216,0.8)';
  for (let i = 0; i < 90; i++) { const sx = rng.range(0, 1280), sy = rng.range(0, 330); ctx.fillRect(sx, sy, rng.range(1, 2.6), rng.range(1, 2.6)); }
  // moon with halo
  const halo = ctx.createRadialGradient(1085, 118, 10, 1085, 118, 190);
  halo.addColorStop(0, 'rgba(255,233,180,0.5)'); halo.addColorStop(1, 'rgba(255,233,180,0)');
  ctx.fillStyle = halo; ctx.fillRect(880, 0, 400, 330);
  ctx.beginPath(); ctx.arc(1085, 118, 52, 0, Math.PI * 2); ctx.fillStyle = '#f7ead0'; ctx.fill();
  ctx.beginPath(); ctx.arc(1062, 100, 11, 0, Math.PI * 2); ctx.fillStyle = '#e3d3ac'; ctx.fill();
  ctx.beginPath(); ctx.arc(1104, 140, 8, 0, Math.PI * 2); ctx.fill();
  // the inverted sea hangs from the top of the sky
  drawWaveBand(ctx, G.time, 0, true, 'rgba(23,138,156,0.9)');
  drawWaveBand(ctx, G.time * 0.7 + 40, 26, true, 'rgba(13,92,108,0.95)');
  // open water below
  drawWaveBand(ctx, G.time * 0.8 + 90, 720, false, 'rgba(6,42,52,0.95)');
  drawWaveBand(ctx, G.time + 20, 668, false, 'rgba(18,112,126,0.55)');
}

function drawWaveBand(ctx, t, baseY, hanging, color) {
  ctx.beginPath();
  ctx.moveTo(0, hanging ? 0 : 720);
  for (let x = 0; x <= 1280; x += 32) {
    const y = baseY + Math.sin(x * 0.012 + t * 1.6) * 13 + Math.sin(x * 0.03 - t * 2.3) * 6;
    ctx.lineTo(x, hanging ? y + 44 : y - 6);
  }
  ctx.lineTo(1280, hanging ? 0 : 720);
  ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  // foam crests
  ctx.strokeStyle = 'rgba(205,234,192,0.5)'; ctx.lineWidth = 2.5; ctx.beginPath();
  for (let x = 0; x <= 1280; x += 32) {
    const y = baseY + Math.sin(x * 0.012 + t * 1.6) * 13 + Math.sin(x * 0.03 - t * 2.3) * 6;
    const yy = hanging ? y + 44 : y - 6;
    if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
  }
  ctx.stroke();
}

// ---------- card face ----------
const TYPE_COLOR = { Attack: '#c1442a', Skill: '#0e6a72', Power: '#5e4785' };
const RARITY_COLOR = { starter: '#8a9a9e', common: '#7fb069', uncommon: '#4cc9f0', rare: '#ffd166' };

export function drawCardFace(ctx, instance, x, y, w, h, opts = {}) {
  const def = cardDef(instance);
  const surge = opts.tide !== undefined && tideSurgeActive(def, opts.tide, opts.oracleBonus || 0);
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h / 2); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h / 2); x = 0; y = 0; }
  // shadow + body
  rr(ctx, x + 4, y + 6, w, h, 14); ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.fill();
  rr(ctx, x, y, w, h, 14);
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fbf0d4'); body.addColorStop(1, '#ecd9ab');
  ctx.fillStyle = body; ctx.fill();
  ctx.lineWidth = surge ? 5 : 3;
  ctx.strokeStyle = surge ? (def.tide === 'flood' ? PAL.aqua : PAL.gold) : opts.selected ? PAL.coral : TYPE_COLOR[def.type];
  ctx.stroke();
  if (surge) { ctx.shadowColor = ctx.strokeStyle; ctx.shadowBlur = 18; ctx.stroke(); ctx.shadowBlur = 0; }
  // name banner
  rr(ctx, x + 6, y + 6, w - 12, 34, 9); ctx.fillStyle = TYPE_COLOR[def.type]; ctx.fill();
  const nameText = def.name + (instance.up ? ' +' : '');
  let nameSize = w > 180 ? 18 : 16.5;
  ctx.font = `bold ${nameSize}px ${SANS}`;
  while (ctx.measureText(nameText).width > w - 92 && nameSize > 9.5) {
    nameSize -= 0.5;
    ctx.font = `bold ${nameSize}px ${SANS}`;
  }
  label(ctx, nameText, x + w / 2 + 2, y + 24, nameSize, instance.up ? PAL.gold : PAL.cream);
  // cost orb
  ctx.beginPath(); ctx.arc(x + 22, y + 22, 19, 0, Math.PI * 2);
  ctx.fillStyle = opts.unaffordable ? '#8a4a3a' : '#12707e'; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = PAL.sand; ctx.stroke();
  label(ctx, String(def.cost), x + 22, y + 24, 24, PAL.cream);
  // art window
  const ax = x + 12, ay = y + 48, aw = w - 24, ah = h * 0.34;
  rr(ctx, ax, ay, aw, ah, 10);
  const sky = ctx.createLinearGradient(ax, ay, ax, ay + ah);
  sky.addColorStop(0, '#0a3d52'); sky.addColorStop(1, '#12707e');
  ctx.fillStyle = sky; ctx.fill();
  ctx.save(); rr(ctx, ax, ay, aw, ah, 10); ctx.clip();
  drawCardArt(ctx, def.art, ax + aw / 2, ay + ah / 2, Math.min(aw, ah) * 0.42);
  ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = '#b39b5e'; rr(ctx, ax, ay, aw, ah, 10); ctx.stroke();
  // type + rarity gem
  label(ctx, def.type.toUpperCase(), x + w / 2, ay + ah + 17, 14, '#6a5a35');
  ctx.save(); ctx.translate(x + w - 20, ay + ah + 17); ctx.rotate(Math.PI / 4);
  ctx.fillStyle = RARITY_COLOR[def.rarity]; ctx.fillRect(-6, -6, 12, 12); ctx.restore();
  // rules text
  wrapText(ctx, def.text, x + w / 2, ay + ah + 42, w - 24, 19, 15.5, PAL.ink);
  // tide tag
  if (def.tide) {
    const tag = def.tide === 'flood' ? '🌊 FLOOD' : '☾ EBB';
    rr(ctx, x + w / 2 - 44, y + h - 30, 88, 22, 11);
    ctx.fillStyle = surge ? (def.tide === 'flood' ? '#12707e' : '#b8860b') : 'rgba(90,100,100,0.55)';
    ctx.fill();
    label(ctx, tag, x + w / 2, y + h - 18, 14, PAL.cream);
  }
  // flip corner
  if (def.flip) {
    ctx.beginPath(); ctx.arc(x + w - 20, y + 22, 15, 0, Math.PI * 2);
    ctx.fillStyle = PAL.purple; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.sand; ctx.stroke();
    label(ctx, '⇋', x + w - 20, y + 23, 18, PAL.cream);
  }
  ctx.restore();
}

function drawCardArt(ctx, art, cx, cy, s) {
  ctx.save(); ctx.translate(cx, cy);
  ctx.strokeStyle = PAL.sand; ctx.fillStyle = PAL.sand; ctx.lineWidth = 4; ctx.lineCap = 'round';
  const wave = (dy, col) => {
    ctx.strokeStyle = col; ctx.beginPath();
    for (let x = -s; x <= s; x += 6) { const y = dy + Math.sin(x * 0.09) * s * 0.14; x === -s ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
    ctx.stroke();
  };
  switch (art) {
    case 'wave': case 'tsunami': case 'currents':
      wave(-s * 0.35, PAL.aqua); wave(0, PAL.foam); wave(s * 0.35, PAL.aqua);
      ctx.beginPath(); ctx.arc(s * 0.45, -s * 0.55, s * 0.22, 0, Math.PI * 2); ctx.fillStyle = PAL.cream; ctx.fill(); break;
    case 'moon': case 'calm':
      ctx.beginPath(); ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2); ctx.fillStyle = PAL.cream; ctx.fill();
      ctx.beginPath(); ctx.arc(s * 0.3, -s * 0.18, s * 0.48, 0, Math.PI * 2); ctx.fillStyle = '#0d4a63'; ctx.fill();
      wave(s * 0.75, PAL.aqua); break;
    case 'bell': case 'bellDown': {
      ctx.save(); if (art === 'bellDown') ctx.scale(1, -1);
      ctx.beginPath(); ctx.moveTo(-s * 0.45, s * 0.4); ctx.quadraticCurveTo(-s * 0.4, -s * 0.5, 0, -s * 0.55);
      ctx.quadraticCurveTo(s * 0.4, -s * 0.5, s * 0.45, s * 0.4); ctx.closePath();
      ctx.fillStyle = PAL.gold; ctx.fill();
      ctx.beginPath(); ctx.arc(0, s * 0.55, s * 0.14, 0, Math.PI * 2); ctx.fillStyle = PAL.coral; ctx.fill();
      ctx.restore(); break;
    }
    case 'blade': case 'harpoon':
      ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.6); ctx.lineTo(s * 0.45, -s * 0.45); ctx.strokeStyle = '#dfe9ec'; ctx.lineWidth = 6; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s * 0.45, -s * 0.45); ctx.lineTo(s * 0.15, -s * 0.5); ctx.lineTo(s * 0.5, -s * 0.15); ctx.closePath(); ctx.fillStyle = '#dfe9ec'; ctx.fill();
      ctx.strokeStyle = PAL.coral; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-s * 0.6, s * 0.6); ctx.lineTo(-s * 0.35, s * 0.35); ctx.stroke(); break;
    case 'sail': case 'gate': case 'hull':
      ctx.beginPath(); ctx.moveTo(0, -s * 0.7); ctx.lineTo(0, s * 0.45); ctx.strokeStyle = '#8a5a33'; ctx.lineWidth = 5; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -s * 0.65); ctx.quadraticCurveTo(s * 0.75, -s * 0.1, 0, s * 0.4); ctx.closePath(); ctx.fillStyle = PAL.parchment; ctx.fill();
      wave(s * 0.7, PAL.aqua); break;
    case 'lantern': case 'eye': case 'oracle': {
      const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s);
      glow.addColorStop(0, 'rgba(255,209,102,0.95)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
      ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, s, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, 0, s * 0.62, s * 0.36, 0, 0, Math.PI * 2); ctx.fillStyle = PAL.cream; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.24, 0, Math.PI * 2); ctx.fillStyle = '#0a3d52'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, s * 0.1, 0, Math.PI * 2); ctx.fillStyle = PAL.gold; ctx.fill(); break;
    }
    case 'shell': case 'coral':
      for (let i = -2; i <= 2; i++) {
        ctx.strokeStyle = i % 2 ? PAL.coral : '#f4acb7'; ctx.lineWidth = 6; ctx.beginPath();
        ctx.moveTo(i * s * 0.28, s * 0.6); ctx.quadraticCurveTo(i * s * 0.42, 0, i * s * 0.3, -s * (0.55 - Math.abs(i) * 0.1)); ctx.stroke();
      } break;
    case 'spiral':
      ctx.strokeStyle = PAL.aqua; ctx.lineWidth = 5; ctx.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) { const r = s * 0.08 * a; const x = Math.cos(a) * r, y = Math.sin(a) * r; a === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); }
      ctx.stroke(); break;
    case 'gull': case 'wind':
      ctx.strokeStyle = PAL.cream; ctx.lineWidth = 5;
      for (const [ox, oy, sc] of [[-0.3, -0.2, 0.5], [0.35, 0.15, 0.38]]) {
        ctx.beginPath(); ctx.moveTo((ox - sc) * s, oy * s);
        ctx.quadraticCurveTo(ox * s, (oy - sc * 0.7) * s, (ox + sc) * s, oy * s); ctx.stroke();
      } break;
    case 'vial':
      ctx.beginPath(); ctx.arc(0, s * 0.25, s * 0.42, 0, Math.PI * 2); ctx.fillStyle = '#95d95e'; ctx.fill();
      ctx.fillStyle = '#5a8a3a'; ctx.fillRect(-s * 0.13, -s * 0.65, s * 0.26, s * 0.45);
      ctx.fillStyle = '#8a5a33'; ctx.fillRect(-s * 0.16, -s * 0.78, s * 0.32, s * 0.16); break;
    case 'widow': case 'widowDown': {
      ctx.save(); if (art === 'widowDown') ctx.scale(1, -1);
      ctx.beginPath(); ctx.moveTo(0, -s * 0.65); ctx.quadraticCurveTo(s * 0.55, -s * 0.1, s * 0.4, s * 0.65);
      ctx.lineTo(-s * 0.4, s * 0.65); ctx.quadraticCurveTo(-s * 0.55, -s * 0.1, 0, -s * 0.65);
      ctx.fillStyle = '#2b2d42'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -s * 0.28, s * 0.2, 0, Math.PI * 2); ctx.fillStyle = '#e8d5c4'; ctx.fill();
      ctx.restore(); break;
    }
    case 'rope': case 'chart':
      ctx.strokeStyle = PAL.sand; ctx.lineWidth = 4; ctx.setLineDash([7, 6]); ctx.beginPath();
      ctx.moveTo(-s * 0.7, s * 0.5); ctx.quadraticCurveTo(-s * 0.1, -s * 0.6, s * 0.45, -s * 0.1);
      ctx.quadraticCurveTo(s * 0.7, s * 0.15, s * 0.6, -s * 0.45); ctx.stroke(); ctx.setLineDash([]);
      label(ctx, '✕', s * 0.6, -s * 0.5, s * 0.5, PAL.coral); break;
    case 'hex': case 'heart':
      label(ctx, art === 'heart' ? '♥' : '✦', 0, 0, s * 1.5, art === 'heart' ? PAL.coral : '#cdb4f0'); break;
    case 'tentacle': case 'jaw':
      ctx.strokeStyle = '#b56576'; ctx.lineWidth = 11; ctx.beginPath();
      ctx.moveTo(-s * 0.6, s * 0.7); ctx.quadraticCurveTo(s * 0.5, s * 0.4, s * 0.1, -s * 0.2);
      ctx.quadraticCurveTo(-s * 0.15, -s * 0.6, s * 0.35, -s * 0.62); ctx.stroke();
      ctx.fillStyle = PAL.cream;
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-s * 0.35 + i * s * 0.2, s * 0.52 - i * s * 0.16, s * 0.07, 0, Math.PI * 2); ctx.fill(); } break;
    default:
      label(ctx, '✦', 0, 0, s * 1.4, PAL.gold);
  }
  ctx.restore();
}

// ---------- top HUD bar (every screen after the title) ----------
const RELIC_GLYPH = { compass: '✦', storm: '⚡', pearl: '○', coin: '◎', book: '☰', coral: '♆', heart: '♥', mark: '✚', moon: '☾', vial: '☠' };

export function drawTopBar(ctx, G, ui) {
  ctx.fillStyle = 'rgba(4,30,40,0.88)'; ctx.fillRect(0, 0, 1280, 54);
  ctx.fillStyle = PAL.gold; ctx.fillRect(0, 54, 1280, 3);
  const p = G.player;
  label(ctx, `♥ ${p.hp}/${p.maxHp}`, 92, 28, 25, p.hp <= p.maxHp * 0.3 ? '#ff7b6b' : '#ff9e9e', 'left');
  label(ctx, `◎ ${p.gold}`, 232, 28, 24, PAL.gold, 'left');
  label(ctx, `⚓ Floor ${G.floor}`, 348, 28, 21, PAL.cream, 'left');
  // relic row
  p.relics.forEach((id, i) => {
    const x = 520 + i * 46, y = 27;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2);
    ctx.fillStyle = '#0e5a66'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.gold; ctx.stroke();
    label(ctx, RELIC_GLYPH[RELICS[id].icon] || '✦', x, y + 1, 21, PAL.cream);
    if (ui.mouse.x > x - 19 && ui.mouse.x < x + 19 && ui.mouse.y < 54) {
      rr(ctx, x - 130, 62, 260, 44, 10); ctx.fillStyle = 'rgba(4,30,40,0.95)'; ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2; ctx.stroke();
      label(ctx, RELICS[id].name, x, 76, 16, PAL.gold);
      label(ctx, RELICS[id].text, x, 95, 13.5, PAL.cream, 'center', SANS, 'normal');
    }
  });
  label(ctx, 'TIDEWORN TAROT', 1010, 28, 19, PAL.sand, 'right', SERIF);
  drawButton(ctx, ui, 1032, 8, 112, 38, `🂠 Deck ${p.deck.length}`, 'deck', null, { size: 18 });
  drawButton(ctx, ui, 1156, 8, 112, 38, '☰ Map', 'mapView', null, { size: 18 });
}

// ---------- title ----------
export function drawTitle(ctx, G, ui) {
  drawSeaBackdrop(ctx, G);
  // ship silhouette on the swell
  drawShip(ctx, 185, 612 + Math.sin(G.time * 1.2) * 5, 0.82);
  // fanned tarot cards
  const fan = [['ninthWave', -0.16], ['sunkenOracle', 0], ['saltWidow', 0.16]];
  fan.forEach(([id, ang], i) => {
    drawCardFace(ctx, { id, up: false }, 828 + i * 120, 336 - (i === 1 ? 34 : 0), 168, 236, { angle: ang, tide: 8 });
  });
  label(ctx, 'TIDEWORN', 430, 168, 92, PAL.cream, 'center', SERIF);
  label(ctx, 'TAROT', 430, 252, 92, PAL.gold, 'center', SERIF);
  label(ctx, 'Sail the inverted sea. Read the tide. Flip your fate.', 430, 322, 23, PAL.sand, 'center', SERIF, 'italic');
  const lines = [
    '🌊 The TIDE rises and falls every turn — FLOOD cards surge at high water, EBB cards at low.',
    '⇋ Flip tarot cards to their reversed face mid-battle.',
    '⚔ Chart a branching course of battles, elites, shops and shrines to THE SUNKEN ORACLE.',
  ];
  lines.forEach((t, i) => label(ctx, t, 430, 372 + i * 32, 17.5, '#cfe8e2', 'center', SANS, 'normal'));
  drawButton(ctx, ui, 275, 496, 310, 62, '⚓  BEGIN THE VOYAGE', 'begin', null, { size: 22, fill: PAL.coral });
  label(ctx, `Seed ${G.seed} · Click cards to play · Space = End Turn · F = Flip · D = Deck`, 430, 596, 16, 'rgba(253,243,216,0.75)', 'center', SANS, 'normal');
}

export function drawShip(ctx, x, y, s) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#1d2b33';
  ctx.beginPath(); ctx.moveTo(-150, 0); ctx.lineTo(150, 0); ctx.lineTo(105, 52); ctx.lineTo(-105, 52); ctx.closePath(); ctx.fill();
  ctx.fillRect(-6, -190, 9, 190); ctx.fillRect(78, -140, 7, 140);
  ctx.fillStyle = '#e8d5a3';
  ctx.beginPath(); ctx.moveTo(4, -186); ctx.quadraticCurveTo(96, -120, 4, -34); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-6, -180); ctx.quadraticCurveTo(-86, -118, -6, -40); ctx.closePath(); ctx.fillStyle = '#d9c48f'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(86, -136); ctx.quadraticCurveTo(140, -92, 86, -36); ctx.closePath(); ctx.fillStyle = '#e8d5a3'; ctx.fill();
  ctx.fillStyle = PAL.coral; ctx.beginPath(); ctx.moveTo(3, -190); ctx.lineTo(52, -178); ctx.lineTo(3, -164); ctx.closePath(); ctx.fill();
  // lantern glow
  const glow = ctx.createRadialGradient(-128, -26, 2, -128, -26, 60);
  glow.addColorStop(0, 'rgba(255,209,102,0.9)'); glow.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(-128, -26, 60, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// ---------- map ----------
const NODE_GLYPH = { battle: '⚔', elite: '☠', rest: '♨', shop: '◎', event: '?', boss: '◉' };
const NODE_COLOR = { battle: '#e4572e', elite: '#9d0208', rest: '#7fb069', shop: '#e9c46a', event: '#7b5ea7', boss: '#ffd166' };

export function drawMap(ctx, G, ui, viewOnly = false) {
  drawSeaBackdrop(ctx, G);
  label(ctx, 'CHART OF THE INVERTED SEA', 372, 92, 32, PAL.cream, 'center', SERIF);
  label(ctx, viewOnly ? 'Your course so far — click Map again to return.' : 'Choose your next port of call.', 372, 124, 17, PAL.sand, 'center', SANS, 'normal');
  const reachable = viewOnly ? [] : reachableNodes(G.map, G.currentNodeId);
  // paths
  for (const node of [...G.map.rows.flat()]) {
    for (const nextId of node.next) {
      const n = G.map.byId[nextId];
      const isRoute = node.visited && n.visited;
      const isOption = reachable.includes(n) && (node.id === G.currentNodeId || !G.currentNodeId);
      ctx.strokeStyle = isRoute ? PAL.gold : isOption ? 'rgba(76,201,240,0.95)' : 'rgba(232,213,163,0.4)';
      ctx.lineWidth = isRoute || isOption ? 4 : 2.5;
      ctx.setLineDash(isRoute ? [] : [8, 7]);
      ctx.beginPath(); ctx.moveTo(node.x, node.y);
      ctx.quadraticCurveTo((node.x + n.x) / 2, (node.y + n.y) / 2 - 14, n.x, n.y);
      ctx.stroke(); ctx.setLineDash([]);
    }
  }
  const drawNode = (node) => {
    const isBoss = node.type === 'boss';
    const r = isBoss ? 40 : 27;
    const can = reachable.includes(node);
    if (can) {
      const pulse = 1 + Math.sin(G.time * 4) * 0.12;
      ctx.beginPath(); ctx.arc(node.x, node.y, r * pulse + 9, 0, Math.PI * 2);
      ctx.strokeStyle = PAL.aqua; ctx.lineWidth = 4; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited ? '#3a4a50' : NODE_COLOR[node.type];
    ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = PAL.parchment; ctx.stroke();
    label(ctx, node.visited ? '✓' : NODE_GLYPH[node.type], node.x, node.y + 2, isBoss ? 40 : 27, node.type === 'shop' || isBoss ? PAL.ink : PAL.cream);
    if (node.id === G.currentNodeId) label(ctx, '⚓ YOU', node.x, node.y - r - 16, 17, PAL.gold, 'center', SANS, 'bold', true);
    if (can) ui.buttons.push({ x: node.x - r - 6, y: node.y - r - 6, w: (r + 6) * 2, h: (r + 6) * 2, action: 'node', data: node.id });
  };
  G.map.rows.flat().forEach(drawNode);
  drawNode(G.map.boss);
  // node name pills on top, so labels stay readable over the row below
  for (const node of [...G.map.rows.flat(), G.map.boss]) {
    const isBoss = node.type === 'boss';
    const text = NODE_LABEL[node.type];
    ctx.font = `bold ${isBoss ? 17 : 14.5}px ${SANS}`;
    const tw = ctx.measureText(text).width + 18;
    const ly = node.y + (isBoss ? 40 : 27) + 14;
    rr(ctx, node.x - tw / 2, ly - 11, tw, 22, 11);
    ctx.fillStyle = reachable.includes(node) ? 'rgba(14,90,102,0.95)' : 'rgba(4,30,40,0.82)';
    ctx.fill();
    label(ctx, text, node.x, ly + 1, isBoss ? 17 : 14.5,
      reachable.includes(node) ? PAL.cream : 'rgba(253,243,216,0.85)');
  }
  // legend
  rr(ctx, 1026, 196, 224, 300, 14); ctx.fillStyle = 'rgba(4,30,40,0.85)'; ctx.fill();
  ctx.strokeStyle = PAL.sand; ctx.lineWidth = 2; ctx.stroke();
  label(ctx, 'LEGEND', 1138, 222, 19, PAL.gold, 'center', SERIF);
  const legend = [['⚔', 'Battle — win cards & gold'], ['☠', 'Elite — relic prize'], ['♨', 'Rest — heal or upgrade'],
    ['◎', 'Shop — buy & remove'], ['?', 'Mystery event'], ['◉', 'THE SUNKEN ORACLE']];
  legend.forEach(([g, t], i) => {
    label(ctx, g, 1058, 258 + i * 40, 24, PAL.cream, 'left');
    label(ctx, t, 1092, 258 + i * 40, 15, '#cfe8e2', 'left', SANS, 'normal');
  });
  label(ctx, 'Glowing ports are\nwithin reach.', 1138, 522, 15, PAL.aqua, 'center', SANS, 'normal');
  drawTopBar(ctx, G, ui);
}

// ---------- reward ----------
export function drawReward(ctx, G, ui) {
  drawSeaBackdrop(ctx, G);
  const R = G.reward;
  label(ctx, R.title, 640, 108, 44, PAL.gold, 'center', SERIF);
  label(ctx, R.subtitle, 640, 152, 21, PAL.cream);
  R.choices.forEach((id, i) => {
    const x = 268 + i * 262, y = 196;
    const hover = ui.mouse.x > x && ui.mouse.x < x + 216 && ui.mouse.y > y && ui.mouse.y < y + 304;
    drawCardFace(ctx, { id, up: false }, x, y - (hover ? 14 : 0), 216, 304, { tide: 8 });
    ui.buttons.push({ x, y: y - 14, w: 216, h: 318, action: 'rewardCard', data: id });
  });
  drawButton(ctx, ui, 520, 548, 240, 54, 'Skip — heal 6 HP', 'rewardSkip', null, { size: 20 });
  drawTopBar(ctx, G, ui);
}

// ---------- shop ----------
export function drawShop(ctx, G, ui) {
  drawSeaBackdrop(ctx, G);
  label(ctx, 'THE DRIFTWOOD EXCHANGE', 640, 100, 40, PAL.gold, 'center', SERIF);
  label(ctx, '"Everything washed up is for sale, fortune-teller."', 640, 140, 19, PAL.sand, 'center', SERIF, 'italic');
  const S = G.shop;
  S.cards.forEach((item, i) => {
    const x = 120 + i * 232, y = 176;
    if (item.sold) {
      rr(ctx, x, y, 200, 282, 14); ctx.fillStyle = 'rgba(10,40,50,0.7)'; ctx.fill();
      label(ctx, 'SOLD', x + 100, y + 141, 34, '#8a9a9e', 'center', SERIF);
    } else {
      drawCardFace(ctx, { id: item.id, up: false }, x, y, 200, 282, { tide: 5 });
      const afford = G.player.gold >= item.price;
      drawButton(ctx, ui, x + 30, y + 292, 140, 42, `◎ ${item.price}`, 'buyCard', i, { size: 21, disabled: !afford, fill: '#8a6d1f' });
    }
  });
  // relics + services column
  rr(ctx, 856, 176, 360, 334, 16); ctx.fillStyle = 'rgba(4,30,40,0.88)'; ctx.fill();
  ctx.strokeStyle = PAL.sand; ctx.lineWidth = 2.5; ctx.stroke();
  label(ctx, 'RELICS', 1036, 204, 22, PAL.gold, 'center', SERIF);
  S.relics.forEach((item, i) => {
    const y = 252 + i * 96;
    if (item.sold) { label(ctx, 'SOLD', 1036, y, 24, '#8a9a9e'); return; }
    ctx.beginPath(); ctx.arc(912, y, 27, 0, Math.PI * 2);
    ctx.fillStyle = '#0e5a66'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = PAL.gold; ctx.stroke();
    label(ctx, RELIC_GLYPH[RELICS[item.id].icon], 912, y + 1, 30, PAL.cream);
    label(ctx, RELICS[item.id].name, 952, y - 16, 19, PAL.cream, 'left');
    wrapText(ctx, RELICS[item.id].text, 1064, y + 14, 220, 17, 14, '#cfe8e2');
    drawButton(ctx, ui, 1086, y - 44, 104, 40, `◎ ${item.price}`, 'buyRelic', i, { size: 19, disabled: G.player.gold < item.price, fill: '#8a6d1f' });
  });
  drawButton(ctx, ui, 896, 446, 280, 48, S.removed ? 'Card removed ✓' : `✂ Remove a card — ◎ ${S.removePrice}`,
    'removeCard', null, { size: 19, disabled: S.removed || G.player.gold < S.removePrice });
  drawButton(ctx, ui, 520, 596, 240, 56, '⚓ Set Sail', 'leave', null, { size: 22, fill: PAL.coral });
  drawTopBar(ctx, G, ui);
}

// ---------- rest ----------
export function drawRest(ctx, G, ui) {
  drawSeaBackdrop(ctx, G);
  // campfire on a sandbar
  const fx = 640, fy = 470;
  ctx.beginPath(); ctx.ellipse(fx, fy + 66, 330, 56, 0, 0, Math.PI * 2); ctx.fillStyle = '#c9b078'; ctx.fill();
  const glow = ctx.createRadialGradient(fx, fy, 8, fx, fy, 260);
  glow.addColorStop(0, 'rgba(255,160,60,0.75)'); glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(fx, fy, 260, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 3; i++) {
    const flick = Math.sin(G.time * 9 + i * 2.1) * 9;
    ctx.beginPath();
    ctx.moveTo(fx - 34 + i * 30, fy + 34);
    ctx.quadraticCurveTo(fx - 20 + i * 30 + flick, fy - 30, fx - 6 + i * 28, fy - 84 - i * 8 + flick);
    ctx.quadraticCurveTo(fx + 16 + i * 26, fy - 26, fx + 12 + i * 28, fy + 34);
    ctx.closePath(); ctx.fillStyle = ['#e4572e', '#f4a259', '#ffd166'][i]; ctx.fill();
  }
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(fx - 70, fy + 48); ctx.lineTo(fx + 66, fy + 30); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(fx - 62, fy + 28); ctx.lineTo(fx + 72, fy + 50); ctx.stroke();
  label(ctx, 'A QUIET SANDBAR', 640, 118, 42, PAL.cream, 'center', SERIF);
  label(ctx, 'The inverted sea is calm here. Breathe. Mend. Sharpen.', 640, 160, 20, PAL.sand, 'center', SERIF, 'italic');
  const healAmt = Math.round(G.player.maxHp * 0.3);
  drawButton(ctx, ui, 236, 566, 360, 64, `♨ Rest — heal ${healAmt} HP`, 'restHeal', null, { size: 23, fill: '#3f7a3a' });
  drawButton(ctx, ui, 684, 566, 360, 64, '✦ Upgrade a card', 'restUpgrade', null, { size: 23, fill: PAL.purple });
  drawTopBar(ctx, G, ui);
}

// ---------- mystery event ----------
export function drawEvent(ctx, G, ui) {
  drawSeaBackdrop(ctx, G);
  const ev = G.event;
  rr(ctx, 290, 128, 700, 470, 20); ctx.fillStyle = 'rgba(247,234,208,0.97)'; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = '#b39b5e'; ctx.stroke();
  label(ctx, '?', 640, 186, 52, PAL.purple, 'center', SERIF);
  label(ctx, ev.title, 640, 240, 36, PAL.ink, 'center', SERIF);
  ev.body.split('\n').forEach((line, i) => label(ctx, line, 640, 292 + i * 28, 19, '#41505a', 'center', SERIF, 'italic'));
  if (G.eventOutcome) {
    wrapText(ctx, G.eventOutcome, 640, 392, 600, 26, 21, PAL.ink);
    drawButton(ctx, ui, 520, 500, 240, 56, '⚓ Sail On', 'leave', null, { size: 22, fill: PAL.coral });
  } else {
    ev.choices.forEach((choice, i) => {
      drawButton(ctx, ui, 390, 372 + i * 70, 500, 56, choice.label, 'eventChoice', i,
        { size: 20, disabled: !choice.can(G) });
    });
  }
  drawTopBar(ctx, G, ui);
}

// ---------- deck overlay / card picker ----------
export function drawDeckOverlay(ctx, G, ui, title, action) {
  ctx.fillStyle = 'rgba(3,20,28,0.92)'; ctx.fillRect(0, 0, 1280, 720);
  label(ctx, title, 640, 52, 34, PAL.cream, 'center', SERIF);
  const deck = G.player.deck;
  const cols = Math.min(7, Math.max(1, deck.length));
  const cw = 150, ch = 212, gap = 14;
  const totalW = cols * cw + (cols - 1) * gap;
  deck.forEach((card, i) => {
    const x = 640 - totalW / 2 + (i % cols) * (cw + gap);
    const y = 92 + Math.floor(i / cols) * (ch + 16);
    const hover = ui.mouse.x > x && ui.mouse.x < x + cw && ui.mouse.y > y && ui.mouse.y < y + ch;
    drawCardFace(ctx, card, x, y - (hover && action ? 8 : 0), cw, ch, { tide: 5 });
    if (action && !(action === 'upgradePick' && card.up)) {
      ui.buttons.push({ x, y: y - 8, w: cw, h: ch + 8, action, data: i });
    }
    if (action === 'upgradePick' && card.up) label(ctx, 'MAX', x + cw / 2, y + ch - 16, 16, PAL.gold);
  });
  drawButton(ctx, ui, 560, 656, 160, 46, action ? 'Cancel' : 'Close', 'closeOverlay', null, { size: 20 });
}

// ---------- endings ----------
export function drawEnd(ctx, G, ui, victory) {
  drawSeaBackdrop(ctx, G, victory ? 'dawn' : 'night');
  if (victory) drawShip(ctx, 640, 500 + Math.sin(G.time * 1.2) * 6, 1.3);
  label(ctx, victory ? 'THE TIDE TURNS FOR YOU' : 'THE SEA KEEPS YOUR CARDS', 640, 150, 52, victory ? PAL.cream : '#ff9e9e', 'center', SERIF);
  label(ctx, victory
    ? 'The Sunken Oracle closes its eye. Your fortune is your own again.'
    : 'Somewhere below, a siren shuffles your deck and smiles.',
    640, 206, 21, PAL.sand, 'center', SERIF, 'italic');
  const s = G.score;
  const score = G.floor * 100 + s.kills * 25 + s.elites * 150 + s.goldEarned + (victory ? 1000 + G.player.hp * 10 : 0);
  const rows = [
    ['Floors sailed', G.floor], ['Foes sunk', s.kills], ['Elites beaten', s.elites],
    ['Cards played', s.cardsPlayed], ['Gold earned', s.goldEarned], ['FINAL SCORE', score],
  ];
  rr(ctx, 440, 248, 400, 252, 16); ctx.fillStyle = 'rgba(4,30,40,0.88)'; ctx.fill();
  ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2.5; ctx.stroke();
  rows.forEach(([k, v], i) => {
    const last = i === rows.length - 1;
    label(ctx, k, 486, 286 + i * 38, last ? 23 : 19, last ? PAL.gold : '#cfe8e2', 'left');
    label(ctx, String(v), 794, 286 + i * 38, last ? 27 : 21, last ? PAL.gold : PAL.cream, 'right');
  });
  drawButton(ctx, ui, 505, 536, 270, 60, '↻ Sail Again', 'restart', null, { size: 24, fill: PAL.coral });
}
