const logger = require('../utils/logger');

/**
 * HTML Report Generator.
 * Produces a self-contained, styled HTML report from aggregated OSINT data.
 */
class ReportGenerator {
  generateHTML(report) {
    logger.info(`[Report] Generating HTML report for ${report.subject.email}`);

    const {
      subject, overallRiskScore, overallRiskLevel,
      allFindings, remediationSteps, attackSurface, timestamp,
    } = report;

    const riskColors = {
      CRITICAL: '#ff1744', HIGH: '#ff6d00', MEDIUM: '#ffd600', LOW: '#00e676',
    };
    const riskColor = riskColors[overallRiskLevel] || '#00e676';

    const statsHTML = [
      ['Overall Risk', `<span style="color:${riskColor};font-size:20px;font-weight:900">${overallRiskLevel}</span>`],
      ['Risk Score', `${overallRiskScore}/10`],
      ['Sources Checked', allFindings.length],
      ['Breaches Found', attackSurface.breachesFound],
      ['Social Profiles', attackSurface.socialProfilesFound],
      ['Paste Results', attackSurface.pasteResults],
    ].map(([label, value]) => `
      <div style="background:#0d0d1a;border:1px solid #1a1a3e;padding:16px 20px;border-radius:8px;text-align:center;min-width:110px">
        <div style="font-size:22px;font-weight:900;color:#e0e0ff">${value}</div>
        <div style="font-size:11px;color:#666;margin-top:4px;text-transform:uppercase;letter-spacing:.06em">${label}</div>
      </div>`).join('');

    const findingsHTML = allFindings.map(f => {
      const score = f.riskScore || 0;
      const fc = score >= 9 ? '#ff1744' : score >= 7 ? '#ff6d00' : score >= 4 ? '#ffd600' : '#00e676';

      let detailsHTML = '';
      if (f.source === 'HaveIBeenPwned' && f.breaches?.length > 0) {
        detailsHTML = '<ul>' + f.breaches.map(b =>
          `<li><strong>${b.title}</strong> (${b.date}) — ${b.dataClasses?.join(', ')}</li>`
        ).join('') + '</ul>';
      } else if (f.source === 'Username Probe' && f.found?.length > 0) {
        detailsHTML = '<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">' +
          f.found.map(p => `<a href="${p.url}" style="background:#1a1a3e;color:#a855f7;padding:4px 10px;border-radius:20px;text-decoration:none;font-size:12px;border:1px solid #3a1a6e">${p.name}</a>`
          ).join('') + '</div>';
      } else if (f.source === 'Google Search' && f.results?.length > 0) {
        detailsHTML = f.results.slice(0, 5).map(r =>
          `<div style="margin-bottom:10px"><a href="${r.url}" style="color:#06b6d4;font-size:13px">${r.title}</a><p style="color:#888;font-size:12px;margin:2px 0">${r.snippet}</p></div>`
        ).join('');
      } else if (f.source === 'Certificate Transparency' && f.subdomains?.length > 0) {
        detailsHTML = '<div style="display:flex;flex-wrap:wrap;gap:5px">' +
          f.subdomains.slice(0, 15).map(s => `<span style="background:#111128;color:#9090b0;padding:3px 8px;border-radius:10px;font-size:11px">${s}</span>`
          ).join('') + '</div>';
      } else if (f.source === 'Gravatar' && f.avatarUrl) {
        detailsHTML = `<img src="${f.avatarUrl}" style="width:60px;height:60px;border-radius:50%;border:2px solid #2a1a4e" alt="Gravatar">`;
        if (f.displayName) detailsHTML += `<p style="color:#c0c0e0;font-size:13px;margin-top:8px">${f.displayName}</p>`;
      }

      const remHTML = f.remediation?.length > 0 ? `
        <div style="background:#0a2a0a;border-left:3px solid #00e676;padding:12px;margin-top:12px;border-radius:4px">
          <strong style="color:#00e676;font-size:12px">🛡️ REMEDIATION</strong>
          <ul style="margin:8px 0 0 18px">${f.remediation.map(r => `<li style="color:#aaa;font-size:12px;margin:3px 0">${r}</li>`).join('')}</ul>
        </div>` : '';

      return `
        <div style="background:#0d0d1a;border:1px solid #1a1a3e;border-left:4px solid ${fc};padding:18px;margin-bottom:14px;border-radius:8px">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
            <h3 style="color:#e0e0ff;font-size:15px">${f.icon || '🔍'} ${f.source}</h3>
            <div style="display:flex;gap:6px;align-items:center">
              <span style="background:#1a1a3e;color:#666;font-size:11px;padding:2px 7px;border-radius:10px">${f.category || ''}</span>
              <span style="background:${fc}22;color:${fc};border:1px solid ${fc}44;font-size:12px;font-weight:700;padding:3px 10px;border-radius:12px">Risk ${score}/10</span>
            </div>
          </div>
          <p style="color:#9090b0;font-size:13px;margin-bottom:8px">${f.summary || ''}</p>
          ${detailsHTML}
          ${remHTML}
        </div>`;
    }).join('');

    const remStepsHTML = remediationSteps.slice(0, 20).map((r, i) => `
      <div style="display:flex;gap:12px;margin-bottom:12px;align-items:flex-start">
        <span style="background:linear-gradient(135deg,#7c3aed,#4f46e5);color:white;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0">${i + 1}</span>
        <div>
          <span style="color:#555;font-size:11px">${r.source}</span>
          <p style="color:#c0c0e0;font-size:13px;margin:2px 0">${r.step}</p>
        </div>
      </div>`).join('');

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>OSINT Report — ${subject.name}</title>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;800;900&display=swap');
    * { margin:0;padding:0;box-sizing:border-box }
    body { font-family:'Inter',Arial,sans-serif;background:#070711;color:#c0c0e0;padding:30px;line-height:1.6 }
    a { color:#7c3aed } ul { margin-left:18px } li { margin:4px 0;font-size:13px;color:#aaa }
    h2 { color:#e0e0ff;margin-bottom:16px;font-size:18px;display:flex;align-items:center;gap:8px }
    @media (max-width:600px) { body { padding:16px } }
  </style>
</head>
<body>
  <div style="max-width:900px;margin:0 auto">
    <!-- Header -->
    <div style="background:linear-gradient(135deg,#1a0533,#0d1a33);padding:28px;border-radius:12px;margin-bottom:20px;border:1px solid #2a1a4e">
      <h1 style="color:white;font-size:22px;margin-bottom:6px">🔍 OSINT Exposure Report</h1>
      <p style="color:#666;font-size:12px">Generated: ${new Date(timestamp).toLocaleString()} | Subject: ${subject.name} &lt;${subject.email}&gt;${subject.city ? ` | ${subject.city}` : ''}</p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:20px">${statsHTML}</div>
    </div>

    <!-- Risk Summary -->
    <div style="background:${riskColor}11;border:1px solid ${riskColor}44;border-radius:10px;padding:18px 22px;margin-bottom:20px">
      <div style="display:flex;align-items:center;gap:14px">
        <div style="color:${riskColor};font-size:36px;font-weight:900">${overallRiskLevel}</div>
        <div>
          <div style="font-size:14px;font-weight:700;color:${riskColor}">Overall Risk Level</div>
          <div style="font-size:13px;color:#666">Composite score: ${overallRiskScore}/10 across ${allFindings.length} data sources</div>
        </div>
      </div>
    </div>

    <!-- Findings -->
    <div style="margin-bottom:20px">
      <h2>📊 Detailed Findings</h2>
      ${findingsHTML}
    </div>

    <!-- Remediation -->
    <div style="background:#0d0d1a;border:1px solid #1a1a3e;padding:24px;border-radius:12px;margin-bottom:20px">
      <h2>🛡️ Remediation Roadmap</h2>
      ${remStepsHTML}
    </div>

    <!-- Footer -->
    <div style="text-align:center;color:#333;font-size:11px;padding:20px 0;border-top:1px solid #1a1a3e;margin-top:10px">
      This report contains publicly available information only. Generated by OSINT Report Builder.<br>
      For personal use only — use responsibly and in accordance with applicable laws.
    </div>
  </div>
</body>
</html>`;
  }
}

module.exports = new ReportGenerator();
