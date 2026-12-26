import React, { useEffect, useRef, useState } from 'react';
import { DF_STILLS, MOODS, STATIONS } from '../data/studio';
import { Clip, Out, Words } from '../ui';
import { sound } from '../sound';
import { engine, useEngine } from '../engine';
import { Bars, Hear } from './Navbar';

/** Noise over the picture; how much is set by how far the dial is from a station. */
function Static({ clear }: { clear: number }) {
  const ref = useRef<HTMLCanvasElement>(null), amount = useRef(1);
  amount.current = 1 - clear;
  useEffect(() => {
    const c = ref.current!, x = c.getContext('2d')!, d = x.createImageData(c.width, c.height), px = new Uint32Array(d.data.buffer);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, on = false, n = 0, a = 1;
    const run = () => {
      if (on) raf = requestAnimationFrame(run);
      a += (amount.current - a) * 0.14;
      c.style.opacity = String(Math.min(1, 0.07 + a * 1.05));
      if (n++ % 3 || (calm && n > 1)) return;
      for (let i = 0; i < px.length; i++) { const v = (Math.random() * 190) | 0; px[i] = 0xff000000 | ((v * 0.8) << 16) | (v << 8) | (v * 0.72); }
      x.putImageData(d, 0, 0);
    };
    const io = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); on = e.isIntersecting; if (on) run(); });
    io.observe(c);
    return () => { on = false; cancelAnimationFrame(raf); io.disconnect(); };
  }, []);
  return <canvas ref={ref} width={240} height={135} aria-hidden="true" />;
}

function DeadFrequency() {
  const [f, setF] = useState(97.6);
  const touched = useRef(false), box = useRef<HTMLDivElement>(null);
  const near = STATIONS.reduce((a, b) => (Math.abs(b.f - f) < Math.abs(a.f - f) ? b : a));
  const off = Math.abs(near.f - f), clear = Math.exp(-((off / 0.75) ** 2)), found = off < 0.35;
  // The first time it is seen, the dial finds 99.1 by itself.
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting || !document.body.classList.contains('ready')) return;
      io.disconnect();
      const t0 = performance.now();
      const run = (t: number) => {
        if (touched.current) return;
        const k = Math.min(1, Math.max(0, (t - t0 - 900) / 1700)), q = 1 - (1 - k) ** 3;
        setF(Math.round((97.6 + 1.5 * q) * 10) / 10);
        if (k < 1) requestAnimationFrame(run);
      };
      requestAnimationFrame(run);
    }, { threshold: 0.5 });
    io.observe(box.current!);
    return () => io.disconnect();
  }, []);
  const tune = (v: number) => { touched.current = true; setF(v); sound.fx('tap', 0.18, 1.2 + (v - 87.5) / 40, 0, 0.07); };
  useEffect(() => { if (found && touched.current) sound.chime(STATIONS.indexOf(near), 0.3); }, [found, near]);
  useEffect(() => { sound.define('df', found ? `Dead Frequency on ${near.f}` : 'Dead Frequency, between stations', { freq: 0.75, hum: 0.6, [`df-${near.clip}`]: Math.max(0.001, clear) }, 1 - clear); }, [f, near, clear, found]);
  return (
    <section className="df" data-sound="df" data-zone="radio" data-look="signal">
      <div className="wrap">
        <div className="top">
          <Words text="Dead Frequency" />
          <p className="lead" data-r>Some frequencies were never meant to be heard. Tune the radio.</p>
        </div>
        <div className="set" ref={box}>
          <div className="tv">
            {STATIONS.map((s) => <Clip key={s.clip} src={`/media/df/${s.clip}.mp4`} poster={`/media/df/${s.clip}.webp`} className={s === near ? 'on' : ''} label={`Dead Frequency footage on ${s.f} MHz`} />)}
            <Static clear={clear} />
            <p className={found ? 'cap on' : 'cap'}>{near.name}</p>
          </div>
          <div className="stage" data-anchor aria-hidden="true" />
        </div>
        <div className="dial">
          <output aria-live="polite">{f.toFixed(1)}<small>MHz</small></output>
          <div className="scale">
            <div className="ticks" aria-hidden="true" />
            {STATIONS.map((s) => (
              <button key={s.f} type="button" style={{ left: `${((s.f - 87.5) / 20.5) * 100}%` }} className={s === near && found ? 'on' : ''} onClick={() => tune(s.f)}>{s.f}</button>
            ))}
            <input type="range" min={87.5} max={108} step={0.1} value={f} aria-label="Radio frequency" onChange={(e) => tune(+e.target.value)} />
            <i style={{ left: `${((f - 87.5) / 20.5) * 100}%` }} aria-hidden="true" />
          </div>
        </div>
        <Hear off="Turn the radio on" live="Turn the radio off" />
        <div className="tell">
          <div data-r>
            <p className="lead">Episode I is a survival horror shooter that looks and feels like 2002. I founded Vixa Games, directed it and led development, on an engine of about 18,000 lines of JavaScript and Three.js.</p>
            <p className="thin">3D models and animation by Shanice Ann. Game advisor, Azzakiah Mardhiah.</p>
            <div className="row">
              <Out href="https://gamejolt.com/games/dead-frequency/1120024" solid>Play on Game Jolt</Out>
              <Out href="https://www.gamepix.com/jams/xsolla-game-jam-28-nov/play/ED0E8Y">Play in the browser</Out>
            </div>
          </div>
          <img data-r src="/media/df/key.webp" alt="Dead Frequency key art: something waits behind a pillar in a dark corridor" width={1290} height={720} loading="lazy" />
        </div>
      </div>
      <div className="strip" tabIndex={0} role="region" aria-label="Dead Frequency screenshots">
        {DF_STILLS.map((n) => <img key={n} src={`/media/df/${n}.webp`} alt="Dead Frequency screenshot" width={960} height={672} loading="lazy" />)}
      </div>
    </section>
  );
}

function NoRush({ onTint }: { onTint: (c: string | null) => void }) {
  const [m, setM] = useState(0);
  const [seat, setSeat] = useState(false), car = useEngine();
  const src = `/media/nr/${seat ? 'cockpit' : 'chase'}${m}`;
  const [under, setUnder] = useState(src); // the view you leave stays until the new one has faded in
  useEffect(() => { const t = setTimeout(() => setUnder(src), 900); return () => clearTimeout(t); }, [src]);
  useEffect(() => { engine.seat(seat); sound.define('nr', car === 'off' ? 'Midnight Cruiser, Zane Little' : `${MOODS[m].name}, ${seat ? 'in the driver’s seat' : 'behind the car'}`, { drive: car === 'off' ? 1 : 0.6, ...(m === 3 && { rain: seat ? 0.5 : 0.9 }) }); }, [m, seat, car]);
  useEffect(() => { onTint(MOODS[m].tint); return () => onTint(null); }, [m, onTint]);
  return (
    <section className="nr" data-sound="nr" data-zone="car" data-look="neon" style={{ '--tint': MOODS[m].tint } as React.CSSProperties}>
      <div className="wrap">
        <div className="stage drive" data-anchor aria-hidden="true" />
        <div className="top">
          <Words text="No Rush" />
          <p className="lead" data-r>A slow drive through a Tokyo that only exists in code. Pick a sky, then get in.</p>
        </div>
        <div className="road">
          {under !== src && <Clip key={under} src={`${under}.mp4`} poster={`${under}.webp`} label="" />}
          <Clip key={src} src={`${src}.mp4`} poster={`${src}.webp`} label={`No Rush, ${MOODS[m].name}, ${seat ? 'from the driver’s seat' : 'from behind the car'}`} />
          <div className="seat" role="group" aria-label="Camera">
            <button type="button" aria-pressed={!seat} onClick={() => setSeat(false)}>Behind the car</button>
            <button type="button" aria-pressed={seat} onClick={() => setSeat(true)}>In the driver’s seat</button>
          </div>
        </div>
        <button type="button" className="btn hear" aria-pressed={car !== 'off'} onClick={() => (car === 'off' ? engine.start() : engine.stop())}><Bars />{car === 'off' ? 'Start the engine' : car === 'starting' ? 'Starting' : 'Switch the engine off'}</button>
        <div className="moods" role="group" aria-label="Sky">
          {MOODS.map((x, i) => (
            <button key={x.name} type="button" aria-pressed={i === m} onClick={() => setM(i)} style={{ '--c': x.tint } as React.CSSProperties}>
              <img src={`/media/nr/chase${i}.webp`} alt="" loading="lazy" width={960} height={540} /><span>{x.name}</span>
            </button>
          ))}
        </div>
        <div className="garage">
          <div className="stage" data-anchor aria-hidden="true" />
          <div data-r>
            <h3>Three cars, five skies, one city that streams past.</h3>
            <p className="lead">I built it in plain JavaScript and Three.js: the road, the traffic, the rain, the hands on the wheel. You can stop for petrol, take the tunnel, or cruise online with other people.</p>
            <p className="thin">Still being built.</p>
          </div>
        </div>
        <img className="menu" data-r src="/media/nr/title.webp" alt="The No Rush title screen, with three cars in a garage" width={1600} height={900} loading="lazy" />
      </div>
    </section>
  );
}

export function Games({ onTint }: { onTint: (c: string | null) => void }) {
  return <div id="games"><DeadFrequency /><NoRush onTint={onTint} /></div>;
}
