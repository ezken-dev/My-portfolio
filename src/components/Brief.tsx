import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { sound } from '../sound';
import { World } from '../world';

const TO = 'peacerifat2005@gmail.com';
const KEY = ['cebe92a8', 'f264', '4825', 'a74d', 'e963537163cc'].join('-');

export interface Wish { word: string; shape: string; look: string; hint: string }
export const WISHES: Wish[] = [
  { word: 'an app', shape: 'phone', look: 'cinema', hint: 'help my students learn faster' },
  { word: 'a game', shape: 'pad', look: 'neon', hint: 'feel like driving at 2 in the morning' },
  { word: 'a website', shape: 'site', look: 'news', hint: 'make people stop scrolling' },
  { word: 'a film', shape: 'camera', look: 'noir', hint: 'explain my idea in one minute' },
  { word: 'an AI', shape: 'chuchu', look: 'paper', hint: 'answer my customers at night' },
  { word: 'something new', shape: 'ask', look: 'red', hint: 'surprise everyone, me included' }
];
type Stage = 'write' | 'send' | 'sent';

/** The page melts away, the beads become what you pick, and your message leaves as a paper plane. */
export function Brief({ first, world, onClose }: { first: number; world: World | null; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null), stage = useRef<HTMLDivElement>(null), name = useRef<HTMLInputElement>(null);
  const [k, setK] = useState(first);
  const [on, setOn] = useState(false);
  const [at, setAt] = useState<Stage>('write');
  const [err, setErr] = useState('');
  const [v, setV] = useState({ name: '', idea: '', email: '' });
  const w = WISHES[k];

  useLayoutEffect(() => {
    const back = document.activeElement as HTMLElement | null;
    document.body.classList.add('away'); sound.fx('grow', 0.7); sound.wall(1);
    requestAnimationFrame(() => requestAnimationFrame(() => setOn(true)));
    const t = setTimeout(() => { if (matchMedia('(hover: hover)').matches) name.current?.focus({ preventScroll: true }); }, 1100);
    return () => { clearTimeout(t); document.body.classList.remove('away'); world?.focus(null); back?.focus({ preventScroll: true }); };
  }, [world]);
  useEffect(() => { world?.focus({ el: stage.current!, shape: at === 'send' ? 'plane' : at === 'sent' ? 'ball' : w.shape, look: at === 'sent' ? 'noir' : w.look }); }, [w, at, world]);

  const close = () => { setOn(false); sound.fx('shrink', 0.7); sound.wall(-1); document.body.classList.remove('away'); world?.focus(null); setTimeout(onClose, 520); };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key !== 'Tab') return;
      const all = [...document.querySelectorAll<HTMLElement>('.brief button:not(:disabled), .brief input, .brief textarea, .brief a')], a = document.activeElement as HTMLElement;
      if (!all.includes(a) || (e.shiftKey ? a === all[0] : a === all.at(-1))) { e.preventDefault(); (e.shiftKey ? all.at(-1) : all[0])?.focus(); }
    };
    addEventListener('keydown', f);
    return () => removeEventListener('keydown', f);
  });

  const pick = (i: number) => { if (i === k) return; setK(i); sound.fx(`h${i + 3}`, 0.4); };
  const type = (f: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setV({ ...v, [f]: e.target.value }); world?.nudge(); sound.note(Math.random() - 0.5, 0.1); };
  const idea = v.idea.trim() || '(they would rather talk about it)';

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (at !== 'write') return;
    setErr(''); setAt('send'); sound.fx('grow', 0.6, 1.25); sound.chime(2);
    const d = new FormData();
    d.append('access_key', KEY); d.append('subject', `${v.name.trim()} wants to make ${w.word}`); d.append('from_name', 'Portfolio');
    d.append('name', v.name.trim()); d.append('email', v.email.trim()); d.append('wants', w.word); d.append('message', `I want to make ${w.word}. It should ${idea}`);
    const ok = await Promise.all([
      fetch('https://api.web3forms.com/submit', { method: 'POST', body: d }).then(async (r) => r.ok && !!(await r.json()).success).catch(() => false),
      new Promise((r) => setTimeout(r, 1700)) // the plane needs time to fold
    ]).then(([a]) => a);
    if (!ok) { setAt('write'); setErr('That did not go through.'); return; }
    world?.launch(); sound.fx('whoosh', 1, 1.15, 0.4); setTimeout(() => sound.fx('done', 0.8), 700);
    setTimeout(() => setAt('sent'), 1150);
  };
  const mail = `mailto:${TO}?subject=${encodeURIComponent(`I want to make ${w.word}`)}&body=${encodeURIComponent(`Hi Rifat, I'm ${v.name}. I want to make ${w.word}. It should ${v.idea}`)}`;

  return (
    <div ref={box} className={`brief ${on ? 'on' : ''} ${at}`} role="dialog" aria-modal="true" aria-label="Start a project" data-lenis-prevent>
      <button type="button" className="shut" onClick={close} aria-label="Close"><i /><i /></button>
      <div className="made" ref={stage} aria-hidden="true" />
      {at === 'sent' ? (
        <div className="thanks" role="status">
          <h2>It’s in the air, {v.name.trim().split(' ')[0]}.</h2>
          <p className="lead">I’ll write back to {v.email.trim()}.</p>
          <button type="button" className="btn solid" onClick={close}>Back to the page</button>
        </div>
      ) : (
        <form onSubmit={send} inert={at === 'send'}>
          <p className="line">Hi Rifat, I’m <input ref={name} required autoComplete="name" aria-label="Your name" placeholder="your name" value={v.name} onChange={type('name')} size={Math.max(9, v.name.length)} />.</p>
          <p className="line">I want to make <span className="roll" key={k}>{w.word}</span></p>
          <div className="picks" role="group" aria-label="What do you want to make?">
            {WISHES.map((x, i) => <button key={x.word} type="button" aria-pressed={i === k} onClick={() => pick(i)}>{x.word}</button>)}
          </div>
          <p className="line">It should <textarea rows={1} aria-label="What should it do?" placeholder={w.hint} value={v.idea} onChange={type('idea')} /></p>
          <p className="line">Write back to <input required type="email" autoComplete="email" aria-label="Your email" placeholder="you@email.com" value={v.email} onChange={type('email')} size={Math.max(13, v.email.length)} />.</p>
          {err && <p className="err" role="alert">{err} Please try again, or <a href={mail}>send it by email</a>.</p>}
          <button type="submit" className="btn solid big">{at === 'send' ? 'Folding your letter' : 'Send it flying'}</button>
        </form>
      )}
    </div>
  );
}
