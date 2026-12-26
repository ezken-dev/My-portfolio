// No Rush's car: a real engine start, then the same engine kept running and driven through its gears.
import { useSyncExternalStore } from 'react';
import { sound } from './sound';

type State = 'off' | 'starting' | 'on';
const CATCH = 1.75, PULL = 4.3, LOOP = 9; // seconds: the engine fires, the car moves off, the loops meet themselves
let state: State = 'off', seat = false, turn = 0, timer = 0;
let bus: GainNode, cabin: BiquadFilterNode, eng: AudioBufferSourceNode | null = null, road: AudioBufferSourceNode, engG: GainNode, roadG: GainNode, key: AudioBufferSourceNode;
const tell = new Set<() => void>(), set = (s: State) => { state = s; tell.forEach((f) => f()); };

/** Quiet when the car is off screen, muffled from inside. */
function mix() {
  if (!eng) return;
  const t = sound.ctx!.currentTime;
  bus.gain.setTargetAtTime(sound.at === 'nr' ? 1 : 0, t, 0.35);
  cabin.frequency.setTargetAtTime(seat ? 750 : 9000, t, 0.2);
}
/** Up through three gears, then an easy cruise that never sits quite still. */
function drive(t: number) {
  const r = eng!.playbackRate;
  r.setValueAtTime(1, t);
  for (const [at, v] of [[1.7, 1.95], [2, 1.35], [4.1, 2.15], [4.4, 1.5], [7.2, 2.1], [7.6, 1.6]]) r.linearRampToValueAtTime(v, t + at);
  for (let i = 1; i < 120; i++) r.linearRampToValueAtTime(1.62 + Math.sin(i * 1.7) * 0.09 + Math.sin(i * 0.6) * 0.08, t + 7.6 + i * 2.5);
  engG.gain.setTargetAtTime(1.15, t, 0.5); engG.gain.setTargetAtTime(0.85, t + 7.6, 1.5);
  roadG.gain.setTargetAtTime(1, t + 1, 3);
}

export const engine = {
  async start() {
    if (state !== 'off') return;
    const id = ++turn; set('starting');
    sound.toggle(true);
    const c = sound.ctx!;
    try {
      const [k, e, r] = await Promise.all(['nr-start', 'nr-engine', 'nr-road'].map((n) => sound.file(n)));
      if (id !== turn || !sound.on) { if (id === turn) set('off'); return; }
      const loop = (b: AudioBuffer) => { const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.loop = true; s.loopStart = 0.08; s.loopEnd = 0.08 + LOOP; g.gain.value = 0; s.connect(g).connect(cabin); return [s, g] as const; };
      bus = c.createGain(); bus.gain.value = 1; cabin = c.createBiquadFilter(); cabin.type = 'lowpass'; cabin.frequency.value = seat ? 750 : 9000; cabin.connect(bus).connect(sound.out);
      [eng, engG] = loop(e); [road, roadG] = loop(r);
      key = c.createBufferSource(); key.buffer = k; key.connect(bus); // the key is always right next to you
      const t = c.currentTime + 0.05;
      key.start(t); eng.start(t, 0.08); road.start(t, 0.08);
      engG.gain.setValueAtTime(0, t + CATCH + 1.2); engG.gain.linearRampToValueAtTime(0.75, t + PULL);
      drive(t + PULL);
      timer = window.setTimeout(() => set('on'), CATCH * 1000);
    } catch { if (id === turn) { set('off'); eng = null; } }
  },
  stop() {
    if (state === 'off') return;
    turn++; clearTimeout(timer); set('off');
    if (!eng) return;
    const t = sound.ctx!.currentTime, b = bus, all = [eng, road, key], p = eng.playbackRate, v = p.value;
    p.cancelScheduledValues(t); p.setValueAtTime(v, t); p.linearRampToValueAtTime(0.35, t + 0.9);
    b.gain.cancelScheduledValues(t); b.gain.setTargetAtTime(0, t + 0.25, 0.22);
    all.forEach((s) => s.stop(t + 1.6)); setTimeout(() => b.disconnect(), 1800); eng = null;
  },
  seat(v: boolean) { seat = v; mix(); },
  /** For the meter in tests: how fast the engine turns now, against its idle. */
  get pace() { return eng?.playbackRate.value ?? 0; }
};
sound.listen(() => { if (!sound.on) engine.stop(); else mix(); });
export const useEngine = () => useSyncExternalStore((f) => { tell.add(f); return () => { tell.delete(f); }; }, () => state);
