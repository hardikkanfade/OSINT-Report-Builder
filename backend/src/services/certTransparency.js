const axios = require('axios');
const logger = require('../utils/logger');
const { REMEDIATION } = require('../config/constants');

/**
 * Certificate Transparency service using crt.sh.
 * Finds all SSL/TLS certificates issued for a domain — reveals subdomains and historical infrastructure.
 */
class CertTransparencyService {
  async searchByDomain(domain) {
    try {
      logger.info(`[CRT] Certificate transparency search for: ${domain}`);

      const response = await axios.get('https://crt.sh/', {
        params:  { q: `%.${domain}`, output: 'json' },
        timeout: 10000,
        headers: { Accept: 'application/json', 'User-Agent': 'OSINT-Report-Builder/1.0' },
      });

      const certs = Array.isArray(response.data) ? response.data : [];

      // Extract unique, valid subdomains
      const rawNames = certs.flatMap(c => (c.name_value || '').split('\n'));
      const subdomains = [
        ...new Set(
          rawNames
            .map(n => n.trim().toLowerCase())
            .filter(n =>
              n && n.includes(domain) &&
              !n.startsWith('*') &&
              n !== domain
            )
        ),
      ].slice(0, 50);

      // Flag sensitive-sounding subdomains
      const sensitiveKeywords = [
        'admin', 'mail', 'dev', 'staging', 'vpn', 'internal', 'api', 'db',
        'portal', 'old', 'test', 'beta', 'login', 'manage', 'owa', 'webmail',
        'ftp', 'secure', 'private', 'corp', 'intranet', 'dashboard',
      ];
      const sensitiveSubdomains = subdomains.filter(s =>
        sensitiveKeywords.some(kw => s.split('.')[0].includes(kw))
      );

      const uniqueIssuers = [...new Set(certs.map(c => c.issuer_name).filter(Boolean))].slice(0, 5);

      const riskScore =
        sensitiveSubdomains.length > 3 ? 7
        : sensitiveSubdomains.length > 0 ? 5
        : subdomains.length > 20        ? 4
        : subdomains.length > 0         ? 2
        : 0;

      return {
        source:              'Certificate Transparency',
        category:            'Domain & Infrastructure',
        icon:                '🔒',
        domain,
        totalCerts:          certs.length,
        subdomains,
        sensitiveSubdomains,
        uniqueIssuers,
        riskScore,
        riskLevel:           riskScore >= 7 ? 'HIGH' : riskScore >= 4 ? 'MEDIUM' : riskScore > 0 ? 'LOW' : 'LOW',
        summary:             `${certs.length} certificates found → ${subdomains.length} subdomains discovered` +
                             (sensitiveSubdomains.length > 0
                               ? ` (${sensitiveSubdomains.length} sensitive: ${sensitiveSubdomains.slice(0, 3).join(', ')})`
                               : ''),
        remediation:         sensitiveSubdomains.length > 0 ? REMEDIATION.CertificateTransparency : [],
      };

    } catch (error) {
      logger.warn(`[CRT] Failed for ${domain}: ${error.message}`);
      return {
        source:      'Certificate Transparency',
        category:    'Domain & Infrastructure',
        icon:        '🔒',
        domain,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     `Certificate transparency search failed for ${domain}`,
        remediation: [],
      };
    }
  }

  async searchByEmail(email) {
    try {
      const response = await axios.get('https://crt.sh/', {
        params:  { q: email, output: 'json' },
        timeout: 8000,
      });
      const certs = Array.isArray(response.data) ? response.data : [];
      const domains = [...new Set(certs.map(c => c.common_name).filter(Boolean))].slice(0, 20);

      const riskScore = certs.length > 0 ? 3 : 0;
      return {
        source:      'Certificate Transparency',
        category:    'Domain & Infrastructure',
        icon:        '🔒',
        emailInCerts:certs.length > 0,
        domainsFound:domains,
        certCount:   certs.length,
        riskScore,
        riskLevel:   riskScore > 0 ? 'LOW' : 'LOW',
        summary:     certs.length > 0
          ? `Email found in ${certs.length} SSL certificate records — associated with ${domains.length} domain${domains.length !== 1 ? 's' : ''}`
          : 'Email not found in certificate transparency logs',
        remediation: [],
      };
    } catch {
      return {
        source:      'Certificate Transparency',
        category:    'Domain & Infrastructure',
        icon:        '🔒',
        emailInCerts:false,
        domainsFound:[],
        certCount:   0,
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     'Certificate transparency email search failed',
        remediation: [],
      };
    }
  }
}

module.exports = new CertTransparencyService();
