/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { Brief } from './components/Brief';
import { Case } from './components/Case';
import { Player } from './components/Player';
import { About, Journey } from './components/About';
import { Contact } from './components/Contact';
import { CustomCursor } from './components/CustomCursor';
import { Films } from './components/Films';
import { Games } from './components/Games';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { Proof } from './components/Proof';
import { Works } from './components/Works';
import { ProjectItem } from './data/portfolioData';
import { Film } from './data/studio';
import { sound } from './sound';
import { createWorld, World } from './world';

export default function App() {
  const sky = useRef<HTMLCanvasElement>(null), beads = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null), lenis = useRef<Lenis | null>(null);
  const [light, setLight] = useState(false);
  const [project, setProject] = useState<{ p: ProjectItem; from: HTMLElement | null } | null>(null);
  const [film, setFilm] = useState<{ f: Film; from: HTMLElement | null } | null>(null);
  const [brief, setBrief] = useState<number | null>(null);

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const w = (world.current = createWorld(sky.current!, beads.current!, reduced));
    document.body.classList.toggle('flat', !w);
    // The dot waits for the portrait and the typeface, never longer than four seconds.
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
    let gone = false;
    Promise.race([Promise.all([w?.ready.catch(() => {}), document.fonts.load('900 100px "Archivo Variable"').catch(() => {}), wait(reduced ? 0 : 900)]), wait(4000)]).then(() => {
      if (gone) return;
      document.body.classList.add('ready');
      w?.start();
    });
    return () => { gone = true; w?.destroy(); };
  }, []);

  useEffect(() => {
    const l = (lenis.current = new Lenis({ lerp: 0.1, autoRaf: true, prevent: (n) => !!n.closest?.('dialog') }));
    const off = l.on('scroll', ({ progress }: { progress: number }) => bar.current?.style.setProperty('transform', `scaleX(${progress})`));
    return () => { off(); l.destroy(); };
  }, []);

  useEffect(() => { if (film || brief !== null || project) lenis.current?.stop(); else lenis.current?.start(); }, [film, brief, project]);

  // Things rise as they are reached; anything added later (filters) is picked up too.
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-r]').forEach((e) => io.observe(e));
    const click = (e: MouseEvent) => { if ((e.target as Element).closest('a,button')) sound.shot('tap'); };
    // Buttons fill from the point you touch them.
    const over = (e: PointerEvent) => { const b = (e.target as Element).closest?.<HTMLElement>('.btn'); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.x}px`); b.style.setProperty('--y', `${e.clientY - r.y}px`); } };
    // Each chapter has its own sound.
    const parts = [...document.querySelectorAll<HTMLElement>('[data-sound]')];
    let raf = 0;
    const where = () => { raf ||= requestAnimationFrame(() => { raf = 0; const p = parts.filter((q) => q.getBoundingClientRect().top < innerHeight * 0.55).at(-1); if (p) sound.enter(p.dataset.sound!); }); };
    addEventListener('scroll', where, { passive: true }); document.addEventListener('pointerover', over); where();
    document.addEventListener('pointerdown', click);
    return () => { io.disconnect(); document.removeEventListener('pointerdown', click); document.removeEventListener('pointerover', over); removeEventListener('scroll', where); cancelAnimationFrame(raf); };
  }, []);

  useEffect(() => { document.body.classList.toggle('light', light); }, [light]);

  const go = useCallback((id: string) => { lenis.current?.scrollTo(`#${id}`, { duration: 1.8, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) }); }, []);
  const play = (f: Film, from: HTMLElement | null) => setFilm({ f, from });
  const tint = useCallback((c: string | null) => world.current?.tint(c), []);

  return (
    <>
      <a className="skip" href="#proof">Skip to the work</a>
      <canvas id="sky" ref={sky} aria-hidden="true" />
      <canvas id="beads" ref={beads} aria-hidden="true" />
      <div className="bar" ref={bar} />
      <CustomCursor motionEnabled />
      <Navbar light={light} onLight={() => setLight(!light)} onGo={go} onBrief={setBrief} />
      <main>
        <Hero onGo={go} />
        <Proof onFilm={play} />
        <Games onTint={tint} />
        <Films onFilm={play} />
        <Works onOpen={(p, from) => setProject({ p, from })} />
        <About />
        <Journey />
        <Contact onBrief={setBrief} onTop={() => go('top')} />
      </main>
      {film && <Player film={film.f} from={film.from} onClose={() => setFilm(null)} />}
      {project && <Case project={project.p} from={project.from} onClose={() => setProject(null)} />}
      {brief !== null && <Brief first={brief} world={world.current} onClose={() => setBrief(null)} />}
    </>
  );
}
