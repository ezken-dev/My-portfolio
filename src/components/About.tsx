import React, { useEffect, useRef } from 'react';
import { CV_DOWNLOAD_FILENAME, CV_PDF_URL, EDUCATION_INFO as E, EXPERIENCE_DATA, MILESTONES_DATA, NATIONAL_CERTIFICATION as C, PROCESS_STEPS, TECH_ARSENAL_CATEGORIES } from '../data/portfolioData';
import { Out, Words } from '../ui';

const low = (s: string) => s.toLowerCase().replace(/\b(ai|ui|3d|roi)\b/g, (m) => m.toUpperCase()).replace(/^./, (m) => m.toUpperCase());

function Count({ to, a = '', b = '' }: { to: number; a?: string; b?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || !document.body.classList.contains('ready')) return;
      io.disconnect();
      const t0 = performance.now(), run = (t: number) => { const k = Math.min(1, (t - t0) / 1500); el.textContent = String(Math.round(to * (1 - (1 - k) ** 4))); if (k < 1) requestAnimationFrame(run); };
      requestAnimationFrame(run);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <>{a}<span ref={ref}>{to}</span>{b}</>;
}

export function About() {
  return (
    <section id="about" data-sound="about" className="about" data-zone="planet" data-look="noir">
      <div className="wrap">
        <div className="split">
          <div>
            <Words text="More than code. Crafting experiences." />
            <p className="lead" data-r>I’m a full-stack software engineer and entrepreneur. I work on real-time systems, generative AI and fast websites, and I like taking a thing all the way from an empty folder to people using it.</p>
            <p className="motto" data-r>Every pixel. A purpose.</p>
          </div>
          <div className="stage" data-anchor aria-hidden="true" />
        </div>
        <dl className="stats">
          <div data-r><dt><Count to={40} a="+" b="%" /></dt><dd>inbound leads for N&amp;I Group after the rebuild</dd></div>
          <div data-r><dt><Count to={95} b="/100" /></dt><dd>AI Visionary, Level 6. National certificate {C.id}</dd></div>
          <div data-r><dt><Count to={20} b="+" /></dt><dd>things live in production, across Vixa Corp and Fonity Studios</dd></div>
        </dl>
        <div className="cols">
          <div data-r><h3>Studying</h3><p><b>{E.university}</b>, {E.location}</p><p>{E.degree}</p><p className="thin">{E.specialization}</p></div>
          <div data-r><h3>Certified</h3><p><b>AI Visionary, Level 6</b></p><p>{C.issuer}, {C.score}</p><p className="thin">{C.summary}</p></div>
        </div>
        <h3 className="mid" data-r>What I work with</h3>
        <div className="tools-list">
          {TECH_ARSENAL_CATEGORIES.map((t) => <div key={t.category} data-r><h4>{low(t.category)}</h4><p>{t.skills.join(', ')}</p></div>)}
        </div>
        <h3 className="mid" data-r>From concept to launch</h3>
        <ol className="process">
          {PROCESS_STEPS.map((s, i) => <li key={s.number} data-r style={{ '--i': i } as React.CSSProperties}><h4>{low(s.title)}</h4><p>{s.description}</p></li>)}
        </ol>
        <figure className="quote" data-r>
          <blockquote>“I like Gayming”</blockquote>
          <figcaption>Rifat Ashhab Bin Sharif</figcaption>
          <a className="btn solid" href={CV_PDF_URL} download={CV_DOWNLOAD_FILENAME}>Download my CV</a>
        </figure>
      </div>
    </section>
  );
}

export function Journey() {
  return (
    <section id="experience" className="journey" data-zone="helix" data-look="noir">
      <div className="wrap">
        <Words text="Keep building. Keep shipping." />
        <div className="way">
          <div className="rope"><div data-anchor aria-hidden="true" /></div>
          <div>
            {EXPERIENCE_DATA.map((x) => (
              <details key={x.id} open={x.defaultOpen} data-r>
                <summary><span className="d">{low(x.date).replace(/– [a-z]/, (m) => m.toUpperCase()).replace('Present', 'today')}</span><h3>{x.role}</h3><span className="co">{x.company}</span><i aria-hidden="true" /></summary>
                <ul>{x.bullets.map((b) => <li key={b}>{b}</li>)}</ul>
                {x.companyUrl && <Out href={x.companyUrl}>Visit</Out>}
              </details>
            ))}
          </div>
        </div>
        <h3 className="mid" data-r>Shipped. Live. Used.</h3>
        <ol className="miles">
          {MILESTONES_DATA.map((m) => <li key={m.title} data-r><a href={m.url} target="_blank" rel="noreferrer"><b>{m.title}</b><span>{m.subtitle}</span><i aria-hidden="true">↗</i></a></li>)}
        </ol>
      </div>
    </section>
  );
}
