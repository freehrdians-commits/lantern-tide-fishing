// Lantern Tide's painter: one 1280x720 canvas, everything drawn from code —
// sky by the hour, living water, fish under the surface, the dock, the
// angler, the bending rod and the line to whatever is on its end.

import { clamp, lerp, hashString } from './random.js';
import { SPECIES, RARITY } from './data.js';
import { castDistance, dayProgress } from './engine.js';

export const W = 1280;
export const H = 720;
const WATER_Y = 404;
const DOCK_EDGE = 262;
const ANGLER_X = 196;
const DECK_Y = 378;

// Metres from the dock edge to canvas x. Far casts land near the right edge.
export const distToX = (m) => DOCK_EDGE + 34 + m * 25.5;

// --- particles (splashes, droplets, sparkles) -------------------------------
const particles = [];
export function spawnSplash(x, y, count = 26, power = 1) {
  for (let i = 0; i < count; i++) {
    const a = -Math.PI / 2 + (hashString(`${x}:${i}:${particles.length}`) - 0.5) * 1.7;
    const sp = (60 + hashString(`s${i}${x}`) * 170) * power;
    particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.55 + hashString(`l${i}`) * 0.4, t: 0, r: 1.6 + hashString(`r${i}`) * 2.6 });
  }
}
export function spawnSparkles(x, y, count = 18, color = '#ffd97a') {
  for (let i = 0; i < count; i++) {
    particles.push({ x: x + (hashString(`x${i}${y}`) - 0.5) * 120, y: y + (hashString(`y${i}${x}`) - 0.5) * 70, vx: 0, vy: -14 - hashString(`v${i}`) * 22, life: 0.9, t: 0, r: 2.2, sparkle: true, color });
  }
}
function drawParticles(ctx, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.t += dt;
    if (p.t >= p.life) { particles.splice(i, 1); continue; }
    if (!p.sparkle) p.vy += 620 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    const a = 1 - p.t / p.life;
    ctx.globalAlpha = a * 0.9;
    ctx.fillStyle = p.sparkle ? p.color : '#eaf7ff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// --- sky ---------------------------------------------------------------------
const SKY_KEYS = [
  { at: 0.0, top: '#2e4470', mid: '#e8907c', low: '#ffd9a0', sun: '#ffb26b', waterTop: '#3d7d99', waterDeep: '#173f57' },
  { at: 0.22, top: '#5ea9dd', mid: '#a8d8ef', low: '#eaf7ee', sun: '#fff3b0', waterTop: '#3fa3b8', waterDeep: '#175d75' },
  { at: 0.52, top: '#4a9fd8', mid: '#9fd4ec', low: '#e8f6ef', sun: '#fff7c4', waterTop: '#35a0b5', waterDeep: '#14586e' },
  { at: 0.8, top: '#4a6fa5', mid: '#e8a37c', low: '#ffd9a0', sun: '#ffb26b', waterTop: '#33748f', waterDeep: '#143c52' },
  { at: 1.0, top: '#232c52', mid: '#8c5a7d', low: '#f2a56b', sun: '#ff9a5c', waterTop: '#2a5d7d', waterDeep: '#10283e' },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const ca = hexRgb(a); const cb = hexRgb(b);
  return `rgb(${ca.map((v, i) => Math.round(lerp(v, cb[i], t))).join(',')})`;
}
function skyAt(progress) {
  let i = 0;
  while (i < SKY_KEYS.length - 2 && progress > SKY_KEYS[i + 1].at) i++;
  const a = SKY_KEYS[i]; const b = SKY_KEYS[i + 1];
  const t = clamp((progress - a.at) / (b.at - a.at), 0, 1);
  const out = {};
  for (const k of ['top', 'mid', 'low', 'sun', 'waterTop', 'waterDeep']) out[k] = mixHex(a[k], b[k], t);
  return out;
}

function drawSky(ctx, g, sky, t) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  const p = dayProgress(g);
  const sunX = lerp(240, 1080, p);
  const sunY = WATER_Y - 40 - Math.sin(p * Math.PI) * 235;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(0.25, 'rgba(255,214,140,0.55)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 30, 0, Math.PI * 2); ctx.fill();

  // Clouds drifting with the breeze, kept clear of the HUD.
  ctx.fillStyle = 'rgba(255,238,222,0.42)';
  for (let i = 0; i < 7; i++) {
    const cx = ((hashString(`cloud${i}`) * 1500 + t * (4 + i)) % 1500) - 110;
    const cy = 104 + hashString(`cloudy${i}`) * 118;
    const s = 0.45 + hashString(`clouds${i}`) * 0.55;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -14, 24]]) {
      ctx.beginPath(); ctx.arc(cx + dx * s, cy + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    }
  }

  // Layered hills and a lighthouse on the far shore.
  ctx.fillStyle = 'rgba(52,84,104,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 46 - Math.sin(x * 0.006 + 2) * 34 - Math.sin(x * 0.017) * 12);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(38,66,84,0.8)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WATER_Y - 18 - Math.sin(x * 0.009 + 5) * 22);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  const lx = 1152;
  ctx.fillStyle = '#4a5a66';
  ctx.beginPath(); ctx.ellipse(lx + 10, WATER_Y + 2, 44, 13, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8e2d4'; ctx.fillRect(lx, WATER_Y - 118, 20, 104);
  ctx.fillStyle = '#c94f42'; ctx.fillRect(lx, WATER_Y - 96, 20, 16); ctx.fillRect(lx, WATER_Y - 62, 20, 16);
  ctx.fillStyle = '#33414f'; ctx.fillRect(lx - 3, WATER_Y - 132, 26, 15);
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(lx + 4, WATER_Y - 129, 12, 9);
  return { sunX, sunY };
}

// --- water -------------------------------------------------------------------
function drawWater(ctx, g, sky, t, sunX) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, sky.waterTop);
  grad.addColorStop(0.35, mixHex('#1d6a86', '#0f3a52', dayProgress(g)));
  grad.addColorStop(1, sky.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path.
  for (let i = 0; i < 34; i++) {
    const row = hashString(`glit${i}`);
    const y = WATER_Y + 6 + row * 64;
    const spread = 20 + row * 90;
    const x = sunX + (hashString(`glitx${i}`) - 0.5) * spread * 2 + Math.sin(t * 1.7 + i) * 7;
    ctx.globalAlpha = 0.1 + 0.22 * Math.abs(Math.sin(t * 2 + i * 1.3));
    ctx.fillStyle = '#ffe9b0';
    ctx.fillRect(x, y, 10 + hashString(`glitw${i}`) * 22, 2);
  }
  ctx.globalAlpha = 1;

  // God rays under the surface.
  ctx.fillStyle = 'rgba(190,235,255,0.07)';
  for (let i = 0; i < 5; i++) {
    const x = 340 + i * 190 + Math.sin(t * 0.3 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }

  // Sandy bed, rocks, plants — spot dressing.
  ctx.fillStyle = g.spot === 'reef' ? '#c9a877' : '#b7a06e';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 46) ctx.lineTo(x, H - 26 - Math.sin(x * 0.011 + 1) * 12);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 16; i++) {
    const x = 60 + hashString(`rock${i}`) * 1180;
    const y = H - 18 - hashString(`rocky${i}`) * 26;
    ctx.fillStyle = i % 3 ? '#5d6d72' : '#71838a';
    ctx.beginPath(); ctx.ellipse(x, y, 16 + hashString(`rockw${i}`) * 30, 9 + hashString(`rockh${i}`) * 8, 0, 0, Math.PI * 2); ctx.fill();
  }
  const plantColor = g.spot === 'marsh' ? '#3f7d4e' : '#2e7d6b';
  for (let i = 0; i < 26; i++) {
    const x = 40 + hashString(`plant${i}`) * 1210;
    const hgt = 46 + hashString(`planth${i}`) * (g.spot === 'marsh' ? 130 : 84);
    ctx.strokeStyle = plantColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, H - 22);
    ctx.quadraticCurveTo(x + Math.sin(t * 1.1 + i) * 12, H - 22 - hgt * 0.6, x + Math.sin(t * 1.1 + i + 0.6) * 20, H - 22 - hgt);
    ctx.stroke();
  }
  if (g.spot === 'reef') drawCoral(ctx, t);
  if (g.spot === 'marsh') drawReeds(ctx, t);

  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const speed = 16 + hashString(`bub${i}`) * 26;
    const y = H - 30 - ((t * speed + hashString(`buby${i}`) * 300) % 280);
    const x = 80 + hashString(`bubx${i}`) * 1140 + Math.sin(t * 2 + i) * 5;
    ctx.beginPath(); ctx.arc(x, y, 2 + hashString(`bubr${i}`) * 3.4, 0, Math.PI * 2); ctx.stroke();
  }

  // Surface waves.
  for (let row = 0; row < 3; row++) {
    ctx.strokeStyle = `rgba(235,250,255,${0.5 - row * 0.14})`;
    ctx.lineWidth = 2.2 - row * 0.5;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 14) {
      const y = WATER_Y + row * 9 + Math.sin(x * 0.028 + t * (1.6 + row * 0.4)) * 3.2;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawCoral(ctx, t) {
  const colors = ['#e87a8a', '#f2a65a', '#c96f9b', '#e87a5a'];
  for (let i = 0; i < 12; i++) {
    const x = 330 + hashString(`coral${i}`) * 900;
    const baseY = H - 24 - hashString(`coraly${i}`) * 18;
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (let b = -1; b <= 1; b++) {
      ctx.beginPath();
      ctx.moveTo(x, baseY);
      ctx.quadraticCurveTo(x + b * 16, baseY - 26, x + b * 26 + Math.sin(t + i + b) * 3, baseY - 44 - Math.abs(b) * -8);
      ctx.stroke();
    }
  }
  ctx.lineCap = 'butt';
}

function drawReeds(ctx, t) {
  for (let i = 0; i < 30; i++) {
    const x = 300 + hashString(`reed${i}`) * 940;
    const hgt = 90 + hashString(`reedh${i}`) * 90;
    const sway = Math.sin(t * 1.2 + i * 0.7) * 7;
    ctx.strokeStyle = '#4a7d4e';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 26);
    ctx.quadraticCurveTo(x + sway * 0.5, WATER_Y - hgt * 0.5, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#7a5230';
      ctx.beginPath(); ctx.ellipse(x + sway, WATER_Y - hgt + 12, 4.5, 15, sway * 0.02, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// --- fish --------------------------------------------------------------------
// One procedural fish painter for every species: body, belly, tail, fins and
// its pattern, in the species' own colours. dir = 1 faces right, -1 left.
export function drawFishShape(ctx, sp, x, y, size, dir = 1, t = 0, alpha = 1) {
  const wag = Math.sin(t * 7 + x * 0.02) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = alpha;
  const L = size; const Hh = size * 0.27;
  // Tail: a forked fan, narrower than the body is deep.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.4, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * (0.92 + wag), -L * 0.7, -Hh * 1.08);
  ctx.quadraticCurveTo(-L * 0.58, 0, -L * 0.7, Hh * 1.08);
  ctx.quadraticCurveTo(-L * 0.62, Hh * (0.92 - wag), -L * 0.4, 0);
  ctx.fill();
  // Body: long and torpedo-shaped, nose at +0.62L.
  const grad = ctx.createLinearGradient(0, -Hh, 0, Hh);
  grad.addColorStop(0, sp.body);
  grad.addColorStop(0.68, sp.body);
  grad.addColorStop(1, sp.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.46, 0);
  ctx.quadraticCurveTo(-L * 0.18, -Hh * 1.12, L * 0.22, -Hh * 0.94);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.62, L * 0.62, -Hh * 0.08);
  ctx.quadraticCurveTo(L * 0.62, Hh * 0.34, L * 0.36, Hh * 0.78);
  ctx.quadraticCurveTo(-L * 0.1, Hh * 1.08, -L * 0.46, 0);
  ctx.fill();
  // Pattern, clipped to the body.
  ctx.save();
  ctx.clip();
  ctx.fillStyle = sp.fin;
  ctx.globalAlpha = alpha * 0.55;
  if (sp.pattern === 'bars') {
    for (let i = 0; i < 4; i++) ctx.fillRect(-L * 0.34 + i * L * 0.2, -Hh * 1.2, L * 0.09, Hh * 2.4);
  } else if (sp.pattern === 'stripe') {
    ctx.fillRect(-L * 0.5, -Hh * 0.16, L * 1.1, Hh * 0.34);
  } else if (sp.pattern === 'spots') {
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.36 + hashString(`${sp.id}s${i}`) * L * 0.8, (hashString(`${sp.id}t${i}`) - 0.5) * Hh * 1.3, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'scales') {
    ctx.strokeStyle = sp.fin; ctx.lineWidth = 1.6;
    for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.34 + i * L * 0.15 + (r % 2) * L * 0.07, -Hh * 0.5 + r * Hh * 0.5, size * 0.085, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  } else if (sp.pattern === 'patches') {
    ctx.fillStyle = '#d94f30';
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.ellipse(-L * 0.3 + hashString(`${sp.id}p${i}`) * L * 0.72, (hashString(`${sp.id}q${i}`) - 0.5) * Hh, size * 0.13, size * 0.09, i, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (sp.pattern === 'glow') {
    ctx.fillStyle = '#ffd97a';
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(-L * 0.38 + i * L * 0.16, Hh * 0.28, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;
  // Dorsal + pectoral fins.
  ctx.fillStyle = sp.fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.16, -Hh * 0.92);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 1.5, L * 0.2, -Hh * 0.78);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.66, -L * 0.16, -Hh * 0.92);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(L * 0.08, Hh * 0.42, size * 0.13, size * 0.06, 0.7 + wag, 0, Math.PI * 2);
  ctx.fill();
  // Gill curve and eye.
  ctx.strokeStyle = 'rgba(20,40,50,0.35)';
  ctx.lineWidth = Math.max(1.4, size * 0.02);
  ctx.beginPath();
  ctx.arc(L * 0.3, 0, Hh * 0.62, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(L * 0.4, -Hh * 0.24, size * 0.055, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#16232e';
  ctx.beginPath(); ctx.arc(L * 0.42, -Hh * 0.24, size * 0.03, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawAmbientFish(ctx, g, t) {
  const colorful = [3, 7, 5, 10, 2, 8, 12, 6]; // carp, koi, trout, sturgeon, perch, eel, lanternfish, catfish
  for (let i = 0; i < 8; i++) {
    const sp = SPECIES[colorful[i]];
    const speed = 14 + hashString(`ambs${i}`) * 22;
    const span = 980;
    const raw = (t * speed + hashString(`ambx${i}`) * span * 2) % (span * 2);
    const goingRight = raw < span;
    const x = 320 + (goingRight ? raw : span * 2 - raw);
    const y = WATER_Y + 74 + hashString(`amby${i}`) * 168 + Math.sin(t * 0.9 + i * 2) * 9;
    const size = 52 + hashString(`ambz${i}`) * 62;
    drawFishShape(ctx, sp, x, y, size, goingRight ? 1 : -1, t + i, 0.78);
  }
}

// --- dock, angler, lanterns --------------------------------------------------
function drawDockAndAngler(ctx, g, t, rodTip) {
  // Pilings and deck.
  ctx.fillStyle = '#5d4630';
  for (const x of [26, 118, 210, 252]) ctx.fillRect(x, DECK_Y, 15, H - DECK_Y - 60);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 ? '#8a6844' : '#7a5a3a';
    ctx.fillRect(0, DECK_Y + i * 2, DOCK_EDGE + 8, 13 - i);
    break;
  }
  ctx.fillStyle = '#8a6844';
  ctx.fillRect(0, DECK_Y, DOCK_EDGE + 8, 14);
  ctx.strokeStyle = 'rgba(60,40,22,0.5)';
  ctx.lineWidth = 2;
  for (let x = 34; x < DOCK_EDGE; x += 38) {
    ctx.beginPath(); ctx.moveTo(x, DECK_Y); ctx.lineTo(x, DECK_Y + 14); ctx.stroke();
  }
  ctx.fillStyle = '#6e5236';
  ctx.fillRect(0, DECK_Y + 14, DOCK_EDGE + 8, 7);

  // Tackle crate, bucket, coiled rope.
  ctx.fillStyle = '#a3743f'; ctx.fillRect(38, DECK_Y - 40, 56, 40);
  ctx.strokeStyle = '#7a5527'; ctx.strokeRect(38, DECK_Y - 40, 56, 40);
  ctx.beginPath(); ctx.moveTo(38, DECK_Y - 20); ctx.lineTo(94, DECK_Y - 20); ctx.stroke();
  ctx.fillStyle = '#3d7d8c';
  ctx.beginPath();
  ctx.moveTo(112, DECK_Y - 34); ctx.lineTo(146, DECK_Y - 34); ctx.lineTo(141, DECK_Y); ctx.lineTo(117, DECK_Y);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(226, DECK_Y - 4, 20, 6, 0, 0, Math.PI * 2); ctx.stroke();

  // Lantern post at the dock edge, and the festival string to the far pole.
  const dusk = clamp((dayProgress(g) - 0.55) / 0.45, 0.15, 1);
  ctx.fillStyle = '#4c3a26';
  ctx.fillRect(DOCK_EDGE - 8, DECK_Y - 168, 9, 168);
  ctx.fillRect(1216, WATER_Y - 196, 9, WATER_Y - (WATER_Y - 196) + 30);
  drawLantern(ctx, DOCK_EDGE - 4, DECK_Y - 182, 17, dusk, t);
  ctx.strokeStyle = 'rgba(40,36,44,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(DOCK_EDGE - 4, DECK_Y - 196);
  ctx.quadraticCurveTo(760, DECK_Y - 268, 1220, WATER_Y - 196);
  ctx.stroke();
  const lanternColors = ['#ffb84d', '#ff8a6b', '#ffd97a', '#ff7d9c', '#ffb84d'];
  for (let i = 1; i <= 9; i++) {
    const u = i / 10;
    const x = (1 - u) * (1 - u) * (DOCK_EDGE - 4) + 2 * (1 - u) * u * 760 + u * u * 1220;
    const y = (1 - u) * (1 - u) * (DECK_Y - 196) + 2 * (1 - u) * u * (DECK_Y - 268) + u * u * (WATER_Y - 196);
    drawLantern(ctx, x, y + 17, 12.5, dusk, t + i, lanternColors[i % lanternColors.length]);
  }

  drawAngler(ctx, g, t, rodTip);
}

function drawLantern(ctx, x, y, r, glowStrength, t, color = '#ffb84d') {
  const flicker = 0.92 + Math.sin(t * 6 + x) * 0.08;
  const glow = ctx.createRadialGradient(x, y, 2, x, y, r * 4.2);
  glow.addColorStop(0, `rgba(255,190,90,${0.55 * glowStrength * flicker})`);
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r * 4.2, y - r * 4.2, r * 8.4, r * 8.4);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(146,84,30,0.65)';
  ctx.lineWidth = 1.6;
  for (const s of [-0.5, 0, 0.5]) {
    ctx.beginPath(); ctx.ellipse(x, y, Math.abs(r * 0.82 * Math.cos(s * 1.6)) + 1, r, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.fillStyle = '#7a4a22';
  ctx.fillRect(x - r * 0.4, y - r - 4, r * 0.8, 5);
  ctx.fillRect(x - r * 0.4, y + r - 1, r * 0.8, 5);
}

function drawAngler(ctx, g, t, rodTip) {
  const x = ANGLER_X; const feet = DECK_Y;
  const lean = g.phase === 'fight' ? clamp(g.fight.tension / 100, 0, 1) * 9
    : g.phase === 'charge' ? -g.charge * 7 : Math.sin(t * 1.4) * 1.6;
  // Legs and boots.
  ctx.strokeStyle = '#3c4a5a'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - 4, feet - 58); ctx.lineTo(x - 13, feet - 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, feet - 58); ctx.lineTo(x + 17, feet - 6); ctx.stroke();
  ctx.fillStyle = '#4c3626';
  ctx.fillRect(x - 24, feet - 9, 24, 9);
  ctx.fillRect(x + 8, feet - 9, 26, 9);
  // Jacket torso, leaning with the fight.
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 27;
  ctx.beginPath(); ctx.moveTo(x + 2, feet - 56); ctx.lineTo(x + 6 + lean, feet - 112); ctx.stroke();
  ctx.strokeStyle = '#f2a65a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(x + 3 + lean * 0.45, feet - 80); ctx.lineTo(x + 5 + lean * 0.65, feet - 86); ctx.stroke();
  // Head and straw hat.
  const headX = x + 9 + lean; const headY = feet - 132;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(headX, headY, 16, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e2a26';
  ctx.beginPath(); ctx.arc(headX + 8, headY - 2, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#a8744a'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(headX + 6, headY + 6, 6, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = '#e3c878';
  ctx.beginPath(); ctx.ellipse(headX, headY - 13, 27, 7, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(headX - 1, headY - 19, 15, 10, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c94f42'; ctx.fillRect(headX - 16, headY - 17, 30, 5);
  // Arms to the rod grip; rod from grip through a bent curve to the tip.
  const grip = { x: x + 30 + lean, y: feet - 96 };
  ctx.strokeStyle = '#1f7a72'; ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 8 + lean, feet - 108); ctx.lineTo(grip.x, grip.y); ctx.stroke();
  ctx.strokeStyle = '#e8b48c'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(grip.x - 4, grip.y + 2); ctx.lineTo(grip.x + 7, grip.y - 3); ctx.stroke();
  const bend = g.phase === 'fight' ? clamp(g.fight.tension / 100, 0, 1) * 46
    : g.phase === 'charge' ? g.charge * 30 : 7;
  const midX = (grip.x + rodTip.x) / 2;
  const midY = (grip.y + rodTip.y) / 2 + bend * 0.55;
  ctx.strokeStyle = '#6e4a2a'; ctx.lineWidth = 5.5;
  ctx.beginPath(); ctx.moveTo(grip.x - 16, grip.y + 9); ctx.quadraticCurveTo(midX, midY, rodTip.x, rodTip.y); ctx.stroke();
  ctx.strokeStyle = '#8a6238'; ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(grip.x + 40, grip.y - 26 + bend * 0.3); ctx.quadraticCurveTo((grip.x + rodTip.x * 2) / 3, (grip.y + rodTip.y * 2) / 3 + bend * 0.7, rodTip.x, rodTip.y); ctx.stroke();
  // Reel.
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 13, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#7a6210';
  ctx.beginPath(); ctx.arc(grip.x + 2, grip.y + 13, 4, 0, Math.PI * 2); ctx.fill();
  ctx.lineCap = 'butt';
  return grip;
}

// Rod tip position depends on aim angle and phase.
export function rodTipFor(g) {
  const baseAngle = g.phase === 'aim' || g.phase === 'charge' ? g.aimAngle : 42;
  const pull = g.phase === 'charge' ? g.charge * 16 : 0;
  const rad = ((baseAngle + 14) * Math.PI) / 180;
  const len = 168;
  return {
    x: ANGLER_X + 34 + Math.cos(rad) * len - pull,
    y: DECK_Y - 98 - Math.sin(rad) * len + pull * 0.7,
  };
}

// --- line, bobber, hooked fish ------------------------------------------------
function drawLineAndBobber(ctx, g, t, rodTip) {
  const b = g.bobber;
  if (g.phase === 'aim' || g.phase === 'charge') {
    // Dotted preview arc for the current charge (or a gentle cast at rest).
    const power = g.phase === 'charge' ? Math.max(0.1, g.charge) : 0.62;
    const dist = castDistance(g, power, g.aimAngle);
    const landX = distToX(dist);
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 1; i < 24; i++) {
      const u = i / 24;
      const x = lerp(rodTip.x, landX, u);
      const y = lerp(rodTip.y, WATER_Y, u) - Math.sin(u * Math.PI) * (70 + dist * 3.4);
      ctx.globalAlpha = 0.25 + u * 0.6;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Landing ring + zone label.
    ctx.strokeStyle = 'rgba(255,217,122,0.9)';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(landX, WATER_Y + 4, 17 + Math.sin(t * 4) * 3, 5.5, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(10,34,48,0.72)';
    const label = `${dist.toFixed(0)} m · ${dist < 9 ? 'NEAR' : dist < 16 ? 'MID' : 'FAR'}`;
    const w = ctx.measureText(label).width + 18;
    ctx.beginPath(); ctx.roundRect(landX - w / 2, WATER_Y + 14, w, 24, 8); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText(label, landX, WATER_Y + 31);
    // The dangling lure at the rod tip.
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(rodTip.x, rodTip.y); ctx.lineTo(rodTip.x + 4, rodTip.y + 34); ctx.stroke();
    ctx.fillStyle = g.glowArmed ? '#ffe97a' : '#e85a4a';
    ctx.beginPath(); ctx.arc(rodTip.x + 4, rodTip.y + 39, 5.5, 0, Math.PI * 2); ctx.fill();
    return;
  }
  if (!b && g.phase !== 'fight' && g.phase !== 'caught') return;

  let endX; let endY;
  if (g.phase === 'flying') {
    endX = distToX(b.x);
    endY = WATER_Y - b.y * 34;
  } else if (g.phase === 'fight') {
    // The line ends at the fish's mouth, not its middle.
    const size = 66 + Math.min(80, g.fight.weightKg * 13);
    const dir = g.fight.surge > 0 ? 1 : -1;
    endX = distToX(g.fight.distance) + dir * size * 0.58;
    endY = WATER_Y + 34 + Math.sin(g.fight.thrash) * 16;
  } else if (g.phase === 'caught') {
    endX = DOCK_EDGE + 74;
    endY = WATER_Y - 96 - Math.abs(Math.sin(t * 3.2)) * 26;
  } else {
    endX = distToX(b.to);
    endY = WATER_Y + Math.sin(t * 2.6) * 2.6 + (g.phase === 'bite' ? 7 : 0);
  }

  // The line: slack curves sag, a taut fight line runs nearly straight.
  const tension = g.phase === 'fight' ? g.fight.tension / 100 : 0.12;
  const sag = lerp(64, 4, clamp(tension, 0, 1));
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,120,90,0.95)' : 'rgba(255,255,255,0.92)';
  ctx.lineWidth = tension > 0.82 ? 2.6 : 2;
  ctx.beginPath();
  ctx.moveTo(rodTip.x, rodTip.y);
  ctx.quadraticCurveTo((rodTip.x + endX) / 2, Math.max(rodTip.y, endY) + sag, endX, endY);
  ctx.stroke();

  if (g.phase === 'waiting' || g.phase === 'bite' || g.phase === 'flying') {
    // Ripples around the bobber.
    for (let i = 0; i < 3; i++) {
      const u = ((t * 0.55 + i / 3) % 1);
      ctx.strokeStyle = `rgba(235,250,255,${0.55 * (1 - u)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(endX, WATER_Y + 4, 8 + u * 42, 3 + u * 11, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // Bobber: red top, white belly.
    ctx.fillStyle = '#f4f6f8';
    ctx.beginPath(); ctx.arc(endX, endY, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = b?.glow ? '#ffe97a' : '#e03a2e';
    ctx.beginPath(); ctx.arc(endX, endY, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(20,40,50,0.4)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(endX, endY, 8, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#33414f';
    ctx.fillRect(endX - 1.4, endY - 17, 2.8, 10);
    if (g.phase === 'bite') drawBiteAlarm(ctx, g, endX, endY, t);
  }

  if (g.phase === 'waiting' && g.approaching) {
    // The curious fish circling in toward the bait.
    const approach = clamp(1 - g.biteIn / 6, 0.12, 1);
    const fx = endX + lerp(190, 26, approach) + Math.sin(t * 1.8) * 12;
    const fy = WATER_Y + 58 + Math.sin(t * 2.4) * 8;
    drawFishShape(ctx, g.approaching, fx, fy, 74, -1, t, 0.88);
  }
  if (g.phase === 'bite' && g.approaching) {
    drawFishShape(ctx, g.approaching, endX + 20, WATER_Y + 30, 78, -1, t * 1.6, 0.95);
  }
  if (g.phase === 'fight') {
    const f = g.fight;
    const size = 66 + Math.min(80, f.weightKg * 13);
    const dir = f.surge > 0 ? 1 : -1;
    const fishX = distToX(f.distance);
    ctx.save();
    ctx.translate(fishX, endY);
    ctx.rotate(Math.sin(f.thrash) * 0.24);
    ctx.translate(-fishX, -endY);
    drawFishShape(ctx, f.species, fishX, endY, size, dir, t * 1.9, 1);
    ctx.restore();
    if (f.surge > 0 || f.distance < 5) {
      ctx.strokeStyle = 'rgba(235,250,255,0.8)';
      ctx.lineWidth = 2.4;
      for (let i = 0; i < 3; i++) {
        const u = ((t * 1.4 + i / 3) % 1);
        ctx.globalAlpha = 0.7 * (1 - u);
        ctx.beginPath(); ctx.ellipse(endX, WATER_Y + 5, 14 + u * 58, 4 + u * 14, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
  }
  if (g.phase === 'caught' && g.lastCatch) {
    const sp = SPECIES.find((s) => s.id === g.lastCatch.speciesId);
    ctx.save();
    ctx.translate(endX, endY);
    ctx.rotate(-0.5 + Math.sin(t * 3.2) * 0.14);
    ctx.translate(-endX, -endY);
    drawFishShape(ctx, sp, endX, endY, 96 + Math.min(60, g.lastCatch.weightKg * 10), -1, t * 2, 1);
    ctx.restore();
  }
}

function drawBiteAlarm(ctx, g, x, y, t) {
  const frac = clamp(g.biteWindow / (g.biteWindowMax || 1), 0, 1);
  ctx.strokeStyle = frac > 0.45 ? '#ffd97a' : '#ff7d5c';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(x, y - 52, 21, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#fff7e0';
  ctx.beginPath(); ctx.arc(x, y - 52, 17 + Math.sin(t * 18) * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f30';
  ctx.font = '900 27px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('!', x, y - 42);
}

// --- fight + charge meters -----------------------------------------------------
function drawMeters(ctx, g, t) {
  if (g.phase === 'charge') {
    const x = 440; const y = 648; const w = 400;
    ctx.fillStyle = 'rgba(8,30,44,0.78)';
    ctx.beginPath(); ctx.roundRect(x - 16, y - 34, w + 32, 66, 14); ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('CAST POWER — release to throw!', x, y - 12);
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#57c785'); grad.addColorStop(0.65, '#ffd97a'); grad.addColorStop(1, '#ff7d5c');
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(18, w * g.charge), 18, 9); ctx.fill();
  }
  if (g.phase !== 'fight') return;
  const f = g.fight;
  const x = 340; const y = 606; const w = 600;
  ctx.fillStyle = 'rgba(8,30,44,0.82)';
  ctx.beginPath(); ctx.roundRect(x - 20, y - 52, w + 40, 100, 16); ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = '900 21px system-ui, sans-serif';
  ctx.fillStyle = RARITY[f.species.rarity].color;
  ctx.fillText(`${f.species.name}`, x, y - 22);
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillStyle = '#eaf4fa';
  const distText = `${f.distance.toFixed(1)} m away`;
  ctx.fillText(distText, x + w - ctx.measureText(distText).width, y - 22);
  // Tension bar with safe / danger zones.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(x, y - 8, w, 22, 11); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785'); grad.addColorStop(0.58, '#ffd97a'); grad.addColorStop(0.82, '#ff9a5c'); grad.addColorStop(1, '#ff5040');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(x, y - 8, Math.max(22, (w * clamp(f.tension, 0, 100)) / 100), 22, 11); ctx.fill();
  ctx.fillStyle = '#fff';
  const needleX = x + (w * clamp(f.tension, 0, 100)) / 100;
  ctx.beginPath();
  ctx.moveTo(needleX, y - 15); ctx.lineTo(needleX - 7, y - 26); ctx.lineTo(needleX + 7, y - 26);
  ctx.closePath(); ctx.fill();
  ctx.font = '800 13.5px system-ui, sans-serif';
  ctx.fillStyle = '#bfe0ee';
  ctx.fillText('LINE TENSION', x, y + 36);
  // Fish stamina, labelled on the same row as its bar.
  const sx = x + 252; const sw = w - 252;
  ctx.fillText('FISH STAMINA', x + 128, y + 36);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(sx, y + 24, sw, 13, 7); ctx.fill();
  ctx.fillStyle = '#6fb7ff';
  ctx.beginPath(); ctx.roundRect(sx, y + 24, Math.max(13, sw * clamp(f.stamina / f.staminaMax, 0, 1)), 13, 7); ctx.fill();
  if (f.surge > 0) {
    ctx.font = '900 25px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = Math.sin(t * 16) > 0 ? '#ff8a6b' : '#ffd97a';
    ctx.fillText('IT RUNS — RELEASE!', W / 2, 128);
  } else if (f.slack > 0.7) {
    ctx.font = '900 23px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.fillText('TOO SLACK — REEL!', W / 2, 128);
  }
}

// --- weather -------------------------------------------------------------------
function drawWeather(ctx, g, t) {
  if (g.weather.id === 'rain') {
    ctx.strokeStyle = 'rgba(210,235,255,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (hashString(`rain${i}`) * 1400 + t * 130) % 1400 - 60;
      const y = (hashString(`rainy${i}`) * 760 + t * 560) % 760;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  } else if (g.weather.id === 'mist') {
    for (let i = 0; i < 6; i++) {
      const y = 150 + i * 52;
      const x = ((t * (9 + i * 3) + hashString(`mist${i}`) * 900) % 1700) - 420;
      const grad = ctx.createRadialGradient(x, y, 10, x, y, 330);
      grad.addColorStop(0, 'rgba(240,248,250,0.34)');
      grad.addColorStop(1, 'rgba(240,248,250,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(x - 340, y - 60, 680, 120);
    }
  }
}

// --- the frame -------------------------------------------------------------------
export function drawScene(ctx, g, dt) {
  const t = g.time;
  const sky = skyAt(dayProgress(g));
  const { sunX } = drawSky(ctx, g, sky, t);
  drawWater(ctx, g, sky, t, sunX);
  drawAmbientFish(ctx, g, t);
  const rodTip = rodTipFor(g);
  drawDockAndAngler(ctx, g, t, rodTip);
  drawLineAndBobber(ctx, g, t, rodTip);
  drawWeather(ctx, g, t);
  drawParticles(ctx, dt);
  drawMeters(ctx, g, t);
}
