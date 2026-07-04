const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * Paste site search service.
 * Searches Pastebin and similar sites via psbdmp.ws (free public API).
 */
class PasteSearchService {
  async search(email, name) {
    logger.info(`[Paste] Searching paste sites for: ${email}`);

    const queries  = [email, name].filter(Boolean);
    const allPastes = [];

    for (const query of queries) {
      const results = await this._searchPsbdmp(query);
      allPastes.push(...results);
    }

    // Deduplicate by URL
    const unique = allPastes.filter((p, i, arr) =>
      arr.findIndex(x => x.url === p.url) === i
    );

    const riskScore =
      unique.length === 0 ? 0
      : unique.length > 5 ? 9
      : unique.length > 2 ? 7
      : unique.length > 0 ? 5
      : 0;

    return {
      source:      'Paste Site Search',
      category:    'Dark Web & Paste Sites',
      icon:        '📋',
      email,
      pastesFound: unique.length,
      pastes:      unique.slice(0, 15),
      riskScore,
      riskLevel:   riskScore >= 9 ? 'CRITICAL' : riskScore >= 7 ? 'HIGH' : riskScore >= 4 ? 'MEDIUM' : 'LOW',
      summary:     unique.length > 0
        ? `Found in ${unique.length} public paste dump${unique.length !== 1 ? 's' : ''} — may contain leaked credentials`
        : 'No pastes found containing your email address',
      remediation: unique.length > 0 ? REMEDIATION.Pastebin : [],
    };
  }

  async _searchPsbdmp(query) {
    try {
      const response = await axios.get(
        `https://psbdmp.ws/api/v3/search/${encodeURIComponent(query)}`,
        {
          timeout: API_TIMEOUTS.PASTE,
          headers: { 'User-Agent': 'OSINT-Report-Builder/1.0' },
        }
      );
      const items = response.data?.data || [];
      return items.slice(0, 8).map(p => ({
        id:     p.id,
        url:    `https://pastebin.com/${p.id}`,
        date:   p.time ? new Date(p.time * 1000).toISOString().split('T')[0] : null,
        size:   p.size,
        source: 'Pastebin',
      }));
    } catch {
      return [];
    }
  }
}

module.exports = new PasteSearchService();
