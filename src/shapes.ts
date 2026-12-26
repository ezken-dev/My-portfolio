// What the red dot can become. Every shape is N beads in a [-1, 1] box: place, colour, surface normal.
export const N = 12000;

export interface Shape {
  p: Float32Array;
  c: Float32Array;
  n: Float32Array;
  r: number; // bead radius
  yaw?: number;
  tilt?: number;
  sway?: number;
  spin?: number;
  orbit?: number; // the first beads keep circling
  wave?: boolean;
  w?: number; // half width and half height of what is really there
  h?: number;
  lift?: number; // brighten a model that is nearly black
  scroll?: number; // turn this much while the section passes
}

type Vec = [number, number, number];
const RED: Vec = [0.9, 0.035, 0.115];
const hex = (h: string): Vec => {
  const v = parseInt(h.slice(1), 16);
  return [v >> 16, (v >> 8) & 255, v & 255].map((x) => (x / 255) ** 2.2) as Vec;
};
const rnd = (() => {
  let s = 7;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
})();

function make(r: number, at: (i: number) => { p: Vec; n?: Vec; c?: Vec }, rest: Partial<Shape> = {}): Shape {
  const s: Shape = { p: new Float32Array(N * 3), c: new Float32Array(N * 3), n: new Float32Array(N * 3), r, ...rest };
  for (let i = 0; i < N; i++) {
    const b = at(i);
    s.p.set(b.p, i * 3);
    s.n.set(b.n || [0, 0, 1], i * 3);
    s.c.set(b.c || RED, i * 3);
  }
  return s;
}

// Order is shuffled so any first part of the beads still covers the whole shape (phones use half).
const order = Array.from({ length: N }, (_, i) => i);
for (let i = N - 1; i > 0; i--) {
  const j = Math.floor(rnd() * (i + 1));
  [order[i], order[j]] = [order[j], order[i]];
}
const onSphere = (i: number): Vec => {
  const k = order[i] + 0.5, y = 1 - (2 * k) / N, a = k * 2.399963, q = Math.sqrt(1 - y * y);
  return [Math.cos(a) * q, y, Math.sin(a) * q];
};

export const ball = (c: Vec = RED) =>
  make(0.02, (i) => { const n = onSphere(i); return { p: n.map((v) => v * 0.97) as Vec, n, c }; }, { spin: 0.25 });

// Most beads are the dot at the end of the name (world.ts keeps it on the letter); loose ones circle the portrait.
export const hero = make(0.021, (i) => {
  if (i < 620) {
    const a = rnd() * 6.283, d = 0.9 + rnd() ** 2 * 0.4;
    return { p: [Math.cos(a) * d, (rnd() - 0.5) * 0.16, Math.sin(a) * d], n: [Math.cos(a), 0.2, Math.sin(a)], c: rnd() < 0.25 ? hex('#ffffff') : rnd() < 0.4 ? hex('#4f7dff') : RED };
  }
  const n = onSphere(i);
  return { p: n, n };
}, { orbit: 620 });

export const wave = make(0.0075, (i) => {
  const x = rnd() * 2 - 1, z = rnd() * 2 - 1;
  return { p: [x * 2.6, -0.8, z * 1.7 - 0.5], n: [0, 1, 0.2], c: i % 9 ? hex('#5e1a2b') : hex('#36529e') };
}, { wave: true, w: 0.4 });

export const planet = make(0.0112, (i) => {
  if (i % 5 < 3) { const n = onSphere(i); return { p: n.map((v) => v * 0.5) as Vec, n }; }
  const a = rnd() * 6.283, b = Math.floor(rnd() * 4), d = 0.68 + b * 0.095 + rnd() * 0.06;
  return { p: [Math.cos(a) * d, 0, Math.sin(a) * d], n: [0, 1, 0], c: hex(['#ffffff', '#4f7dff', '#e11d48', '#b8b2c4'][b]) };
}, { tilt: 0.42, spin: 0.16 });

export const helix = make(0.0104, (i) => {
  const t = order[i] / N, y = 1 - 2 * t, s = i % 2 ? 0 : Math.PI, a = t * 21 + s;
  if (i % 12 === 0) { const k = rnd() * 2 - 1, q = Math.round(t * 46) / 46, b = q * 21; return { p: [Math.cos(b) * 0.2 * k, 1 - 2 * q, Math.sin(b) * 0.2 * k], c: hex('#8d8794') }; }
  const f = rnd() * 6.283, w = 0.03, n: Vec = [Math.cos(f), Math.sin(f), 0.3];
  return { p: [Math.cos(a) * 0.2 + n[0] * w, y + n[1] * w, Math.sin(a) * 0.2 + n[2] * w], n, c: s ? RED : hex('#4f7dff') };
}, { spin: 0.3, tilt: 0.12, scroll: 2, w: 0.24 });

/** Real models, sampled from PROOF's own ChuChu and the games' own radio and car. */
export async function load(name: string, rest: Partial<Shape>): Promise<Shape> {
  const r = await fetch(`/beads/${name}.beads`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  const v = new DataView(await r.arrayBuffer());
  const s = make(0.0165, (i) => {
    const o = i * 12;
    return {
      p: [0, 2, 4].map((k) => (v.getInt16(o + k, true) / 32767) * 1.2) as Vec,
      n: [6, 7, 8].map((k) => v.getInt8(o + k) / 127) as Vec,
      c: [9, 10, 11].map((k) => Math.min(1, (v.getUint8(o + k) / 255) ** 2.2 * (rest.lift || 1))) as Vec
    };
  }, rest);
  s.w = s.h = 0;
  for (let i = 0; i < N * 3; i += 3) { s.w = Math.max(s.w, s.spin ? Math.hypot(s.p[i], s.p[i + 2]) * 1.24 : Math.abs(s.p[i])); s.h = Math.max(s.h, Math.abs(s.p[i + 1])); }
  return s;
}
