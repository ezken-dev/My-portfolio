import React, { useState } from 'react';
import { ProjectItem, PROJECTS_DATA } from '../data/portfolioData';
import { Words } from '../ui';

const KINDS: [string, (p: ProjectItem) => boolean][] = [
  ['All', () => true],
  ['AI', (p) => p.category === 'ai'],
  ['Websites and apps', (p) => p.category === 'website'],
  ['Media and 3D', (p) => p.category === 'video' || p.category === 'graphics']
];

export function Works({ onOpen }: { onOpen: (p: ProjectItem) => void }) {
  const [k, setK] = useState(0);
  const [all, setAll] = useState(false);
  const big = PROJECTS_DATA.filter((p) => p.featured), rest = PROJECTS_DATA.filter((p) => KINDS[k][1](p) && (k > 0 || !p.featured));
  const shown = all || k > 0 ? rest : rest.slice(0, 6);
  return (
    <section id="projects" className="works" data-zone="wave" data-look="noir">
      <div className="floor" data-anchor aria-hidden="true" />
      <div className="wrap">
        <Words text="Selected works." />
        {big.map((p) => (
          <article key={p.id} className="flag" data-r>
            <button type="button" className="shot" onClick={() => onOpen(p)} aria-label={`Open the case study of ${p.title}`}><img src={p.img} alt="" loading="lazy" /></button>
            <div>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
              <p className="thin">{p.tags.join(', ')}. {p.year}.</p>
              <button type="button" className="btn" onClick={() => onOpen(p)}>Read the case study{p.gallery ? `, ${p.gallery.length} pictures` : ''}</button>
            </div>
          </article>
        ))}
        <div className="kinds" role="group" aria-label="Filter works">
          {KINDS.map(([t, f], i) => <button key={t} type="button" aria-pressed={i === k} onClick={() => setK(i)}>{t}<sup>{PROJECTS_DATA.filter(f).length}</sup></button>)}
        </div>
        <div className="shelf">
          {shown.map((p, i) => (
            <button key={`${k}${p.id}`} type="button" className="work" style={{ '--i': i % 6 } as React.CSSProperties} onClick={() => onOpen(p)}>
              <span className="pic"><img src={p.img} alt="" loading="lazy" referrerPolicy="no-referrer" /></span>
              <b>{p.title}</b><span className="t">{p.desc}</span>
            </button>
          ))}
        </div>
        {k === 0 && <button type="button" className="btn more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show all ${PROJECTS_DATA.length} works`}</button>}
      </div>
    </section>
  );
}
