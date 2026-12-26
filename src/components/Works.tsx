import React, { useLayoutEffect, useRef, useState } from 'react';
import { ProjectItem, PROJECTS_DATA } from '../data/portfolioData';
import { sound } from '../sound';
import { Words } from '../ui';

const KINDS: [string, (p: ProjectItem) => boolean][] = [
  ['All', () => true],
  ['AI', (p) => p.category === 'ai'],
  ['Websites and apps', (p) => p.category === 'website'],
  ['Media and 3D', (p) => p.category === 'video' || p.category === 'graphics']
];

export function Works({ onOpen }: { onOpen: (p: ProjectItem, from: HTMLElement | null) => void }) {
  const [k, setK] = useState(0);
  const [all, setAll] = useState(false);
  const big = PROJECTS_DATA.filter((p) => p.featured), rest = PROJECTS_DATA.filter((p) => KINDS[k][1](p) && (k > 0 || !p.featured));
  const shown = all || k > 0 ? rest : rest.slice(0, 6);
  // Cards that stay glide to their new place instead of jumping.
  const shelf = useRef<HTMLDivElement>(null), was = useRef(new Map<string, DOMRect>());
  const change = (f: () => void) => { was.current = new Map([...shelf.current!.children].map((c) => [(c as HTMLElement).dataset.id!, c.getBoundingClientRect()])); f(); };
  useLayoutEffect(() => {
    const old = was.current; if (!old.size || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    [...shelf.current!.children].forEach((c, i) => {
      const a = old.get((c as HTMLElement).dataset.id!), b = c.getBoundingClientRect(), o = { duration: 720, easing: 'cubic-bezier(.3, 0, .08, 1)' };
      if (a) c.animate([{ transform: `translate(${a.x - b.x}px, ${a.y - b.y}px)` }, { transform: 'none' }], o);
      else c.animate([{ opacity: 0, transform: 'translateY(40px) scale(.94)' }, { opacity: 1, transform: 'none' }], { ...o, delay: 120 + (i % 6) * 45, fill: 'backwards' });
    });
  }, [k, all]);
  return (
    <section id="projects" className="works" data-sound="works" data-zone="wave" data-look="noir">
      <div className="floor" data-anchor aria-hidden="true" />
      <div className="wrap">
        <Words text="Selected works." />
        {big.map((p) => (
          <article key={p.id} className="flag" data-r>
            <button type="button" className="shot" onClick={(e) => onOpen(p, e.currentTarget.querySelector('img'))} aria-label={`Open the case study of ${p.title}`}><img src={p.img} alt="" loading="lazy" /></button>
            <div>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
              <p className="thin">{p.tags.join(', ')}. {p.year}.</p>
              <button type="button" className="btn" onClick={(e) => onOpen(p, e.currentTarget.closest('article')!.querySelector('img'))}>Read the case study{p.gallery ? `, ${p.gallery.length} pictures` : ''}</button>
            </div>
          </article>
        ))}
        <div className="kinds" role="group" aria-label="Filter works">
          {KINDS.map(([t, f], i) => <button key={t} type="button" aria-pressed={i === k} onClick={() => { change(() => setK(i)); sound.fx(i % 2 ? 'shrink' : 'grow', 0.4); }}>{t}<sup>{PROJECTS_DATA.filter(f).length}</sup></button>)}
        </div>
        <div className="shelf" ref={shelf}>
          {shown.map((p) => (
            <button key={p.id} data-id={p.id} type="button" className="work" onClick={(e) => onOpen(p, e.currentTarget.querySelector('img'))}>
              <span className="pic"><img src={p.img} alt="" loading="lazy" referrerPolicy="no-referrer" /></span>
              <b>{p.title}</b><span className="t">{p.desc}</span>
            </button>
          ))}
        </div>
        {k === 0 && <button type="button" className="btn more" onClick={() => change(() => setAll(!all))}>{all ? 'Show fewer' : `Show all ${PROJECTS_DATA.length} works`}</button>}
      </div>
    </section>
  );
}
