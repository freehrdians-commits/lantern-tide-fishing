// Lantern Tide's rules, with no DOM in sight: the browser UI renders this
// state and feeds it input, and the headless bot test plays whole festivals
// through the same functions. One tick is one frame of game time.

import { makeRng, clamp, lerp, weightedPick } from './random.js';
import {
  SPECIES, speciesById, RARITY, SPOTS, WEATHERS, QUOTAS,
  DAY_START_MIN, DAY_END_MIN, CAST_MINUTES, SPOT_MINUTES,
  UPGRADES, GLOW_BAIT_COST, REEF_PASS_COST,
} from './data.js';

export const PHASES = ['aim', 'charge', 'flying', 'waiting', 'bite', 'fight', 'caught', 'escaped', 'dayEnd', 'victory', 'gameOver'];

export function createGame(seed = 1) {
  const rng = makeRng(seed * 2654435761);
  const g = {
    seed, rng,
    day: 1, minutes: DAY_START_MIN, weather: WEATHERS[0],
    coins: 25, lanterns: 3, spot: 'dock', reefPass: false,
    tackle: { rod: 0, line: 0, reel: 0, bait: 0 }, glowBait: 0, glowArmed: false,
    basket: [], todayCoins: 0, todayCaught: 0,
    log: {}, totalCaught: 0, bestValue: 0, casts: 0, perfectHooks: 0,
    phase: 'aim', aimAngle: 38, charge: 0, chargeDir: 1,
    bobber: null, biteIn: 0, biteWindow: 0, approaching: null,
    fight: null, lastCatch: null, lastEscape: null, dayReport: null,
    message: 'Hold SPACE or the mouse to charge your cast.',
    events: [], time: 0,
  };
  g.weather = pickWeather(g);
  return g;
}

const emit = (g, name, data) => g.events.push({ name, data });
export const quotaToday = (g) => QUOTAS[g.day - 1];
export const basketValue = (g) => g.basket.reduce((sum, f) => sum + f.value, 0);
export const dayProgress = (g) => clamp((g.minutes - DAY_START_MIN) / (DAY_END_MIN - DAY_START_MIN), 0, 1);
export const spotById = (id) => SPOTS.find((s) => s.id === id);

function pickWeather(g) {
  // Later festival days lean dramatic; day 7 is always golden calm.
  if (g.day >= 7) return WEATHERS.find((w) => w.id === 'golden');
  return weightedPick(g.rng, WEATHERS.map((w) => [w, w.id === 'clear' ? 34 : w.id === 'golden' ? 8 + g.day * 2 : 20]));
}

// --- casting ---------------------------------------------------------------

// Where a cast of this power and angle lands, in metres from the dock edge.
export function castDistance(g, power, angleDeg) {
  const reach = 16 + g.tackle.rod * 5.5; // better rods cast further
  const arc = Math.sin((angleDeg * Math.PI) / 90); // peaks near 45 degrees
  return Math.max(3, reach * power * (0.55 + 0.45 * arc));
}

export function zoneOf(distance) {
  return distance < 9 ? 0 : distance < 16 ? 1 : 2;
}

export function pressAction(g) {
  if (g.phase === 'aim') {
    g.phase = 'charge';
    g.charge = 0;
    g.chargeDir = 1;
    emit(g, 'charge');
  } else if (g.phase === 'bite') {
    hookFish(g);
  } else if (g.phase === 'caught' || g.phase === 'escaped') {
    dismissResult(g);
  }
}

export function releaseAction(g) {
  if (g.phase !== 'charge') return;
  const distance = castDistance(g, Math.max(0.12, g.charge), g.aimAngle);
  g.casts += 1;
  g.phase = 'flying';
  g.bobber = { t: 0, from: 0, to: distance, x: 0, y: 0, zone: zoneOf(distance) };
  g.message = '';
  emit(g, 'cast', { power: g.charge });
  if (g.glowArmed && g.glowBait > 0) {
    g.glowBait -= 1;
    g.glowArmed = false;
    g.bobber.glow = true;
  }
}

function landBobber(g) {
  g.phase = 'waiting';
  const baitSpeed = 1 + g.tackle.bait * 0.22;
  const base = 2.6 + g.rng() * 4.2;
  g.biteIn = base / (baitSpeed * g.weather.bite);
  g.approaching = pickSpecies(g, g.bobber.zone);
  g.message = 'The bobber settles. Watch the water…';
  emit(g, 'splash', { x: g.bobber.to });
}

// Which fish is eyeing the bait: spot, cast zone, bait, weather, glow bait
// and the hour all tilt the odds toward rarer fish.
export function pickSpecies(g, zone) {
  const hour = g.minutes / 60;
  const duskBoost = hour > 16.5 || hour < 8 ? 1.5 : 1;
  const entries = [];
  for (const sp of SPECIES) {
    if (!sp.spots.includes(g.spot)) continue;
    let w = RARITY[sp.rarity].weight;
    w *= sp.zone === zone ? 2.4 : Math.abs(sp.zone - zone) === 1 ? 0.8 : 0.25;
    if (sp.rarity !== 'common') {
      w *= (1 + g.tackle.bait * 0.35) * g.weather.rare * duskBoost;
      if (g.bobber?.glow) w *= sp.rarity === 'legendary' ? 6 : 3;
    }
    if (sp.rarity === 'legendary' && g.day < 2) w *= 0.25;
    entries.push([sp, w]);
  }
  return weightedPick(g.rng, entries);
}

// --- the hook and the fight -------------------------------------------------

function hookFish(g) {
  const reaction = 1 - g.biteWindow / g.biteWindowMax;
  const quality = reaction < 0.3 ? 'perfect' : reaction < 0.7 ? 'good' : 'late';
  const sp = g.approaching;
  if (quality === 'late' && g.rng() < 0.35) {
    return escape(g, `${sp.name} felt the hook and spat the bait. Strike faster!`);
  }
  if (quality === 'perfect') g.perfectHooks += 1;
  const weightKg = rollWeight(g, sp);
  g.phase = 'fight';
  g.fight = {
    species: sp, weightKg, quality,
    distance: g.bobber.to + 2, stamina: 55 + sp.fight * 16 + weightKg * 4,
    staminaMax: 55 + sp.fight * 16 + weightKg * 4,
    tension: 34, slack: 0, surge: 0, surgeIn: 1.2 + g.rng() * 1.6,
    thrash: g.rng() * Math.PI * 2,
  };
  if (quality === 'perfect') g.fight.stamina *= 0.78;
  g.message = quality === 'perfect' ? 'Perfect hook! Reel it in — ease off when it runs!' : 'Hooked! Hold to reel, release when it runs.';
  emit(g, 'hook', { quality });
}

function rollWeight(g, sp) {
  const t = Math.pow(g.rng(), 1.6); // most fish are modest, a few are monsters
  return Math.round(lerp(sp.kg[0], sp.kg[1], t) * 100) / 100;
}

// One frame of the fight. Holding reels in and builds tension; the fish
// surges in bursts. Too much tension snaps the line, too much slack and
// the hook falls out.
function tickFight(g, dt, reeling) {
  const f = g.fight;
  const sp = f.species;
  f.thrash += dt * (4 + sp.fight);
  f.stamina = clamp(f.stamina, 0, f.staminaMax);
  const staminaFrac = f.stamina / f.staminaMax;
  const tired = staminaFrac < 0.3;
  f.surgeIn -= dt;
  if (f.surgeIn <= 0 && f.surge <= 0 && !tired) {
    f.surge = 0.55 + g.rng() * 0.55;
    f.surgeIn = 2.3 + g.rng() * 2.0 - sp.fight * 0.14;
    emit(g, 'surge');
  }
  if (f.surge > 0) f.surge -= dt;
  const running = f.surge > 0;

  const lineStrength = 1 + g.tackle.line * 0.28;
  const rodCushion = 1 + g.tackle.rod * 0.16;
  if (reeling) {
    const speed = (3.0 + g.tackle.reel * 0.8) * (tired ? 1.65 : 1) * (running ? 0.4 : 1);
    f.distance -= speed * dt;
    f.stamina -= dt * (9 + g.tackle.reel * 1.8);
    const gain = (8.5 + sp.fight * 3.4 + f.weightKg * 0.8) * (running ? 2.1 : 1) * (0.55 + 0.45 * staminaFrac);
    f.tension += (gain / (lineStrength * rodCushion)) * dt;
    f.slack = Math.max(0, f.slack - dt * 2);
  } else {
    f.tension -= 52 * dt;
    if (running) f.distance += (1.4 + sp.fight * 0.42) * (0.4 + 0.6 * staminaFrac) * dt;
    else f.distance += 0.15 * dt;
    f.stamina = Math.min(f.staminaMax, f.stamina + dt * 1.1);
  }
  f.tension = clamp(f.tension, 0, 112);
  if (f.tension < 9 && !running) f.slack += dt;
  else f.slack = Math.max(0, f.slack - dt * 1.5);

  if (f.tension >= 100) return escape(g, `The line snapped! The ${sp.name} keeps your hook as a souvenir.`);
  if (f.slack > 2.4) return escape(g, `Too much slack — the ${sp.name} shook the hook free.`);
  if (f.distance > 46) return escape(g, `The ${sp.name} ran for deep water and never looked back.`);
  if (f.distance <= 1.1) return landFish(g);
}

function landFish(g) {
  const f = g.fight;
  const sp = f.species;
  const sizeBonus = 1 + 0.6 * ((f.weightKg - sp.kg[0]) / Math.max(0.01, sp.kg[1] - sp.kg[0]));
  // The fishmonger pays roughly two-fifths of the catalogue rate per kilo,
  // which keeps a day's catch and the shop prices in the same economy.
  let value = Math.round(sp.coinPerKg * f.weightKg * sizeBonus * 0.42);
  if (f.quality === 'perfect') value = Math.round(value * 1.15);
  value = Math.max(2, value);
  const lengthCm = Math.round(12 + Math.pow(f.weightKg, 0.36) * 26);
  const entry = g.log[sp.id] ?? { count: 0, bestKg: 0 };
  const isRecord = f.weightKg > entry.bestKg;
  const isNew = entry.count === 0;
  entry.count += 1;
  entry.bestKg = Math.max(entry.bestKg, f.weightKg);
  g.log[sp.id] = entry;
  const caught = { speciesId: sp.id, name: sp.name, rarity: sp.rarity, weightKg: f.weightKg, lengthCm, value, quality: f.quality, isRecord, isNew };
  g.basket.push(caught);
  g.todayCaught += 1;
  g.totalCaught += 1;
  g.bestValue = Math.max(g.bestValue, value);
  g.lastCatch = caught;
  g.fight = null;
  g.phase = 'caught';
  g.message = '';
  emit(g, 'catch', caught);
  advanceClock(g);
}

function escape(g, why) {
  g.lastEscape = why;
  g.fight = null;
  g.approaching = null;
  g.phase = 'escaped';
  g.message = '';
  emit(g, 'escape');
  advanceClock(g);
}

function dismissResult(g) {
  g.lastCatch = null;
  g.lastEscape = null;
  g.bobber = null;
  g.approaching = null;
  if (g.minutes >= DAY_END_MIN) return endDay(g);
  g.phase = 'aim';
  g.message = 'Hold SPACE or the mouse to charge your cast.';
}

// --- the day, the shop, the log ---------------------------------------------

function advanceClock(g) {
  g.minutes = Math.min(DAY_END_MIN, g.minutes + CAST_MINUTES);
}

export function switchSpot(g, spotId) {
  if (g.phase !== 'aim' || g.spot === spotId) return false;
  const spot = spotById(spotId);
  if (spot.needsPass && !g.reefPass) {
    g.message = 'Lantern Reef needs a Reef Pass from the shop (B).';
    return false;
  }
  g.spot = spotId;
  g.minutes = Math.min(DAY_END_MIN, g.minutes + SPOT_MINUTES);
  g.message = `${spot.name}. ${spot.tagline}`;
  emit(g, 'spot', { spotId });
  if (g.minutes >= DAY_END_MIN) endDay(g);
  return true;
}

export function sellBasket(g) {
  const value = basketValue(g);
  if (value <= 0) return 0;
  g.coins += value;
  g.todayCoins += value;
  g.basket = [];
  emit(g, 'sell', { value });
  return value;
}

export function buyUpgrade(g, trackId) {
  const track = UPGRADES.find((u) => u.id === trackId);
  const level = g.tackle[trackId];
  if (!track || level >= track.tiers.length - 1) return false;
  const cost = track.tiers[level + 1].cost;
  if (g.coins < cost) return false;
  g.coins -= cost;
  g.tackle[trackId] = level + 1;
  emit(g, 'buy', { trackId });
  return true;
}

export function buyGlowBait(g) {
  if (g.coins < GLOW_BAIT_COST) return false;
  g.coins -= GLOW_BAIT_COST;
  g.glowBait += 1;
  emit(g, 'buy', { trackId: 'glow' });
  return true;
}

export function buyReefPass(g) {
  if (g.reefPass || g.coins < REEF_PASS_COST) return false;
  g.coins -= REEF_PASS_COST;
  g.reefPass = true;
  emit(g, 'buy', { trackId: 'reef' });
  return true;
}

export function armGlowBait(g) {
  if (g.glowBait > 0 && g.phase === 'aim') {
    g.glowArmed = !g.glowArmed;
    g.message = g.glowArmed ? 'Glow bait tied on. Rare fish will notice this cast.' : 'Glow bait put away.';
    return true;
  }
  return false;
}

// Dusk: the basket is sold, the quota is judged, a lantern may go out.
export function endDay(g) {
  const sold = sellBasket(g);
  const earned = g.todayCoins;
  const quota = quotaToday(g);
  const met = earned >= quota;
  if (!met) g.lanterns -= 1;
  g.dayReport = {
    day: g.day, earned, quota, met, soldAtDusk: sold,
    caught: g.todayCaught, lanternsLeft: g.lanterns, coins: g.coins,
  };
  g.phase = g.lanterns <= 0 ? 'gameOver' : g.day >= 7 && met ? 'victory' : 'dayEnd';
  emit(g, 'dayEnd', g.dayReport);
}

export function nextDay(g) {
  if (g.phase !== 'dayEnd') return;
  g.day += 1;
  g.minutes = DAY_START_MIN;
  g.todayCoins = 0;
  g.todayCaught = 0;
  g.basket = [];
  g.bobber = null;
  g.weather = pickWeather(g);
  g.phase = 'aim';
  g.message = `Day ${g.day} of the festival. ${g.weather.name} — ${g.weather.note}`;
  emit(g, 'newDay', { day: g.day });
}

export function festivalRank(g) {
  const species = Object.keys(g.log).length;
  const score = g.totalCaught * 10 + species * 60 + g.bestValue + g.lanterns * 120;
  const title = score > 1500 ? 'Legend of the Lantern Tide'
    : score > 1050 ? 'Festival Champion'
    : score > 700 ? 'Reef Regular'
    : score > 400 ? 'Dockside Angler' : 'Patient Beginner';
  return { score, title, species };
}

// --- the frame ---------------------------------------------------------------

export function tick(g, dt, input = {}) {
  g.time += dt;
  switch (g.phase) {
    case 'charge':
      g.charge += g.chargeDir * dt * 0.85;
      if (g.charge >= 1) { g.charge = 1; g.chargeDir = -1; }
      if (g.charge <= 0) { g.charge = 0; g.chargeDir = 1; }
      break;
    case 'flying': {
      const b = g.bobber;
      b.t += dt * 1.15;
      b.x = lerp(b.from, b.to, Math.min(1, b.t));
      b.y = Math.sin(Math.min(1, b.t) * Math.PI) * (2.2 + b.to * 0.22);
      if (b.t >= 1) landBobber(g);
      break;
    }
    case 'waiting':
      g.biteIn -= dt;
      if (g.biteIn <= 0) {
        g.phase = 'bite';
        g.biteWindowMax = 0.95;
        g.biteWindow = g.biteWindowMax;
        g.message = 'A bite! Strike now — SPACE or click!';
        emit(g, 'bite');
      }
      break;
    case 'bite':
      g.biteWindow -= dt;
      if (g.biteWindow <= 0) {
        escape(g, `Too slow — the ${g.approaching.name} nibbled the bait and drifted off.`);
      }
      break;
    case 'fight':
      tickFight(g, dt, Boolean(input.reel));
      break;
    default:
      break;
  }
  return g;
}

export { speciesById };
