const axios = require('axios');
const logger = require('../utils/logger');

/**
 * Hunter.io service for email verification and domain intelligence.
 * Free tier: 25 searches/month. Key required.
 */
class HunterService {
  async verifyEmail(email) {
    const apiKey = process.env.HUNTER_API_KEY;
    if (!apiKey) {
      return {
        source:      'Hunter.io',
        category:    'Email Intelligence',
        icon:        '🎯',
        email,
        error:       'Hunter.io API key not configured',
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Hunter.io API not configured — email verification skipped',
        remediation: [],
      };
    }
    try {
      logger.info(`[Hunter] Verifying email: ${email}`);
      const response = await axios.get('https://api.hunter.io/v2/email-verifier', {
        params:  { email, api_key: apiKey },
        timeout: 10000,
      });
      const d = response.data?.data || {};
      const riskScore = d.result === 'deliverable' ? 3 : 1;
      return {
        source:      'Hunter.io',
        category:    'Email Intelligence',
        icon:        '🎯',
        email,
        result:      d.result,
        score:       d.score,
        gibberish:   d.gibberish,
        disposable:  d.disposable,
        webmail:     d.webmail,
        mxRecords:   d.mx_records,
        smtpServer:  d.smtp_server,
        smtpCheck:   d.smtp_check,
        riskScore,
        riskLevel:   'LOW',
        summary:     `Email verification: ${d.result} (confidence: ${d.score}/100)${d.disposable ? ' — disposable address' : ''}`,
        remediation: [],
      };
    } catch (error) {
      logger.warn(`[Hunter] Error: ${error.message}`);
      return {
        source:      'Hunter.io',
        category:    'Email Intelligence',
        icon:        '⚠️',
        email,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Hunter.io verification failed',
        remediation: [],
      };
    }
  }
}

/**
 * Shodan service for internet-exposed infrastructure tied to a domain.
 * Requires SHODAN_API_KEY.
 */
class ShodanService {
  async searchByDomain(domain) {
    const apiKey = process.env.SHODAN_API_KEY;
    if (!apiKey) {
      return {
        source:      'Shodan',
        category:    'Domain & Infrastructure',
        icon:        '🛡️',
        domain,
        error:       'Shodan API key not configured',
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Shodan API not configured — infrastructure scan skipped',
        remediation: [],
      };
    }
    try {
      logger.info(`[Shodan] Scanning internet exposure for: ${domain}`);
      const response = await axios.get('https://api.shodan.io/shodan/host/search', {
        params:  { query: `hostname:${domain}`, key: apiKey },
        timeout: 10000,
      });
      const results    = response.data?.matches || [];
      const openPorts  = [...new Set(results.map(r => r.port).filter(Boolean))].sort((a, b) => a - b);
      const riskyPorts = openPorts.filter(p =>
        [21, 22, 23, 25, 110, 143, 3306, 3389, 5432, 5900, 6379, 8080, 8443, 27017].includes(p)
      );
      const exposed = results.map(r => ({
        ip:        r.ip_str,
        port:      r.port,
        transport: r.transport,
        product:   r.product,
        version:   r.version,
        org:       r.org,
        country:   r.location?.country_name,
      })).slice(0, 10);

      const riskScore = riskyPorts.length > 3 ? 9 : riskyPorts.length > 0 ? 7 : results.length > 0 ? 4 : 0;

      return {
        source:          'Shodan',
        category:        'Domain & Infrastructure',
        icon:            '🛡️',
        domain,
        hostsFound:      results.length,
        openPorts,
        riskyPorts,
        exposedServices: exposed,
        riskScore,
        riskLevel:       riskScore >= 9 ? 'CRITICAL' : riskScore >= 7 ? 'HIGH' : riskScore >= 4 ? 'MEDIUM' : 'LOW',
        summary:         results.length > 0
          ? `${results.length} internet-exposed host${results.length > 1 ? 's' : ''} found | Ports: ${openPorts.join(', ')}` +
            (riskyPorts.length > 0 ? ` | ⚠️ ${riskyPorts.length} risky port${riskyPorts.length > 1 ? 's' : ''}: ${riskyPorts.join(', ')}` : '')
          : `No internet-exposed hosts found for ${domain}`,
        remediation: riskyPorts.length > 0 ? [
          'Close unnecessary open ports via firewall rules',
          'Ensure all exposed services require authentication',
          `Port ${riskyPorts[0]} (${this._portName(riskyPorts[0])}) should be firewalled from public internet`,
          'Use a VPN or bastion host for administrative access',
        ] : [],
      };
    } catch (error) {
      logger.warn(`[Shodan] Error: ${error.message}`);
      return {
        source:      'Shodan',
        category:    'Domain & Infrastructure',
        icon:        '⚠️',
        domain,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Shodan infrastructure scan failed',
        remediation: [],
      };
    }
  }

  _portName(port) {
    const names = { 21: 'FTP', 22: 'SSH', 23: 'Telnet', 25: 'SMTP', 3306: 'MySQL', 3389: 'RDP', 5432: 'PostgreSQL', 5900: 'VNC', 6379: 'Redis', 27017: 'MongoDB' };
    return names[port] || `Port ${port}`;
  }
}

module.exports = {
  hunter: new HunterService(),
  shodan: new ShodanService(),
};
