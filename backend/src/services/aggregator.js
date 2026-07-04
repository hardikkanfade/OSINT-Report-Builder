const logger = require('../utils/logger');

/**
 * Results aggregator.
 * Takes all source results, computes risk scores, deduplicates remediation steps,
 * and returns a structured report object.
 */
class Aggregator {
  aggregate(results, input) {
    logger.info(`[Aggregator] Aggregating ${results.length} source results`);

    // Filter out null/undefined results
    const valid = results.filter(r => r != null);

    // Compute overall risk score using weighted average + critical boost
    const scores = valid.map(r => r.riskScore || 0).filter(s => s > 0);

    let overallRiskScore = 0;
    if (scores.length > 0) {
      const avg       = scores.reduce((a, b) => a + b, 0) / scores.length;
      const maxScore  = Math.max(...scores);
      const critCount = scores.filter(s => s >= 9).length;
      const highCount = scores.filter(s => s >= 7 && s < 9).length;

      // Weighted: 60% max, 40% avg, +0.5 per critical finding
      overallRiskScore = Math.min(10,
        Math.round(maxScore * 0.6 + avg * 0.4 + critCount * 0.5 + highCount * 0.25)
      );
    }

    const overallRiskLevel =
      overallRiskScore >= 9 ? 'CRITICAL' :
      overallRiskScore >= 7 ? 'HIGH'     :
      overallRiskScore >= 4 ? 'MEDIUM'   : 'LOW';

    // Group by risk level
    const criticalFindings = valid.filter(r => (r.riskScore || 0) >= 9);
    const highFindings     = valid.filter(r => (r.riskScore || 0) >= 7 && (r.riskScore || 0) < 9);
    const mediumFindings   = valid.filter(r => (r.riskScore || 0) >= 4 && (r.riskScore || 0) < 7);
    const lowFindings      = valid.filter(r => (r.riskScore || 0) > 0 && (r.riskScore || 0) < 4);
    const noRiskFindings   = valid.filter(r => (r.riskScore || 0) === 0);

    // Attack surface summary
    const hibpResult     = valid.find(r => r.source === 'HaveIBeenPwned');
    const probeResult    = valid.find(r => r.source === 'Username Probe');
    const pasteResult    = valid.find(r => r.source === 'Paste Site Search');
    const githubResult   = valid.find(r => r.source === 'GitHub');
    const gravatarResult = valid.find(r => r.source === 'Gravatar');

    const attackSurface = {
      breachesFound:        hibpResult?.breachCount   || 0,
      passwordBreached:     hibpResult?.hasPasswordBreach || false,
      socialProfilesFound:  probeResult?.foundCount   || 0,
      pasteResults:         pasteResult?.pastesFound  || 0,
      githubCommits:        githubResult?.commitCount || 0,
      gravatarProfile:      gravatarResult?.found     || false,
      totalSourcesChecked:  valid.length,
    };

    // Collect and deduplicate remediation steps
    const allRemediation = [];
    valid.forEach(r => {
      (r.remediation || []).forEach(step => {
        if (!allRemediation.find(x => x.step === step)) {
          allRemediation.push({ source: r.source, step, priority: r.riskScore || 0 });
        }
      });
    });
    // Sort by priority (highest risk source first)
    allRemediation.sort((a, b) => b.priority - a.priority);

    return {
      timestamp:         new Date().toISOString(),
      subject: {
        name:     input.name,
        email:    input.email,
        city:     input.city,
        username: input.username,
        company:  input.company,
      },
      overallRiskScore,
      overallRiskLevel,
      totalSourcesChecked: valid.length,
      criticalFindings,
      highFindings,
      mediumFindings,
      lowFindings,
      noRiskFindings,
      allFindings:       valid.sort((a, b) => (b.riskScore || 0) - (a.riskScore || 0)),
      attackSurface,
      remediationSteps:  allRemediation,
    };
  }
}

module.exports = new Aggregator();
