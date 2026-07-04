const axios = require('axios');
const md5   = require('md5');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * Gravatar service.
 * Uses MD5 hash of email (as per Gravatar spec) to check for profile existence.
 * No API key required.
 */
class GravatarService {
  async check(email) {
    try {
      logger.info(`[Gravatar] Checking profile for: ${email}`);
      const hash       = md5(email.trim().toLowerCase());
      const avatarUrl  = `https://www.gravatar.com/avatar/${hash}?d=404&s=200`;
      const profileUrl = `https://www.gravatar.com/${hash}.json`;

      let profileData = null;
      let avatarExists = false;

      // Check avatar existence (404 if no account)
      try {
        await axios.get(avatarUrl, { timeout: API_TIMEOUTS.GRAVATAR });
        avatarExists = true;
      } catch (e) {
        if (e.response?.status !== 404) logger.warn(`[Gravatar] Avatar check error: ${e.message}`);
      }

      // Try fetching full profile (may return 404 even if avatar exists)
      if (avatarExists) {
        try {
          const profileResp = await axios.get(profileUrl, {
            timeout: API_TIMEOUTS.GRAVATAR,
            headers: { 'User-Agent': 'OSINT-Report-Builder/1.0' },
          });
          profileData = profileResp.data?.entry?.[0] || null;
        } catch { /* Profile may not be public */ }
      }

      if (!avatarExists && !profileData) {
        return {
          source:      'Gravatar',
          category:    'Identity & Profiles',
          icon:        '🖼️',
          email,
          hash,
          found:       false,
          riskScore:   0,
          riskLevel:   'LOW',
          summary:     'No Gravatar profile linked to this email address',
          remediation: [],
        };
      }

      const riskScore = profileData ? 5 : 2;

      return {
        source:         'Gravatar',
        category:       'Identity & Profiles',
        icon:           '🖼️',
        email,
        hash,
        found:          true,
        avatarExists,
        avatarUrl:      `https://www.gravatar.com/avatar/${hash}?s=200`,
        profileUrl:     `https://www.gravatar.com/${hash}`,
        displayName:    profileData?.displayName,
        username:       profileData?.preferredUsername,
        aboutMe:        profileData?.aboutMe,
        currentLocation:profileData?.currentLocation,
        urls:           profileData?.urls           || [],
        accounts:       profileData?.accounts       || [],
        interests:      profileData?.interests      || [],
        riskScore,
        riskLevel:      riskScore >= 5 ? 'MEDIUM' : 'LOW',
        summary:        profileData
          ? `Gravatar profile found — ${profileData.accounts?.length || 0} linked accounts, location: ${profileData.currentLocation || 'not set'}`
          : 'Gravatar avatar found — this email has a publicly linked profile image',
        remediation:    REMEDIATION.Gravatar,
      };
    } catch (error) {
      logger.error(`[Gravatar] Unexpected error: ${error.message}`);
      return {
        source:      'Gravatar',
        category:    'Identity & Profiles',
        icon:        '⚠️',
        email,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'Gravatar check failed',
        remediation: [],
      };
    }
  }
}

module.exports = new GravatarService();
