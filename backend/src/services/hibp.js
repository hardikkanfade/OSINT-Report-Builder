const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * HaveIBeenPwned v3 service.
 * Checks breach exposure for an email address.
 * Requires HIBP_API_KEY for v3 endpoints (https://haveibeenpwned.com/API/Key).
 */
class HIBPService {
  constructor() {
    this.baseURL = 'https://haveibeenpwned.com/api/v3';
    this.apiKey  = process.env.HIBP_API_KEY;
  }

  _headers() {
    const h = { 'User-Agent': 'OSINT-Report-Builder/1.0' };
    if (this.apiKey) h['hibp-api-key'] = this.apiKey;
    return h;
  }

  async checkEmail(email) {
    try {
      logger.info(`[HIBP] Checking breach status for: ${email}`);

      const response = await axios.get(
        `${this.baseURL}/breachedaccount/${encodeURIComponent(email)}`,
        {
          params:  { truncateResponse: false },
          headers: this._headers(),
          timeout: API_TIMEOUTS.HIBP,
        }
      );

      const breaches = (response.data || []).map(b => ({
        name:        b.Name,
        title:       b.Title,
        domain:      b.Domain,
        date:        b.BreachDate,
        addedDate:   b.AddedDate,
        pwnCount:    b.PwnCount,
        dataClasses: b.DataClasses || [],
        description: (b.Description || '').replace(/<[^>]+>/g, '').substring(0, 400),
        isVerified:  b.IsVerified,
        isSensitive: b.IsSensitive,
      }));

      const hasPasswordBreach = breaches.some(b =>
        b.dataClasses.some(d => d.toLowerCase().includes('password'))
      );
      const hasPhoneBreach = breaches.some(b =>
        b.dataClasses.some(d => d.toLowerCase().includes('phone'))
      );
      const hasFinancialBreach = breaches.some(b =>
        b.dataClasses.some(d =>
          ['credit card', 'bank', 'financial'].some(kw => d.toLowerCase().includes(kw))
        )
      );

      const riskScore =
        breaches.length === 0         ? 0
        : hasPasswordBreach            ? 9
        : breaches.length > 5          ? 8
        : breaches.length > 2          ? 7
        : breaches.length > 0          ? 5
        : 0;

      return {
        source:    'HaveIBeenPwned',
        category:  'Breach Databases',
        icon:      '🔓',
        email,
        breached:  true,
        breachCount: breaches.length,
        breaches,
        hasPasswordBreach,
        hasPhoneBreach,
        hasFinancialBreach,
        riskScore,
        riskLevel:   riskScore >= 9 ? 'CRITICAL' : riskScore >= 7 ? 'HIGH' : riskScore >= 4 ? 'MEDIUM' : 'LOW',
        summary:     `Found in ${breaches.length} data breach${breaches.length !== 1 ? 'es' : ''}` +
                     (hasPasswordBreach ? ' — passwords exposed' : '') +
                     (hasPhoneBreach    ? ', phone number exposed' : ''),
        remediation: REMEDIATION.HaveIBeenPwned,
      };

    } catch (error) {
      // 404 = email not found in any breach (good news)
      if (error.response?.status === 404) {
        return {
          source:      'HaveIBeenPwned',
          category:    'Breach Databases',
          icon:        '✅',
          email,
          breached:    false,
          breachCount: 0,
          breaches:    [],
          riskScore:   0,
          riskLevel:   'LOW',
          summary:     'No data breaches found for this email address',
          remediation: [],
        };
      }
      // 401 = API key missing/invalid
      if (error.response?.status === 401) {
        logger.warn('[HIBP] API key required — add HIBP_API_KEY to .env');
        return {
          source:      'HaveIBeenPwned',
          category:    'Breach Databases',
          icon:        '⚠️',
          email,
          error:       'API key required. Get one at haveibeenpwned.com/API/Key ($3.50/month)',
          riskScore:   0,
          riskLevel:   'UNKNOWN',
          summary:     'HIBP API key not configured — breach check skipped',
          remediation: [],
        };
      }
      // 429 = rate limited
      if (error.response?.status === 429) {
        logger.warn('[HIBP] Rate limited');
        return {
          source:      'HaveIBeenPwned',
          category:    'Breach Databases',
          icon:        '⏳',
          email,
          error:       'HIBP rate limit reached — try again in 60 seconds',
          riskScore:   0,
          riskLevel:   'UNKNOWN',
          summary:     'HIBP rate limited — please retry',
          remediation: [],
        };
      }

      logger.error(`[HIBP] Error: ${error.message}`);
      return {
        source:      'HaveIBeenPwned',
        category:    'Breach Databases',
        icon:        '⚠️',
        email,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Breach check failed — service may be unavailable',
        remediation: [],
      };
    }
  }

  /**
   * Check if a password hash prefix appears in HIBP's Pwned Passwords list.
   * Uses k-anonymity — only first 5 chars of the SHA-1 hash are sent.
   */
  async checkPasswordHash(sha1Hash) {
    try {
      const prefix = sha1Hash.substring(0, 5).toUpperCase();
      const suffix = sha1Hash.substring(5).toUpperCase();

      const response = await axios.get(
        `https://api.pwnedpasswords.com/range/${prefix}`,
        { timeout: API_TIMEOUTS.HIBP }
      );

      const lines = response.data.split('\r\n');
      const match = lines.find(line => line.startsWith(suffix));
      const count = match ? parseInt(match.split(':')[1], 10) : 0;
      return { found: count > 0, count };
    } catch (error) {
      logger.warn(`[HIBP] Password check error: ${error.message}`);
      return { found: false, count: 0, error: error.message };
    }
  }
}

module.exports = new HIBPService();
