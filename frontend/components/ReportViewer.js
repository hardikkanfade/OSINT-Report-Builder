'use client';

import { useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

const RISK_COLORS = {
  CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00e676', UNKNOWN: '#9090b0',
};
const RISK_LABELS = {
  CRITICAL: '🚨 CRITICAL', HIGH: '🔴 HIGH', MEDIUM: '🟡 MEDIUM', LOW: '🟢 LOW', UNKNOWN: '❓ UNKNOWN',
};

export default function ReportViewer({ report: data, onNewScan }) {
  const [activeTab,       setActiveTab]       = useState('overview');
  const [expandedFindings, setExpandedFindings] = useState({});
  const [downloadingHtml,  setDownloadingHtml]  = useState(false);

  const { report, scanId, meta } = data;
  const {
    subject, overallRiskScore, overallRiskLevel,
    allFindings = [], remediationSteps = [], attackSurface = {},
    criticalFindings = [], highFindings = [], mediumFindings = [],
  } = report;

  const riskColor = RISK_COLORS[overallRiskLevel] || '#9090b0';

  const toggleFinding = (i) =>
    setExpandedFindings(prev => ({ ...prev, [i]: !prev[i] }));

  const downloadHtml = async () => {
    setDownloadingHtml(true);
    try {
      const res = await fetch(
        `${API_URL}/api/report/html/${encodeURIComponent(subject.email)}`
      );
      if (!res.ok) throw new Error('Report not available');
      const html = await res.text();
      const blob = new Blob([html], { type: 'text/html' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href = url;
      a.download = `osint-report-${subject.name.replace(/\s/g, '-')}.html`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert('Download failed — make sure the backend is running.');
    } finally {
      setDownloadingHtml(false);
    }
  };

  const TABS = [
    { id: 'overview',    label: 'Overview',    icon: '📊' },
    { id: 'findings',    label: `Findings (${allFindings.length})`, icon: '🔍' },
    { id: 'remediation', label: 'Remediation', icon: '🛡️' },
  ];

  return (
    <div className="anim-fade-up">
      {/* ── Header ── */}
      <div style={{
        background: `linear-gradient(135deg,${riskColor}18,rgba(13,13,26,.98))`,
        border: `1px solid ${riskColor}44`, borderRadius: 'var(--r-xl)',
        padding: '28px 32px', marginBottom: '20px',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>
              Scan ID: {scanId} · {meta?.duration} · {meta?.sourcesQueried} sources
              {data.fromCache && ' · ⚡ From Cache'}
            </div>
            <h1 style={{ fontSize: 'clamp(20px, 4vw, 28px)', fontWeight: 900, marginBottom: '6px' }}>
              OSINT Report — {subject.name}
            </h1>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px' }}>
              {subject.email} {subject.city ? `· ${subject.city}` : ''}
              {subject.company ? ` · ${subject.company}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            <div style={{
              fontSize: 'clamp(18px, 3vw, 24px)', fontWeight: 900,
              color: riskColor, letterSpacing: '.04em',
            }}>
              {RISK_LABELS[overallRiskLevel]}
            </div>
            <div style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Risk Score: {overallRiskScore}/10</div>
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', gap: '10px', marginTop: '18px', flexWrap: 'wrap' }}>
          <button
            id="download-html-btn"
            className="btn-primary"
            style={{ padding: '9px 20px', fontSize: '13px' }}
            onClick={downloadHtml}
            disabled={downloadingHtml}
          >
            {downloadingHtml ? '⏳' : '⬇️'} Download Report
          </button>
          <button className="btn-secondary" style={{ padding: '9px 20px', fontSize: '13px' }} onClick={onNewScan}>
            ↺ New Scan
          </button>
        </div>
      </div>

      {/* ── Stats Grid ── */}
      <div className="grid-auto" style={{ marginBottom: '20px' }}>
        {[
          { val: overallRiskScore + '/10', lbl: 'Risk Score',      color: riskColor },
          { val: attackSurface.breachesFound || 0,    lbl: 'Breaches Found', color: attackSurface.breachesFound > 0 ? 'var(--accent-rose)' : 'var(--accent-green)' },
          { val: attackSurface.socialProfilesFound || 0, lbl: 'Social Profiles', color: 'var(--accent-purple-lt)' },
          { val: attackSurface.pasteResults || 0,    lbl: 'Paste Hits',     color: attackSurface.pasteResults > 0 ? 'var(--accent-rose)' : 'var(--accent-green)' },
          { val: attackSurface.githubCommits || 0,   lbl: 'GitHub Commits', color: 'var(--accent-cyan)' },
          { val: allFindings.length,                  lbl: 'Sources Checked', color: 'var(--text-secondary)' },
        ].map(({ val, lbl, color }) => (
          <div key={lbl} className="stat-card">
            <div className="stat-value" style={{ color }}>{val}</div>
            <div className="stat-label">{lbl}</div>
          </div>
        ))}
      </div>

      {/* ── Tabs ── */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', background: 'var(--bg-surface)', padding: '5px', borderRadius: 'var(--r-md)', border: '1px solid var(--border)' }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            onClick={() => setActiveTab(tab.id)}
            style={{
              flex: 1, padding: '10px 14px', borderRadius: 'var(--r-sm)',
              border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              fontSize: '13px', fontWeight: 600, transition: 'var(--transition)',
              background: activeTab === tab.id ? 'var(--grad-purple)' : 'transparent',
              color: activeTab === tab.id ? 'white' : 'var(--text-muted)',
            }}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ── Tab Content ── */}
      {activeTab === 'overview' && (
        <OverviewTab
          attackSurface={attackSurface}
          criticalFindings={criticalFindings}
          highFindings={highFindings}
          mediumFindings={mediumFindings}
          allFindings={allFindings}
          riskColor={riskColor}
          overallRiskLevel={overallRiskLevel}
        />
      )}
      {activeTab === 'findings' && (
        <FindingsTab
          allFindings={allFindings}
          expandedFindings={expandedFindings}
          toggleFinding={toggleFinding}
        />
      )}
      {activeTab === 'remediation' && (
        <RemediationTab remediationSteps={remediationSteps} />
      )}
    </div>
  );
}

/* ── Overview Tab ── */
function OverviewTab({ attackSurface, criticalFindings, highFindings, mediumFindings, allFindings, riskColor, overallRiskLevel }) {
  return (
    <div>
      {/* Priority findings */}
      {(criticalFindings.length > 0 || highFindings.length > 0) && (
        <div style={{ marginBottom: '20px' }}>
          <h2 className="section-title">⚠️ Priority Findings</h2>
          {[...criticalFindings, ...highFindings].map((f, i) => (
            <FindingMini key={i} finding={f} />
          ))}
        </div>
      )}

      {/* Exposure breakdown */}
      <div className="glass" style={{ padding: '20px 24px', marginBottom: '20px' }}>
        <h2 className="section-title">🕵️ Exposure Breakdown</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: '12px' }}>
          {[
            { label: '💣 Breached Accounts', val: attackSurface.breachesFound, warn: attackSurface.breachesFound > 0 },
            { label: '🔑 Password Breached',  val: attackSurface.passwordBreached ? 'YES ⚠️' : 'No', warn: attackSurface.passwordBreached },
            { label: '👤 Social Profiles',    val: attackSurface.socialProfilesFound },
            { label: '📋 Paste Dumps',        val: attackSurface.pasteResults, warn: attackSurface.pasteResults > 0 },
            { label: '🐙 GitHub Commits',     val: attackSurface.githubCommits },
            { label: '🖼️ Gravatar Profile',   val: attackSurface.gravatarProfile ? 'Found' : 'None', warn: attackSurface.gravatarProfile },
          ].map(({ label, val, warn }) => (
            <div key={label} style={{
              background: 'var(--bg-surface-2)', border: `1px solid ${warn ? 'rgba(244,63,94,.3)' : 'var(--border)'}`,
              borderRadius: 'var(--r-md)', padding: '14px 16px',
            }}>
              <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '6px' }}>{label}</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: warn ? 'var(--accent-rose)' : 'var(--text-primary)' }}>{val}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Sources checked */}
      <div className="glass" style={{ padding: '20px 24px' }}>
        <h2 className="section-title">📡 All Sources</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {allFindings.map((f, i) => {
            const s = f.riskScore || 0;
            const c = s >= 9 ? 'chip-rose' : s >= 7 ? 'chip-amber' : s >= 4 ? '' : 'chip-green';
            return (
              <span key={i} className={`chip ${c}`}>
                {f.icon} {f.source} ({s}/10)
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Small Finding Preview ── */
function FindingMini({ finding: f }) {
  const s = f.riskScore || 0;
  const c = s >= 9 ? 'critical' : s >= 7 ? 'high' : s >= 4 ? 'medium' : 'low';
  return (
    <div style={{
      background: 'var(--bg-surface)', border: `1px solid ${RISK_COLORS[c.toUpperCase()] || RISK_COLORS.LOW}33`,
      borderLeft: `4px solid ${RISK_COLORS[c.toUpperCase()] || RISK_COLORS.LOW}`,
      borderRadius: 'var(--r-md)', padding: '14px 16px', marginBottom: '10px',
      display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px',
    }}>
      <div>
        <span style={{ fontWeight: 700, fontSize: '14px' }}>{f.icon} {f.source}</span>
        <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginTop: '3px' }}>{f.summary}</p>
      </div>
      <span className={`badge badge-${c}`}>Risk {s}/10</span>
    </div>
  );
}

/* ── Findings Tab ── */
function FindingsTab({ allFindings, expandedFindings, toggleFinding }) {
  return (
    <div>
      {allFindings.map((f, i) => (
        <FindingCard key={i} finding={f} index={i} expanded={!!expandedFindings[i]} onToggle={() => toggleFinding(i)} />
      ))}
    </div>
  );
}

/* ── Finding Card ── */
function FindingCard({ finding: f, index, expanded, onToggle }) {
  const s = f.riskScore || 0;
  const level = s >= 9 ? 'critical' : s >= 7 ? 'high' : s >= 4 ? 'medium' : 'low';
  const fc = RISK_COLORS[level.toUpperCase()] || '#00e676';

  return (
    <div className="finding-card" style={{ borderLeft: `4px solid ${fc}`, marginBottom: '10px' }}>
      <div className="finding-header" onClick={onToggle} id={`finding-${index}`}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '20px' }}>{f.icon}</span>
          <div>
            <div style={{ fontWeight: 700, fontSize: '14px' }}>{f.source}</div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{f.category}</div>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
          <span className={`badge badge-${level}`}>Risk {s}/10</span>
          <span style={{ color: 'var(--text-muted)', fontSize: '12px' }}>{expanded ? '▲' : '▼'}</span>
        </div>
      </div>

      {expanded && (
        <div className="finding-body">
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px', marginBottom: '12px', paddingTop: '14px' }}>
            {f.summary}
          </p>
          <FindingDetails finding={f} />
          {f.remediation?.length > 0 && (
            <div className="remediation-box">
              <div className="remediation-title">🛡️ How to Fix This</div>
              {f.remediation.map((step, j) => (
                <div key={j} className="remediation-item">
                  <span className="remediation-bullet">›</span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      {!expanded && (
        <div style={{ padding: '0 20px 14px' }}>
          <p style={{ color: 'var(--text-secondary)', fontSize: '13px' }}>{f.summary}</p>
        </div>
      )}
    </div>
  );
}

/* ── Dynamic Finding Details ── */
function FindingDetails({ finding: f }) {
  if (f.source === 'HaveIBeenPwned' && f.breaches?.length > 0) {
    return (
      <div>
        {f.breaches.map((b, i) => (
          <div key={i} style={{ background: 'var(--bg-surface-2)', borderRadius: 'var(--r-md)', padding: '12px 14px', marginBottom: '8px', border: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '4px' }}>
              <strong style={{ fontSize: '14px' }}>{b.title}</strong>
              <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>{b.date}</span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>{b.description?.substring(0, 180)}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px', marginTop: '8px' }}>
              {(b.dataClasses || []).map((d, j) => (
                <span key={j} style={{ fontSize: '11px', padding: '2px 8px', background: 'rgba(244,63,94,.1)', color: 'var(--accent-rose)', border: '1px solid rgba(244,63,94,.2)', borderRadius: '10px' }}>{d}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (f.source === 'Username Probe' && f.found?.length > 0) {
    const byCategory = f.found.reduce((acc, p) => {
      const cat = p.category || 'Other';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(p);
      return acc;
    }, {});
    return (
      <div>
        {Object.entries(byCategory).map(([cat, platforms]) => (
          <div key={cat} style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', marginBottom: '8px' }}>{cat}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {platforms.map((p, i) => (
                <a key={i} href={p.url} target="_blank" rel="noreferrer" className="platform-tag found">
                  {p.name}
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (f.source === 'Google Search' && f.results?.length > 0) {
    return (
      <div>
        {f.results.slice(0, 8).map((r, i) => (
          <div key={i} style={{ marginBottom: '12px', padding: '10px 12px', background: 'var(--bg-surface-2)', borderRadius: 'var(--r-sm)', border: '1px solid var(--border)' }}>
            <a href={r.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-cyan)', fontSize: '13px', fontWeight: 600, textDecoration: 'none', display: 'block', marginBottom: '3px', wordBreak: 'break-word' }}>{r.title}</a>
            <p style={{ color: 'var(--text-muted)', fontSize: '12px', marginBottom: '3px', wordBreak: 'break-word' }}>{r.url.substring(0, 80)}</p>
            <p style={{ color: 'var(--text-secondary)', fontSize: '12px' }}>{r.snippet?.substring(0, 160)}</p>
          </div>
        ))}
      </div>
    );
  }

  if (f.source === 'Certificate Transparency' && f.subdomains?.length > 0) {
    return (
      <div>
        {f.sensitiveSubdomains?.length > 0 && (
          <div style={{ marginBottom: '10px', padding: '10px 12px', background: 'rgba(244,63,94,.05)', border: '1px solid rgba(244,63,94,.2)', borderRadius: 'var(--r-md)' }}>
            <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-rose)', marginBottom: '6px' }}>⚠️ Sensitive Subdomains</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
              {f.sensitiveSubdomains.map((s, i) => <span key={i} className="chip chip-rose" style={{ fontSize: '11px' }}>{s}</span>)}
            </div>
          </div>
        )}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
          {f.subdomains.slice(0, 20).map((s, i) => <span key={i} style={{ fontSize: '11px', padding: '3px 8px', background: 'var(--bg-surface-2)', color: 'var(--text-secondary)', border: '1px solid var(--border)', borderRadius: '8px' }}>{s}</span>)}
        </div>
      </div>
    );
  }

  if (f.source === 'Gravatar' && f.found) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
        {f.avatarUrl && <img src={f.avatarUrl} alt="Gravatar" style={{ width: '56px', height: '56px', borderRadius: '50%', border: '2px solid var(--border-strong)' }} />}
        <div>
          {f.displayName && <div style={{ fontWeight: 600, fontSize: '15px' }}>{f.displayName}</div>}
          {f.currentLocation && <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>📍 {f.currentLocation}</div>}
          {f.accounts?.length > 0 && <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '4px' }}>{f.accounts.length} linked account(s)</div>}
        </div>
      </div>
    );
  }

  if (f.source === 'EmailRep.io') {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))', gap: '8px' }}>
        {[
          ['Reputation', f.reputation, ['high','good'].includes(f.reputation) ? 'var(--accent-green)' : 'var(--accent-rose)'],
          ['Suspicious', f.suspicious ? 'YES ⚠️' : 'No', f.suspicious ? 'var(--accent-rose)' : 'var(--accent-green)'],
          ['Cred. Leaked', f.details?.credentialLeaked ? 'YES' : 'No', f.details?.credentialLeaked ? 'var(--accent-rose)' : 'var(--accent-green)'],
          ['Spoofable', f.details?.spoofable ? 'YES' : 'No', f.details?.spoofable ? 'var(--accent-amber)' : 'var(--accent-green)'],
          ['Profiles', f.details?.profiles?.length || 0, 'var(--text-primary)'],
          ['References', f.references || 0, 'var(--text-primary)'],
        ].map(([lbl, val, color]) => (
          <div key={lbl} style={{ background: 'var(--bg-surface-2)', borderRadius: 'var(--r-sm)', padding: '10px 12px', border: '1px solid var(--border)' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{lbl}</div>
            <div style={{ fontSize: '16px', fontWeight: 700, color }}>{val}</div>
          </div>
        ))}
      </div>
    );
  }

  if (f.source === 'Paste Site Search' && f.pastes?.length > 0) {
    return (
      <div>
        {f.pastes.map((p, i) => (
          <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', background: 'var(--bg-surface-2)', borderRadius: 'var(--r-sm)', marginBottom: '6px', border: '1px solid var(--border)' }}>
            <a href={p.url} target="_blank" rel="noreferrer" style={{ color: 'var(--accent-rose)', fontSize: '13px', textDecoration: 'none' }}>{p.url}</a>
            <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{p.date || 'Unknown date'}</span>
          </div>
        ))}
      </div>
    );
  }

  if (f.source === 'GitHub' && (f.usersByEmail?.length > 0 || f.exposedRepos?.length > 0)) {
    return (
      <div>
        {f.usersByEmail?.length > 0 && (
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '8px' }}>GitHub Profiles Linked to Email</div>
            {f.usersByEmail.map((u, i) => (
              <a key={i} href={u.profileUrl} target="_blank" rel="noreferrer" className="platform-tag found" style={{ marginRight: '6px', marginBottom: '6px' }}>
                🐙 {u.login}
              </a>
            ))}
          </div>
        )}
        {f.exposedRepos?.length > 0 && (
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', marginBottom: '8px' }}>Repos with Commits from this Email ({f.commitCount} commits)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {f.exposedRepos.map((r, i) => <span key={i} className="chip chip-cyan">{r}</span>)}
            </div>
          </div>
        )}
      </div>
    );
  }

  return null;
}

/* ── Remediation Tab ── */
function RemediationTab({ remediationSteps }) {
  if (!remediationSteps.length) {
    return (
      <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
        <div style={{ fontSize: '40px', marginBottom: '12px' }}>✅</div>
        <p>No high-priority remediation steps needed.</p>
      </div>
    );
  }

  const bySource = remediationSteps.reduce((acc, r) => {
    if (!acc[r.source]) acc[r.source] = [];
    acc[r.source].push(r.step);
    return acc;
  }, {});

  return (
    <div>
      <div style={{ background: 'rgba(16,185,129,.06)', border: '1px solid rgba(16,185,129,.2)', borderRadius: 'var(--r-md)', padding: '14px 16px', marginBottom: '20px' }}>
        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>
          🛡️ Below are actionable steps to reduce your digital attack surface. Start with the highest-risk sources first.
          Total: <strong style={{ color: 'var(--accent-green)' }}>{remediationSteps.length} actions</strong> across {Object.keys(bySource).length} sources.
        </p>
      </div>

      {Object.entries(bySource).map(([source, steps], i) => (
        <div key={i} style={{ background: 'var(--bg-surface)', border: '1px solid var(--border)', borderRadius: 'var(--r-lg)', padding: '20px', marginBottom: '14px' }}>
          <h3 style={{ fontSize: '15px', fontWeight: 700, color: 'var(--accent-green)', marginBottom: '14px' }}>🛡️ {source}</h3>
          {steps.map((step, j) => (
            <div key={j} style={{ display: 'flex', gap: '10px', marginBottom: '10px', alignItems: 'flex-start' }}>
              <span style={{
                background: 'var(--grad-purple)', color: 'white', width: '22px', height: '22px',
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '11px', fontWeight: 700, flexShrink: 0,
              }}>{j + 1}</span>
              <span style={{ fontSize: '13px', color: 'var(--text-secondary)', lineHeight: 1.65 }}>{step}</span>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
