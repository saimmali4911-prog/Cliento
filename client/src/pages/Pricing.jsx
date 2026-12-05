import React from 'react';
import { Link } from 'react-router-dom';

export default function Pricing() {
  return (
    <div>
      <header className="page-hero">
        <i className="blob" data-px=".15" style={{ width: 300, height: 300, background: 'var(--c1)', left: -80, top: -60 }}></i>
        <i className="blob" data-px="-.1" style={{ width: 260, height: 260, background: 'var(--c4)', right: -60, top: 40, animationDelay: '-4s' }}></i>
        <div className="w" style={{ position: 'relative', zIndex: 1 }}>
          <div className="crumb">Home / Pricing</div>
          <h1>Our <b>Plans</b></h1>
          <p>Tailored customer acquisition packages designed for your startup's growth stage.</p>
        </div>
      </header>

      <section>
        <div className="w">
          <div className="grid" data-stagger>
            <div className="card zi" style={{ '--pc': 'var(--c1)' }}>
              <span className="n">STARTER</span>
              <h3>Starter</h3>
              <p>Ideal for startups building their initial prospect pipeline and outreach.</p>
              <ul>
                <li>Better Lead List</li>
                <li>Email Sequencing</li>
              </ul>
              <Link className="btn" style={{ marginTop: 18 }} to="/contact">Get Started</Link>
            </div>
            <div className="card zi" style={{ '--pc': 'var(--c2)' }}>
              <span className="n">GROWTH</span>
              <h3>Growth</h3>
              <p>For startups ready to launch and manage active outbound campaigns.</p>
              <ul>
                <li>Better Lead List</li>
                <li>Email Sequencing</li>
                <li>Campaign Run</li>
              </ul>
              <Link className="btn" style={{ marginTop: 18 }} to="/contact">Get Started</Link>
            </div>
            <div className="card zi" style={{ '--pc': 'var(--c3)' }}>
              <span className="n">SCALE</span>
              <h3>Scale</h3>
              <p>End-to-end customer acquisition from lead sourcing to closing deals.</p>
              <ul>
                <li>Better Lead List</li>
                <li>Email Sequencing</li>
                <li>Campaign Run</li>
                <li>Closing the Deal</li>
              </ul>
              <Link className="btn" style={{ marginTop: 18 }} to="/contact">Get Started</Link>
            </div>
          </div>
          <p className="sub" style={{ margin: '32px auto 0', textAlign: 'center', fontWeight: 600, color: 'var(--tx)' }}>
            The final pricing will be mutually agreed upon during the meeting.
          </p>
        </div>
      </section>

      <section className="alt">
        <div className="w">
          <div className="cta rv">
            <h2>Ready to <b>get started</b>?</h2>
            <p className="sub" style={{ margin: '0 auto 20px' }}>
              Let's turn your prospects into customers and your opportunities into revenue. Your next stage of growth starts here.
            </p>
            <Link className="btn" to="/contact">Contact us</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
