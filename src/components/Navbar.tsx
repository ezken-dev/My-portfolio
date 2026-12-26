import React, { useState } from 'react';
import { soundEngine } from '../utils/soundEngine';

const LINKS = [['proof', 'PROOF'], ['games', 'Games'], ['films', 'Films'], ['projects', 'Works'], ['about', 'About'], ['experience', 'Journey'], ['contact', 'Contact']];

export function Navbar({ light, onLight, onGo, onBrief }: { light: boolean; onLight: () => void; onGo: (id: string) => void; onBrief: () => void }) {
  const [open, setOpen] = useState(false);
  const [mute, setMute] = useState(false);
  const go = (id: string) => (e: React.MouseEvent) => { e.preventDefault(); setOpen(false); onGo(id); };
  return (
    <header className={`nav${open ? ' open' : ''}`}>
      <a href="#top" className="mark" onClick={go('top')} aria-label="Rifat, back to top">RIFAT<b>.</b></a>
      <nav aria-label="Main">
        {LINKS.map(([id, t]) => <a key={id} href={`#${id}`} onClick={go(id)}>{t}</a>)}
      </nav>
      <div className="tools">
        <button type="button" className="ico" aria-pressed={!mute} aria-label={mute ? 'Turn sound on' : 'Turn sound off'} onClick={() => { soundEngine.setMuted(!mute); setMute(!mute); }}>
          <svg viewBox="0 0 24 24"><path d="M4 10v4h4l5 4V6L8 10z" />{mute ? <path d="M17 9.5l5 5m0-5l-5 5" /> : <path d="M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11" />}</svg>
        </button>
        <button type="button" className="ico" aria-pressed={light} aria-label={light ? 'Use the dark look' : 'Use the light look'} onClick={onLight}>
          <svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5" /><path d="M12 4.500a7.500 7.500 0 010 15z" className="fill" /></svg>
        </button>
        <button type="button" className="btn solid" onClick={() => { setOpen(false); onBrief(); }}>Start a project</button>
        <button type="button" className="burger" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}><i /><i /></button>
      </div>
    </header>
  );
}
