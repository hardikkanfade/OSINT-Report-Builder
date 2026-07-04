const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, USERNAME_PLATFORMS, REMEDIATION } = require('../config/constants');

/**
 * Username probe service — Sherlock-style multi-platform username lookup.
 * Performs concurrent HEAD/GET requests to 50+ platforms.
 * Uses status codes and body heuristics to determine profile existence.
 */
class UsernameProbeService {
  async probe(username) {
    if (!username || username.trim().length < 2) {
      return {
        source:      'Username Probe',
        category:    'Social Media & Profiles',
        icon:        '👤',
        username:    username || '',
        found:       [],
        notFound:    [],
        foundCount:  0,
        totalChecked:USERNAME_PLATFORMS.length,
        riskScore:   0,
        riskLevel:   'LOW',
        summary:     'No username provided — skipping platform probe',
        remediation: [],
      };
    }

    const uname = username.trim();
    logger.info(`[UsernameProbe] Probing ${USERNAME_PLATFORMS.length} platforms for: ${uname}`);

    // Run all probes concurrently with a concurrency cap of 20
    const results = await this._runWithConcurrencyLimit(
      USERNAME_PLATFORMS,
      platform => this._checkPlatform(platform, uname),
      20
    );

    const found    = results.filter(r => r.found);
    const notFound = results.filter(r => !r.found);

    const riskScore =
      found.length === 0  ? 0
      : found.length >= 20 ? 8
      : found.length >= 12 ? 7
      : found.length >= 6  ? 5
      : found.length >= 2  ? 3
      : 2;

    return {
      source:      'Username Probe',
      category:    'Social Media & Profiles',
      icon:        '👤',
      username:    uname,
      found,
      notFound,
      foundCount:  found.length,
      totalChecked:USERNAME_PLATFORMS.length,
      riskScore,
      riskLevel:   riskScore >= 8 ? 'HIGH' : riskScore >= 5 ? 'MEDIUM' : riskScore >= 2 ? 'LOW' : 'LOW',
      summary:     `Found on ${found.length} of ${USERNAME_PLATFORMS.length} platforms checked`,
      remediation: found.length > 0 ? REMEDIATION.UsernameProbe : [],
    };
  }

  async _checkPlatform(platform, username) {
    const url = platform.url.replace('{}', encodeURIComponent(username));
    try {
      const response = await axios.get(url, {
        timeout:        API_TIMEOUTS.PROBE,
        maxRedirects:   3,
        validateStatus: (s) => s < 500, // Don't throw on 4xx
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept':     'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
      });

      // Analyze response
      if (response.status === 404 || response.status === 410) {
        return { ...platform, url, found: false, status: response.status };
      }

      if (response.status >= 200 && response.status < 400) {
        // Check for false-positive "not found" pages that return 200
        const body = typeof response.data === 'string' ? response.data.toLowerCase() : '';
        const notFoundPatterns = [
          'page not found', 'user not found', 'account not found',
          'profile not found', "doesn't exist", 'does not exist',
          'no user', 'sorry, this page', 'this account has been suspended',
          '404', 'not available', 'invalid user',
        ];
        const isFalsePositive = notFoundPatterns.some(p => body.includes(p));
        return { ...platform, url, found: !isFalsePositive, status: response.status };
      }

      return { ...platform, url, found: false, status: response.status };
    } catch (error) {
      // ECONNREFUSED, ETIMEDOUT etc.
      return {
        ...platform,
        url,
        found: false,
        error: error.code || 'NETWORK_ERROR',
      };
    }
  }

  /**
   * Run tasks with a concurrency limit (like p-limit but without the dep).
   */
  async _runWithConcurrencyLimit(items, taskFn, limit) {
    const results = [];
    const executing = [];
    for (const item of items) {
      const p = Promise.resolve().then(() => taskFn(item));
      results.push(p);
      if (limit <= items.length) {
        const e = p.then(() => executing.splice(executing.indexOf(e), 1));
        executing.push(e);
        if (executing.length >= limit) await Promise.race(executing);
      }
    }
    return Promise.all(results);
  }
}

module.exports = new UsernameProbeService();
