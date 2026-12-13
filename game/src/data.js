// Lantern Tide's catalogue: 14 fish species, 3 fishing spots, the day's
// weather, 7 festival quotas and the tackle shop. Every name, colour and
// price here is invented for this game.

// rarity: common | uncommon | rare | legendary
// spots: where it bites ('dock' | 'marsh' | 'reef'); zone: cast distance it
// prefers (0 near, 1 mid, 2 far); fight: how hard it pulls (1 gentle, 5 wild)
// kg: [lightest, heaviest]; coinPerKg: what the fishmonger pays.
export const SPECIES = [
  { id: 'minnow', name: 'Pebble Minnow', rarity: 'common', spots: ['dock', 'marsh'], zone: 0, fight: 1, kg: [0.05, 0.3], coinPerKg: 14, body: '#9fb7c9', belly: '#e8f1f6', fin: '#6e8ca3', pattern: 'plain', blurb: 'Small, brave, and always first to the bait.' },
  { id: 'sardine', name: 'Brine Sardine', rarity: 'common', spots: ['dock', 'reef'], zone: 1, fight: 1, kg: [0.1, 0.45], coinPerKg: 16, body: '#7fa8c9', belly: '#f2f7fa', fin: '#4f7ba3', pattern: 'stripe', blurb: 'Travels in silver ribbons under the dock.' },
  { id: 'perch', name: 'Reed Perch', rarity: 'common', spots: ['marsh', 'dock'], zone: 0, fight: 2, kg: [0.2, 0.9], coinPerKg: 18, body: '#7d9b5e', belly: '#eef3d8', fin: '#c96f3b', pattern: 'bars', blurb: 'Ambushes from the reed shadows at dawn.' },
  { id: 'carp', name: 'Sunscale Carp', rarity: 'common', spots: ['dock', 'marsh'], zone: 1, fight: 2, kg: [0.5, 2.4], coinPerKg: 15, body: '#c99a4a', belly: '#f7e3b0', fin: '#a8742c', pattern: 'scales', blurb: 'Its scales catch the light like beaten coins.' },
  { id: 'mudskipper', name: 'Mudskipper', rarity: 'common', spots: ['marsh'], zone: 0, fight: 1, kg: [0.08, 0.35], coinPerKg: 20, body: '#8a7355', belly: '#e6d9bd', fin: '#5f4c33', pattern: 'spots', blurb: 'Walks the mudflats on its fins, unimpressed.' },
  { id: 'trout', name: 'Copper Trout', rarity: 'uncommon', spots: ['dock', 'reef'], zone: 2, fight: 3, kg: [0.4, 1.8], coinPerKg: 34, body: '#b0663a', belly: '#f6ddc4', fin: '#7c3f22', pattern: 'spots', blurb: 'Runs upstream the moment the hook sets.' },
  { id: 'catfish', name: 'Velvet Catfish', rarity: 'uncommon', spots: ['marsh'], zone: 1, fight: 3, kg: [0.8, 3.6], coinPerKg: 30, body: '#4c4a63', belly: '#cfcbe0', fin: '#2f2d42', pattern: 'plain', blurb: 'Whiskers like silk thread, grip like a vice.' },
  { id: 'koi', name: 'Lantern Koi', rarity: 'uncommon', spots: ['dock', 'marsh', 'reef'], zone: 1, fight: 2, kg: [0.6, 2.8], coinPerKg: 42, body: '#e8e2d4', belly: '#ffffff', fin: '#d94f30', pattern: 'patches', blurb: 'Orange patches glow when the festival lanterns light.' },
  { id: 'eel', name: 'Glass Eel', rarity: 'uncommon', spots: ['marsh', 'reef'], zone: 2, fight: 3, kg: [0.3, 1.4], coinPerKg: 48, body: '#b8d8d2', belly: '#eefaf6', fin: '#7fb3a8', pattern: 'stripe', blurb: 'Nearly transparent; you feel it before you see it.' },
  { id: 'pike', name: 'Moonfin Pike', rarity: 'rare', spots: ['marsh', 'reef'], zone: 2, fight: 4, kg: [1.2, 5.5], coinPerKg: 66, body: '#5e7f8c', belly: '#dcebf2', fin: '#8fb0bf', pattern: 'bars', blurb: 'A silver torpedo with a crescent tail.' },
  { id: 'sturgeon', name: 'Coral Sturgeon', rarity: 'rare', spots: ['reef'], zone: 2, fight: 4, kg: [2.0, 8.0], coinPerKg: 78, body: '#a85f6e', belly: '#f3d9dc', fin: '#743c4a', pattern: 'scales', blurb: 'Armoured in rose plates, older than the harbour.' },
  { id: 'ray', name: 'Tempest Ray', rarity: 'rare', spots: ['reef', 'dock'], zone: 2, fight: 5, kg: [1.5, 6.5], coinPerKg: 84, body: '#3d5a80', belly: '#dbe7f5', fin: '#243a57', pattern: 'spots', blurb: 'Flies underwater and drags the line like a kite.' },
  { id: 'lanternfish', name: 'Elder Lanternfish', rarity: 'legendary', spots: ['reef', 'marsh'], zone: 2, fight: 5, kg: [0.9, 3.2], coinPerKg: 190, body: '#2c3e63', belly: '#ffe9a8', fin: '#ffb84d', pattern: 'glow', blurb: 'Carries its own festival lantern. Very old, very smug.' },
  { id: 'serpent', name: 'Golden Tide Serpent', rarity: 'legendary', spots: ['reef'], zone: 2, fight: 5, kg: [3.0, 11.0], coinPerKg: 240, body: '#d9a521', belly: '#fff3c4', fin: '#a8742c', pattern: 'glow', blurb: 'The festival was founded the year one was landed.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export const RARITY = {
  common: { label: 'Common', color: '#b8c9d4', weight: 100 },
  uncommon: { label: 'Uncommon', color: '#7fd08c', weight: 42 },
  rare: { label: 'Rare', color: '#6fb7ff', weight: 13 },
  legendary: { label: 'Legendary', color: '#ffc94d', weight: 2.2 },
};

export const SPOTS = [
  { id: 'dock', name: 'Dawn Dock', tagline: 'Calm water by the lantern posts. Kind to beginners.', sky: 0 },
  { id: 'marsh', name: 'Reed Marsh', tagline: 'Shallow, weedy, full of ambushers. Better fish, snaggier fights.', sky: 1 },
  { id: 'reef', name: 'Lantern Reef', tagline: 'Deep water past the reef lights. Where legends feed.', sky: 2, needsPass: true },
];

// bite: multiplier on how fast fish bite; rare: multiplier on rare weights.
export const WEATHERS = [
  { id: 'clear', name: 'Clear skies', bite: 1.0, rare: 1.0, note: 'A fair day on the water.' },
  { id: 'breeze', name: 'Sea breeze', bite: 1.15, rare: 1.1, note: 'Ripples hide the line. Fish bite sooner.' },
  { id: 'rain', name: 'Soft rain', bite: 1.35, rare: 1.25, note: 'Rain stirs the surface — the fish are feeding.' },
  { id: 'mist', name: 'Harbour mist', bite: 0.85, rare: 1.7, note: 'Slow bites, but strange things drift in with the mist.' },
  { id: 'golden', name: 'Golden calm', bite: 1.1, rare: 1.45, note: 'The whole lagoon glows. Rare fish rise.' },
];

// The festival runs seven days; each day the fishmonger sets a coin quota
// for the catch you bring in. Miss it and a festival lantern goes out.
export const QUOTAS = [95, 140, 200, 275, 370, 495, 650];
export const DAY_START_MIN = 6 * 60; // 06:00
export const DAY_END_MIN = 19 * 60; // 19:00, lanterns lit
export const CAST_MINUTES = 58; // one cast, start to finish
export const SPOT_MINUTES = 25; // rowing to another spot

// Tackle tiers. Each track: what level n does, and what the next level costs.
export const UPGRADES = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Bamboo Cane', cost: 0, blurb: 'Bends like a reed. Casts short, forgives nothing.' },
      { name: 'Willow Rod', cost: 70, blurb: 'Longer casts, softer hands on the tension.' },
      { name: 'Cedar Rod', cost: 170, blurb: 'Reaches the far water where the big fish cruise.' },
      { name: 'Lanternwood Rod', cost: 380, blurb: 'Festival-grade. Casts far, cushions every run.' },
      { name: 'Tidecaller Rod', cost: 800, blurb: 'The rod the festival was founded with. Almost.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine', cost: 0, blurb: 'Snaps if you look at it sternly.' },
      { name: 'Waxed Cord', cost: 60, blurb: 'Holds a harder fight before it sings.' },
      { name: 'Silk Line', cost: 150, blurb: 'Strong and near-invisible in the water.' },
      { name: 'Harbour Braid', cost: 340, blurb: 'What the reef boats swear by.' },
      { name: 'Moonthread', cost: 720, blurb: 'Spun for legendaries. It hums near big fish.' },
    ],
  },
  {
    id: 'reel', name: 'Reel', icon: 'reel',
    tiers: [
      { name: 'Hand Spool', cost: 0, blurb: 'Winding by hand, like your grandparents.' },
      { name: 'Brass Reel', cost: 65, blurb: 'Steady retrieve, satisfying clicks.' },
      { name: 'Clockwork Reel', cost: 160, blurb: 'Gears do the arguing with the fish.' },
      { name: 'Tide Reel', cost: 360, blurb: 'Hauls a running pike like a bucket.' },
      { name: 'Festival Reel', cost: 760, blurb: 'Engraved with seven lanterns. Pure joy.' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Bread Crust', cost: 0, blurb: 'The minnows approve. Little else does.' },
      { name: 'Worm Tin', cost: 55, blurb: 'Proper bait. Bites come quicker.' },
      { name: 'Shrimp Pot', cost: 140, blurb: 'Uncommon fish start paying attention.' },
      { name: 'Silver Lure', cost: 320, blurb: 'Flashes like a fleeing sardine. Rare fish notice.' },
      { name: 'Glow Lure', cost: 680, blurb: 'It glows. Everything in the lagoon notices.' },
    ],
  },
];

export const GLOW_BAIT_COST = 18; // one cast of extra-rare attraction
export const REEF_PASS_COST = 120; // unlocks Lantern Reef for the festival
