/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import { About, Journey } from './components/About';
import { Contact } from './components/Contact';
import { CustomCursor } from './components/CustomCursor';
import { Films, Player } from './components/Films';
import { Games } from './components/Games';
import { Hero } from './components/Hero';
import { InquiryModal, LightboxModal } from './components/Modals';
import { Navbar } from './components/Navbar';
import { Proof } from './components/Proof';
import { Works } from './components/Works';
import { ProjectItem } from './data/portfolioData';
import { Film } from './data/studio';
import { soundEngine } from './utils/soundEngine';
import { createWorld, World } from './world';

export default function App() {
  const sky = useRef<HTMLCanvasElement>(null), beads = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLDivElement>(null);
  const world = useRef<World | null>(null), lenis = useRef<Lenis | null>(null);
  const [light, setLight] = useState(false);
  const [project, setProject] = useState<ProjectItem | null>(null);
  const [film, setFilm] = useState<Film | null>(null);
  const [brief, setBrief] = useState(false);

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

  useEffect(() => { if (film || brief || project) lenis.current?.stop(); else lenis.current?.start(); }, [film, brief, project]);

  // Things rise as they are reached; anything added later (filters) is picked up too.
  useEffect(() => {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('[data-r]').forEach((e) => io.observe(e));
    const click = (e: MouseEvent) => { if ((e.target as Element).closest('a,button')) soundEngine.playMouseClick(); };
    document.addEventListener('pointerdown', click);
    return () => { io.disconnect(); document.removeEventListener('pointerdown', click); };
  }, []);

  useEffect(() => { document.body.classList.toggle('light', light); }, [light]);

  const go = useCallback((id: string) => { lenis.current?.scrollTo(`#${id}`, { duration: 1.8, easing: (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2) }); }, []);
  const tint = useCallback((c: string | null) => world.current?.tint(c), []);

  return (
    <>
      <a className="skip" href="#proof">Skip to the work</a>
      <canvas id="sky" ref={sky} aria-hidden="true" />
      <canvas id="beads" ref={beads} aria-hidden="true" />
      <div className="bar" ref={bar} />
      <CustomCursor motionEnabled />
      <Navbar light={light} onLight={() => setLight(!light)} onGo={go} onBrief={() => setBrief(true)} />
      <main>
        <Hero onGo={go} />
        <Proof onFilm={setFilm} />
        <Games onTint={tint} />
        <Films onFilm={setFilm} />
        <Works onOpen={setProject} />
        <About />
        <Journey />
        <Contact onBrief={() => setBrief(true)} onTop={() => go('top')} />
      </main>
      <Player film={film} onClose={() => setFilm(null)} />
      <LightboxModal project={project} onClose={() => setProject(null)} />
      <InquiryModal isOpen={brief} onClose={() => setBrief(false)} />
    </>
  );
}
