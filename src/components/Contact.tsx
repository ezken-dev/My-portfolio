import React, { useEffect, useRef, useState } from 'react';
import { CV_DOWNLOAD_FILENAME, CV_PDF_URL } from '../data/portfolioData';
import { WISHES } from './Brief';

const WAYS = [
  ['Email', 'peacerifat2005@gmail.com', 'mailto:peacerifat2005@gmail.com'],
  ['Instagram', 'rifat_0.1', 'https://www.instagram.com/rifat_0.1/'],
  ['LinkedIn', 'rifatashhab', 'https://www.linkedin.com/in/rifatashhab/'],
  ['GitHub', 'ezken-dev', 'https://github.com/ezken-dev'],
  ['Company', 'vixa.pro', 'https://vixa.pro']
];

// The last name is elastic: letters widen under the pointer.
const stretch = (e: React.PointerEvent<HTMLElement>) => e.currentTarget.querySelectorAll('b').forEach((b) => {
  const r = b.getBoundingClientRect(), d = Math.abs(e.clientX - r.x - r.width / 2) / innerWidth;
  b.style.fontStretch = `${Math.round(66 + 59 * Math.exp(-((d / 0.16) ** 2)))}%`;
});
const relax = (e: React.PointerEvent<HTMLElement>) => e.currentTarget.querySelectorAll('b').forEach((b) => { b.style.fontStretch = ''; });

/** Walks through the things you could ask for, but only while someone is looking. */
export function useWish(ref: React.RefObject<HTMLElement | null>, ms: number) {
  const [i, set] = useState(0);
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let id = 0;
    const io = new IntersectionObserver(([e]) => { clearInterval(id); if (e.isIntersecting) id = window.setInterval(() => { if (!document.body.classList.contains('away')) set((n) => (n + 1) % WISHES.length); }, ms); }, { threshold: 0.3 });
    io.observe(ref.current!);
    return () => { clearInterval(id); io.disconnect(); };
  }, [ref, ms]);
  return i;
}

export function Contact({ onBrief, onTop }: { onBrief: (i: number) => void; onTop: () => void }) {
  const sec = useRef<HTMLElement>(null), i = useWish(sec, 2900), w = WISHES[i];
  const [now, setNow] = useState('');
  useEffect(() => {
    const t = () => setNow(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' }));
    t(); const id = setInterval(t, 10000);
    return () => clearInterval(id);
  }, []);
  return (
    <div id="contact" data-sound="end">
      <section ref={sec} className="ask" data-zone={w.shape} data-look="noir">
        <button type="button" className="toy" onClick={() => onBrief(i)} aria-label="Start a project" data-cursor="explore" data-word="Let’s go">
          <span className="wrap">
            <span className="say2"><span>Let’s make</span><span className="roll" key={i}>{w.word}</span></span>
            <span className="stage" data-anchor aria-hidden="true" />
            <span className="btn solid big">Start it with me</span>
          </span>
        </button>
      </section>
      <section className="end" data-zone="white" data-look="red">
        <div className="wrap">
          <p className="next" data-r>Let’s build the next digital reality.</p>
          <ul className="ways">
            {WAYS.map(([a, b, h]) => <li key={a} data-r><a href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noreferrer"><span>{a}</span><b>{b}</b><i aria-hidden="true">↗</i></a></li>)}
            <li data-r><a href={CV_PDF_URL} download={CV_DOWNLOAD_FILENAME}><span>CV</span><b>Take it with you</b><i aria-hidden="true">↓</i></a></li>
          </ul>
        </div>
        <footer>
          <p className="small"><span>Rifat Ashhab Bin Sharif</span><span className="credit">Music: <a href="https://incompetech.com" target="_blank" rel="noreferrer">Kevin MacLeod</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>, shortened) and <a href="https://opengameart.org/content/midnight-cruiser" target="_blank" rel="noreferrer">Zane Little</a>. Sounds: <a href="https://bigsoundbank.com" target="_blank" rel="noreferrer">Joseph Sardin</a></span><span>It’s {now} in Subang Jaya</span></p>
          <button type="button" className="huge" onClick={onTop} onPointerMove={stretch} onPointerLeave={relax} aria-label="Back to the top"><span>{[...'RIFAT'].map((c, k) => <b key={k}>{c}</b>)}</span><span className="ball" data-anchor /></button>
        </footer>
      </section>
    </div>
  );
}
