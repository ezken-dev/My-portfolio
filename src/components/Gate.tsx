import React, { useEffect, useRef, useState } from 'react';
import { ARRIVE } from '../door';
import { sound } from '../sound';
import { World } from '../world';

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Walk through every chapter once, unseen: the first drawing of a chapter is slow, and would stutter later. */
async function rehearse(stop: () => boolean) {
  const b = document.body, end = b.scrollHeight - innerHeight, frame = () => new Promise(requestAnimationFrame);
  history.scrollRestoration = 'manual'; b.classList.add('rehearse');
  for (let at = 0; at < end && !stop(); at += innerHeight * 0.8) { scrollTo(0, at); await frame(); await frame(); }
  scrollTo(0, 0); b.classList.remove('rehearse'); await frame();
}

/** The door: a ring closes and a number counts as the page really loads; then it is the way in. */
export function Gate({ world, onIn }: { world: React.RefObject<World | null>; onIn: () => void }) {
  const box = useRef<HTMLDivElement>(null), btn = useRef<HTMLButtonElement>(null), num = useRef<HTMLSpanElement>(null);
  const [at, setAt] = useState<'load' | 'full' | 'burst' | 'gone'>('load');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    let gone = false, late = false, seen = false, done = 0, shown = 0, last = performance.now(), raf = 0;
    const w = world.current, first = [w?.ready, document.fonts.load('900 100px "Archivo Variable"')].map((j) => Promise.resolve(j).catch(() => {}));
    const jobs = [...first, Promise.all(first).then(async () => { while (!seen && !gone && !late) await wait(50); }).then(() => rehearse(() => gone || late)), ...sound.load()];
    jobs.forEach((j) => Promise.resolve(j).catch(() => {}).then(() => { done++; }));
    wait(12000).then(() => { late = true; }); // a slow line must never lock the door
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000), to = late ? 1 : done / jobs.length; last = now;
      if (seen) shown = Math.min(to, shown + Math.min((to - shown) * 5 + 0.04, 0.5) * dt); // glides to what is really loaded, never past it
      seen = w?.fill(shown) ?? true; box.current?.style.setProperty('--p', `${shown}`);
      if (num.current) num.current.textContent = `${Math.floor(shown * 100)}`;
      if (shown < 1) raf = requestAnimationFrame(tick); else setAt('full');
    };
    raf = requestAnimationFrame(tick);
    return () => { gone = true; cancelAnimationFrame(raf); };
  }, [world]);
  useEffect(() => { if (at === 'full') btn.current?.focus({ preventScroll: true }); }, [at]);

  const go = async (loud: boolean) => {
    if (at !== 'full') return;
    if (loud) sound.begin(true);
    setAt('burst'); world.current?.dive();
    const quick = calm || !world.current;
    await wait(quick ? 0 : ARRIVE * 1000); onIn();
    await wait(quick ? 600 : 1300); setAt('gone');
  };
  if (at === 'gone') return null;
  return (
    <div ref={box} className={`gate ${at}`} role="dialog" aria-modal="true" aria-label="Rifat Ashhab, portfolio" data-lenis-prevent onClick={() => go(true)}>
      <button ref={btn} type="button" className="dot" disabled={at !== 'full'} aria-label="Enter with sound">
        <span className="num" ref={num} aria-hidden="true">0</span>
        <span className="go" aria-hidden="true">Enter</span>
      </button>
      <button type="button" className="mute" disabled={at !== 'full'} onClick={(e) => { e.stopPropagation(); go(false); }}>Enter without sound</button>
    </div>
  );
}
