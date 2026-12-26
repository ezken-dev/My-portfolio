import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ProjectItem } from '../data/portfolioData';
import { fly, onScreen, shown, still } from '../fly';
import { sound } from '../sound';
import { Out } from '../ui';

/** A work's case study. The card's own picture grows into it and shrinks back when it closes. */
export function Case({ project: p, from, onClose }: { project: ProjectItem; from: HTMLElement | null; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), pic = useRef<HTMLImageElement>(null), busy = useRef(false);
  const [i, setI] = useState(0);
  const [on, setOn] = useState(false), [moved, setMoved] = useState(false);
  const slides = p.gallery?.length ? p.gallery : [{ src: p.img, label: p.title, caption: '' }];

  useLayoutEffect(() => {
    const d = box.current!; d.showModal(); sound.fx('grow', 0.7); sound.wall(1);
    let gone = false;
    (async () => {
      const img = pic.current!;
      await Promise.race([img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 500))]);
      if (gone) return;
      requestAnimationFrame(() => setOn(true));
      if (from) {
        const copy = still(from), a = from.getBoundingClientRect();
        img.style.opacity = '0'; from.style.opacity = '0';
        await fly(copy, a, shown(img), 20, 16, d);
        img.style.opacity = ''; await new Promise((r) => setTimeout(r, 60)); copy.remove(); from.style.opacity = '';
      }
    })();
    return () => { gone = true; if (from) from.style.opacity = ''; };
  }, [from]);

  const close = async () => {
    if (busy.current) return;
    busy.current = true; sound.fx('shrink', 0.7); sound.wall(-1);
    const img = pic.current!, a = shown(img), b = from?.isConnected ? from.getBoundingClientRect() : null;
    setOn(false);
    if (from && onScreen(b) && onScreen(a) && i === 0) {
      const copy = still(img); img.style.opacity = '0'; from.style.opacity = '0';
      await fly(copy, a, b!, 16, 20, box.current!, 620);
      from.style.opacity = ''; setTimeout(() => copy.remove(), 60);
    } else await new Promise((r) => setTimeout(r, 420));
    onClose();
  };
  const step = (n: number) => { setMoved(true); setI((i + n + slides.length) % slides.length); sound.note(n * 0.5, 0.35); };
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (slides.length > 1 && e.key === 'ArrowRight') step(1); if (slides.length > 1 && e.key === 'ArrowLeft') step(-1); };
    addEventListener('keydown', k);
    return () => removeEventListener('keydown', k);
  });

  return (
    <dialog ref={box} className={`case${on ? ' on' : ''}`} aria-label={p.title} data-lenis-prevent onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }}>
      <button type="button" className="shut" onClick={close} aria-label="Close"><i /><i /></button>
      <div className="look">
        <img key={i} ref={pic} src={slides[i].src} alt={slides[i].label} referrerPolicy="no-referrer" className={moved ? 'swap' : ''} />
        {slides.length > 1 && <>
          <button type="button" className="arrow l" aria-label="Previous picture" onClick={() => step(-1)}>←</button>
          <button type="button" className="arrow r" aria-label="Next picture" onClick={() => step(1)}>→</button>
        </>}
      </div>
      {slides.length > 1 && (
        <div className="thumbs">
          {slides.map((s, k) => <button key={s.label} type="button" aria-label={s.label} aria-pressed={k === i} onClick={() => { setMoved(true); setI(k); }}><img src={s.src} alt="" loading="lazy" /></button>)}
        </div>
      )}
      <div className="read">
        {slides[i].caption && <p key={i} className="capt">{slides[i].caption}</p>}
        <h2>{p.title}</h2>
        <p className="lead">{p.longDesc || p.desc}</p>
        <p className="thin">Built with {p.tags.join(', ')}. {p.year}.</p>
        <div className="row">
          {p.link !== '#' && <Out href={p.link} solid>Open it live</Out>}
          <Out href={slides[i].src}>Full picture</Out>
        </div>
        {!!p.howItWorks?.length && <><h3>How it works</h3><ol>{p.howItWorks.map((s) => <li key={s.step}><h4>{s.title}</h4><p>{s.detail}</p></li>)}</ol></>}
        {!!p.highlights?.length && <><h3>What it can do</h3><ul>{p.highlights.map((h) => <li key={h}>{h}</li>)}</ul></>}
      </div>
    </dialog>
  );
}
