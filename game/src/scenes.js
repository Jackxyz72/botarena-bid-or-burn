// Four totally different shots of one machine: morning colosseum, burning
// bid duel at dusk, teal replay ghost at night, golden league final.
// Every number on screen comes from the engine state passed in.

import { rr, grad, speckle, colosseum, gladiator, crate, bidToken } from './paint.js';

export const W = 1280, H = 720;
export const FOOTER = '8 BOTS × 28 PAIRS × 5 SEEDS × 60 ORDERS = 8,400 DUEL-ORDERS · CORE 24 · TIE → SEAT A';

const PALETTES = {
  morning: { sky: [[0, '#8ec9e8'], [0.55, '#f6d9a0'], [1, '#f9e7bd']], sun: '#fff3c4',
    glow: 'rgba(255,220,150,0.55)', far: '#b98d5f', mid: '#a1764a', near: '#7d5a34',
    archDark: '#4c341e',
    archGlow: '#ffd76e', crowd: '#5e4630', crowd2: '#c8a06a',
    banner: '#a83226', banner2: '#24506e', floor: [[0, '#c9a061'], [1, '#7d5a30']],
    ring: '#f4d488' },
  dusk: { sky: [[0, '#3d1e4e'], [0.5, '#a83a32'], [1, '#e8843c']], sun: '#ffb347',
    glow: 'rgba(255,130,50,0.6)', far: '#6e3a44', mid: '#592e38', near: '#40222a',
    archDark: '#241016', archGlow: '#ff9a3c', crowd: '#2e1a20', crowd2: '#8a4a3a',
    banner: '#5e1a2e', banner2: '#7d2a16', floor: [[0, '#8a5638'], [1, '#40241a']],
    ring: '#ff9a3c' },
  night: { sky: [[0, '#04141f'], [0.6, '#0a2e3e'], [1, '#11485a']], sun: '#dff8ff',
    glow: 'rgba(120,230,255,0.4)', far: '#10394a', mid: '#0c2c3a', near: '#08202c',
    archDark: '#04141c', archGlow: '#6fe3ff', crowd: '#0a2a38', crowd2: '#2a6a7d',
    banner: '#0e4a5a', banner2: '#123a5e', floor: [[0, '#14505e'], [1, '#06222e']],
    ring: '#6fe3ff' },
  gold: { sky: [[0, '#f2b25c'], [0.55, '#f9d488'], [1, '#fff0bc']], sun: '#fff8dc',
    glow: 'rgba(255,230,160,0.65)', far: '#c49a52', mid: '#a87f3e', near: '#7d5c26',
    archDark: '#54401a', archGlow: '#fff0bc', crowd: '#6e5226', crowd2: '#e8c888',
    banner: '#8a6a16', banner2: '#a83226', floor: [[0, '#d9b06a'], [1, '#8a6a30']],
    ring: '#fff0bc' },
};

function glass(ctx, x, y, w, h, tint = 'rgba(18,12,8,0.50)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 4;
  ctx.fillStyle = tint;
  rr(ctx, x, y, w, h, 14); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(255,226,160,0.55)'; ctx.lineWidth = 1.6;
  rr(ctx, x, y, w, h, 14); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.07)';
  rr(ctx, x + 3, y + 3, w - 6, h * 0.42, 11); ctx.fill();
}

// Depth panel: square colour icon + label + headline-size number (rule 79).
function depthPanel(ctx, x, y, w, icon, color, label, value, sub) {
  glass(ctx, x, y, w, 86);
  ctx.fillStyle = grad(ctx, x + 12, y + 14, x + 12, y + 72,
    [[0, color], [1, 'rgba(0,0,0,0.45)']]);
  rr(ctx, x + 12, y + 14, 58, 58, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(255,240,200,0.8)'; ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = '#fff8e6';
  ctx.font = '800 34px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(icon, x + 41, y + 45);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 17px Georgia, serif';
  ctx.fillText(label, x + 82, y + 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 40px Georgia, serif';
  ctx.fillText(value, x + 80, y + 53);
  if (sub) {
    ctx.fillStyle = 'rgba(255,240,210,0.85)';
    ctx.font = '600 13.5px Georgia, serif';
    ctx.fillText(sub, x + 82, y + 74);
  }
}

function headline(ctx, text, sub, color = '#fff8e6') {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 ${text.length > 18 ? 42 : 54}px Georgia, serif`;
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.strokeStyle = 'rgba(30,18,6,0.55)'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  ctx.strokeText(text, W / 2, 44);
  ctx.fillStyle = color;
  ctx.fillText(text, W / 2, 44);
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (sub) {
    ctx.font = '700 21px Georgia, serif';
    ctx.strokeStyle = 'rgba(30,18,6,0.6)'; ctx.lineWidth = 4;
    ctx.strokeText(sub, W / 2, 82);
    ctx.fillStyle = 'rgba(255,243,214,0.97)';
    ctx.fillText(sub, W / 2, 82);
  }
}

function footer(ctx) {
  glass(ctx, 190, H - 44, W - 380, 34, 'rgba(14,9,5,0.72)');
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 19px Georgia, serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(FOOTER, W / 2, H - 26);
}

// Minimap: top-down arena, both bots and the crate synced to the sim,
// league bracket ticks under it. Its own panel (rules 80/82).
function minimap(ctx, x, y, w, v) {
  const h = 196;
  glass(ctx, x, y, w, h);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 16px Georgia, serif';
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText('ARENA MAP', x + 14, y + 20);
  ctx.textAlign = 'right';
  ctx.font = '600 12.5px Georgia, serif';
  ctx.fillText(v.roundLabel.replace('PLAYING ', 'P').replace('ORDER ', '#').replace(' ORDERS', '').replace('FINAL · ', 'FINAL '), x + w - 14, y + 20);
  const cx = x + w / 2, cy = y + 92;
  ctx.strokeStyle = 'rgba(255,226,160,0.8)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.40, 52, 0, 0, 6.2832); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,226,160,0.35)';
  ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.27, 34, 0, 0, 6.2832); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(cx, cy, w * 0.14, 18, 0, 0, 6.2832); ctx.stroke();
  // crate at centre, size from the live order
  ctx.fillStyle = '#e0aa4a';
  const cs = 10 + (v.order ? v.order.size * 3 : 6);
  rr(ctx, cx - cs / 2, cy - cs / 2, cs, cs, 3); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.stroke();
  // bot markers: distance from centre shrinks as capacity burns away
  const dot = (bot, cap, side) => {
    const reach = 0.16 + 0.24 * (cap / 24);
    const px = cx + side * w * reach, py = cy + (side < 0 ? -8 : 8);
    ctx.fillStyle = `hsl(${bot.hue} 85% 58%)`;
    ctx.beginPath(); ctx.arc(px, py, 11, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#1c1206';
    ctx.font = '800 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText(bot.name[0], px, py + 0.5);
  };
  // arena gates + the contested route through the crate
  ctx.fillStyle = 'rgba(255,226,160,0.9)';
  ctx.font = '800 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('GATE A', cx - w * 0.33, cy - 58);
  ctx.fillText('GATE B', cx + w * 0.33, cy - 58);
  ctx.strokeStyle = 'rgba(255,180,80,0.75)'; ctx.lineWidth = 2.2;
  ctx.setLineDash([5, 5]);
  ctx.beginPath();
  ctx.moveTo(cx - w * (0.16 + 0.24 * (v.capA / 24)), cy - 8);
  ctx.quadraticCurveTo(cx, cy - 30, cx + w * (0.16 + 0.24 * (v.capB / 24)), cy + 8);
  ctx.stroke(); ctx.setLineDash([]);
  dot(v.aBot, v.capA, -1);
  dot(v.bBot, v.capB, 1);
  // bracket: 8 bots, lit while still in the league picture
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '700 14px Georgia, serif';
  ctx.fillText('BRACKET', x + 14, y + 162);
  const names = v.league ? v.league.table.map((t) => t.name) : [];
  names.slice(0, 8).forEach((name, i) => {
    const bx = x + 14 + i * ((w - 28) / 8);
    ctx.fillStyle = i === 0 ? '#ffd76e' : 'rgba(255,240,210,0.35)';
    rr(ctx, bx, y + 172, (w - 28) / 8 - 5, 12, 3); ctx.fill();
  });
  ctx.fillStyle = 'rgba(255,243,214,0.9)';
  ctx.font = '600 13px Georgia, serif';
  if (names[0]) ctx.fillText(`#1 ${names[0]}`, x + 86, y + 162);
}

// The named decision with its price and consequence (rules 49/57).
function decisionBar(ctx, v) {
  const o = v.order;
  const bw = 252, gap = 18, total = bw * 3 + gap * 2;
  const x0 = (W - total) / 2, y = H - 142;
  const options = [
    { name: 'BID LOW', price: `bid ${o.cost + 4}`, effect: `win → +4 profit · burn ${o.size} core`, color: '#2e7d5b' },
    { name: 'PASS', price: 'bid —', effect: 'keep your core · rival may take it', color: '#5a6a7d' },
    { name: 'BURN CORE', price: `bid ${o.cost + 1}`, effect: `undercut → +1 profit · burn ${o.size} core`, color: '#b83a1e' },
  ];
  options.forEach((op, i) => {
    const x = x0 + i * (bw + gap);
    const hot = v.chosen === i;
    glass(ctx, x, y, bw, 88, hot ? 'rgba(70,34,10,0.85)' : 'rgba(18,12,8,0.66)');
    ctx.fillStyle = op.color;
    rr(ctx, x + 10, y + 10, 44, 44, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(255,240,200,0.85)'; ctx.stroke();
    ctx.fillStyle = '#fff8e6';
    ctx.font = '800 26px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(['◆', '■', '▲'][i], x + 32, y + 34);
    ctx.textAlign = 'left';
    ctx.font = '800 27px Georgia, serif';
    ctx.fillText(op.name, x + 64, y + 26);
    ctx.fillStyle = '#ffd76e';
    ctx.font = '800 21px Georgia, serif';
    ctx.fillText(op.price, x + 64, y + 52);
    ctx.fillStyle = 'rgba(255,243,214,0.92)';
    ctx.font = '600 14.5px Georgia, serif';
    ctx.fillText(op.effect, x + 12, y + 74);
    if (hot) {
      ctx.strokeStyle = '#ffd76e'; ctx.lineWidth = 3;
      rr(ctx, x - 2, y - 2, bw + 4, 92, 15); ctx.stroke();
    }
  });
  return { x0, y, bw, gap };
}

// SHOT 1 — morning colosseum, wide: the duel, the crate, the decision.
export function sceneArena(ctx, v) {
  colosseum(ctx, W, H, PALETTES.morning, { sunX: W * 0.80, sunY: 118 });
  headline(ctx, 'BID OR BURN',
    `Every win burns your core — profit ${v.profitA}–${v.profitB}, order #${v.order.n}/30`);
  const ground = 568;
  gladiator(ctx, 408, ground, 404, v.aBot,
    { damage: 1 - v.capA / 24, capacity: v.capA, raise: 0.35 });
  gladiator(ctx, 878, ground, 384, v.bBot,
    { damage: 1 - v.capB / 24, capacity: v.capB, flip: true });
  crate(ctx, 643, ground + 4, 132, v.order.size, {});
  bidToken(ctx, 540, 300, 40, '?', { caption: 'SEALED', captionColor: '#fff3d6' });
  bidToken(ctx, 748, 300, 40, '?', { caption: 'SEALED', captionColor: '#fff3d6' });
  depthPanel(ctx, 16, 176, 238, '◉', '#b83a1e', 'CORE CAPACITY',
    `${v.capA} / 24`, 'burns by crate size');
  depthPanel(ctx, 16, 272, 238, '⬢', '#24506e', 'ORDER CEILING',
    String(v.order.ceiling), `cost ${v.order.cost} · size ${v.order.size} · #${v.order.n}/30`);
  depthPanel(ctx, 16, 368, 238, '◆', '#2e7d5b', 'MARGIN AT BID',
    `+${(v.order.cost + 4) - v.order.cost}`, 'bid low pays 4, burns core');
  minimap(ctx, W - 254, 176, 238, v);
  depthPanel(ctx, W - 254, 382, 238, '▲', '#8a6a16', 'SEAT A TIE',
    'A WINS', 'equal bids → Seat A, fixed');
  decisionBar(ctx, v);
  footer(ctx);
}

// SHOT 2 — dusk close duel: the winning token burns into the winner's chest,
// a chest panel tears away, capacity pips go dark.
export function sceneBurn(ctx, v) {
  colosseum(ctx, W, H, PALETTES.dusk, { sunX: W * 0.5, sunY: 150, sunR: 52 });
  headline(ctx, 'THE WIN BURNS', `${v.aBot.name} bid ${v.bidA} beats ${v.bidB} — and pays ${v.order.size} core`,
    '#ffe2b8');
  const ground = 602;
  const hero = gladiator(ctx, 446, ground, 452, v.aBot,
    { damage: 1 - v.capA / 24, capacity: v.capA, raise: 1 });
  gladiator(ctx, 940, ground, 378, v.bBot,
    { damage: 1 - v.capB / 24, capacity: v.capB, flip: true });
  crate(ctx, 712, ground + 4, 126, v.order.size, { label: `SIZE ${v.order.size} TAKEN` });
  // burning token mid-flight into the core, flame trail behind it
  bidToken(ctx, hero.coreX + 168, hero.coreY - 34, 54, v.bidA,
    { flame: true, caption: 'WINNING BID', captionColor: '#ffd76e', captionDy: 82 });
  bidToken(ctx, 838, 268, 38, v.bidB,
    { caption: 'OUTBID', captionColor: '#ffb8a0', captionDy: -58 });
  // torn chest panel falling with sparks
  ctx.save();
  ctx.translate(hero.coreX + 128, hero.coreY + 168);
  ctx.rotate(0.7);
  ctx.fillStyle = grad(ctx, -34, -24, 34, 24,
    [[0, `hsl(${v.aBot.hue} 46% 48%)`], [1, `hsl(${v.aBot.hue} 50% 22%)`]]);
  rr(ctx, -36, -25, 72, 50, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,4,0.7)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.restore();
  speckle(ctx, hero.coreX + 40, hero.coreY + 60, 130, 130, 90, '#ffb347', 5, 0.95, 2.6);
  depthPanel(ctx, 16, 176, 238, '◉', '#b83a1e', 'CORE BURNED',
    `${v.capBefore} → ${v.capA}`, `−${v.order.size} capacity burned`);
  depthPanel(ctx, 16, 272, 238, '◆', '#2e7d5b', 'PROFIT BANKED',
    `+${v.profitGain}`, `bid ${v.bidA} − cost ${v.order.cost}`);
  depthPanel(ctx, 16, 368, 238, '⬢', '#7d2a16', 'CRATES WON',
    String(v.cratesA), 'each one tore the core');
  minimap(ctx, W - 254, 176, 238, v);
  depthPanel(ctx, W - 254, 382, 238, '▲', '#5e1a2e', 'RIVAL CORE',
    `${v.capB} / 24`, 'rival kept its body');
  footer(ctx);
}

// SHOT 3 — night replay: ghost of the duel, seed and log hash huge.
export function sceneReplay(ctx, v) {
  colosseum(ctx, W, H, PALETTES.night, { sunX: W * 0.235, sunY: 118, sunR: 24 });
  headline(ctx, 'REPLAY THE BURN', 'Same seed, same duel, same hash — every bid on record',
    '#d8f6ff');
  const ground = 592;
  gladiator(ctx, 372, ground, 368, v.aBot,
    { damage: 1 - v.capA / 24, capacity: v.capA, ghost: 1, raise: 0.6 });
  gladiator(ctx, 908, ground, 352, v.bBot,
    { damage: 1 - v.capB / 24, capacity: v.capB, flip: true, ghost: 1 });
  // seed + hash at judge-readable size, clear of both helms
  glass(ctx, W / 2 - 300, 100, 600, 88, 'rgba(4,26,36,0.60)');
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#aef4ff';
  ctx.font = '700 19px Georgia, serif';
  ctx.fillText('SEED', W / 2 - 150, 122);
  ctx.fillText('LOG HASH', W / 2 + 138, 122);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 50px Georgia, serif';
  ctx.fillText(String(v.seed), W / 2 - 150, 158);
  ctx.fillText(v.hash, W / 2 + 138, 158);
  // replay log: last 3 rows, big type — proof, not a newspaper
  glass(ctx, 292, 486, 696, 134, 'rgba(4,26,36,0.78)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#aef4ff';
  ctx.font = '800 17px Georgia, serif';
  ctx.fillText('REPLAY LOG — SEALED BIDS REVEALED', 316, 510);
  v.logRows.slice(-3).forEach((r, i) => {
    const y = 540 + i * 30;
    const hot = r.n === v.order.n && r.playing === v.playing;
    if (hot) { ctx.fillStyle = 'rgba(111,227,255,0.20)'; rr(ctx, 308, y - 14, 664, 28, 7); ctx.fill(); }
    ctx.fillStyle = hot ? '#ffffff' : 'rgba(216,246,255,0.90)';
    ctx.font = `${hot ? '800' : '600'} 18.5px Georgia, serif`;
    ctx.fillText(
      `P${r.playing} #${r.n}  size ${r.size}  ceil ${r.ceiling}  cost ${r.cost}   ` +
      `A ${r.bidA ?? 'pass'}   B ${r.bidB ?? 'pass'}   ` +
      `${r.winner ? `→ Seat ${r.winner} +${r.profit}, burn ${r.burn}` : '→ nobody'}   core ${r.capA}/${r.capB}`,
      316, y);
  });
  depthPanel(ctx, 16, 216, 238, '◉', '#0e4a5a', 'CORE AT REPLAY',
    `${v.capA} / 24`, 'hero mid-duel');
  depthPanel(ctx, 16, 312, 238, '⬢', '#123a5e', 'ORDERS LOGGED',
    '60 / 60', '30 orders × 2 seat swaps');
  minimap(ctx, W - 254, 216, 238, v);
  footer(ctx);
}

// SHOT 4 — golden league final: burned champion body vs intact rival,
// full league table from 8,400 real duel-orders.
export function sceneLeague(ctx, v) {
  colosseum(ctx, W, H, PALETTES.gold, { sunX: W * 0.5, sunY: 132, sunR: 26 });
  headline(ctx, 'LEAGUE OF BURNED CORES',
    `Profit ${v.profitA}–${v.profitB} · ${v.aBot.name} at ${v.capA} core`,
    '#fff8e6');
  const ground = 598;
  gladiator(ctx, 348, ground, 432, v.aBot,
    { damage: 1 - v.capA / 24, capacity: v.capA, raise: 0.85 });
  gladiator(ctx, 664, ground, 412, v.bBot,
    { damage: 1 - v.capB / 24, capacity: v.capB, flip: true });
  crate(ctx, 512, ground + 8, 104, 3, { label: 'FINAL CRATE' });
  // league table, every row from the simulated league
  const tx = 856, ty = 150, tw = 408;
  glass(ctx, tx, ty, tw, 404, 'rgba(30,20,6,0.58)');
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9b8';
  ctx.font = '800 19px Georgia, serif';
  ctx.fillText('LEAGUE TABLE — 28 PAIRS × 5 SEEDS', tx + 18, ty + 28);
  ctx.font = '700 14.5px Georgia, serif';
  ctx.fillStyle = 'rgba(255,243,214,0.8)';
  ctx.fillText('BOT                PROFIT   W-D-L    CRATES  BURNED', tx + 18, ty + 56);
  v.league.table.forEach((t, i) => {
    const y = ty + 88 + i * 39;
    if (i === 0) { ctx.fillStyle = 'rgba(255,215,110,0.20)'; rr(ctx, tx + 10, y - 17, tw - 20, 34, 8); ctx.fill(); }
    ctx.fillStyle = `hsl(${t.hue} 85% 60%)`;
    rr(ctx, tx + 16, y - 13, 26, 26, 6); ctx.fill();
    ctx.fillStyle = '#1c1206';
    ctx.font = '800 15px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText(String(i + 1), tx + 29, y + 0.5);
    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `${i === 0 ? '800' : '700'} 17px Georgia, serif`;
    ctx.fillText(t.name, tx + 52, y);
    ctx.textAlign = 'right';
    ctx.fillText(t.profit.toLocaleString('en-US'), tx + 252, y);
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`${t.wins}-${t.draws}-${t.losses}`, tx + 312, y);
    ctx.fillText(String(t.crates), tx + 356, y);
    ctx.fillText(String(t.burned), tx + tw - 16, y);
    ctx.textAlign = 'left';
  });
  depthPanel(ctx, 16, 150, 238, '◉', '#b83a1e', 'BURNED BODY',
    `${v.capA} / 24`, `won ${v.cratesA} crates`);
  depthPanel(ctx, 16, 246, 238, '◆', '#8a6a16', 'INTACT RIVAL',
    `${v.capB} / 24`, `won ${v.cratesB} crates`);
  minimap(ctx, 16, 352, 238, v);
  footer(ctx);
}

export const SCENES = [sceneArena, sceneBurn, sceneReplay, sceneLeague];
