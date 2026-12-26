// The sound of the page. Every chapter has its own song, played like a record: it can be slowed by hand, muffled and let go again when you travel.
// Songs: Kevin MacLeod (incompetech.com, CC BY 4.0) and Zane Little Music (CC0). Small sounds: Joseph SARDIN, BigSoundBank.com. Cut by portfolio/sound/cut.py.
import { useSyncExternalStore } from 'react';

type Mix = Record<string, number>;
interface Scene { label: string; mix: Mix; hiss: number }
const MUSIC = ['top', 'proof', 'works', 'about', 'end', 'films', 'freq', 'drive'];
// places and things: where each one goes round, from and to (songs have theirs in table.json)
const LOOP: Record<string, [number, number]> = { 'a-crackle': [0.5, 7.5], hum: [0.08, 10.08], 'df-b': [0.08, 5.68], 'df-c': [0.08, 4.68], 'df-d': [0.08, 6.68], rain: [0.08, 16.58] };
const scenes: Record<string, Scene> = {
  top: { label: 'Space 1990, Kevin MacLeod', mix: { top: 1 }, hiss: 0 },
  proof: { label: 'Cheery Monday, Kevin MacLeod', mix: { proof: 1 }, hiss: 0 },
  df: { label: 'Dead Frequency', mix: { freq: 1, hum: 0.6 }, hiss: 0 },
  nr: { label: 'Midnight Cruiser, Zane Little', mix: { drive: 1 }, hiss: 0 },
  films: { label: 'Rynos Theme, Kevin MacLeod', mix: { films: 1 }, hiss: 0 },
  works: { label: 'Wholesome, Kevin MacLeod', mix: { works: 1 }, hiss: 0 },
  about: { label: 'Angel Share, Kevin MacLeod', mix: { about: 1 }, hiss: 0 },
  end: { label: 'Space 1990-B, Kevin MacLeod', mix: { end: 1 }, hiss: 0 }
};
const MAX_WAIT = 0.9;

let ctx: AudioContext | null = null, master: GainNode, ears: AnalyserNode, noise: GainNode, music: GainNode, low: BiquadFilterNode, fxG: GainNode;
let on = false, hush = 0, walls = 0, away = false, cur = 'top', want: Mix = scenes.top.mix, hiss = 0;
let rate = 1, run = 3, dir = 1, small = false, back = 0;
interface Loop { src: AudioBufferSourceNode; g: GainNode; to: number; pos: number; at: number; from: number; end: number; stop: number }
let table: { fx: Record<string, [number, number]>; loops: Record<string, [number, number]> } = { fx: {}, loops: {} };
const raw = new Map<string, Promise<ArrayBuffer>>(), files = new Map<string, Promise<AudioBuffer>>(), left = new Map<string, number>(), loops = new Map<string, Loop>(), asked = new Set<string>();
const seen = new Uint8Array(64), tell = new Set<() => void>(), last: Record<string, number> = {};
const isMusic = (n: string) => MUSIC.includes(n), fresh = (n: string) => isMusic(n) || n === 'fx' || n.startsWith('a-');

/** Songs are kept packed; an unpacked one takes some 30 MB, so it goes again when its chapter is over. */
const get = (n: string) => {
  if (!raw.has(n)) { const p = fetch(`/${fresh(n) ? 'sound' : 'snd'}/${n}.snd`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }); p.catch(() => raw.delete(n)); raw.set(n, p); }
  return raw.get(n)!;
};
const file = (n: string) => {
  if (!files.has(n)) {
    const p = get(n).then((b) => new OfflineAudioContext(2, 1, n.startsWith('a-') ? 24000 : small ? 32000 : 44100).decodeAudioData(b.slice(0)));
    p.catch(() => files.delete(n)); files.set(n, p);
  }
  return files.get(n)!;
};
function boot() {
  const c = (ctx = new AudioContext({ latencyHint: 'interactive' })), G = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
  const limit = c.createDynamicsCompressor(); limit.threshold.value = -8; limit.ratio.value = 8; limit.connect(c.destination);
  ears = c.createAnalyser(); ears.fftSize = 128; ears.smoothingTimeConstant = 0.72; ears.connect(limit);
  master = G(0, ears); low = c.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 350; low.Q.value = 0.4; low.connect(master);
  music = G(1.3, low); fxG = G(0.85, master); rate = 0.05;
  // Between stations there is only noise, so noise is what a real radio plays.
  const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.5;
  noise = G(0, low); s.connect(f).connect(noise); s.start();
}
/** Where the needle is in this song, however it was slowed on the way. */
const needle = (l: Loop) => { const t = ctx!.currentTime; l.pos += Math.max(0, t - l.at) * rate; l.at = t; while (l.pos >= l.end) l.pos -= l.end - l.from; return l.pos; };
function turn(r: number, k: number) {
  if (!ctx || Math.abs(r - rate) < 0.003) return;
  loops.forEach((l, n) => { if (isMusic(n)) needle(l); });
  rate = r;
  loops.forEach((l, n) => { if (isMusic(n)) l.src.playbackRate.setTargetAtTime(r, ctx!.currentTime, k); });
}
const open = (k: number) => { if (ctx) low.frequency.setTargetAtTime(away ? 260 : walls ? 520 : 17000, ctx.currentTime, k); };
async function play(n: string) {
  if (asked.has(n)) return;
  asked.add(n);
  try {
    const buf = await file(n), c = ctx!, [from, end] = isMusic(n) ? table.loops[n] : LOOP[n];
    if (!want[n] && n !== 'a-crackle') { if (isMusic(n)) files.delete(n); return; }
    const src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.loop = true; src.loopStart = from; src.loopEnd = end;
    g.gain.value = 0; src.connect(g).connect(isMusic(n) ? music : low);
    if (isMusic(n)) src.playbackRate.value = rate;
    const pos = isMusic(n) ? (left.get(n) ?? 0) : from + Math.random() * (end - from) * 0.5; // a song goes on where you left it
    src.start(0, pos); loops.set(n, { src, g, to: 0, pos, at: c.currentTime, from, end, stop: 0 });
    apply(0.8);
  } catch { /* a missing file is only silence */ } finally { asked.delete(n); }
}
function apply(k = 0.6) {
  if (!ctx || !on) return;
  const t = ctx.currentTime, all: Mix = away ? { ...want, 'a-crackle': 1 } : want;
  for (const n in all) if (all[n] > 0 && !loops.has(n)) play(n);
  for (const [n, l] of loops) {
    const v = hush ? 0 : (all[n] ?? 0);
    if (Math.abs(v - l.to) > 0.004) { l.to = v; l.g.gain.setTargetAtTime(v, t, v ? k : k * 0.6); } // the old song is out of the way before the new one is loud
    clearTimeout(l.stop);
    if (!all[n] && n !== 'a-crackle') l.stop = window.setTimeout(() => { if (isMusic(n)) { left.set(n, needle(l)); files.delete(n); } l.src.stop(); l.g.disconnect(); loops.delete(n); }, 5000);
  }
  noise.gain.setTargetAtTime(hiss * (hush ? 0 : 0.16), t, 0.06);
}

export const sound = {
  get on() { return on; },
  get at() { return cur; },
  get ctx() { return ctx; },
  /** Other machines plug in here, so they are muffled with the rest. */
  get out(): AudioNode { return low; },
  file,
  get label() { return scenes[cur].label; },
  listen(f: () => void) { tell.add(f); return () => { tell.delete(f); }; },
  /** Everything the first click needs, fetched and unpacked while the dot fills. */
  load() { small = innerWidth < 820; return [fetch('/sound/table.json').then((r) => r.json()).then((t) => { table = t; }), file('fx'), file('top')]; },
  /** The first click: the record starts from almost standing still. */
  begin(door = false) {
    if (!ctx) boot();
    on = true; ctx!.resume(); master.gain.setTargetAtTime(1, ctx!.currentTime, 0.05); this.now(1.1);
    this.fx('needle', 0.6); this.fx(door ? 'burst' : 'grow'); setTimeout(() => { if (on) { turn(1, 0.8); open(1.1); } }, door ? 600 : 0); // the song comes out of the flash
    (async () => { if (!(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) for (const n of MUSIC) await get(n).catch(() => {}); })(); // the rest arrives while you read
  },
  toggle(v = !on) {
    if (v === on) return;
    if (v && !ctx) { this.begin(); return; }
    on = v; clearTimeout(back); const c = ctx!;
    if (on) { c.resume(); master.gain.setTargetAtTime(1, c.currentTime, 0.12); this.now(0.4); this.fx('needle', 0.55); turn(1, 0.5); open(0.6); }
    else { on = true; this.fx('scratch', 0.3); on = false; turn(0.05, 0.25); master.gain.setTargetAtTime(0, c.currentTime + 0.45, 0.16); back = window.setTimeout(() => c.suspend(), 1500); this.now(); }
  },
  /** Fade over to what this part of the page sounds like. */
  enter(id: string) { if (id !== cur && scenes[id]) { cur = id; if (away) tell.forEach((f) => f()); else { this.now(0.8); this.chime(id.length); this.fx('whoosh2', 0.22); } } },
  /** The radio and the car change their own sound while you play with them. */
  define(id: string, label: string, mix: Mix, stat = 0) { scenes[id] = { label, mix, hiss: stat }; if (id === cur) this.now(0.3); },
  now(k = 0.6) { want = scenes[cur].mix; hiss = scenes[cur].hiss; apply(k); tell.forEach((f) => f()); },
  /** A jump across the page: the record is held and sinks, then the new piece spins up out of it. */
  leave() { if (!ctx || !on) return; away = true; this.fx('scratch', 0.28); this.fx('whoosh', 0.6); turn(0.07, 0.35); open(0.25); apply(0.25); },
  land() { if (!away) return; away = false; if (!ctx) return; turn(on ? 1 : 0.05, 0.55); open(0.8); this.now(0.5); this.fx('bowl', 0.34); },
  /** Scrolling fast nudges the record, like a hand on its edge. */
  push(v: number) { if (on && !away) turn(1 + Math.max(-0.12, Math.min(0.12, v * 0.0016)), 0.1); },
  /** Something lies on top of the page: hear it through the wall. */
  wall(d: 1 | -1) { walls = Math.max(0, walls + d); open(0.35); },
  /** A film with its own sound is playing: be quiet. */
  duck(d: 1 | -1) { hush = Math.max(0, hush + d); apply(0.35); },
  /** One short sound. gap: seconds before the same one can sound again. */
  fx(n: string, gain = 1, speed = 1, pan = 0, gap = 0.05) {
    const q = table.fx[n], c = ctx; if (!c || !on || !q) return;
    const key = n.replace(/\d$/, ''), t = c.currentTime; if (t - (last[key] ?? -9) < gap) return; last[key] = t;
    file('fx').then((b) => { if (c.currentTime - t > MAX_WAIT) return; const s = c.createBufferSource(), g = c.createGain(), p = c.createStereoPanner(); s.buffer = b; s.playbackRate.value = speed; g.gain.value = gain; p.pan.value = Math.max(-1, Math.min(1, pan)); s.connect(g).connect(p).connect(fxG); s.start(0, q[0], q[1]); }).catch(() => {});
  },
  /** Ten different small clicks, so moving about never sounds the same twice in a row. */
  note(pan = 0, gain = 0.2) { if (Math.random() < 0.3) dir *= -1; run += dir; if (run < 0 || run > 9) { dir *= -1; run += dir * 2; } this.fx(`h${run}`, gain, 1, pan, 0.06); },
  chime(i: number, pan = 0) { this.fx(`c${i % 4}`, 0.26, 1, pan, 0.09); },
  /** ChuChu's own voice. */
  chuchu() { if (!ctx || !on) return; file('chuchu').then((b) => { const s = ctx!.createBufferSource(); s.buffer = b; s.connect(master); s.start(); }).catch(() => {}); },
  /** Loudness now, 0 to 1. */
  level() {
    if (!ctx || !on) return 0;
    ears.getByteFrequencyData(seen);
    let s = 0; for (let i = 1; i < 26; i++) s += seen[i];
    return s / 25 / 255;
  },
  bands(n: number) { return Array.from({ length: n }, (_, i) => seen[2 + i * 5] / 255); }
};
const hear = (f: () => void) => sound.listen(f);
export const useSound = () => ({ on: useSyncExternalStore(hear, () => sound.on), label: useSyncExternalStore(hear, () => sound.label) });

document.addEventListener('visibilitychange', () => { if (ctx && on) document.hidden ? ctx.suspend() : ctx.resume(); });
