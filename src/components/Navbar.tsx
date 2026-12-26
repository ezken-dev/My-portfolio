import React, { useEffect, useRef, useState } from 'react';
import { sound, useSound } from '../sound';
import { WISHES } from './Brief';
import { useWish } from './Contact';

const LINKS = [['proof', 'PROOF'], ['games', 'Games'], ['films', 'Films'], ['projects', 'Works'], ['about', 'About'], ['experience', 'Journey'], ['contact', 'Contact']];

/** Five bars that move with what you hear. */
export function Bars() {
  const ref = useRef<HTMLSpanElement>(null), { on } = useSound();
  useEffect(() => {
    if (!on) return;
    let raf = 0;
    const bars = [...ref.current!.children] as HTMLElement[], run = () => { raf = requestAnimationFrame(run); sound.bands(5).forEach((v, i) => { bars[i].style.transform = `scaleY(${0.18 + v * 0.95})`; }); };
    run();
    return () => { cancelAnimationFrame(raf); bars.forEach((b) => { b.style.transform = ''; }); };
  }, [on]);
  return <span ref={ref} className="bars" aria-hidden="true"><i /><i /><i /><i /><i /></span>;
}

/** Turns the page's sound on from the thing that makes it. */
export function Hear({ off, live }: { off: string; live: string }) {
  const { on } = useSound();
  return <button type="button" className="btn hear" aria-pressed={on} onClick={() => sound.toggle()}><Bars />{on ? live : off}</button>;
}

export function Navbar({ light, onLight, onGo, onBrief }: { light: boolean; onLight: () => void; onGo: (id: string) => void; onBrief: (i: number) => void }) {
  const bar = useRef<HTMLElement>(null), i = useWish(bar, 3400), { on, label } = useSound();
  const [open, setOpen] = useState(false);
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setOpen(false); onGo(id); };
  const start = () => { setOpen(false); onBrief(i); };
  return (
    <header ref={bar} className={`nav${open ? ' open' : ''}`}>
      <a href="#top" className="mark" onClick={go('top')} aria-label="Rifat, back to top">RIFAT<b>.</b></a>
      <nav aria-label="Main">
        {LINKS.map(([id, t], k) => <a key={id} href={`#${id}`} onClick={go(id)} style={{ '--i': k } as React.CSSProperties}>{t}</a>)}
        <button type="button" className="btn solid" onClick={start} style={{ '--i': 7 } as React.CSSProperties}>Start a project</button>
      </nav>
      <div className="tools">
        <button type="button" className="ico snd" aria-pressed={on} aria-label={on ? `Turn sound off. Playing: ${label}` : 'Turn sound on'} onClick={() => sound.toggle()}>
          <Bars />{on && <span key={label} className="now" aria-hidden="true">{label}</span>}
        </button>
        <button type="button" className="ico" aria-pressed={light} aria-label={light ? 'Use the dark look' : 'Use the light look'} onClick={() => { onLight(); sound.fx('bowl', 0.3, light ? 0.8 : 1.2); }}>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.500" /><path d="M12 4.500a7.500 7.500 0 010 15z" className="fill" /></svg>
        </button>
        <button type="button" className="btn solid lets" aria-label="Start a project" onClick={start}><span>Let’s make</span><span className="roll" key={i}>{WISHES[i].word}</span></button>
        <button type="button" className="burger" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
    </header>
  );
}
