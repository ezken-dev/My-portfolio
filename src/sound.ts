// Every chapter has its own sound, taken from the real thing. Off until the visitor asks for it.
import { useSyncExternalStore } from 'react';

type Mix = Record<string, number>;
interface Scene { label: string; mix: Mix; hiss: number }
// seconds until each loop meets itself again
const LOOP: Record<string, number> = { home: 24.5, class: 18.5, hum: 10, 'df-b': 5.6, 'df-c': 4.6, 'df-d': 6.6, rain: 16.5, film: 22.5, 'nr-chase': 18, 'nr-cockpit': 18 };
const scenes: Record<string, Scene> = {
  home: { label: 'A PROOF film’s music', mix: { home: 1 }, hiss: 0 },
  proof: { label: 'A full lecture hall', mix: { class: 1 }, hiss: 0 },
  films: { label: 'Music from One little dot', mix: { film: 1 }, hiss: 0 }
};
const MAX_WAIT = 0.9;

let ctx: AudioContext | null = null, master: GainNode, ears: AnalyserNode, noise: GainNode, on = false, hush = 0;
let want: Mix = {}, hiss = 0, cur = 'home';
const files = new Map<string, Promise<AudioBuffer>>(), loops = new Map<string, { src: AudioBufferSourceNode; g: GainNode }>();
const seen = new Uint8Array(64), tell = new Set<() => void>();

const file = (n: string) => {
  if (!files.has(n)) files.set(n, fetch(`/snd/${n}.snd`).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((b) => ctx!.decodeAudioData(b)));
  return files.get(n)!;
};
function boot() {
  ctx = new AudioContext();
  master = ctx.createGain(); master.gain.value = 0;
  ears = ctx.createAnalyser(); ears.fftSize = 128; ears.smoothingTimeConstant = 0.72;
  master.connect(ears).connect(ctx.destination);
  // Between stations there is only noise, so noise is what a real radio plays.
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(); s.buffer = b; s.loop = true; f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.5;
  noise = ctx.createGain(); noise.gain.value = 0; s.connect(f).connect(noise).connect(master); s.start();
}
async function play(n: string) {
  const buf = await file(n);
  if (!want[n] || loops.has(n)) return;
  const src = ctx!.createBufferSource(), g = ctx!.createGain();
  src.buffer = buf; src.loop = true; src.loopStart = 0.08; src.loopEnd = 0.08 + LOOP[n]; // the head repeats at the tail
  g.gain.value = 0; src.connect(g).connect(master); src.start(0, 0.08); loops.set(n, { src, g });
  apply();
}
function apply() {
  if (!ctx || !on) return;
  const t = ctx.currentTime;
  for (const n in want) if (want[n] > 0 && !loops.has(n)) play(n).catch(() => {});
  for (const [n, l] of loops) {
    const v = (want[n] || 0) * (hush ? 0.12 : 1);
    l.g.gain.setTargetAtTime(v, t, 0.35);
    if (!want[n]) { l.src.stop(t + 2.4); loops.delete(n); }
  }
  noise.gain.setTargetAtTime(hiss * (hush ? 0 : 0.16), t, 0.06);
}

export const sound = {
  get on() { return on; },
  get label() { return scenes[cur].label; },
  listen(f: () => void) { tell.add(f); return () => { tell.delete(f); }; },
  toggle(v = !on) {
    if (v && !ctx) boot();
    if (!ctx || v === on) return;
    on = v;
    if (on) ctx.resume();
    master.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.25);
    this.now();
  },
  /** Fade over to what this part of the page sounds like. */
  enter(id: string) { if (id !== cur && scenes[id]) { cur = id; this.now(); } },
  /** The radio and the car change their own sound while you play with them. */
  define(id: string, label: string, mix: Mix, stat = 0) { scenes[id] = { label, mix, hiss: stat }; if (id === cur) this.now(); },
  now() { want = scenes[cur].mix; hiss = scenes[cur].hiss; apply(); tell.forEach((f) => f()); },
  /** A film is playing: step back. */
  duck(d: 1 | -1) { hush = Math.max(0, hush + d); apply(); },
  shot(n: string, vol = 1, rate = 1) {
    if (!ctx || !on) return;
    const at = ctx.currentTime;
    file(n).then((b) => {
      if (ctx!.currentTime - at > MAX_WAIT && n !== 'chuchu') return;
      const s = ctx!.createBufferSource(), g = ctx!.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(master); s.start();
    }).catch(() => {});
  },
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
