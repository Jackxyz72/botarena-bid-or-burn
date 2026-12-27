// Painted rendering for BID OR BURN: layered gradients, speckle texture,
// rivets, seams, contact shadows and floor reflections. No images, no fonts
// beyond the system stack, everything drawn from simulation state.

export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

// Deterministic speckle so a frame never shimmers between captures.
export function speckle(ctx, x, y, w, h, n, color, seed, alpha = 0.16, maxR = 2.2) {
  let a = seed >>> 0 || 7;
  const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + rnd() * h, r = 0.5 + rnd() * maxR;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
  }
  ctx.restore();
}

export function rivets(ctx, x, y, w, h, nx, ny, r = 3) {
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const px = nx === 1 ? x + w / 2 : x + (w * i) / (nx - 1);
    const py = ny === 1 ? y + h / 2 : y + (h * j) / (ny - 1);
    const g = ctx.createRadialGradient(px - r * 0.4, py - r * 0.4, 0.5, px, py, r);
    g.addColorStop(0, '#ffe9b8'); g.addColorStop(0.55, '#b98a3e'); g.addColorStop(1, '#5e4218');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
  }
}

// Deterministic broken-colour brush strokes: the full-painted pass that
// kills flat vector fills (aturan 78). Strokes follow a light direction.
export function brush(ctx, x, y, w, h, n, seed, colors, alpha = 0.13, len = 26) {
  let a = seed >>> 0 || 11;
  const rnd = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const px = x + rnd() * w, py = y + rnd() * h;
    const l = len * (0.35 + rnd() * 0.9), ang = -0.5 + rnd() * 0.55;
    ctx.strokeStyle = colors[Math.floor(rnd() * colors.length)];
    ctx.globalAlpha = alpha * (0.5 + rnd() * 0.9);
    ctx.lineWidth = 1.2 + rnd() * 3.4;
    ctx.beginPath(); ctx.moveTo(px, py);
    ctx.lineTo(px + Math.cos(ang) * l, py + Math.sin(ang) * l); ctx.stroke();
  }
  ctx.restore();
}

function plate(ctx, pts, stops, stroke = 'rgba(20,12,4,0.55)') {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  const ys = pts.map((p) => p[1]);
  ctx.fillStyle = grad(ctx, 0, Math.min(...ys), 0, Math.max(...ys), stops);
  ctx.fill();
  ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke();
}

// The machine colosseum: tiered arches, crowd, banners, arena rings.
// palette: {sky:[...], far, mid, floor:[...], glow, banner}
export function colosseum(ctx, W, H, pal, opts = {}) {
  const horizon = H * 0.62;
  ctx.fillStyle = grad(ctx, 0, 0, 0, horizon, pal.sky);
  ctx.fillRect(0, 0, W, horizon + 2);
  // sun / moon disc with halo
  const sx = opts.sunX ?? W * 0.78, sy = opts.sunY ?? H * 0.16;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, 190);
  halo.addColorStop(0, pal.glow); halo.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sx, sy, opts.sunR ?? 34, 0, 6.2832); ctx.fill();
  brush(ctx, 0, 0, W, horizon, 420, 5150, ['#ffffff', pal.glow, '#3a5a7a', '#e8b06a'], 0.055, 34);
  // far tier of arches
  for (let tier = 0; tier < 3; tier++) {
    const ty = horizon - 150 + tier * 46;
    const th = 58 - tier * 6;
    ctx.fillStyle = tier === 0 ? pal.far : tier === 1 ? pal.mid : pal.near;
    ctx.fillRect(-20, ty, W + 40, th + 60);
    const aw = 64 - tier * 8;
    for (let x = -10 + tier * 22; x < W + aw; x += aw + 14) {
      ctx.fillStyle = pal.archDark;
      ctx.beginPath();
      ctx.moveTo(x, ty + th);
      ctx.lineTo(x, ty + 20);
      ctx.arc(x + aw / 2, ty + 20, aw / 2, Math.PI, 0);
      ctx.lineTo(x + aw, ty + th);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = pal.archGlow;
      ctx.globalAlpha = 0.5;
      ctx.beginPath(); ctx.arc(x + aw / 2, ty + 26, 3.2, 0, 6.2832); ctx.fill();
      ctx.globalAlpha = 1;
    }
    speckle(ctx, 0, ty, W, th, 260, '#000000', 31 + tier, 0.10, 1.6);
    speckle(ctx, 0, ty, W, th, 160, '#ffffff', 97 + tier, 0.07, 1.4);
    // stone ledge + column shading so tiers read as built architecture
    ctx.fillStyle = 'rgba(255,238,200,0.28)';
    ctx.fillRect(-20, ty, W + 40, 4);
    ctx.fillStyle = 'rgba(0,0,0,0.30)';
    ctx.fillRect(-20, ty + th + 40, W + 40, 7);
    brush(ctx, 0, ty, W, th + 44, 240, 300 + tier, ['#000000', '#ffe9c4', pal.archGlow], 0.06, 22);
  }
  // crowd band
  speckle(ctx, 0, horizon - 44, W, 40, 900, pal.crowd, 1234, 0.5, 2.4);
  speckle(ctx, 0, horizon - 44, W, 40, 500, pal.crowd2, 5678, 0.45, 2.0);
  // distant gate towers + light rays: the arena is a place, not a backdrop
  for (const tx of [W * 0.16, W * 0.84]) {
    ctx.fillStyle = pal.far;
    ctx.beginPath();
    ctx.moveTo(tx - 34, horizon - 128); ctx.lineTo(tx, horizon - 196);
    ctx.lineTo(tx + 34, horizon - 128); ctx.lineTo(tx + 26, horizon - 40);
    ctx.lineTo(tx - 26, horizon - 40); ctx.closePath(); ctx.fill();
    ctx.fillStyle = pal.archGlow; ctx.globalAlpha = 0.85;
    ctx.beginPath(); ctx.arc(tx, horizon - 150, 7, 0, 6.2832); ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.save(); ctx.globalAlpha = 0.045; ctx.fillStyle = pal.glow;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx - 520 + i * 260, horizon);
    ctx.lineTo(sx - 400 + i * 260, horizon);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  // hanging banners, kept clear of the headline zone
  for (let i = 0; i < 4; i++) {
    const bx = W * [0.032, 0.118, 0.838, 0.924][i], bw = 46, bh = 92 + (i % 2) * 18;
    ctx.fillStyle = i % 2 ? pal.banner2 : pal.banner;
    ctx.beginPath();
    ctx.moveTo(bx, 0); ctx.lineTo(bx + bw, 0); ctx.lineTo(bx + bw, bh);
    ctx.lineTo(bx + bw / 2, bh - 22); ctx.lineTo(bx, bh);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,226,160,0.9)';
    ctx.beginPath(); ctx.arc(bx + bw / 2, 44, 13, 0, 6.2832); ctx.fill();
    ctx.fillStyle = i % 2 ? pal.banner2 : pal.banner;
    ctx.beginPath(); ctx.arc(bx + bw / 2, 44, 8, 0, 6.2832); ctx.fill();
    speckle(ctx, bx, 0, bw, bh, 60, '#000000', 400 + i, 0.12, 1.5);
  }
  // arena floor with perspective rings
  ctx.fillStyle = grad(ctx, 0, horizon, 0, H, pal.floor);
  ctx.fillRect(0, horizon, W, H - horizon);
  for (let i = 0; i < 6; i++) {
    const ry = horizon + 14 + i * i * 6.5 + i * 12;
    ctx.strokeStyle = pal.ring;
    ctx.globalAlpha = 0.55 - i * 0.06;
    ctx.lineWidth = 3 + i;
    ctx.beginPath();
    ctx.ellipse(W / 2, ry, W * (0.30 + i * 0.085), 16 + i * 9, 0, 0, 6.2832);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // perspective stone slabs radiating from the duel centre + worn cracks
  ctx.strokeStyle = 'rgba(30,18,6,0.35)'; ctx.lineWidth = 2;
  for (let i = 0; i <= 12; i++) {
    const fx = (W / 12) * i;
    ctx.beginPath(); ctx.moveTo(W / 2 + (fx - W / 2) * 0.28, horizon + 8);
    ctx.lineTo(fx, H); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(20,12,4,0.4)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 7; i++) {
    const cx0 = 140 + i * 165, cy0 = horizon + 60 + (i % 3) * 62;
    ctx.beginPath(); ctx.moveTo(cx0, cy0);
    ctx.lineTo(cx0 + 34, cy0 + 10); ctx.lineTo(cx0 + 58, cy0 + 4);
    ctx.lineTo(cx0 + 92, cy0 + 16); ctx.stroke();
  }
  // scattered spent bid coins + embers on the sand: past duels left a trace
  for (let i = 0; i < 26; i++) {
    const px = (i * 173) % W, py = horizon + 36 + ((i * 61) % (H - horizon - 60));
    ctx.fillStyle = i % 3 ? 'rgba(224,170,74,0.75)' : 'rgba(255,140,50,0.8)';
    ctx.beginPath(); ctx.ellipse(px, py, 5.5, 2.4, 0.3, 0, 6.2832); ctx.fill();
  }
  speckle(ctx, 0, horizon, W, H - horizon, 700, '#000000', 777, 0.10, 2.0);
  speckle(ctx, 0, horizon, W, H - horizon, 420, '#ffe9c4', 888, 0.08, 1.7);
  brush(ctx, 0, horizon, W, H - horizon, 620, 6160, ['#2c1a0c', '#ffe0ae', '#8a5a30', '#4a2c14'], 0.08, 30);
  // crowd heads with rim light, not just speckle
  for (let i = 0; i < 130; i++) { const hx = (i * 97) % W, hy = horizon - 38 + ((i * 37) % 30); ctx.fillStyle = 'rgba(24,14,8,0.75)'; ctx.beginPath(); ctx.arc(hx, hy, 3.4, 0, 6.2832); ctx.fill(); ctx.strokeStyle = 'rgba(255,220,160,0.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(hx, hy, 3.4, -2.4, -0.7); ctx.stroke(); }
  // foreground pillar silhouettes frame the wide shot
  for (const px of [-26, W - 44]) {
    ctx.fillStyle = grad(ctx, px, 0, px + 70, 0,
      [[0, 'rgba(16,10,6,0.92)'], [0.5, 'rgba(52,36,20,0.88)'], [1, 'rgba(10,6,4,0.94)']]);
    ctx.fillRect(px, 0, 70, H);
    rivets(ctx, px + 12, 60, 46, H - 140, 2, 7, 4);
  }
}

// A gladiator bot. (cx, groundY) anchor, height h. damage 0..1 drives core
// cracks, missing panels, smoke and the slump. flip faces it left.
export function gladiator(ctx, cx, groundY, h, bot, opts = {}) {
  const dmg = opts.damage ?? 0;
  const flip = opts.flip ? -1 : 1;
  const ghost = opts.ghost ?? 0;
  const u = h / 100; // one unit = 1% of bot height
  ctx.save();
  ctx.translate(cx, groundY);
  ctx.scale(flip, 1);
  if (ghost) ctx.globalAlpha = 0.80;
  const hue = bot.hue;
  const armor = ghost
    ? [[0, 'rgba(140,240,255,0.85)'], [0.5, 'rgba(60,160,200,0.8)'], [1, 'rgba(20,70,110,0.85)']]
    : [[0, `hsl(${hue} 42% 62%)`], [0.45, `hsl(${hue} 46% 40%)`], [1, `hsl(${hue} 50% 22%)`]];
  const dark = ghost
    ? [[0, 'rgba(90,200,235,0.8)'], [1, 'rgba(16,60,95,0.85)']]
    : [[0, `hsl(${hue} 34% 34%)`], [1, `hsl(${hue} 40% 15%)`]];
  const brass = [[0, '#f4d488'], [0.5, '#c79a45'], [1, '#7a5a1e']];
  const slump = dmg * 3.2 * u;
  // contact shadow + floor reflection smear
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, 2 * u, 30 * u, 4.6 * u, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = ghost ? 'rgba(90,220,255,0.20)' : `hsla(${hue} 70% 55% / 0.16)`;
  ctx.beginPath(); ctx.ellipse(0, 5 * u, 22 * u, 3 * u, 0, 0, 6.2832); ctx.fill();
  // legs: armored shins, knee discs, heavy feet
  for (const s of [-1, 1]) {
    const hipX = s * 9 * u, kneeX = s * 12.5 * u, footX = s * 13.5 * u;
    plate(ctx, [[hipX - 6 * u, -42 * u], [hipX + 6 * u, -42 * u],
      [kneeX + 5 * u, -22 * u], [kneeX - 5 * u, -22 * u]], dark);
    plate(ctx, [[kneeX - 5.5 * u, -23 * u], [kneeX + 5.5 * u, -23 * u],
      [footX + 5 * u, -4 * u], [footX - 5 * u, -4 * u]], armor);
    ctx.fillStyle = grad(ctx, kneeX, -27 * u, kneeX, -17 * u, brass);
    ctx.beginPath(); ctx.arc(kneeX, -22 * u, 4.6 * u, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,4,0.6)'; ctx.stroke();
    plate(ctx, [[footX - 8 * u, -4.5 * u], [footX + 9 * u, -4.5 * u],
      [footX + 10 * u, 0], [footX - 8 * u, 0]], dark);
    rivets(ctx, kneeX - 3.4 * u, -19 * u, 6.8 * u, 12 * u, 2, 3, 1.5 * u);
  }
  // pelvis skirt of hanging plates
  for (let i = -2; i <= 2; i++) {
    if (dmg > 0.55 && i === 2) continue; // a skirt plate has fallen off
    plate(ctx, [[i * 7 * u - 3.6 * u, -47 * u], [i * 7 * u + 3.6 * u, -47 * u],
      [i * 7.6 * u + 3 * u, -38 * u], [i * 7.6 * u - 3 * u, -38 * u]],
      i % 2 ? armor : brass);
  }
  // torso: broad chest plate narrowing to the waist
  const chestY = -88 * u + slump;
  plate(ctx, [[-21 * u, chestY + 6 * u], [21 * u, chestY + 6 * u],
    [15 * u, -46 * u], [-15 * u, -46 * u]], armor);
  plate(ctx, [[-21 * u, chestY + 6 * u], [0, chestY + 2 * u], [0, -46 * u], [-15 * u, -46 * u]],
    [[0, 'rgba(255,255,255,0.20)'], [1, 'rgba(255,255,255,0)']], 'rgba(0,0,0,0)');
  // volumetric side shade + abdominal plates + brass belt: volume, not a toy
  plate(ctx, [[7 * u, chestY + 4 * u], [21 * u, chestY + 6 * u], [15 * u, -46 * u], [5 * u, -46 * u]],
    [[0, 'rgba(0,0,0,0.06)'], [1, 'rgba(0,0,0,0.42)']], 'rgba(0,0,0,0)');
  for (let i = 0; i < 3; i++) {
    const ay = chestY + 30 * u + i * 5.2 * u, aw2 = (17 - i * 1.4) * u;
    plate(ctx, [[-aw2, ay], [aw2, ay], [aw2 - 1.2 * u, ay + 4.4 * u], [-aw2 + 1.2 * u, ay + 4.4 * u]],
      i % 2 ? dark : armor);
  }
  ctx.fillStyle = grad(ctx, 0, -50 * u, 0, -44 * u, brass);
  rr(ctx, -16 * u, -50 * u, 32 * u, 5.4 * u, 1.6 * u); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,4,0.65)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
  rivets(ctx, -13 * u, -47.4 * u, 26 * u, 0, 6, 1, 1.3 * u);
  // chest seams + rivet rows
  ctx.strokeStyle = 'rgba(14,8,3,0.55)'; ctx.lineWidth = 1.6 * u;
  for (const fy of [0.30, 0.58]) {
    const y = chestY + (46 * u + chestY * -1) * 0 + ( -46 * u - chestY) * fy;
    ctx.beginPath(); ctx.moveTo(-19 * u + fy * 5 * u, y); ctx.lineTo(19 * u - fy * 5 * u, y); ctx.stroke();
  }
  rivets(ctx, -18 * u, chestY + 9 * u, 36 * u, 30 * u, 5, 3, 1.7 * u);
  // missing side panel at high damage: dark cavity, wires, sparks
  if (dmg > 0.35) {
    const px = 8 * u, py = chestY + 22 * u;
    ctx.fillStyle = '#120a06';
    ctx.beginPath();
    ctx.moveTo(px, py); ctx.lineTo(px + 11 * u, py + 2 * u);
    ctx.lineTo(px + 9 * u, py + 15 * u); ctx.lineTo(px - 1 * u, py + 13 * u);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffcf6e'; ctx.lineWidth = 1.1 * u;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(px + 2 * u, py + 3 * u + i * 4 * u);
      ctx.quadraticCurveTo(px + 6 * u, py + 8 * u + i * 3 * u, px + 9 * u, py + 12 * u);
      ctx.stroke();
    }
    speckle(ctx, px, py, 11 * u, 15 * u, 26, '#ffb347', 42, 0.9, 1.3 * u);
  }
  // the core: burning heart of the machine, cracks grow with damage
  const coreX = -3 * u, coreY = chestY + 19 * u, coreR = 9.5 * u;
  const coreGlow = ctx.createRadialGradient(coreX, coreY, 1, coreX, coreY, coreR * 2.6);
  coreGlow.addColorStop(0, ghost ? 'rgba(160,245,255,0.85)' : 'rgba(255,170,60,0.75)');
  coreGlow.addColorStop(1, 'rgba(255,120,30,0)');
  ctx.fillStyle = coreGlow;
  ctx.beginPath(); ctx.arc(coreX, coreY, coreR * 2.6, 0, 6.2832); ctx.fill();
  ctx.fillStyle = grad(ctx, coreX, coreY - coreR, coreX, coreY + coreR, brass);
  ctx.beginPath(); ctx.arc(coreX, coreY, coreR + 2.4 * u, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,4,0.8)'; ctx.lineWidth = 1.8 * u; ctx.stroke();
  const fire = ctx.createRadialGradient(coreX, coreY, 0.5, coreX, coreY, coreR);
  if (ghost) { fire.addColorStop(0, '#eaffff'); fire.addColorStop(0.6, '#6fe3ff'); fire.addColorStop(1, '#1668a8'); }
  else if (dmg > 0.7) { fire.addColorStop(0, '#ffd9a0'); fire.addColorStop(0.45, '#e85d1e'); fire.addColorStop(1, '#571c08'); }
  else { fire.addColorStop(0, '#fff3c4'); fire.addColorStop(0.45, '#ffb347'); fire.addColorStop(1, '#d94f16'); }
  ctx.fillStyle = fire;
  ctx.beginPath(); ctx.arc(coreX, coreY, coreR, 0, 6.2832); ctx.fill();
  // capacity pips around the core ring: 24 segments, lit = capacity left
  const cap = opts.capacity ?? 24;
  ctx.strokeStyle = 'rgba(24,14,4,0.75)'; ctx.lineWidth = 3.4 * u;
  ctx.beginPath(); ctx.arc(coreX, coreY, coreR + 4.6 * u, 0, 6.2832); ctx.stroke();
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 6.2832 - 1.5708;
    const px = coreX + Math.cos(a) * (coreR + 4.6 * u);
    const py = coreY + Math.sin(a) * (coreR + 4.6 * u);
    if (i < cap) {
      const pg = ctx.createRadialGradient(px - 0.5 * u, py - 0.5 * u, 0.2, px, py, 1.9 * u);
      pg.addColorStop(0, '#fff8dc'); pg.addColorStop(1, ghost ? '#3ec8e8' : '#e89a1e');
      ctx.fillStyle = pg;
    } else ctx.fillStyle = 'rgba(46,32,18,0.95)';
    ctx.beginPath(); ctx.arc(px, py, 1.85 * u, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(20,12,4,0.7)'; ctx.lineWidth = 0.5 * u; ctx.stroke();
  }
  if (dmg > 0.12) { // cracks radiating from the core
    ctx.strokeStyle = 'rgba(16,8,3,0.8)'; ctx.lineWidth = 0.85 * u;
    const cracks = Math.floor(2 + dmg * 6);
    for (let i = 0; i < cracks; i++) {
      const a = i * 2.4 + 0.6;
      ctx.beginPath();
      ctx.moveTo(coreX + Math.cos(a) * coreR * 0.7, coreY + Math.sin(a) * coreR * 0.7);
      ctx.lineTo(coreX + Math.cos(a + 0.35) * coreR * (1.3 + dmg * 0.5), coreY + Math.sin(a + 0.35) * coreR * (1.3 + dmg * 0.5));
      ctx.lineTo(coreX + Math.cos(a + 0.1) * coreR * (1.65 + dmg * 0.8), coreY + Math.sin(a + 0.1) * coreR * (1.65 + dmg * 0.8));
      ctx.stroke();
    }
  }
  // arms: layered pauldrons, forearms, fists. raise lifts the near arm.
  const raise = opts.raise ?? 0;
  for (const s of [-1, 1]) {
    const shX = s * 23 * u, shY = chestY + 8 * u;
    const lift = s === 1 ? raise * 26 * u : 0;
    const elX = s * 30 * u, elY = chestY + 30 * u - lift * 0.55;
    const fiX = s * 27 * u, fiY = chestY + 48 * u - lift;
    plate(ctx, [[shX - 4 * u, shY], [elX + 5 * u, elY - 4 * u],
      [elX - 4 * u, elY + 5 * u], [shX - 7 * u, shY + 10 * u]], dark);
    plate(ctx, [[elX - 5 * u, elY], [elX + 6 * u, elY],
      [fiX + 6 * u, fiY], [fiX - 5 * u, fiY]], armor);
    for (let i = 0; i < 3; i++) { // pauldron shells
      ctx.fillStyle = grad(ctx, shX, shY - 12 * u + i * 5 * u, shX, shY + 6 * u + i * 5 * u,
        i === 1 ? brass : armor);
      ctx.beginPath();
      ctx.ellipse(shX + s * 2 * u, shY - 4 * u + i * 5.5 * u, (11 - i * 1.6) * u, 6.5 * u, s * 0.25, 0, 6.2832);
      ctx.fill();
      ctx.strokeStyle = 'rgba(20,12,4,0.5)'; ctx.lineWidth = 1.4 * u; ctx.stroke();
    }
    rivets(ctx, shX - 6 * u, shY - 8 * u, 12 * u, 10 * u, 3, 2, 1.4 * u);
    // fist
    ctx.fillStyle = grad(ctx, fiX, fiY - 4 * u, fiX, fiY + 8 * u, dark);
    rr(ctx, fiX - 6 * u, fiY - 2 * u, 12.5 * u, 11 * u, 3.5 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(14,8,3,0.6)'; ctx.stroke();
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(fiX - 3 * u + i * 3.6 * u, fiY); ctx.lineTo(fiX - 3 * u + i * 3.6 * u, fiY + 7 * u);
      ctx.stroke();
    }
  }
  // helm: crested dome, glowing visor slit, jaw plate
  const headY = chestY - 8 * u;
  plate(ctx, [[-8 * u, headY + 4 * u], [8 * u, headY + 4 * u],
    [6.5 * u, headY + 13 * u], [-6.5 * u, headY + 13 * u]], dark);
  ctx.fillStyle = grad(ctx, 0, headY - 13 * u, 0, headY + 6 * u, armor);
  ctx.beginPath();
  ctx.moveTo(-9.5 * u, headY + 5 * u);
  ctx.quadraticCurveTo(-10 * u, headY - 11 * u, 0, headY - 12.5 * u);
  ctx.quadraticCurveTo(10 * u, headY - 11 * u, 9.5 * u, headY + 5 * u);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(20,12,4,0.55)'; ctx.lineWidth = 1.6 * u; ctx.stroke();
  // crest fin
  ctx.fillStyle = ghost ? 'rgba(150,240,255,0.9)' : `hsl(${hue} 85% 52%)`;
  ctx.beginPath();
  ctx.moveTo(-2.5 * u, headY - 12 * u);
  ctx.quadraticCurveTo(6 * u, headY - 20 * u, 13 * u, headY - 15 * u);
  ctx.quadraticCurveTo(6 * u, headY - 13.5 * u, 1 * u, headY - 10.5 * u);
  ctx.closePath(); ctx.fill();
  // visor
  ctx.fillStyle = '#140b04';
  rr(ctx, -7.5 * u, headY - 3.5 * u, 15 * u, 4.6 * u, 2.2 * u); ctx.fill();
  ctx.fillStyle = ghost ? '#c8fbff' : (dmg > 0.7 ? '#ff7a2e' : '#ffd76e');
  rr(ctx, -6.4 * u, headY - 2.4 * u, 12.8 * u, 2.4 * u, 1.2 * u); ctx.fill();
  rivets(ctx, -7 * u, headY + 7 * u, 14 * u, 3 * u, 4, 1, 1.2 * u);
  // name plate on the waist
  if (opts.namePlate !== false) {
    ctx.fillStyle = 'rgba(16,10,5,0.82)';
    rr(ctx, -19 * u, -45.5 * u, 38 * u, 7.5 * u, 2 * u); ctx.fill();
    ctx.strokeStyle = 'rgba(255,215,110,0.75)'; ctx.lineWidth = 1.2 * u; ctx.stroke();
    ctx.fillStyle = '#ffe9b8';
    ctx.font = `700 ${4.7 * u}px Georgia, 'Times New Roman', serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.scale(flip, 1);
    ctx.fillText(bot.name, 0, -41.6 * u);
    ctx.restore();
  }

  // battle wear: scratches, soot, rim light — painted metal, not a toy
  if (!ghost) {
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, chestY + 24 * u, 23 * u, 26 * u, 0, 0, 6.2832); ctx.clip();
    brush(ctx, -24 * u, chestY, 48 * u, 52 * u, 220, 7000 + hue, ['#ffffff', '#1c1006', `hsl(${hue} 70% 72%)`, '#3a2410'], 0.12, 5 * u);
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.ellipse(0, -24 * u, 27 * u, 24 * u, 0, 0, 6.2832); ctx.clip();
    brush(ctx, -30 * u, -46 * u, 60 * u, 46 * u, 150, 8000 + hue, ['#ffffff', '#201206', '#6a4a22'], 0.14, 6 * u);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,240,200,0.34)'; ctx.lineWidth = 1.3 * u; ctx.lineCap = 'round';
    for (let i = 0; i < 9; i++) { const sx0 = -18 * u + i * 4.4 * u, sy0 = chestY + 10 * u + (i % 3) * 11 * u;
      ctx.beginPath(); ctx.moveTo(sx0, sy0); ctx.lineTo(sx0 + 5 * u, sy0 + 2.2 * u); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,226,170,0.38)'; ctx.lineWidth = 1.1 * u;
    ctx.beginPath(); ctx.moveTo(-21 * u, chestY + 7 * u); ctx.lineTo(-15.5 * u, -47 * u); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, headY - 2 * u, 10 * u, -2.7, -1.2); ctx.stroke();
    speckle(ctx, -22 * u, chestY + 30 * u, 44 * u, 18 * u, 90, '#140a04', 9000 + hue, 0.28, 1.8 * u);
  }
  // smoke wisps when the core is badly burned
  if (dmg > 0.45 && !ghost) {
    for (let i = 0; i < 5; i++) {
      const px = coreX + (i - 2) * 4 * u, py = coreY - coreR - i * 7 * u;
      const g = ctx.createRadialGradient(px, py, 1, px, py, 9 * u);
      g.addColorStop(0, 'rgba(40,32,28,0.34)'); g.addColorStop(1, 'rgba(40,32,28,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(px, py, 9 * u, 0, 6.2832); ctx.fill();
    }
  }
  ctx.restore();
  return { coreX: cx + flip * -3 * u, coreY: groundY + chestY + 19 * u, u };
}

// The prize crate: banded, stencilled with its size, glowing seams.
export function crate(ctx, cx, groundY, w, size, opts = {}) {
  const h = w * 0.78;
  const x = cx - w / 2, y = groundY - h;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.ellipse(cx, groundY + 4, w * 0.58, w * 0.10, 0, 0, 6.2832); ctx.fill();
  ctx.fillStyle = grad(ctx, x, y, x, groundY,
    [[0, '#a8743a'], [0.5, '#7d5226'], [1, '#4e3013']]);
  rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = 'rgba(24,14,4,0.8)'; ctx.lineWidth = 3; ctx.stroke();
  // side face for depth
  ctx.fillStyle = grad(ctx, x + w, y, x + w + w * 0.16, groundY,
    [[0, '#6b451f'], [1, '#3c240e']]);
  ctx.beginPath();
  ctx.moveTo(x + w, y + 6); ctx.lineTo(x + w + w * 0.16, y - h * 0.12);
  ctx.lineTo(x + w + w * 0.16, groundY - h * 0.12); ctx.lineTo(x + w, groundY - 4);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = grad(ctx, x, y - h * 0.12, x, y,
    [[0, '#c08c46'], [1, '#8a5f2c']]);
  ctx.beginPath();
  ctx.moveTo(x + 4, y); ctx.lineTo(x + w * 0.16, y - h * 0.12);
  ctx.lineTo(x + w + w * 0.16, y - h * 0.12); ctx.lineTo(x + w - 4, y);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // planks + iron bands + rivets
  ctx.strokeStyle = 'rgba(30,18,6,0.55)'; ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + 4, y + (h * i) / 4); ctx.lineTo(x + w - 4, y + (h * i) / 4); ctx.stroke();
  }
  for (const fx of [0.14, 0.86]) {
    ctx.fillStyle = grad(ctx, x + w * fx, y, x + w * fx + 14, y,
      [[0, '#5a5f6b'], [0.5, '#9aa1ad'], [1, '#434854']]);
    ctx.fillRect(x + w * fx - 7, y + 2, 14, h - 4);
    rivets(ctx, x + w * fx, y + 12, 0, h - 24, 1, 4, 3);
  }
  // diagonal braces + corner irons
  ctx.strokeStyle = 'rgba(40,24,8,0.65)'; ctx.lineWidth = Math.max(4, w * 0.045);
  ctx.beginPath(); ctx.moveTo(x + 8, y + h - 8); ctx.lineTo(x + w * 0.30, y + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + w - 8, y + h - 8); ctx.lineTo(x + w * 0.70, y + 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,160,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 10, y + h - 12); ctx.lineTo(x + w * 0.30, y + 12); ctx.stroke();
  speckle(ctx, x, y, w, h, 130, '#2c1a08', 99, 0.16, 1.8);
  brush(ctx, x, y, w, h, 120, 4242, ['#2c1a08', '#e8b878', '#5a3a18'], 0.18, w * 0.22);
  // glowing size stencil
  const glow = ctx.createRadialGradient(cx, y + h / 2, 2, cx, y + h / 2, w * 0.42);
  glow.addColorStop(0, 'rgba(255,190,80,0.5)'); glow.addColorStop(1, 'rgba(255,190,80,0)');
  ctx.fillStyle = glow; ctx.fillRect(x - 10, y - 10, w + 20, h + 20);
  ctx.fillStyle = '#ffe9b8';
  ctx.font = `800 ${w * 0.42}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,140,30,0.9)'; ctx.shadowBlur = 16;
  ctx.fillText(String(size), cx, y + h / 2 + 2);
  ctx.shadowBlur = 0;
  if (opts.label) {
    ctx.font = `700 ${Math.max(13, w * 0.13)}px Georgia, serif`;
    ctx.fillStyle = '#fff3d6';
    ctx.fillText(opts.label, cx, groundY + w * 0.16);
  }
}

// A sealed bid token: brass coin, number stamped, flame trail when burning.
export function bidToken(ctx, cx, cy, r, value, opts = {}) {
  if (opts.flame) {
    for (let i = 0; i < 7; i++) {
      const fx = cx - r * (0.8 + i * 0.55), fy = cy + Math.sin(i * 1.7) * r * 0.22;
      const fr = r * (0.85 - i * 0.1);
      const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, fr);
      g.addColorStop(0, 'rgba(255,214,120,0.85)');
      g.addColorStop(0.55, 'rgba(255,120,35,0.55)');
      g.addColorStop(1, 'rgba(200,50,10,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 6.2832); ctx.fill();
    }
    speckle(ctx, cx - r * 4.4, cy - r, r * 3.6, r * 2, 60, '#ffb347', 7, 0.9, 2.4);
  }
  const g = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#fff0bc'); g.addColorStop(0.55, '#e0aa4a'); g.addColorStop(1, '#8a5f1c');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = '#5e4212'; ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = 'rgba(94,66,18,0.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, 6.2832); ctx.stroke();
  rivets(ctx, cx - r * 0.62, cy - r * 0.62, r * 1.24, r * 1.24, 2, 2, r * 0.07);
  ctx.fillStyle = '#4a3208';
  ctx.font = `800 ${r * 0.95}px Georgia, serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(value), cx, cy + r * 0.04);
  ctx.strokeStyle = 'rgba(255,248,220,0.85)'; ctx.lineWidth = Math.max(2, r * 0.06);
  ctx.beginPath(); ctx.arc(cx, cy, r * 0.9, -2.6, -1.5); ctx.stroke();
  if (opts.caption) {
    ctx.font = `800 ${r * 0.36}px Georgia, serif`;
    ctx.fillStyle = opts.captionColor || '#fff3d6';
    ctx.shadowColor = 'rgba(0,0,0,0.65)'; ctx.shadowBlur = 5;
    ctx.fillText(opts.caption, cx, cy + (opts.captionDy ?? r * 1.34));
    ctx.shadowBlur = 0;
  }
}
