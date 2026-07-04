'use client';

import { useState, useEffect } from 'react';

const STEPS = [
  { id: 'init',     label: 'Initializing Scan Engine',          icon: '⚙️',  duration: 600  },
  { id: 'hibp',     label: 'HaveIBeenPwned — Breach Check',     icon: '🔓',  duration: 2500 },
  { id: 'email',    label: 'EmailRep.io — Email Reputation',    icon: '📧',  duration: 1200 },
  { id: 'gravatar', label: 'Gravatar — Profile Lookup',         icon: '🖼️',  duration: 800  },
  { id: 'github',   label: 'GitHub — Commits & Profile',        icon: '🐙',  duration: 2800 },
  { id: 'google',   label: 'Google — Web Presence Search',      icon: '🔍',  duration: 2200 },
  { id: 'username', label: 'Username Probe — 50 Platforms',     icon: '👤',  duration: 5000 },
  { id: 'paste',    label: 'Paste Sites — Credential Dumps',    icon: '📋',  duration: 1400 },
  { id: 'whois',    label: 'WHOIS / RDAP — Domain Registry',   icon: '🌐',  duration: 900  },
  { id: 'cert',     label: 'Certificate Transparency (crt.sh)', icon: '🔒',  duration: 1800 },
  { id: 'wayback',  label: 'Wayback Machine — Archive Search',  icon: '🕰️',  duration: 1200 },
  { id: 'shodan',   label: 'Shodan — Infrastructure Scan',      icon: '🛡️',  duration: 1500 },
  { id: 'agg',      label: 'Aggregating & Scoring Results',     icon: '📊',  duration: 600  },
  { id: 'report',   label: 'Generating Report',                 icon: '📝',  duration: 500  },
];

export default function ScanProgress({ input }) {
  const [currentStep,  setCurrentStep]  = useState(0);
  const [completedIds, setCompletedIds] = useState(new Set());
  const [elapsedSecs,  setElapsedSecs]  = useState(0);

  // Advance through fake step timeline
  useEffect(() => {
    let stepIndex = 0;

    const advance = () => {
      if (stepIndex >= STEPS.length) return;
      const step = STEPS[stepIndex];
      setCurrentStep(stepIndex);
      setTimeout(() => {
        setCompletedIds(prev => new Set([...prev, step.id]));
        stepIndex++;
        if (stepIndex < STEPS.length) advance();
      }, step.duration);
    };

    advance();
    const timer = setInterval(() => setElapsedSecs(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  const progress   = Math.round((completedIds.size / STEPS.length) * 100);
  const currentLbl = STEPS[currentStep]?.label || 'Processing…';

  return (
    <div className="anim-fade-up" style={{ textAlign: 'center', maxWidth: '620px', margin: '0 auto' }}>
      {/* Scanner visual */}
      <div style={{
        width: '100px', height: '100px', margin: '0 auto 28px',
        border: '2px solid rgba(124,58,237,.3)', borderRadius: '50%',
        position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
        animation: 'pulseGlow 2s ease-in-out infinite',
        background: 'radial-gradient(circle,rgba(124,58,237,.12),transparent)',
      }}>
        <span style={{ fontSize: '36px' }}>🔍</span>
        {/* Rotating ring */}
        <div style={{
          position: 'absolute', inset: '-6px',
          border: '2px solid transparent',
          borderTopColor: 'var(--accent-purple)',
          borderRadius: '50%',
          animation: 'spin 1.2s linear infinite',
        }} />
      </div>

      <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '8px' }}>Scanning Now…</h2>
      <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '4px' }}>
        {input?.name} · {input?.email}
      </p>
      <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '30px' }}>
        Elapsed: {elapsedSecs}s — usually completes within 90 seconds
      </p>

      {/* Progress bar */}
      <div className="progress-bar" style={{ marginBottom: '8px' }}>
        <div className="progress-fill" style={{ width: `${progress}%` }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '24px' }}>
        <span style={{ fontSize: '12px', color: 'var(--accent-purple-lt)' }}>{currentLbl}</span>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{progress}%</span>
      </div>

      {/* Step list */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', textAlign: 'left' }}>
        {STEPS.map((step, i) => {
          const done    = completedIds.has(step.id);
          const active  = currentStep === i && !done;
          return (
            <div key={step.id} className={`source-item ${active ? 'active' : done ? 'done' : ''}`}>
              <div className={`source-dot ${active ? 'active' : done ? 'done' : 'pending'}`} />
              <span style={{ fontSize: '14px' }}>{step.icon}</span>
              <span style={{ fontSize: '12px', color: done ? 'var(--accent-green)' : active ? 'var(--accent-cyan)' : 'var(--text-muted)', fontWeight: done || active ? 600 : 400, lineHeight: 1.35 }}>
                {step.label}
              </span>
            </div>
          );
        })}
      </div>

      <p style={{ marginTop: '24px', fontSize: '12px', color: 'var(--text-muted)' }}>
        ⏳ The username probe checks 50+ platforms simultaneously — this is the slowest step.
      </p>
    </div>
  );
}
