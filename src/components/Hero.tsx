import React from 'react';
import { CV_DOWNLOAD_FILENAME, CV_PDF_URL } from '../data/portfolioData';

export function Hero({ onGo }: { onGo: (id: string) => void }) {
  return (
    <section id="top" data-sound="home" className="hero" data-zone="hero" data-look="noir">
      <h1 aria-label="Rifat. Founder and developer of PROOF"><span className="name" aria-hidden="true">RIFAT</span><span className="ball" data-ball aria-hidden="true" /></h1>
      <div className="face" data-face data-anchor><img src="/media/me.webp" alt="Rifat Ashhab in a dark suit" width={1065} height={1070} /></div>
      <div className="say">
        <p className="lead">I’m Rifat Ashhab, founder and developer of <a href="#proof" onClick={(e) => { e.preventDefault(); onGo('proof'); }}>PROOF</a>.</p>
        <div className="side">
          <p>I also build games, films and AI systems from Subang Jaya, Malaysia. Founder of Vixa Corp, co-founder of Fonity Studios.</p>
          <div className="row">
            <button type="button" className="btn solid" onClick={() => onGo('proof')}>See PROOF</button>
            <a className="btn" href={CV_PDF_URL} download={CV_DOWNLOAD_FILENAME}>Download CV</a>
          </div>
        </div>
      </div>
    </section>
  );
}
