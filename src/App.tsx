/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { Brief } from './components/Brief';
import { Case } from './components/Case';
import { Player } from './components/Player';
import { About, Journey } from './components/About';
import { Contact } from './components/Contact';
import { CustomCursor } from './components/CustomCursor';
import { Gate } from './components/Gate';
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

  const [inside, setInside] = useState(false);

  // Before the door's own effects, because the door fills the dot this makes.
  useLayoutEffect(() => {
    const w = (world.current = createWorld(sky.current!, beads.current!, matchMedia('(prefers-reduced-motion: reduce)').matches));
    document.body.classList.toggle('flat', !w);
    return () => w?.destroy();
  }, []);
  const enter = useCallback(() => { setInside(true); document.body.classList.add('ready'); world.current?.start(); }, []);

  useEffect(() => {
    const l = (lenis.current = new Lenis({ lerp: 0.1, autoRaf: true, prevent: (n) => !!n.closest?.('dialog') }));
    const off = l.on('scroll', ({ progress, velocity }: { progress: number; velocity: number }) => { bar.current?.style.setProperty('transform', `scaleX(${progress})`); sound.push(velocity); });
    return () => { off(); l.destroy(); };
  }, []);

  useEffect(() => { if (!inside || film || brief !== null || project) lenis.current?.stop(); else lenis.current?.start(); }, [inside, film, brief, project]);

  // Things rise as they are reached; anything added later (filters) is picked up too.
  useEffect(() => {
    if (!inside) return;
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-r]').forEach((e) => io.observe(e));
    const click = (e: MouseEvent) => { if ((e.target as Element).closest('a,button,summary')) sound.fx('tap', 0.5, 0.94 + Math.random() * 0.12, (e.clientX / innerWidth) * 1.4 - 0.7); };
    // Buttons fill from the point you touch them.
    const over = (e: PointerEvent) => { const t = (e.target as Element).closest?.('a,button,summary'); if (t && e.pointerType === 'mouse' && !t.contains(e.relatedTarget as Node)) sound.note((e.clientX / innerWidth) * 1.4 - 0.7);
      const b = (e.target as Element).closest?.<HTMLElement>('.btn'); if (b) { const r = b.getBoundingClientRect(); b.style.setProperty('--x', `${e.clientX - r.x}px`); b.style.setProperty('--y', `${e.clientY - r.y}px`); } };
    // Each chapter has its own sound.
    const parts = [...document.querySelectorAll<HTMLElement>('[data-sound]')];
    let raf = 0;
    const where = () => { raf ||= requestAnimationFrame(() => { raf = 0; const p = parts.filter((q) => q.getBoundingClientRect().top < innerHeight * 0.55).at(-1); if (p) sound.enter(p.dataset.sound!); }); };
    addEventListener('scroll', where, { passive: true }); document.addEventListener('pointerover', over); where();
    document.addEventListener('pointerdown', click);
    return () => { io.disconnect(); document.removeEventListener('pointerdown', click); document.removeEventListener('pointerover', over); removeEventListener('scroll', where); cancelAnimationFrame(raf); };
  }, [inside]);

  useEffect(() => { document.body.classList.toggle('light', light); }, [light]);

  const go = useCallback((id: string) => {
    const far = Math.abs(document.getElementById(id)!.getBoundingClientRect().top) > innerHeight * 1.2; if (far) { sound.leave(); setTimeout(() => sound.land(), 1750); }
    lenis.current?.scrollTo(`#${id}`, { duration: 1.8, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) });
  }, []);
  useEffect(() => { const id = location.hash.slice(1); if (inside && id && document.getElementById(id)) go(id); }, [inside, go]); // a link to a chapter still gets there, through the door
  const play = (f: Film, from: HTMLElement | null) => setFilm({ f, from });
  const tint = useCallback((c: string | null) => world.current?.tint(c), []);

  return (
    <>
      <a className="skip" inert={!inside} href="#proof">Skip to the work</a>
      <canvas id="sky" ref={sky} aria-hidden="true" />
      <canvas id="beads" ref={beads} aria-hidden="true" />
      <div className="bar" ref={bar} />
      <CustomCursor motionEnabled />
      <Gate world={world} onIn={enter} />
      <div className="page" inert={!inside}>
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
      </div>
      {film && <Player film={film.f} from={film.from} onClose={() => setFilm(null)} />}
      {project && <Case project={project.p} from={project.from} onClose={() => setProject(null)} />}
      {brief !== null && <Brief first={brief} world={world.current} onClose={() => setBrief(null)} />}
    </>
  );
}
