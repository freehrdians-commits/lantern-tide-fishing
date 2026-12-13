// Every sound is synthesised with WebAudio — splashes, reel clicks, the
// bite alarm, coins — plus a soft lagoon ambience. No audio files at all.

let ctx = null;
let master = null;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  startAmbience();
  return ctx;
}

export function setMuted(value) {
  muted = value;
  if (master) master.gain.value = muted ? 0 : 0.5;
}
export const isMuted = () => muted;

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, { gain = 0.25, freq = 900, q = 0.8, delay = 0, slideTo = null } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(freq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = q;
  const g = ctx.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

// Gentle waves: looping filtered noise breathing in and out.
function startAmbience() {
  const len = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    last = last * 0.98 + (Math.random() * 2 - 1) * 0.02;
    data[i] = last * 3;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ctx.createGain();
  g.gain.value = 0.16;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.07;
  lfo.connect(lfoGain).connect(g.gain);
  src.connect(filter).connect(g).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noiseBurst(0.35, { gain: 0.12, freq: 1600, slideTo: 500 }); },
  splash() { noiseBurst(0.4, { gain: 0.3, freq: 750, slideTo: 240 }); tone(320, 0.18, { gain: 0.05, slideTo: 140 }); },
  bite() { tone(880, 0.12, { type: 'triangle', gain: 0.22 }); tone(1174, 0.16, { type: 'triangle', gain: 0.22, delay: 0.1 }); },
  hook(quality) {
    noiseBurst(0.25, { gain: 0.3, freq: 600, slideTo: 180 });
    if (quality === 'perfect') [659, 880, 1318].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.16, delay: i * 0.07 }));
  },
  reelClick() { noiseBurst(0.03, { gain: 0.08, freq: 2600, q: 4 }); },
  surge() { tone(196, 0.3, { type: 'sawtooth', gain: 0.05, slideTo: 130 }); noiseBurst(0.3, { gain: 0.16, freq: 500, slideTo: 900 }); },
  escape() { tone(392, 0.35, { type: 'triangle', gain: 0.14, slideTo: 196 }); },
  catchFish(rarity) {
    noiseBurst(0.45, { gain: 0.32, freq: 800, slideTo: 220 });
    const notes = rarity === 'legendary' ? [523, 659, 784, 1046, 1318]
      : rarity === 'rare' ? [523, 659, 880, 1046]
      : [523, 659, 784];
    notes.forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.18, delay: 0.08 + i * 0.09 }));
  },
  coins() { [1568, 2093, 1568, 2637].forEach((f, i) => tone(f, 0.14, { type: 'square', gain: 0.05, delay: i * 0.06 })); },
  buy() { tone(784, 0.14, { type: 'triangle', gain: 0.16 }); tone(1046, 0.22, { type: 'triangle', gain: 0.16, delay: 0.09 }); },
  denied() { tone(220, 0.18, { type: 'square', gain: 0.06 }); },
  dayEnd(met) {
    const notes = met ? [392, 523, 659, 784] : [392, 330, 262];
    notes.forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.16, delay: i * 0.16 }));
  },
};
