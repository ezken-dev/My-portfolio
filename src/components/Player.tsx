import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Film } from '../data/studio';
import { fly, onScreen, still } from '../fly';
import { sound } from '../sound';

/** The card you press becomes the cinema screen, and goes back to its place afterwards. */
export function Player({ film, from, onClose }: { film: Film; from: HTMLElement | null; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null), screen = useRef<HTMLDivElement>(null), vid = useRef<HTMLVideoElement>(null), busy = useRef(false);
  const [on, setOn] = useState(false), [land, setLand] = useState(false);
  const tube = film.full?.startsWith('https://youtu.be/') ? film.full.slice(17) : null, still0 = `/media/films/${film.id}.webp`;

  useLayoutEffect(() => {
    const d = box.current!; d.showModal(); sound.shot('open');
    let gone = false;
    (async () => {
      requestAnimationFrame(() => setOn(true));
      if (!from) { await new Promise((r) => setTimeout(r, 350)); if (!gone) setLand(true); return; }
      const copy = still(from), a = from.getBoundingClientRect();
      screen.current!.style.opacity = '0'; from.style.opacity = '0';
      if (!film.full && vid.current && from instanceof HTMLVideoElement) vid.current.currentTime = from.currentTime; // a loop simply carries on
      await fly(copy, a, screen.current!.getBoundingClientRect(), 18, 18, d);
      if (!gone) { screen.current!.style.opacity = ''; setLand(true); }
      // The still stays on top until the film itself is moving.
      const v = vid.current;
      if (v) await Promise.race([new Promise((r) => v.addEventListener('playing', r, { once: true })), new Promise((r) => setTimeout(r, 2500))]);
      copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, fill: 'both' }).finished.then(() => copy.remove(), () => {});
    })();
    return () => { gone = true; if (from) from.style.opacity = ''; };
  }, [from, film]);
  useEffect(() => { if (land) vid.current?.play().catch(() => {}); }, [land]);
  useEffect(() => { if (!film.full) return; sound.duck(1); return () => sound.duck(-1); }, [film]);

  const close = async () => {
    if (busy.current) return;
    busy.current = true; sound.shot('close', 0.8);
    const b = from?.isConnected ? from.getBoundingClientRect() : null, s = screen.current!;
    vid.current?.pause();
    if (from && onScreen(b)) {
      const v = vid.current, copy = v && v.readyState > 1 ? still(v) : Object.assign(new Image(), { src: still0 });
      const a = s.getBoundingClientRect(); s.style.opacity = '0'; setOn(false);
      await fly(copy, a, b!, 18, 18, box.current!, 640);
      from.style.opacity = '';
      await copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished.catch(() => {});
    } else { setOn(false); await new Promise((r) => setTimeout(r, 420)); }
    onClose();
  };

  return (
    <dialog ref={box} className={`player${on ? ' on' : ''}${from ? '' : ' rise'}`} data-lenis-prevent aria-label={film.title} onClose={onClose} onCancel={(e) => { e.preventDefault(); close(); }} onClick={(e) => { if (!(e.target as Element).closest('.screen')) close(); }}>
      <button type="button" className="shut" onClick={close} aria-label="Close"><i /><i /></button>
      <div ref={screen} className="screen" style={{ '--ar': film.w / film.h, backgroundImage: `url(${still0})` } as React.CSSProperties}>
        {tube
          ? land && <iframe src={`https://www.youtube-nocookie.com/embed/${tube}?autoplay=1&rel=0`} title={film.title} allow="autoplay; encrypted-media; fullscreen" allowFullScreen />
          : <video ref={vid} src={film.full ? (land ? film.full : undefined) : `/media/films/${film.id}.mp4`} poster={still0} controls={!!film.full && land} loop={!film.full} muted={!film.full} preload="auto" playsInline />}
      </div>
      <p className="title"><b>{film.title}</b> {film.text}</p>
    </dialog>
  );
}
