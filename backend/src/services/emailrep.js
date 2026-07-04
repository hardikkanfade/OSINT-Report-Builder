const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * EmailRep.io service.
 * Returns email reputation, spam flags, breach history, profile count, and spoofability.
 * Free tier: 1000 requests/day (no key needed). Key increases limits.
 */
class EmailRepService {
  async check(email) {
    try {
      logger.info(`[EmailRep] Checking reputation for: ${email}`);

      const headers = { 'User-Agent': 'OSINT-Report-Builder/1.0' };
      if (process.env.EMAILREP_API_KEY) headers['Key'] = process.env.EMAILREP_API_KEY;

      const response = await axios.get(
        `https://emailrep.io/${encodeURIComponent(email)}`,
        { headers, timeout: API_TIMEOUTS.EMAILREP }
      );

      const data    = response.data   || {};
      const details = data.details   || {};

      const riskScore =
        data.suspicious                    ? 8
        : details.malicious_activity_recent? 9
        : details.credential_leaked_recent ? 8
        : details.credential_leaked        ? 6
        : details.blacklisted              ? 7
        : details.spam                     ? 5
        : details.data_breach              ? 5
        : (details.profiles?.length || 0) > 10 ? 4
        : 2;

      return {
        source:      'EmailRep.io',
        category:    'Email Intelligence',
        icon:        '📧',
        email,
        reputation:  data.reputation,
        suspicious:  data.suspicious,
        references:  data.references || 0,
        details: {
          blacklisted:              details.blacklisted,
          maliciousActivity:        details.malicious_activity,
          maliciousActivityRecent:  details.malicious_activity_recent,
          credentialLeaked:         details.credential_leaked,
          credentialLeakedRecent:   details.credential_leaked_recent,
          dataBreached:             details.data_breach,
          firstSeen:                details.first_seen,
          lastSeen:                 details.last_seen,
          domainExists:             details.domain_exists,
          domainReputation:         details.domain_reputation,
          profiles:                 details.profiles || [],
          spam:                     details.spam,
          freeProvider:             details.free_provider,
          disposable:               details.disposable,
          deliverable:              details.deliverable,
          acceptAll:                details.accept_all,
          validMx:                  details.valid_mx,
          spoofable:                details.spoofable,
          spfStrict:                details.spf_strict,
          dmarcEnforced:            details.dmarc_enforced,
        },
        riskScore,
        riskLevel:   riskScore >= 9 ? 'CRITICAL' : riskScore >= 7 ? 'HIGH' : riskScore >= 5 ? 'MEDIUM' : 'LOW',
        summary:     [
          `Reputation: ${data.reputation || 'unknown'}`,
          data.suspicious ? '⚠️ SUSPICIOUS' : '✓ Not flagged as suspicious',
          details.credential_leaked ? `⚠️ Credentials previously leaked` : '',
          details.spoofable ? '⚠️ Email domain is spoofable' : '',
          `${details.profiles?.length || 0} known online profiles linked`,
        ].filter(Boolean).join(' · '),
        remediation: riskScore >= 5 ? REMEDIATION.EmailReputation : [],
      };

    } catch (error) {
      if (error.response?.status === 429) {
        logger.warn('[EmailRep] Rate limited — using free tier limit');
      } else {
        logger.warn(`[EmailRep] Error: ${error.message}`);
      }
      return {
        source:      'EmailRep.io',
        category:    'Email Intelligence',
        icon:        '⚠️',
        email,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'EmailRep.io check failed or rate limited',
        remediation: [],
      };
    }
  }
}

module.exports = new EmailRepService();
