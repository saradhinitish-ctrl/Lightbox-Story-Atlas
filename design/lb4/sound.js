// Lightbox sound: one family, built from the machine's own materials (aluminium, tape, felt, paper, steel).
// Rules we follow (Toptal UX-sound guide, Material sound): short, quiet, meaningful, consistent;
// the more often a sound plays, the shorter, quieter and warmer it is; related actions get related pitches;
// nothing plays that the eye doesn't also see. Frequent sounds are synthesised live; rare moments use recorded foley.
const FOLEY = ['boot', 'relay', 'engrave', 'page', 'plate', 'shuttle'];
// every mode has its own machine sound, recorded in three takes; the selector latch has three takes of its own
const MODE_FX = ['atlas', 'develop', 'write', 'visuals', 'sequence', 'breakdown', 'latch'], TAKES = 3;
let ctx = null, master = null, bus = null, on = true; const buf = {}, last = {};
const STRINGS = [73.42, 110, 146.83, 185, 220];      // open D tuning, one per character: low = lead
const gate = (k, ms) => { const n = performance.now(); if (n - (last[k] || 0) < ms) return false; last[k] = n; return true; };

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  master = ctx.createGain(); master.gain.value = .7;
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  // a small, dark room so everything sits in the same space
  const rev = ctx.createConvolver(), len = ctx.sampleRate * .35, ir = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2) * .5; }
  rev.buffer = ir; const wet = ctx.createGain(); wet.gain.value = .12;
  const dark = ctx.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 6500; dark.Q.value = .5;   // nothing rings bright
  bus = ctx.createGain(); bus.connect(dark); dark.connect(comp); dark.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(master); master.connect(ctx.destination);
  MODE_FX.forEach(m => { for (let k = 1; k <= TAKES; k++) fetch(`sfx/modes/${m}_${k}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => buf[`${m}_${k}`] = b).catch(() => {}); });
  FOLEY.forEach(n => fetch(`sfx/${n}.mp3`).then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => buf[n] = b).catch(() => {}));
}
export const setOn = v => { on = v; if (master) master.gain.setTargetAtTime(v ? .7 : 0, ctx.currentTime, .02); };
export const isOn = () => on;
const ok = () => ctx && on && ctx.state === 'running';

function sample(n, gain = .5, rate = 1, when = 0) {
  if (!ok() || !buf[n]) return; const s = ctx.createBufferSource(), g = ctx.createGain();
  s.buffer = buf[n]; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(bus); s.start(ctx.currentTime + when);
}
function env(node, t0, a, peak, d) { node.gain.setValueAtTime(0, t0); node.gain.linearRampToValueAtTime(peak, t0 + a); node.gain.exponentialRampToValueAtTime(.0001, t0 + a + d); }
function noise(dur) { const b = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; return s; }

// the building blocks: a burst of filtered noise (the contact) and a damped low body (the chassis answering). No tones, no notes.
function click(t0, f, q, peak, dec, type = 'bandpass') { const n = noise(dec + .02), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = type; bp.frequency.value = f; bp.Q.value = q;
  env(g, t0, .0006, peak, dec); n.connect(bp); bp.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + dec + .02); }
function body(t0, f, peak, dec, drop = .7) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * drop, t0 + dec);
  env(g, t0, .001, peak, dec); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + dec + .03); }
const jit = (v, r = .08) => v * (1 + (Math.random() * 2 - 1) * r);

// knob detent: the ball drops into its notch and lifts out again, two contacts 9 ms apart; the notch sits a touch higher as the knob turns up
export function tick(t = .5, v = 1) {
  if (!ok() || !gate('tick', 26)) return; const t0 = ctx.currentTime, f = 2600 + t * 900;
  click(t0, jit(f), 5, .13 * v, .007); click(t0 + .009, jit(f * 1.35), 7, .045 * v, .005); body(t0, jit(230 + t * 40, .04), .035 * v, .018);
}
// a knob reaching its end stop: metal meets the stop, dull and short
export function stop() {
  if (!ok() || !gate('stop', 90)) return; const t0 = ctx.currentTime;
  click(t0, 900, 1.2, .1, .02, 'lowpass'); body(t0, 120, .09, .06, .6);
}
// selecting something on the drawing: a felt-tipped press, no pitch to speak of
export function tap(hi = 0) {
  if (!ok() || !gate('tap', 40)) return; const t0 = ctx.currentTime;
  click(t0, jit(1500 + hi * 350), 1.4, .07, .018); click(t0 + .012, jit(3400), 4, .02, .006); body(t0, jit(160 + hi * 25, .05), .05, .04, .8);
}
// the film strip stepping through the gate: a claw catching a sprocket hole, a little lighter for each frame still to go
export function sprocket(left = 0) {
  if (!ok()) return; const t0 = ctx.currentTime, f = jit(3000 - left * 120, .06);
  click(t0, f, 4, jit(.07, .2), .006); click(t0 + .011, jit(f * .6, .08), 2, .03, .012); body(t0, jit(300, .08), .02, .015);
}
// typing on the page: the faintest key, different each time; space is broader, return is the carriage settling
export function key(kind = 0) {
  if (!ok() || !gate('key', 28)) return; const t0 = ctx.currentTime;
  if (kind === 2) { click(t0, 700, .9, .05, .05, 'lowpass'); body(t0, 95, .045, .09, .75); click(t0 + .05, 2200, 3, .02, .01); return; }
  click(t0, jit(kind ? 1300 : 2100, .15), kind ? 1 : 2.2, jit(kind ? .04 : .032, .25), kind ? .016 : .009); body(t0, jit(kind ? 140 : 190, .1), .018, .02);
}
// tape moving past the head: a short shuttle grain, rate follows how fast you scrub
export function scrub(speed = 1) {
  if (!ok() || !gate('scrub', 70)) return;
  if (buf.shuttle) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.shuttle; s.playbackRate.value = .8 + Math.min(1.2, speed * .25);
    const t0 = ctx.currentTime; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.18, t0 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + .16);
    s.connect(g); g.connect(bus); s.start(t0, .15 + Math.random() * .3, .18); }
}
// changing mode. Nothing here plays the same way twice:
//  - each destination has its own machine (tape transport, rope, platen, enlarger, flatbed motor, stripboard rack)
//  - three recorded takes per sound, never the same take twice running (round robin with a random skip)
//  - every play is nudged in pitch (±4 %, a touch higher going forward, lower going back), level (±1.5 dB) and start point
//  - switching fast cuts the last sound short and plays a lighter, shorter one, the way a real selector sounds when flicked through
const lastTake = {}, voices = []; let lastModeAt = 0;
function take(m) { const avail = []; for (let k = 1; k <= TAKES; k++) if (buf[`${m}_${k}`] && k !== lastTake[m]) avail.push(k);
  if (!avail.length) return buf[`${m}_${lastTake[m]}`] || null; const k = avail[Math.floor(Math.random() * avail.length)]; lastTake[m] = k; return buf[`${m}_${k}`]; }
function play(b, { gain = .5, rate = 1, when = 0, offset = 0, dur = null, fade = .12 } = {}) {
  if (!b) return null; const s = ctx.createBufferSource(), g = ctx.createGain(), t0 = ctx.currentTime + when; s.buffer = b; s.playbackRate.value = rate;
  g.gain.setValueAtTime(gain, t0); if (dur) { g.gain.setValueAtTime(gain, t0 + dur); g.gain.exponentialRampToValueAtTime(.0001, t0 + dur + fade); }
  s.connect(g); g.connect(bus); s.start(t0, offset); if (dur) s.stop(t0 + dur + fade + .02); const v = { s, g }; voices.push(v); s.onended = () => voices.splice(voices.indexOf(v), 1); return v; }
const db = d => Math.pow(10, d / 20), rnd = (a, b) => a + Math.random() * (b - a);
export function mode(m = 'atlas', dir = 1) {
  if (!ok()) return; const now = performance.now(), fast = now - lastModeAt < 450; lastModeAt = now;
  voices.forEach(v => { try { v.g.gain.cancelScheduledValues(ctx.currentTime); v.g.gain.setTargetAtTime(0, ctx.currentTime, .025); v.s.stop(ctx.currentTime + .12); } catch {} });
  const tilt = 1 + dir * .02;
  play(take('latch'), { gain: .42 * db(rnd(-1.5, 1.5)) * (fast ? .7 : 1), rate: rnd(.96, 1.04) * tilt });
  pend = { m, tilt, fast };
}
// the machine's own sound waits for the machine: it plays when the caller says that machine has started up on screen (the page rolls in, the reels spin up)
let pend = null;
export function prime(m) { pend = { m, tilt: 1, fast: false }; }   // a machine's own sound, with no latch (walking back up to the same machine)
export function machine(m) {
  if (!ok() || !pend || pend.m !== m) return; const { tilt, fast } = pend; pend = null;
  play(take(m), { gain: .5 * db(rnd(-1.5, 1.5)) * (fast ? .45 : 1), rate: rnd(.96, 1.04) * tilt, offset: rnd(0, .012), dur: fast ? .22 : null, fade: fast ? .08 : .12 });
}
export const page = () => sample('page', .35);
export const engrave = () => { if (gate('engrave', 400)) sample('engrave', .22, 1.1); };
export function boot() { sample('plate', .5); sample('boot', .4, 1, .12);
  if (!ok()) return; const t0 = ctx.currentTime + .25, o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter(); // the reels coming up to speed
  o.type = 'sawtooth'; o.frequency.setValueAtTime(18, t0); o.frequency.exponentialRampToValueAtTime(62, t0 + 1.1); lp.type = 'lowpass'; lp.frequency.value = 260;
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05, t0 + .4); g.gain.exponentialRampToValueAtTime(.0001, t0 + 1.5); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + 1.6); }

// a character's string: Karplus-Strong, rendered once per string
const ks = {};
function ksBuffer(f) {
  if (ks[f]) return ks[f]; const sr = ctx.sampleRate, n = Math.round(sr / f), len = sr * 2.2, b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), ring = new Float32Array(n);
  for (let i = 0; i < n; i++) ring[i] = (Math.random() * 2 - 1) * (1 - i / n * .5);
  for (let i = 0, p = 0; i < len; i++) { const nx = (p + 1) % n; d[i] = ring[p]; ring[p] = (ring[p] + ring[nx]) * .4985; p = nx; }
  return ks[f] = b;
}
export function pluck(c, tension = .5, vol = 1) {
  if (!ok() || !gate('pluck', 60)) return; const s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  s.buffer = ksBuffer(STRINGS[c % STRINGS.length]); s.playbackRate.value = .94 + tension * .12; lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = .32 * vol;
  s.connect(lp); lp.connect(g); g.connect(bus); s.start();
}
// flatbed motor: runs while the table plays; pitch and sprocket chatter follow fps
let motor = null;
export function motorRun(fps) {
  if (!ok()) { return; }
  if (!fps) { if (motor) { const m = motor; motor = null; m.g.gain.setTargetAtTime(0, ctx.currentTime, .08); setTimeout(() => { m.o.stop(); m.n.stop(); }, 600); } return; }
  if (!motor) {
    const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), n = noise(2), bp = ctx.createBiquadFilter(), am = ctx.createGain(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    o.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 240; n.loop = true; bp.type = 'bandpass'; bp.frequency.value = 3200; bp.Q.value = 2;
    lfo.type = 'square'; lfoG.gain.value = .5; am.gain.value = .5; lfo.connect(lfoG); lfoG.connect(am.gain);
    o.connect(lp); lp.connect(g); n.connect(bp); bp.connect(am); am.connect(g); g.gain.value = 0; g.connect(bus);
    o.start(); n.start(); lfo.start(); motor = { o, n, g, lfo, am };
    g.gain.setTargetAtTime(.05, ctx.currentTime, .15);
  }
  motor.o.frequency.setTargetAtTime(30 + fps * 1.6, ctx.currentTime, .2); motor.lfo.frequency.setTargetAtTime(fps, ctx.currentTime, .2);
}

// the room: a constant bed under everything, a high-floor edit room in New York at night (recorded, 20 s, crossfaded into a seamless loop),
// with the building's 60 Hz mains hum under it. It leans with the machine you are at, and drops back while you write.
const ROOM = { atlas: [4200, 1], develop: [3000, .9], write: [1700, .62], visuals: [3200, .9], sequence: [5200, 1.05], breakdown: [3600, .9] };
let bed = null, bedLvl = 1;
export function ambience(m = 'atlas') {
  if (!ctx) return; const [cut, lvl] = ROOM[m] || ROOM.atlas, t0 = ctx.currentTime; bedLvl = lvl;
  if (!bed) {
    const lp = ctx.createBiquadFilter(), g = ctx.createGain(); lp.type = 'lowpass'; lp.frequency.value = cut; lp.Q.value = .4; g.gain.value = 0; lp.connect(g); g.connect(master);
    const mains = ctx.createOscillator(), m2 = ctx.createOscillator(), mg = ctx.createGain(); mains.frequency.value = 60; m2.frequency.value = 120; mg.gain.value = .006; mains.connect(mg); m2.connect(mg); mg.connect(lp); mains.start(); m2.start();
    bed = { lp, g, src: null };
    fetch('sfx/ambience.mp3').then(r => r.arrayBuffer()).then(a => ctx.decodeAudioData(a)).then(b => { const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = .06; s.loopEnd = b.duration - .06; s.connect(lp); s.start(0, .06); bed.src = s; }).catch(() => {});
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.55 * lvl, t0 + 4);                      // comes up slowly after power-on
  } else { bed.g.gain.setTargetAtTime(.55 * lvl, t0, .6); }
  bed.lp.frequency.setTargetAtTime(cut, t0, .5);
}
// stepping back into the room, or walking up to a machine: the camera dolly rolling on its track (low, lowpassed noise that swells and settles,
// with the rail joints ticking under it) while the room tone opens up as you step back and closes in as you walk up to a machine
export function room(open = 1) {
  if (!ok()) return; const t0 = ctx.currentTime, d = jit(.72, .1), n = noise(d + .1), lp = ctx.createBiquadFilter(), g = ctx.createGain();
  lp.type = 'lowpass'; lp.Q.value = .7; lp.frequency.setValueAtTime(open ? 220 : 520, t0); lp.frequency.exponentialRampToValueAtTime(open ? 520 : 200, t0 + d);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(jit(.11, .15), t0 + d * .45); g.gain.exponentialRampToValueAtTime(.0001, t0 + d);
  n.connect(lp); lp.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + d + .1);
  for (let k = 0; k < 3; k++) click(t0 + d * (.2 + k * .22) + Math.random() * .02, jit(900, .2), 3, .012, .02);
  if (bed) bed.g.gain.setTargetAtTime(.55 * bedLvl * (open ? 1.5 : 1), t0, .5);
}
