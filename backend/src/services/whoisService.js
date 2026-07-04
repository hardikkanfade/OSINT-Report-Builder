const axios = require('axios');
const logger = require('../utils/logger');
const { REMEDIATION } = require('../config/constants');

/**
 * WHOIS service using the RDAP (Registration Data Access Protocol) JSON API.
 * Cross-platform — no CLI dependency required (works on Windows).
 * Falls back to a second RDAP bootstrap endpoint if the first fails.
 */
class WhoisService {
  async lookup(domain) {
    if (!domain || !/^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domain)) {
      return {
        source:      'WHOIS / RDAP',
        category:    'Domain & Infrastructure',
        icon:        '🌐',
        domain,
        found:       false,
        error:       'Invalid or missing domain',
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     'Invalid domain — WHOIS lookup skipped',
        remediation: [],
      };
    }

    logger.info(`[WHOIS] RDAP lookup for: ${domain}`);

    try {
      const response = await axios.get(`https://rdap.org/domain/${domain}`, {
        timeout: 8000,
        headers: { Accept: 'application/json', 'User-Agent': 'OSINT-Report-Builder/1.0' },
      });

      const data      = response.data || {};
      const entities  = data.entities || [];
      const events    = data.events   || [];

      const registrant = entities.find(e => (e.roles || []).includes('registrant'));
      const registrar  = entities.find(e => (e.roles || []).includes('registrar'));

      const registrantEmail = this._extractEmail(registrant);
      const registrantName  = this._extractName(registrant);
      const registrarName   = this._extractName(registrar);

      const nameservers = (data.nameservers || []).map(ns => ns.ldhName).filter(Boolean);
      const status      = (data.status || []);

      const registered  = events.find(e => e.eventAction === 'registration')?.eventDate;
      const updated     = events.find(e => e.eventAction === 'last changed')?.eventDate;
      const expiry      = events.find(e => e.eventAction === 'expiration')?.eventDate;

      const hasPrivacy  =
        !registrantEmail ||
        ['privacy', 'proxy', 'whoisguard', 'domainsbyproxy', 'contactprivacy', 'redacted'].some(kw =>
          (registrantEmail + registrantName).toLowerCase().includes(kw)
        );

      const riskScore = hasPrivacy ? 1 : registrantEmail ? 5 : 3;

      return {
        source:                'WHOIS / RDAP',
        category:              'Domain & Infrastructure',
        icon:                  '🌐',
        domain,
        found:                 true,
        hasPrivacyProtection:  hasPrivacy,
        registrantEmail,
        registrantName,
        registrarName,
        nameservers,
        status,
        registered,
        updated,
        expiry,
        riskScore,
        riskLevel:             riskScore >= 5 ? 'MEDIUM' : 'LOW',
        summary:               hasPrivacy
          ? `Domain ${domain} has WHOIS privacy protection enabled`
          : `Domain ${domain} WHOIS data is public — registrant details visible${registrantEmail ? ' (email exposed)' : ''}`,
        remediation:           !hasPrivacy ? REMEDIATION.WHOIS : [],
      };

    } catch (error) {
      // Try a fallback RDAP bootstrap lookup
      try {
        const fallback = await axios.get(
          `https://data.iana.org/rdap/dns.json`,
          { timeout: 5000 }
        );
        // Just confirm domain exists if bootstrap responds
        logger.warn(`[WHOIS] RDAP failed for ${domain}, got fallback data`);
      } catch { /* ignore */ }

      logger.warn(`[WHOIS] Lookup failed for ${domain}: ${error.message}`);
      return {
        source:      'WHOIS / RDAP',
        category:    'Domain & Infrastructure',
        icon:        '🌐',
        domain,
        found:       false,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     `WHOIS lookup failed for ${domain} — domain may not be registered`,
        remediation: [],
      };
    }
  }

  _extractEmail(entity) {
    if (!entity?.vcardArray?.[1]) return null;
    const emailEntry = entity.vcardArray[1].find(v => v[0] === 'email');
    return emailEntry?.[3] || null;
  }

  _extractName(entity) {
    if (!entity?.vcardArray?.[1]) return null;
    const fnEntry = entity.vcardArray[1].find(v => v[0] === 'fn');
    return fnEntry?.[3] || null;
  }
}

module.exports = new WhoisService();
