import React, { useEffect, useRef } from 'react';
import { Film, FILMS } from '../data/studio';
import { Clip, usePinned, Words } from '../ui';

export function Films({ onFilm }: { onFilm: (f: Film) => void }) {
  const sec = useRef<HTMLElement>(null), rail = useRef<HTMLDivElement>(null);
  const go = (p: number) => {
    const r = rail.current!, over = Math.max(0, r.scrollWidth - innerWidth);
    r.style.transform = `translate3d(${-over * p}px,0,0)`;
    for (const c of r.children as unknown as HTMLElement[]) {
      const x = (c.offsetLeft + c.offsetWidth / 2 - over * p - innerWidth / 2) / innerWidth; // the rail bends away at both ends
      c.style.transform = `perspective(1100px) rotateY(${(-x * 38).toFixed(2)}deg) translateZ(${(-Math.abs(x) * 150).toFixed(1)}px)`;
    }
  };
  usePinned(sec, go);
  // Keyboard users: bring a focused card into view by scrolling the page.
  useEffect(() => {
    const r = rail.current!;
    const f = (e: FocusEvent) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('.film');
      if (!c || !(e.target as HTMLElement).matches(':focus-visible')) return;
      const over = r.scrollWidth - innerWidth, p = Math.min(1, Math.max(0, (c.offsetLeft + c.offsetWidth / 2 - innerWidth / 2) / over)), s = sec.current!;
      scrollTo({ top: s.offsetTop + p * (s.offsetHeight - innerHeight) });
    };
    r.addEventListener('focusin', f);
    return () => r.removeEventListener('focusin', f);
  }, []);
  return (
    <section id="films" ref={sec} className="films" data-zone="camera" data-look="cinema">
      <div className="pin">
        <div className="wrap top">
          <div>
            <Words text="Films made out of code." />
            <p className="lead" data-r>I write and direct the films that introduce PROOF. Most are drawn, lit and animated by programs I made with Claude Code.</p>
          </div>
          <div className="stage" data-anchor aria-hidden="true" />
        </div>
        <div className="rail" ref={rail}>
          {FILMS.map((f) => (
            <button key={f.id} type="button" className="film" style={{ '--ar': f.w / f.h } as React.CSSProperties} onClick={() => onFilm(f)} aria-label={`${f.full ? 'Play' : 'Preview'} ${f.title}`}>
              <span className="pic"><Clip src={`/media/films/${f.id}.mp4`} poster={`/media/films/${f.id}.webp`} label={f.title} />{f.full && <em>Play film</em>}</span>
              <b>{f.title}</b><span className="t">{f.text}</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Player({ film, onClose }: { film: Film | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (film && !d.open) d.showModal(); if (!film && d.open) d.close(); }, [film]);
  const tube = film?.full?.startsWith('https://youtu.be/') ? film.full.slice(17) : null;
  return (
    <dialog ref={ref} className="player" onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-label={film?.title}>
      {film && (
        <div style={{ '--ar': film.w / film.h } as React.CSSProperties}>
          {tube
            ? <iframe src={`https://www.youtube-nocookie.com/embed/${tube}?autoplay=1&rel=0`} title={film.title} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
            : <video src={film.full || `/media/films/${film.id}.mp4`} poster={`/media/films/${film.id}.webp`} controls={!!film.full} loop={!film.full} autoPlay playsInline />}
          <button type="button" className="btn" onClick={onClose}>Close</button>
        </div>
      )}
    </dialog>
  );
}
