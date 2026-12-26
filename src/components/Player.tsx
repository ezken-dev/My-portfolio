import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Film } from '../data/studio';
import { fly, onScreen, still } from '../fly';
import { sound } from '../sound';

/** Raise or lower a film's own sound over some time. */
function fade(v: HTMLVideoElement, to: number, ms: number) {
  const a = v.volume, t0 = performance.now();
  const run = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / ms)); v.volume = a + (to - a) * k; if (k < 1 && v.isConnected) requestAnimationFrame(run); };
  requestAnimationFrame(run);
}

/** The card you press becomes the cinema screen, melts into the film, and goes back to its place afterwards. */
export function Player({ film, from, onClose }: { film: Film; from: HTMLElement | null; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), screen = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), busy = useRef(false);
  const [on, setOn] = useState(false), [land, setLand] = useState(false);
  const cover = `/media/films/${film.id}.webp`;

  useLayoutEffect(() => {
    const d = box.current!, v = vid.current!; d.showModal(); sound.fx('grow', 0.7); sound.duck(1);
    let gone = false;
    // Phones only allow sound if play is asked for during the tap itself.
    if (matchMedia('(pointer: coarse)').matches) { v.volume = 0; v.play().then(() => { if (!gone && !v.dataset.go) v.pause(); }, () => {}); }
    (async () => {
      requestAnimationFrame(() => setOn(true));
      const copy = still(from || Object.assign(new Image(), { src: cover })), s = screen.current!;
      if (from) {
        const a = from.getBoundingClientRect();
        s.style.opacity = '0'; from.style.opacity = '0';
        await fly(copy, a, s.getBoundingClientRect(), 18, 18, d);
        if (gone) return;
        s.style.opacity = '';
      }
      copy.removeAttribute('style'); copy.className = 'cover'; copy.getAnimations().forEach((x) => x.cancel()); s.append(copy);
      if (!from) await new Promise((r) => setTimeout(r, 450));
      if (gone) return;
      v.dataset.go = '1'; v.currentTime = 0; v.volume = 0; setLand(true);
      const playing = new Promise((r) => v.addEventListener('playing', r, { once: true }));
      v.play().catch(() => copy.remove()); // refused: the controls are there to press
      await Promise.race([playing, new Promise((r) => setTimeout(r, 6000))]);
      if (gone) return;
      fade(v, 1, 1400);
      copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1100, easing: 'ease-in-out', fill: 'forwards' }).finished.then(() => copy.remove(), () => {});
    })();
    return () => { gone = true; sound.duck(-1); if (from) from.style.opacity = ''; };
  }, [from, film, cover]);
  useEffect(() => { box.current!.focus(); }, []);

  const close = async () => {
    if (busy.current) return;
    busy.current = true; sound.fx('shrink', 0.7);
    const b = from?.isConnected ? from.getBoundingClientRect() : null, s = screen.current!, v = vid.current!;
    fade(v, 0, 480); // the film goes quiet while it shrinks
    if (from && onScreen(b)) {
      const copy = v.readyState > 1 && v.currentTime > 0 ? still(v) : Object.assign(new Image(), { src: cover });
      const a = s.getBoundingClientRect(); s.style.opacity = '0'; setOn(false);
      await fly(copy, a, b!, 18, 18, box.current!, 640);
      from.style.opacity = '';
      await copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.catch(() => {});
    } else { setOn(false); await new Promise((r) => setTimeout(r, 500)); }
    v.pause(); onClose();
  };

  return (
    <dialog ref={box} className={`player${on ? ' on' : ''}${from ? '' : ' rise'}`} data-lenis-prevent aria-label={film.title} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (!(e.target as Element).closest('.screen')) close(); }}>
      <button type="button" className="shut" onClick={close} aria-label="Close"><i /><i /></button>
      <div ref={screen} className="screen" style={{ '--ar': film.w / film.h, backgroundImage: `url(${cover})` } as React.CSSProperties}>
        <video ref={vid} src={`/media/films/${film.id}-full.mp4`} controls={land} preload="metadata" playsInline />
      </div>
      <p className="title"><b>{film.title}</b> {film.text}</p>
    </dialog>
  );
}
