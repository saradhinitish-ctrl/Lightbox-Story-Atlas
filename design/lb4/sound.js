// Lightbox sound: one family, built from the machine's own materials (aluminium, tape, felt, paper, steel).
// Rules we follow (Toptal UX-sound guide, Material sound): short, quiet, meaningful, consistent;
// the more often a sound plays, the shorter, quieter and warmer it is; related actions get related pitches;
// nothing plays that the eye doesn't also see. Frequent sounds are synthesised live; rare moments use recorded foley.
const FOLEY = ['boot', 'relay', 'engrave', 'page', 'plate', 'shuttle'];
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
  bus = ctx.createGain(); bus.connect(comp); bus.connect(rev); rev.connect(wet); wet.connect(comp); comp.connect(master); master.connect(ctx.destination);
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

// knob detent: a 20 ms aluminium tick, pitch follows the knob's position
export function tick(t = .5) {
  if (!ok() || !gate('tick', 26)) return; const t0 = ctx.currentTime;
  const n = noise(.03), bp = ctx.createBiquadFilter(), g = ctx.createGain(); bp.type = 'bandpass'; bp.frequency.value = 2400 + t * 1600; bp.Q.value = 6;
  env(g, t0, .001, .16, .018); n.connect(bp); bp.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + .03);
  const o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = 1100 + t * 900; env(og, t0, .001, .035, .022); o.connect(og); og.connect(bus); o.start(t0); o.stop(t0 + .04);
}
// a knob reaching its end stop: a duller, lower tick
export function stop() {
  if (!ok() || !gate('stop', 90)) return; const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(420, t0); o.frequency.exponentialRampToValueAtTime(180, t0 + .05); env(g, t0, .001, .12, .06); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + .08);
}
// selecting something on the drawing: a soft felt tap
export function tap(hi = 0) {
  if (!ok() || !gate('tap', 40)) return; const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  o.type = 'sine'; o.frequency.setValueAtTime(880 + hi * 220, t0); o.frequency.exponentialRampToValueAtTime(440 + hi * 110, t0 + .06); lp.type = 'lowpass'; lp.frequency.value = 2000;
  env(g, t0, .002, .09, .09); o.connect(lp); lp.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + .12);
}
// tape moving past the head: a short shuttle grain, rate follows how fast you scrub
export function scrub(speed = 1) {
  if (!ok() || !gate('scrub', 70)) return;
  if (buf.shuttle) { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf.shuttle; s.playbackRate.value = .8 + Math.min(1.2, speed * .25);
    const t0 = ctx.currentTime; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.18, t0 + .01); g.gain.exponentialRampToValueAtTime(.001, t0 + .16);
    s.connect(g); g.connect(bus); s.start(t0, .15 + Math.random() * .3, .18); }
}
// changing mode: the selector latch, plus a low body so it feels heavy
export function mode() {
  if (!ok()) return; sample('relay', .45);
  const t0 = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(110, t0); o.frequency.exponentialRampToValueAtTime(55, t0 + .09); env(g, t0, .002, .14, .1); o.connect(g); g.connect(bus); o.start(t0); o.stop(t0 + .14);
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
export function pluck(c, tension = .5) {
  if (!ok() || !gate('pluck', 60)) return; const s = ctx.createBufferSource(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
  s.buffer = ksBuffer(STRINGS[c % STRINGS.length]); s.playbackRate.value = .94 + tension * .12; lp.type = 'lowpass'; lp.frequency.value = 2600; g.gain.value = .32;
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
