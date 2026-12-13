// Lantern Tide's browser shell: input (keyboard + mouse), the HUD, panels
// for the catch card / shop / catch log, and the frame loop that feeds the
// pure engine in engine.js and paints it with render.js.

import {
  createGame, tick, pressAction, releaseAction, switchSpot, sellBasket,
  buyUpgrade, buyGlowBait, buyReefPass, armGlowBait, nextDay, festivalRank,
  quotaToday, basketValue, speciesById,
} from './engine.js';
import { SPECIES, RARITY, SPOTS, UPGRADES, GLOW_BAIT_COST, REEF_PASS_COST } from './data.js';
import { drawScene, drawFishShape, spawnSplash, spawnSparkles, distToX, W, H } from './render.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const g = createGame(seed);
if (params.get('shot')) stageShot(g, params.get('shot'));

const canvas = document.getElementById('scene');
const ctx = canvas.getContext('2d');
const el = (id) => document.getElementById(id);
const panelWrap = el('panelWrap');
const panelHost = el('panelHost');
let panel = params.get('shot') === 'shop' ? 'shop'
  : ['shop', 'log', 'help'].includes(params.get('panel')) ? params.get('panel') : null;
let panelSignature = '';
let spaceHeld = false;
let mouseHeld = false;
let reelClickAt = 0;

// Fit the 1280x720 stage into the window, keeping its shape.
function fitStage() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  el('stage').style.transform = `translate(-50%, -50%) scale(${scale})`;
}
addEventListener('resize', fitStage);
fitStage();

// --- input -------------------------------------------------------------------
function actionDown() {
  ensureAudio();
  if (panel) return;
  pressAction(g);
}
function actionUp() {
  if (panel) return;
  releaseAction(g);
}

addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    spaceHeld = true;
    if (g.phase === 'dayEnd' && !panel) { nextDay(g); return; }
    actionDown();
  } else if (k === 'arrowleft' || k === 'a') g.aimAngle = Math.max(12, g.aimAngle - 3);
  else if (k === 'arrowright' || k === 'd') g.aimAngle = Math.min(68, g.aimAngle + 3);
  else if (k === '1' || k === '2' || k === '3') switchSpot(g, SPOTS[Number(k) - 1].id);
  else if (k === 'g') armGlowBait(g);
  else if (k === 'b') togglePanel('shop');
  else if (k === 'l') togglePanel('log');
  else if (k === 'h') togglePanel('help');
  else if (k === 'm') { ensureAudio(); setMuted(!isMuted()); }
  else if (k === 'escape') panel = null;
});
addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    spaceHeld = false;
    actionUp();
  }
});

const stage = el('stage');
stage.addEventListener('mousedown', (e) => {
  if (e.target.closest('button') || e.target.closest('.panel')) return;
  mouseHeld = true;
  actionDown();
});
addEventListener('mouseup', () => {
  if (mouseHeld) { mouseHeld = false; actionUp(); }
});
stage.addEventListener('mousemove', (e) => {
  const rect = stage.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * W;
  const y = ((e.clientY - rect.top) / rect.height) * H;
  // Aim follows the pointer: higher and further right casts a taller arc.
  const angle = Math.atan2(300 - y, Math.max(60, x - 230)) * (180 / Math.PI);
  g.aimAngle = Math.min(68, Math.max(12, angle + 18));
});

function togglePanel(name) {
  ensureAudio();
  if (g.phase === 'fight' || g.phase === 'bite' || g.phase === 'charge') return;
  panel = panel === name ? null : name;
}
el('btnShop').addEventListener('click', () => togglePanel('shop'));
el('btnLog').addEventListener('click', () => togglePanel('log'));
el('btnHelp').addEventListener('click', () => togglePanel('help'));
el('btnSound').addEventListener('click', () => { ensureAudio(); setMuted(!isMuted()); });

// --- HUD ---------------------------------------------------------------------
const spotButtons = SPOTS.map((spot, i) => {
  const b = document.createElement('button');
  b.addEventListener('click', () => { ensureAudio(); switchSpot(g, spot.id); });
  el('spots').appendChild(b);
  return { spot, b, i };
});

function clockText() {
  const h = Math.floor(g.minutes / 60);
  const m = Math.floor(g.minutes % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function hintText() {
  if (panel) return 'Press <b>Esc</b> or the same key again to close.';
  switch (g.phase) {
    case 'aim': return `<b>Hold SPACE / mouse</b> to charge · move mouse or <b>A/D</b> to aim · <b>1–3</b> spots · <b>G</b> glow bait (${g.glowBait})`;
    case 'charge': return 'Release to cast — far water holds rarer fish!';
    case 'flying': return '…';
    case 'waiting': return 'Watch the bobber. When it dips, strike!';
    case 'bite': return '<b>STRIKE NOW — SPACE or click!</b>';
    case 'fight': return '<b>Hold</b> to reel · <b>release</b> when it runs · keep tension out of the red!';
    case 'caught': case 'escaped': return 'Press <b>SPACE</b> or click to cast again.';
    case 'dayEnd': return 'The lanterns are lit. Shop, then start the next day.';
    default: return '';
  }
}

function updateHud() {
  el('hudDay').textContent = `${g.day} / 7`;
  el('hudWeatherK').textContent = g.weather.name.toUpperCase();
  el('hudClock').textContent = clockText();
  const earned = g.todayCoins + basketValue(g);
  const quota = quotaToday(g);
  el('hudQuotaK').textContent = `DAY'S QUOTA · ${earned} / ${quota}`;
  el('quotaFill').style.width = `${Math.min(100, (earned / quota) * 100)}%`;
  el('hudBasket').textContent = `${g.basket.length} fish · ${basketValue(g)}c`;
  el('hudCoins').textContent = g.coins;
  el('lanterns').textContent = '●'.repeat(Math.max(0, g.lanterns)) + '○'.repeat(Math.max(0, 3 - g.lanterns));
  el('lanterns').style.color = '#ffb84d';
  el('hint').innerHTML = g.message && g.phase !== 'fight' ? g.message : hintText();
  for (const { spot, b, i } of spotButtons) {
    const locked = spot.needsPass && !g.reefPass;
    b.textContent = `${spot.name}${locked ? ' 🔒' : ''} · ${i + 1}`;
    b.className = g.spot === spot.id ? 'active' : locked ? 'locked' : '';
  }
  el('btnSound').innerHTML = `${isMuted() ? 'Muted' : 'Sound'}<span class="key">M</span>`;
}

// --- panels ------------------------------------------------------------------
function fishCanvas(sp, width, height, silhouette = false) {
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const cctx = c.getContext('2d');
  const drawSp = silhouette
    ? { ...sp, body: '#1c3648', belly: '#1c3648', fin: '#142a3a' }
    : sp;
  drawFishShape(cctx, drawSp, width / 2, height / 2, width * 0.82, 1, 1.2, 1);
  return c;
}

function pips(level, max) {
  let out = '';
  for (let i = 0; i < max; i++) out += i <= level ? '●' : '<span class="off">●</span>';
  return `<span class="pips">${out}</span>`;
}

function catchPanelHtml() {
  const c = g.lastCatch;
  const sp = speciesById(c.speciesId);
  const earned = g.todayCoins + basketValue(g);
  return `<div class="panel" id="catchPanel">
    <div class="row" style="justify-content:center;gap:8px">
      <span class="badge" style="color:${RARITY[c.rarity].color}">${RARITY[c.rarity].label.toUpperCase()}</span>
      ${c.isNew ? '<span class="badge newBadge">NEW SPECIES!</span>' : ''}
      ${c.isRecord && !c.isNew ? '<span class="badge newBadge">NEW RECORD!</span>' : ''}
      ${c.quality === 'perfect' ? '<span class="badge" style="color:#ffd97a">PERFECT HOOK +15%</span>' : ''}
    </div>
    <div id="catchFish"></div>
    <div id="catchName" style="color:${RARITY[c.rarity].color}">${c.name}</div>
    <p class="muted">${sp.blurb}</p>
    <div class="catchStats">
      <div class="stat"><div class="k">WEIGHT</div><div class="v">${c.weightKg.toFixed(2)} kg</div></div>
      <div class="stat"><div class="k">LENGTH</div><div class="v">${c.lengthCm} cm</div></div>
      <div class="stat"><div class="k">VALUE</div><div class="v"><span class="coin">${c.value} coins</span></div></div>
    </div>
    <div id="basketLine">Basket counted: ${g.basket.length} fish worth ${basketValue(g)} coins · today ${earned} / ${quotaToday(g)} quota</div>
    <div class="foot" style="justify-content:center"><button class="primary" id="btnAgain">Cast again<span class="key">Space</span></button></div>
  </div>`;
}

function shopPanelHtml() {
  const earned = g.todayCoins + basketValue(g);
  const cards = UPGRADES.map((track) => {
    const level = g.tackle[track.id];
    const next = track.tiers[level + 1];
    return `<div class="shopCard"><div class="grow">
      <div class="name">${track.name}: ${track.tiers[level].name} ${pips(level, track.tiers.length)}</div>
      <div class="blurb">${next ? `Next: <b>${next.name}</b> — ${next.blurb}` : 'The finest there is. Nothing left to buy.'}</div>
    </div>${next
      ? `<button data-buy="${track.id}" ${g.coins < next.cost ? 'disabled' : ''} class="primary">${next.cost} coins</button>`
      : '<span class="badge">MAX</span>'}</div>`;
  }).join('');
  return `<div class="panel" id="shopPanel">
    <h2>The Fishmonger's Stall</h2>
    <p>What the day was worth so far — sell the basket, then spend it on tackle.</p>
    <div class="dayTally">
      <div class="stat"><div class="k">CAUGHT TODAY</div><div class="v">${g.todayCaught} fish</div></div>
      <div class="stat"><div class="k">IN THE BASKET</div><div class="v">${g.basket.length} fish · ${basketValue(g)}c</div></div>
      <div class="stat"><div class="k">SOLD TODAY</div><div class="v">${g.todayCoins} coins</div></div>
      <div class="stat"><div class="k">QUOTA DAY ${g.day}</div><div class="v">${earned} / ${quotaToday(g)}</div></div>
      <div class="stat"><div class="k">YOUR COINS</div><div class="v"><span class="coin">${g.coins}</span></div></div>
    </div>
    <div class="foot" style="justify-content:flex-start;margin-top:12px">
      <button class="primary" id="btnSell" ${g.basket.length === 0 ? 'disabled' : ''}>Sell basket for ${basketValue(g)} coins</button>
      <span class="muted">Unsold fish sell themselves at dusk.</span>
    </div>
    <div class="shopGrid">${cards}
      <div class="shopCard"><div class="grow">
        <div class="name">Glow Bait ×${g.glowBait}</div>
        <div class="blurb">Tie one on with <b>G</b> before a cast: rare and legendary fish come to look.</div>
      </div><button data-buy="glow" ${g.coins < GLOW_BAIT_COST ? 'disabled' : ''} class="primary">${GLOW_BAIT_COST} coins</button></div>
      <div class="shopCard"><div class="grow">
        <div class="name">Lantern Reef Pass ${g.reefPass ? '✓' : ''}</div>
        <div class="blurb">${g.reefPass ? 'The reef boats wave you through. Deep water, legendary fish.' : 'Unlocks Lantern Reef (spot 3) for the whole festival.'}</div>
      </div>${g.reefPass ? '<span class="badge">OWNED</span>' : `<button data-buy="reef" ${g.coins < REEF_PASS_COST ? 'disabled' : ''} class="primary">${REEF_PASS_COST} coins</button>`}</div>
    </div>
    <div class="foot"><button id="btnClosePanel">Back to fishing<span class="key">Esc</span></button></div>
  </div>`;
}

function logPanelHtml() {
  const cards = SPECIES.map((sp) => {
    const entry = g.log[sp.id];
    return `<div class="logCard ${entry ? '' : 'unknown'}" data-fish="${sp.id}">
      <div class="fishSlot"></div>
      <div class="name" style="color:${RARITY[sp.rarity].color}">${entry ? sp.name : '???'}</div>
      <div class="meta">${RARITY[sp.rarity].label}${entry ? ` · caught ×${entry.count} · best ${entry.bestKg.toFixed(2)} kg` : ' · not yet caught'}</div>
    </div>`;
  }).join('');
  const found = Object.keys(g.log).length;
  return `<div class="panel" id="logPanel">
    <h2>Catch Log</h2>
    <p>${found} of ${SPECIES.length} species landed · ${g.totalCaught} fish in all · best single fish ${g.bestValue} coins · ${g.perfectHooks} perfect hooks.</p>
    <div class="logGrid">${cards}</div>
    <div class="foot"><button id="btnClosePanel">Back to fishing<span class="key">Esc</span></button></div>
  </div>`;
}

function helpPanelHtml() {
  return `<div class="panel" style="width:680px">
    <h2>How to fish the Lantern Tide</h2>
    <p>Seven festival days. Each day, bring in fish worth the fishmonger's quota before the lanterns light at 19:00. Miss, and a lantern goes out — lose all three and the festival ends without you.</p>
    <div class="helpKeys">
      <b>Mouse / A·D</b><span>Aim the cast. Far water (past 16 m) holds rarer, stronger fish.</span>
      <b>Hold + release</b><span>SPACE or mouse: charge the cast, release to throw.</span>
      <b>Strike!</b><span>When the bobber dips and the ring appears, press SPACE fast — a perfect hook tires the fish and pays +15%.</span>
      <b>Hold / release</b><span>Reel by holding. When the fish runs, release or the line snaps. Too slack and the hook falls out.</span>
      <b>1 · 2 · 3</b><span>Row between Dawn Dock, Reed Marsh and Lantern Reef (needs a pass).</span>
      <b>G</b><span>Tie on glow bait for one cast of rare-fish attraction.</span>
      <b>B / L / H / M</b><span>Shop · catch log · help · mute. Sell fish, buy tackle, chase records.</span>
    </div>
    <p style="margin-top:12px">Rain and mist stir up rare fish; dawn and dusk too. Add <b>?seed=123</b> to replay a festival exactly.</p>
    <div class="foot"><button class="primary" id="btnClosePanel">Start fishing</button></div>
  </div>`;
}

function dayEndPanelHtml() {
  const r = g.dayReport;
  if (g.phase === 'victory' || g.phase === 'gameOver') {
    const rank = festivalRank(g);
    const won = g.phase === 'victory';
    return `<div class="panel" style="width:620px;text-align:center">
      <h2>${won ? 'The Seventh Lantern Burns Bright!' : 'The Last Lantern Went Out'}</h2>
      <p>${won
        ? 'Seven quotas met. The fishmonger hangs your name under the festival lanterns.'
        : `Day ${r.day}'s quota slipped away (${r.earned} of ${r.quota} coins), and the festival sails on without you.`}</p>
      <div class="bigNum" style="margin:14px 0 2px">${rank.title}</div>
      <p class="muted">Score ${rank.score} · ${g.totalCaught} fish · ${rank.species} of ${SPECIES.length} species · best fish ${g.bestValue} coins · ${g.perfectHooks} perfect hooks</p>
      <div class="foot" style="justify-content:center"><button class="primary" id="btnRestart">Fish a new festival</button></div>
    </div>`;
  }
  return `<div class="panel" style="width:620px;text-align:center">
    <h2>Day ${r.day} — the lanterns are lit</h2>
    <p>${r.met
      ? `Quota met with room to spare. The fishmonger nods, impressed.`
      : `Short of the quota. One festival lantern sputters out — ${r.lanternsLeft} still burning.`}</p>
    <div class="dayTally">
      <div class="stat"><div class="k">CAUGHT</div><div class="v">${r.caught} fish</div></div>
      <div class="stat"><div class="k">DAY'S WORTH</div><div class="v">${r.earned} coins</div></div>
      <div class="stat"><div class="k">QUOTA</div><div class="v">${r.quota} ${r.met ? '✓' : '✗'}</div></div>
      <div class="stat"><div class="k">COINS NOW</div><div class="v"><span class="coin">${r.coins}</span></div></div>
    </div>
    <p class="muted" style="margin-top:10px">Tomorrow's quota: ${quotaToday({ day: Math.min(7, r.day + 1) })} coins. Spend tonight's earnings wisely.</p>
    <div class="foot" style="justify-content:center">
      <button id="btnShopFromDay">Visit the shop<span class="key">B</span></button>
      <button class="primary" id="btnNextDay">Start day ${r.day + 1}<span class="key">Space</span></button>
    </div>
  </div>`;
}

function escapedPanelHtml() {
  return `<div class="panel" style="width:520px;text-align:center">
    <h2>It got away…</h2>
    <p>${g.lastEscape}</p>
    <div class="foot" style="justify-content:center"><button class="primary" id="btnAgain">Cast again<span class="key">Space</span></button></div>
  </div>`;
}

function currentPanelHtml() {
  if (panel === 'shop') return shopPanelHtml();
  if (panel === 'log') return logPanelHtml();
  if (panel === 'help') return helpPanelHtml();
  if (g.phase === 'caught') return catchPanelHtml();
  if (g.phase === 'escaped') return escapedPanelHtml();
  if (g.phase === 'dayEnd' || g.phase === 'victory' || g.phase === 'gameOver') return dayEndPanelHtml();
  return '';
}

function refreshPanel() {
  const html = currentPanelHtml();
  const signature = html.length + ':' + g.coins + ':' + g.basket.length + ':' + g.phase + ':' + (panel ?? '');
  if (signature === panelSignature) return;
  panelSignature = signature;
  panelHost.innerHTML = html;
  panelWrap.classList.toggle('open', html !== '');
  if (!html) return;
  // Paint the fish portraits now the canvases exist.
  const catchSlot = el('catchFish');
  if (catchSlot && g.lastCatch) catchSlot.appendChild(fishCanvas(speciesById(g.lastCatch.speciesId), 340, 150));
  for (const card of panelHost.querySelectorAll('.logCard')) {
    const sp = speciesById(card.dataset.fish);
    card.querySelector('.fishSlot').appendChild(fishCanvas(sp, 138, 54, !g.log[sp.id]));
  }
  const wire = (id, fn) => { const b = el(id); if (b) b.addEventListener('click', fn); };
  wire('btnAgain', () => { ensureAudio(); pressAction(g); });
  wire('btnClosePanel', () => { panel = null; });
  wire('btnSell', () => { if (sellBasket(g) > 0) sfx.coins(); panelSignature = ''; });
  wire('btnNextDay', () => nextDay(g));
  wire('btnShopFromDay', () => { panel = 'shop'; });
  wire('btnRestart', () => { location.search = `?seed=${seed + 1}`; });
  for (const b of panelHost.querySelectorAll('[data-buy]')) {
    b.addEventListener('click', () => {
      ensureAudio();
      const id = b.dataset.buy;
      const ok = id === 'glow' ? buyGlowBait(g) : id === 'reef' ? buyReefPass(g) : buyUpgrade(g, id);
      if (ok) sfx.buy(); else sfx.denied();
      panelSignature = '';
    });
  }
}

// --- events -> sound and splashes ----------------------------------------------
function drainEvents() {
  for (const ev of g.events.splice(0)) {
    switch (ev.name) {
      case 'cast': sfx.cast(); break;
      case 'splash': sfx.splash(); spawnSplash(distToX(ev.data.x), 404, 30, 1); break;
      case 'bite': sfx.bite(); spawnSplash(distToX(g.bobber.to), 404, 16, 0.7); break;
      case 'hook': sfx.hook(ev.data.quality); spawnSplash(distToX(g.fight.distance), 404, 34, 1.2); break;
      case 'surge': sfx.surge(); spawnSplash(distToX(g.fight.distance), 404, 22, 1); break;
      case 'escape': sfx.escape(); break;
      case 'catch':
        sfx.catchFish(ev.data.rarity);
        spawnSplash(336, 404, 40, 1.3);
        spawnSparkles(640, 300, ev.data.rarity === 'legendary' ? 42 : 20);
        break;
      case 'sell': sfx.coins(); break;
      case 'buy': sfx.buy(); break;
      case 'dayEnd': sfx.dayEnd(ev.data.met); break;
      default: break;
    }
  }
}

// --- frame loop ------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!panel) tick(g, dt, { reel: spaceHeld || mouseHeld });
  else g.time += dt; // water keeps moving behind panels
  if (g.phase === 'fight' && (spaceHeld || mouseHeld) && now - reelClickAt > 95) {
    reelClickAt = now;
    sfx.reelClick();
  }
  drainEvents();
  drawScene(ctx, g, dt);
  updateHud();
  refreshPanel();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
