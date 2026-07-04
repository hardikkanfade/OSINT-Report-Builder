'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import ScanForm from '@/components/ScanForm';
import ScanProgress from '@/components/ScanProgress';
import ReportViewer from '@/components/ReportViewer';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function ScanPage() {
  const [state,      setState]      = useState('form'); // form | scanning | results | error
  const [report,     setReport]     = useState(null);
  const [error,      setError]      = useState(null);
  const [scanInput,  setScanInput]  = useState(null);

  const handleScan = useCallback(async (formData) => {
    setScanInput(formData);
    setState('scanning');
    setError(null);

    try {
      const response = await fetch(`${API_URL}/api/scan`, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || `HTTP ${response.status} — ${response.statusText}`);
      }

      setReport(data);
      setState('results');
    } catch (err) {
      setError(err.message);
      setState('error');
    }
  }, []);

  const reset = () => {
    setState('form');
    setReport(null);
    setError(null);
    setScanInput(null);
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
      {/* Navbar */}
      <nav className="navbar">
        <Link href="/" style={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}>
          <span style={{ fontSize: '20px' }}>🔍</span>
          <span style={{ fontWeight: 800, fontSize: '17px', color: 'var(--text-primary)' }}>
            OSINT<span className="text-gradient">Report</span>
          </span>
        </Link>
        <div style={{ display: 'flex', gap: '8px' }}>
          {(state === 'results' || state === 'error') && (
            <button className="btn-secondary" style={{ padding: '8px 16px', fontSize: '13px' }} onClick={reset}>
              ← New Scan
            </button>
          )}
        </div>
      </nav>

      <main style={{
        padding: '40px 24px',
        maxWidth: state === 'results' ? '1000px' : '700px',
        margin: '0 auto',
      }}>
        {state === 'form' && (
          <ScanForm onScan={handleScan} />
        )}

        {state === 'scanning' && (
          <ScanProgress input={scanInput} />
        )}

        {state === 'results' && report && (
          <ReportViewer report={report} onNewScan={reset} />
        )}

        {state === 'error' && (
          <div className="glass anim-fade-up" style={{ padding: '48px 32px', textAlign: 'center' }}>
            <div style={{ fontSize: '52px', marginBottom: '18px' }}>⚠️</div>
            <h2 style={{ fontSize: '22px', fontWeight: 800, marginBottom: '12px', color: 'var(--accent-rose)' }}>Scan Failed</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '8px', fontSize: '14px', fontFamily: 'JetBrains Mono, monospace' }}>
              {error}
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginBottom: '28px', lineHeight: 1.6 }}>
              Make sure the backend is running on port 5000.<br />
              Run: <code style={{ color: 'var(--accent-cyan)', fontSize: '12px' }}>cd backend && npm start</code>
            </p>
            <button className="btn-primary" onClick={reset}>← Try Again</button>
          </div>
        )}
      </main>
    </div>
  );
}
