import React, { useEffect, useRef } from 'react';
import { PROOF_FACTS, PROOF_STEPS, PROOF_URL, Film, FILMS } from '../data/studio';
import { sound } from '../sound';
import { Out, usePinned, useStep, Words } from '../ui';

export function Proof({ onFilm }: { onFilm: (f: Film, from: HTMLElement | null) => void }) {
  const steps = useRef<HTMLElement>(null), lap = useRef<HTMLDivElement>(null);
  const i = useStep(PROOF_STEPS.length, steps);
  useEffect(() => { if (sound.at === 'proof') sound.chime(i, 0.4); }, [i]);
  usePinned(steps, (p) => lap.current?.style.setProperty('--p', String(p)));
  return (
    <div id="proof" className="serif" data-sound="proof">
      <section className="p-open" data-zone="chuchu" data-look="paper">
        <div className="wrap split">
          <div>
            <p className="who" data-r><img src="/media/proof/logo.png" alt="" width={56} height={56} /><span><b>PROOF</b>Founded and developed by Rifat Ashhab</span></p>
            <Words text="Go to class. ChuChu takes the notes." />
            <p className="lead" data-r>PROOF records the lecture, writes down every word, and turns it into notes, quizzes and flash cards. It all runs on your own laptop, without the internet.</p>
            <div className="row" data-r>
              <Out href={PROOF_URL} solid>Get the beta</Out>
              <button type="button" className="btn" onClick={() => onFilm(FILMS[0], null)}>Watch the film</button>
              <button type="button" className="btn" onClick={() => { sound.toggle(true); sound.chuchu(); }}>Hear ChuChu say hi</button>
            </div>
          </div>
          <div className="stage" data-anchor aria-hidden="true" />
        </div>
      </section>

      <section ref={steps} className="p-steps" data-zone="chuchu" data-look="paper">
        <div className="pin wrap">
          <ol>
            {PROOF_STEPS.map((s, k) => (
              <li key={s.img} className={k === i ? 'on' : k < i ? 'was' : ''}><h3>{s.title}</h3><p>{s.text}</p></li>
            ))}
          </ol>
          <div className="lap" ref={lap}>
            <div className="lid">
              {PROOF_STEPS.map((s, k) => <img key={s.img} src={`/media/proof/${s.img}.webp`} alt={`PROOF on screen: ${s.title}`} width={1600} height={1000} loading="lazy" className={k <= i ? 'on' : ''} />)}
            </div>
            <div className="deck" />
            <div className="peek" data-anchor aria-hidden="true" />
          </div>
        </div>
      </section>

      <section className="p-facts" data-zone="chuchu" data-look="paper">
        <div className="wrap">
          <div className="stage mini" data-anchor aria-hidden="true" />
          <Words text="Two days from the first line to a public beta." />
          <p className="lead" data-r>I started on 21 December 2026 with Claude Code as my coding partner. On the 23rd, students could download it for Windows 10 and 11. It updates itself from there.</p>
          <dl>
            {PROOF_FACTS.map(([n, t], k) => <div key={n} data-r style={{ '--i': k } as React.CSSProperties}><dt>{n}</dt><dd>{t}</dd></div>)}
          </dl>
        </div>
      </section>
    </div>
  );
}
