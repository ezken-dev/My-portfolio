import React, { useEffect, useRef, useState } from 'react';

/** A headline whose words rise and widen into place. */
export function Words({ text, as: T = 'h2', className = '' }: { text: string; as?: 'h1' | 'h2' | 'h3' | 'p'; className?: string }) {
  return (
    <T className={`words ${className}`} data-r aria-label={text}>
      {text.split(' ').map((w, i) => (
        <span key={i} aria-hidden="true" className="w" style={{ '--i': i } as React.CSSProperties}><span>{w}</span></span>
      ))}
    </T>
  );
}

/** Loads and plays only while it is on screen. */
export function Clip({ src, poster, className, label }: { src: string; poster?: string; className?: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const v = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && document.body.classList.contains('ready')) { if (!v.src.endsWith(src)) v.src = src; v.play().catch(() => {}); } else v.pause();
    }, { rootMargin: '15%' });
    io.observe(v);
    return () => io.disconnect();
  }, [src]);
  return <video ref={ref} className={className} poster={poster} muted loop playsInline preload="none" aria-label={label} />;
}

/** 0 to 1 while a tall section is pinned; written to a callback, not to state, so nothing re-renders. */
export function usePinned(ref: React.RefObject<HTMLElement | null>, on: (p: number) => void) {
  const cb = useRef(on); cb.current = on;
  useEffect(() => {
    let raf = 0;
    const run = () => {
      raf = 0;
      const r = ref.current!.getBoundingClientRect();
      cb.current(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))));
    };
    const ask = () => { raf ||= requestAnimationFrame(run); };
    addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); run();
    return () => { cancelAnimationFrame(raf); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, [ref]);
}

export function useStep(count: number, ref: React.RefObject<HTMLElement | null>) {
  const [i, set] = useState(0);
  usePinned(ref, (p) => set(Math.min(count - 1, Math.floor(p * count))));
  return i;
}

export const Out = ({ href, children, solid }: { href: string; children: React.ReactNode; solid?: boolean }) => (
  <a className={`btn${solid ? ' solid' : ''}`} href={href} target="_blank" rel="noreferrer">{children}<i aria-hidden="true">↗</i></a>
);
