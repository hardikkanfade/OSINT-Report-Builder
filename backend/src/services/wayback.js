const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS } = require('../config/constants');

/**
 * Wayback Machine (archive.org) service.
 * Checks how many snapshots exist for a domain and provides the latest one.
 */
class WaybackService {
  async check(domain) {
    try {
      logger.info(`[Wayback] Checking archive snapshots for: ${domain}`);

      const [availResp, cdxResp] = await Promise.allSettled([
        axios.get('http://archive.org/wayback/available', {
          params:  { url: domain },
          timeout: API_TIMEOUTS.WAYBACK,
        }),
        axios.get('http://web.archive.org/cdx/search/cdx', {
          params:  { url: `${domain}/*`, output: 'json', limit: 1, showNumPages: true },
          timeout: API_TIMEOUTS.WAYBACK,
        }),
      ]);

      const snapshot = availResp.status === 'fulfilled'
        ? availResp.value.data?.archived_snapshots?.closest
        : null;

      const snapshotCount = cdxResp.status === 'fulfilled'
        ? parseInt(cdxResp.value.data) || 0
        : 0;

      if (!snapshot?.available && snapshotCount === 0) {
        return {
          source:         'Wayback Machine',
          category:       'Historical Data',
          icon:           '🕰️',
          domain,
          found:          false,
          snapshotCount:  0,
          riskScore:      0,
          riskLevel:      'LOW',
          summary:        `No archived snapshots found for ${domain}`,
          remediation:    [],
        };
      }

      const riskScore = snapshotCount > 500 ? 5 : snapshotCount > 50 ? 4 : snapshotCount > 0 ? 2 : 1;

      return {
        source:         'Wayback Machine',
        category:       'Historical Data',
        icon:           '🕰️',
        domain,
        found:          true,
        latestSnapshot: snapshot?.url || null,
        latestDate:     snapshot?.timestamp
          ? `${snapshot.timestamp.substring(0, 4)}-${snapshot.timestamp.substring(4, 6)}-${snapshot.timestamp.substring(6, 8)}`
          : null,
        snapshotCount,
        archiveUrl:     `https://web.archive.org/web/*/${domain}`,
        riskScore,
        riskLevel:      riskScore >= 4 ? 'MEDIUM' : 'LOW',
        summary:        `${snapshotCount.toLocaleString()} archived snapshots found — old versions of the site may still expose personal data`,
        remediation: [
          'Request removal of specific snapshots at archive.org/remove-content',
          'Add a Disallow rule to robots.txt to prevent future archiving',
          'Contact archive.org directly to remove entire site from their index',
        ],
      };
    } catch (error) {
      logger.warn(`[Wayback] Error for ${domain}: ${error.message}`);
      return {
        source:      'Wayback Machine',
        category:    'Historical Data',
        icon:        '🕰️',
        domain,
        found:       false,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     'Wayback Machine check failed',
        remediation: [],
      };
    }
  }
}

module.exports = new WaybackService();
