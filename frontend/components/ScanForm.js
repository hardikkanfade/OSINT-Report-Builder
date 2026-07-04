'use client';

import { useState } from 'react';

export default function ScanForm({ onScan }) {
  const [values, setValues] = useState({
    name: '', email: '', username: '', city: '', company: '', phone: '',
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const update = (field) => (e) =>
    setValues(v => ({ ...v, [field]: e.target.value }));

  const validate = () => {
    const errs = {};
    if (!values.name.trim() || values.name.trim().length < 2)
      errs.name = 'Full name must be at least 2 characters';
    if (!values.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim()))
      errs.email = 'A valid email address is required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length > 0) return;
    setLoading(true);
    try {
      await onScan(values);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="anim-fade-up">
      {/* Page header */}
      <div style={{ textAlign: 'center', marginBottom: '36px' }}>
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: '8px',
          background: 'rgba(124,58,237,.1)', border: '1px solid rgba(124,58,237,.25)',
          borderRadius: '24px', padding: '6px 16px', fontSize: '13px',
          color: 'var(--accent-purple-lt)', marginBottom: '20px',
        }}>
          🛡️ Secure — data never stored permanently
        </div>
        <h1 style={{ fontSize: 'clamp(26px, 5vw, 40px)', fontWeight: 900, marginBottom: '10px' }}>
          Generate Your{' '}
          <span className="text-gradient">OSINT Report</span>
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '15px', maxWidth: '480px', margin: '0 auto', lineHeight: 1.65 }}>
          Enter your information below. Only name and email are required — more fields improve coverage.
        </p>
      </div>

      {/* Form Card */}
      <form onSubmit={handleSubmit} className="glass-strong" style={{ padding: 'clamp(20px, 4vw, 36px)' }}>
        {/* Required */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--accent-rose)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--accent-rose)', display: 'inline-block' }} />
            Required Fields
          </div>
          <div className="grid-2" style={{ gap: '14px' }}>
            <Field label="Full Name" id="name" placeholder="John Doe" value={values.name} onChange={update('name')} error={errors.name} required autoComplete="name" />
            <Field label="Email Address" id="email" type="email" placeholder="john@example.com" value={values.email} onChange={update('email')} error={errors.email} required autoComplete="email" hint="Used for breach, Gravatar, and email reputation checks" />
          </div>
        </div>

        {/* Optional */}
        <div style={{ marginBottom: '28px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)', letterSpacing: '.1em', textTransform: 'uppercase', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--text-muted)', display: 'inline-block' }} />
            Optional (Improves Coverage)
          </div>
          <div className="grid-2" style={{ gap: '14px' }}>
            <Field label="Username / Handle" id="username" placeholder="johndoe99" value={values.username} onChange={update('username')} hint="Used for 50-platform username probe. Defaults to email prefix" />
            <Field label="City / Location" id="city" placeholder="New York" value={values.city} onChange={update('city')} hint="Improves Google search targeting" />
            <Field label="Company / Employer" id="company" placeholder="Acme Corp" value={values.company} onChange={update('company')} hint="Improves professional profile search coverage" />
            <Field label="Phone Number" id="phone" type="tel" placeholder="+1 555 123 4567" value={values.phone} onChange={update('phone')} hint="Optional — checked against breach data classes" />
          </div>
        </div>

        {/* Privacy notice */}
        <div style={{ background: 'rgba(16,185,129,.05)', border: '1px solid rgba(16,185,129,.15)', borderRadius: 'var(--r-md)', padding: '14px 16px', marginBottom: '22px' }}>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: 1.65 }}>
            🔒 <strong style={{ color: 'var(--accent-green)' }}>Privacy:</strong> Your data is sent only to our backend and queried against public APIs. Results are cached in memory for 24 hours to reduce API usage. No personal data is permanently stored.
          </p>
        </div>

        {/* Submit */}
        <button
          type="submit"
          id="scan-submit-btn"
          className="btn-primary"
          disabled={loading}
          style={{ width: '100%', justifyContent: 'center', padding: '15px', fontSize: '16px' }}
        >
          {loading ? (
            <><span className="anim-spin">⚙️</span> Starting Scan…</>
          ) : (
            '🚀 Generate My OSINT Report'
          )}
        </button>
      </form>
    </div>
  );
}

function Field({ label, id, type = 'text', placeholder, value, onChange, error, hint, required, autoComplete }) {
  return (
    <div className="input-group">
      <label htmlFor={id} className="input-label">
        {label}
        {required && <span style={{ color: 'var(--accent-rose)', marginLeft: '4px' }}>*</span>}
      </label>
      <input
        id={id}
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className={`input ${error ? 'error' : ''}`}
      />
      {hint  && !error && <span className="input-hint">{hint}</span>}
      {error && <span className="input-error">⚠ {error}</span>}
    </div>
  );
}
