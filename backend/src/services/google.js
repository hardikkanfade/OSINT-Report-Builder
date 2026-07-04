const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * Google Custom Search API service.
 * Runs multiple targeted queries to find where the person's data appears publicly.
 * Requires GOOGLE_API_KEY and GOOGLE_SEARCH_ENGINE_ID.
 */
class GoogleService {
  constructor() {
    this.apiKey = process.env.GOOGLE_API_KEY;
    this.cseId  = process.env.GOOGLE_SEARCH_ENGINE_ID;
    this.url    = 'https://www.googleapis.com/customsearch/v1';
  }

  async search(name, email, city = '', company = '') {
    if (!this.apiKey || !this.cseId) {
      return {
        source:      'Google Search',
        category:    'Web Presence',
        icon:        '🔍',
        error:       'Google Custom Search API not configured',
        results:     [],
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Google API key not configured — web search skipped',
        remediation: [],
      };
    }

    // Build targeted OSINT queries
    const queries = [
      `"${name}" "${email}"`,
      `"${email}" site:pastebin.com OR site:psbdmp.ws OR site:ghostbin.com`,
      `"${name}" ${city ? `"${city}"` : ''} ${company ? `"${company}"` : ''} site:linkedin.com OR site:github.com`,
      `"${name}" intext:password OR intext:credentials OR filetype:sql`,
    ].filter(q => q.trim().length > 10);

    logger.info(`[Google] Running ${queries.length} search queries for: ${name}`);

    const allResults = [];
    let queriesSucceeded = 0;

    for (const q of queries) {
      try {
        const resp = await axios.get(this.url, {
          params:  { q, key: this.apiKey, cx: this.cseId, num: 5 },
          timeout: API_TIMEOUTS.GOOGLE,
        });
        const items = (resp.data?.items || []).map(item => ({
          query:       q,
          title:       item.title,
          url:         item.link,
          snippet:     item.snippet || '',
          displayLink: item.displayLink,
        }));
        allResults.push(...items);
        queriesSucceeded++;
      } catch (e) {
        if (e.response?.status === 429) {
          logger.warn('[Google] Daily quota exceeded');
          break;
        }
        logger.warn(`[Google] Query failed for "${q.substring(0, 50)}…": ${e.message}`);
      }
    }

    // Flag sensitive results
    const sensitiveResults = allResults.filter(r => {
      const text = (r.title + r.snippet + r.url).toLowerCase();
      return (
        text.includes('password') ||
        text.includes('credential') ||
        r.url.includes('pastebin') ||
        r.url.includes('ghostbin') ||
        r.url.includes('psbdmp') ||
        text.includes('breach') ||
        text.includes('leaked')
      );
    });

    const riskScore =
      sensitiveResults.length > 0 ? 8
      : allResults.length > 15    ? 5
      : allResults.length > 5     ? 3
      : allResults.length > 0     ? 2
      : 0;

    return {
      source:           'Google Search',
      category:         'Web Presence',
      icon:             '🔍',
      queriesRun:       queriesSucceeded,
      totalResults:     allResults.length,
      sensitiveResults,
      results:          allResults.slice(0, 20),
      riskScore,
      riskLevel:        riskScore >= 8 ? 'HIGH' : riskScore >= 4 ? 'MEDIUM' : riskScore > 0 ? 'LOW' : 'LOW',
      summary:          allResults.length > 0
        ? `Found ${allResults.length} web result${allResults.length !== 1 ? 's' : ''}` +
          (sensitiveResults.length > 0
            ? ` — ⚠️ ${sensitiveResults.length} potentially sensitive (paste sites / credential mentions)`
            : ' — no sensitive mentions detected')
        : 'No indexed web results found for this identity',
      remediation:      allResults.length > 0 ? REMEDIATION.Google : [],
    };
  }
}

module.exports = new GoogleService();
