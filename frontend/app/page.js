'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

const DATA_CATEGORIES = [
  {
    icon: '🔓', title: 'Breach Databases',
    desc: 'HaveIBeenPwned v3, paste site archives — know exactly which databases contain your passwords, phone, or email',
    color: 'var(--accent-rose)', sources: ['HaveIBeenPwned', 'psbdmp.ws', 'Pastebin'],
  },
  {
    icon: '👤', title: '50+ Social Platforms',
    desc: 'Instagram, TikTok, Twitter, Reddit, LinkedIn, Pinterest, Snapchat, Tumblr, and 40+ more probed simultaneously',
    color: 'var(--accent-purple-lt)', sources: ['Twitter/X', 'Instagram', 'TikTok', 'Reddit', '+46 more'],
  },
  {
    icon: '🐙', title: 'Developer Platforms',
    desc: 'GitHub commit history email extraction, GitLab, Bitbucket, npm, DockerHub, CodePen, Replit, HackerNews',
    color: 'var(--accent-cyan)', sources: ['GitHub', 'GitLab', 'npm', 'DockerHub'],
  },
  {
    icon: '🌐', title: 'Domain & Infrastructure',
    desc: 'WHOIS/RDAP registration data, SSL certificate transparency logs (crt.sh), Shodan internet exposure scanning',
    color: 'var(--accent-amber)', sources: ['WHOIS/RDAP', 'crt.sh', 'Shodan'],
  },
  {
    icon: '📧', title: 'Email Intelligence',
    desc: 'EmailRep.io reputation scoring — spam flags, breach history, spoofability, deliverability, and domain health',
    color: 'var(--accent-green)', sources: ['EmailRep.io', 'Hunter.io', 'Gravatar'],
  },
  {
    icon: '🕰️', title: 'Historical & Archived Data',
    desc: 'Wayback Machine snapshots count — old website versions that may still expose personal info, old contact pages',
    color: 'var(--accent-purple-lt)', sources: ['Wayback Machine', 'archive.org'],
  },
  {
    icon: '📋', title: 'Paste Sites & Dark Web',
    desc: 'Search psbdmp.ws, Pastebin, Ghostbin, and similar sites for credential dumps mentioning your email',
    color: 'var(--accent-rose)', sources: ['Pastebin', 'psbdmp.ws', 'Ghostbin'],
  },
  {
    icon: '🔍', title: 'Google Search Intelligence',
    desc: 'Multi-query Google dorking: email+name mentions, paste site leaks, credential files, professional profiles',
    color: 'var(--accent-cyan)', sources: ['Google CSE', 'Site-specific dorks'],
  },
];

const STEPS = [
  {
    n: '01', icon: '✏️', title: 'Enter Your Details',
    desc: 'Name and email are required. Optionally add username, city, company, or phone to improve coverage.',
  },
  {
    n: '02', icon: '⚡', title: 'Parallel Scanning',
    desc: 'We simultaneously query 13 core services + probe 50 platforms in 3 parallel execution waves.',
  },
  {
    n: '03', icon: '📊', title: 'Risk-Scored Report',
    desc: 'Every finding is risk-scored 1–10. You get a full breakdown with step-by-step remediation per source.',
  },
];

const PLATFORMS = [
  'Twitter/X','Instagram','TikTok','Reddit','GitHub','LinkedIn','Pinterest',
  'Snapchat','YouTube','Twitch','GitLab','Medium','Telegram','Steam','Keybase',
  'Spotify','Last.fm','Chess.com','Dribbble','Behance','Dev.to','Replit',
  'npm','Patreon','Strava','Bitbucket','SoundCloud','Quora','Hashnode','Ko-fi',
];

export default function HomePage() {
  const [counter, setCounter] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let n = 0;
    const id = setInterval(() => {
      n += 1;
      setCounter(n);
      if (n >= 50) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, []);

  return (
    <div style={{ minHeight: '100vh' }}>
      {/* ── Navbar ── */}
      <nav className="navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontSize: '22px' }}>🔍</span>
          <span style={{ fontWeight: 800, fontSize: '18px' }}>
            OSINT<span className="text-gradient">Report</span>
          </span>
        </div>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Personal use only</span>
          <Link href="/scan">
            <button className="btn-primary" style={{ padding: '9px 20px', fontSize: '14px' }}>
              Start Scan →
            </button>
          </Link>
        </div>
      </nav>

      {/* ── Hero ── */}
      <section style={{
        position: 'relative', overflow: 'hidden',
        padding: '100px 24px 90px', textAlign: 'center',
        background: 'var(--grad-hero)',
      }}>
        <div className="hero-grid" />

        {/* Glow orbs */}
        <div style={{ position: 'absolute', top: '20%', left: '15%', width: '300px', height: '300px', background: 'radial-gradient(circle,rgba(124,58,237,.15),transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />
        <div style={{ position: 'absolute', top: '30%', right: '10%', width: '250px', height: '250px', background: 'radial-gradient(circle,rgba(6,182,212,.1),transparent 70%)', borderRadius: '50%', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1, maxWidth: '820px', margin: '0 auto' }}>
          {/* Status pill */}
          <div className="anim-fade-up" style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '6px 18px',
            background: 'rgba(124,58,237,.12)', border: '1px solid rgba(124,58,237,.28)',
            borderRadius: '24px', fontSize: '13px', color: 'var(--accent-purple-lt)',
            marginBottom: '28px',
          }}>
            <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: 'var(--accent-green)', display: 'inline-block', animation: 'pulseDot 1.5s infinite' }} />
            {mounted ? counter : 0}+ Platforms Active
          </div>

          <h1 className="anim-fade-up delay-1" style={{
            fontSize: 'clamp(38px, 6.5vw, 72px)', fontWeight: 900,
            lineHeight: 1.08, marginBottom: '22px', letterSpacing: '-0.02em',
          }}>
            Discover Your{' '}
            <span className="text-gradient-rose">Digital</span>
            <br />Attack Surface
          </h1>

          <p className="anim-fade-up delay-2" style={{
            fontSize: 'clamp(16px, 2.5vw, 20px)', color: 'var(--text-secondary)',
            maxWidth: '600px', margin: '0 auto 38px', lineHeight: 1.7,
          }}>
            Find out what an attacker can learn about you in minutes — before they do.
            Search <strong style={{ color: 'var(--accent-purple-lt)' }}>13 core data sources</strong> and{' '}
            <strong style={{ color: 'var(--accent-cyan)' }}>50+ social platforms</strong> with one click.
          </p>

          <div className="anim-fade-up delay-3" style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link href="/scan">
              <button className="btn-primary anim-pulse-glow" style={{ padding: '16px 36px', fontSize: '17px' }}>
                🚀 Generate Free Report
              </button>
            </Link>
          </div>

          {/* Hero Stats */}
          <div className="anim-fade-up delay-4" style={{
            display: 'flex', justifyContent: 'center', gap: 'clamp(20px, 5vw, 60px)',
            marginTop: '64px', flexWrap: 'wrap',
          }}>
            {[
              ['13+', 'Core Sources'],
              ['50+', 'Platforms Probed'],
              ['<2min', 'Report Time'],
              ['0', 'Account Needed'],
            ].map(([val, lbl]) => (
              <div key={lbl} style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 'clamp(22px, 4vw, 32px)', fontWeight: 900, color: 'white' }}>{val}</div>
                <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px', fontWeight: 600, letterSpacing: '.06em', textTransform: 'uppercase' }}>{lbl}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Scrolling platform strip ── */}
      <div style={{ background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)', padding: '12px 0', overflow: 'hidden' }}>
        <div style={{ display: 'flex', gap: '10px', whiteSpace: 'nowrap', paddingLeft: '24px', animation: 'shimmer 60s linear infinite' }}>
          {[...PLATFORMS, ...PLATFORMS].map((p, i) => (
            <span key={i} className="chip" style={{ flexShrink: 0, fontSize: '12px' }}>{p}</span>
          ))}
        </div>
      </div>

      {/* ── What We Search ── */}
      <section style={{ padding: '80px 24px', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <h2 style={{ fontSize: 'clamp(24px, 4vw, 34px)', fontWeight: 800, marginBottom: '12px' }}>What We Search</h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '560px', margin: '0 auto' }}>
            Comprehensive OSINT coverage across every category of publicly available data
          </p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          {DATA_CATEGORIES.map((cat, i) => (
            <div key={i} className="card" style={{ borderLeft: `3px solid ${cat.color}` }}>
              <div style={{ fontSize: '28px', marginBottom: '10px' }}>{cat.icon}</div>
              <h3 style={{ fontSize: '15px', fontWeight: 700, marginBottom: '8px', color: cat.color }}>{cat.title}</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65, marginBottom: '12px' }}>{cat.desc}</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                {cat.sources.map((s, j) => (
                  <span key={j} style={{ fontSize: '11px', padding: '2px 8px', background: `${cat.color}15`, color: cat.color, border: `1px solid ${cat.color}30`, borderRadius: '10px' }}>{s}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section style={{ padding: '60px 24px', background: 'var(--bg-surface)', borderTop: '1px solid var(--border)', borderBottom: '1px solid var(--border)' }}>
        <div style={{ maxWidth: '960px', margin: '0 auto' }}>
          <h2 style={{ textAlign: 'center', fontSize: '32px', fontWeight: 800, marginBottom: '48px' }}>How It Works</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '32px' }}>
            {STEPS.map((step, i) => (
              <div key={i} style={{ textAlign: 'center', padding: '24px 20px' }}>
                <div style={{ fontSize: '48px', marginBottom: '12px' }}>{step.icon}</div>
                <div style={{
                  fontSize: '42px', fontWeight: 900, marginBottom: '14px',
                  background: 'var(--grad-purple)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}>{step.n}</div>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginBottom: '10px' }}>{step.title}</h3>
                <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Warning ── */}
      <section style={{ padding: '40px 24px', maxWidth: '680px', margin: '0 auto', textAlign: 'center' }}>
        <div style={{ background: 'rgba(245,158,11,.07)', border: '1px solid rgba(245,158,11,.22)', borderRadius: 'var(--r-lg)', padding: '22px 28px' }}>
          <div style={{ fontSize: '22px', marginBottom: '8px' }}>⚠️</div>
          <p style={{ fontSize: '14px', color: 'var(--accent-amber)', fontWeight: 700, marginBottom: '6px' }}>For Personal Use Only</p>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: 1.65 }}>
            This tool is designed to help you understand your own digital exposure. Scanning other people without consent violates our Terms of Service and may be illegal. Scans are rate-limited to 5 per hour per IP.
          </p>
        </div>
      </section>

      {/* ── CTA ── */}
      <section style={{ padding: '60px 24px 90px', textAlign: 'center' }}>
        <h2 style={{ fontSize: 'clamp(24px, 4vw, 36px)', fontWeight: 800, marginBottom: '16px' }}>
          Ready to See What's Out There?
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: '32px', fontSize: '15px' }}>
          Takes less than 2 minutes. No account required. Completely free.
        </p>
        <Link href="/scan">
          <button className="btn-primary" style={{ padding: '16px 42px', fontSize: '17px' }}>
            🔍 Start Your Free OSINT Scan
          </button>
        </Link>
      </section>

      {/* ── Footer ── */}
      <footer style={{ borderTop: '1px solid var(--border)', padding: '24px', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)', fontSize: '13px' }}>
          OSINT Report Builder — Only publicly available data is scanned. Use responsibly.
        </p>
      </footer>
    </div>
  );
}
