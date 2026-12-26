import React, { useEffect, useState } from 'react';
import { CV_DOWNLOAD_FILENAME, CV_PDF_URL } from '../data/portfolioData';

const WAYS = [
  ['Email', 'peacerifat2005@gmail.com', 'mailto:peacerifat2005@gmail.com'],
  ['Instagram', 'rifat_0.1', 'https://www.instagram.com/rifat_0.1/'],
  ['Company', 'vixa.pro', 'https://vixa.pro'],
  ['GitHub', 'ezken-dev', 'https://github.com/ezken-dev'],
  ['LinkedIn', 'rifatashhab', 'https://www.linkedin.com/in/rifatashhab/']
];

export function Contact({ onBrief, onTop }: { onBrief: () => void; onTop: () => void }) {
  const [now, setNow] = useState('');
  useEffect(() => {
    const t = () => setNow(new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kuala_Lumpur', hour: '2-digit', minute: '2-digit' }));
    t(); const id = setInterval(t, 10000);
    return () => clearInterval(id);
  }, []);
  return (
    <section id="contact" className="contact" data-zone="white" data-look="red">
      <div className="wrap">
        <h2 data-r>Let’s build the next digital <span className="nb">reality<span className="ball" data-anchor aria-hidden="true" /></span></h2>
        <div className="row" data-r>
          <button type="button" className="btn solid" onClick={onBrief}>Start a project</button>
          <a className="btn" href={CV_PDF_URL} download={CV_DOWNLOAD_FILENAME}>Download CV</a>
        </div>
        <ul className="ways">
          {WAYS.map(([a, b, h]) => <li key={a} data-r><a href={h} target={h.startsWith('http') ? '_blank' : undefined} rel="noreferrer"><span>{a}</span><b>{b}</b></a></li>)}
        </ul>
        <footer><span>Rifat Ashhab Bin Sharif</span><span>Subang Jaya, {now}</span><button type="button" onClick={onTop}>Back to the top</button></footer>
      </div>
    </section>
  );
}
