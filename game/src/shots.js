// Deterministic screenshot staging: ?shot=cover|fight|catch|shop puts the
// real game into a rich, honest mid-festival state so the four hand-in
// screenshots show water, line, fish, counted catch and the day's worth.
// Nothing here fakes a render — it only sets engine state the player could
// reach, then the normal renderer paints it.

import { speciesById } from './engine.js';

function midFestival(g) {
  g.day = 4;
  g.minutes = 17 * 60 + 20; // golden late afternoon
  g.weather = { id: 'golden', name: 'Golden calm', bite: 1.1, rare: 1.45, note: '' };
  g.coins = 186;
  g.lanterns = 3;
  g.spot = 'reef';
  g.reefPass = true;
  g.tackle = { rod: 2, line: 2, reel: 2, bait: 2 };
  g.glowBait = 2;
  g.basket = [
    { speciesId: 'koi', name: 'Lantern Koi', rarity: 'uncommon', weightKg: 1.84, lengthCm: 44, value: 40, quality: 'good', isRecord: false, isNew: false },
    { speciesId: 'trout', name: 'Copper Trout', rarity: 'uncommon', weightKg: 1.21, lengthCm: 39, value: 24, quality: 'perfect', isRecord: false, isNew: false },
    { speciesId: 'carp', name: 'Sunscale Carp', rarity: 'common', weightKg: 2.05, lengthCm: 47, value: 7, quality: 'good', isRecord: false, isNew: false },
    { speciesId: 'eel', name: 'Glass Eel', rarity: 'uncommon', weightKg: 0.92, lengthCm: 52, value: 26, quality: 'good', isRecord: false, isNew: false },
    { speciesId: 'perch', name: 'Reed Perch', rarity: 'common', weightKg: 0.64, lengthCm: 31, value: 7, quality: 'late', isRecord: false, isNew: false },
    { speciesId: 'sardine', name: 'Brine Sardine', rarity: 'common', weightKg: 0.38, lengthCm: 24, value: 4, quality: 'good', isRecord: false, isNew: false },
  ];
  g.todayCaught = 6;
  g.todayCoins = 0;
  g.totalCaught = 23;
  g.bestValue = 257;
  g.perfectHooks = 5;
  g.log = {
    minnow: { count: 4, bestKg: 0.24 }, sardine: { count: 3, bestKg: 0.38 },
    perch: { count: 3, bestKg: 0.71 }, carp: { count: 3, bestKg: 2.05 },
    trout: { count: 2, bestKg: 1.21 }, koi: { count: 2, bestKg: 1.84 },
    eel: { count: 1, bestKg: 0.92 }, catfish: { count: 2, bestKg: 2.4 },
    pike: { count: 1, bestKg: 3.1 }, sturgeon: { count: 1, bestKg: 4.6 },
    mudskipper: { count: 1, bestKg: 0.3 },
  };
  g.time = 12.4; // a lively frame: lanterns lit, fish mid-swim
}

export function stageShot(g, shot) {
  midFestival(g);
  if (shot === 'cover') {
    // Bobber out on far water, a Lantern Koi circling in toward the bait.
    g.phase = 'waiting';
    g.bobber = { t: 1, from: 0, to: 19.5, x: 19.5, y: 0, zone: 2, glow: true };
    g.biteIn = 1.4;
    g.approaching = speciesById('koi');
    g.message = 'Golden calm at Lantern Reef — something is circling the glow bait…';
  } else if (shot === 'fight') {
    // A Moonfin Pike on the line, mid-surge, tension climbing.
    const sp = speciesById('pike');
    g.phase = 'fight';
    g.bobber = { t: 1, from: 0, to: 15, x: 15, y: 0, zone: 2 };
    g.fight = {
      species: sp, weightKg: 4.35, quality: 'perfect',
      distance: 11.8, stamina: 62, staminaMax: 108,
      tension: 71, slack: 0, surge: 0.55, surgeIn: 2.4, thrash: 2.1,
    };
    g.message = '';
  } else if (shot === 'catch') {
    // The catch card: a record Elder Lanternfish, counted into the basket.
    const caught = {
      speciesId: 'lanternfish', name: 'Elder Lanternfish', rarity: 'legendary',
      weightKg: 2.47, lengthCm: 58, value: 257, quality: 'perfect',
      isRecord: true, isNew: true,
    };
    g.basket.push(caught);
    g.todayCaught = 7;
    g.totalCaught = 24;
    g.bestValue = 257;
    g.log.lanternfish = { count: 1, bestKg: 2.47 };
    g.lastCatch = caught;
    g.bobber = { t: 1, from: 0, to: 17, x: 17, y: 0, zone: 2 };
    g.phase = 'caught';
    g.message = '';
  } else if (shot === 'shop') {
    // Dusk at the fishmonger's stall: the day's worth and the tackle wall.
    g.minutes = 18 * 60 + 5;
    g.phase = 'aim';
    g.message = '';
  }
}
