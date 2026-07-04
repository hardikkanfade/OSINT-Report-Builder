const axios = require('axios');
const logger = require('../utils/logger');
const { API_TIMEOUTS, REMEDIATION } = require('../config/constants');

/**
 * GitHub API service.
 * Searches for users and commit history linked to an email address.
 * Optionally fetches a user profile by username.
 */
class GitHubService {
  constructor() {
    this.baseURL = 'https://api.github.com';
    this.headers = {
      Accept:       'application/vnd.github.v3+json',
      'User-Agent': 'OSINT-Report-Builder/1.0',
    };
    if (process.env.GITHUB_TOKEN) {
      this.headers.Authorization = `token ${process.env.GITHUB_TOKEN}`;
    }
  }

  async searchByEmail(email) {
    try {
      logger.info(`[GitHub] Searching commits and users for: ${email}`);
      let usersByEmail = [];
      let commitCount  = 0;
      let exposedRepos = [];

      // 1. Search for GitHub users matching the email
      try {
        const userSearch = await axios.get(`${this.baseURL}/search/users`, {
          params:  { q: `${email} in:email`, per_page: 5 },
          headers: this.headers,
          timeout: API_TIMEOUTS.GITHUB,
        });
        usersByEmail = (userSearch.data?.items || []).map(u => ({
          login:      u.login,
          profileUrl: u.html_url,
          avatarUrl:  u.avatar_url,
          type:       u.type,
        }));
      } catch (e) {
        logger.warn(`[GitHub] User search failed: ${e.message}`);
      }

      // 2. Search commits that contain the email address
      try {
        const commitSearch = await axios.get(`${this.baseURL}/search/commits`, {
          params:  { q: `author-email:${email}`, per_page: 30 },
          headers: {
            ...this.headers,
            Accept: 'application/vnd.github.cloak-preview',
          },
          timeout: API_TIMEOUTS.GITHUB,
        });
        commitCount  = commitSearch.data?.total_count || 0;
        exposedRepos = [
          ...new Set(
            (commitSearch.data?.items || [])
              .map(c => c.repository?.full_name)
              .filter(Boolean)
          ),
        ];
      } catch (e) {
        logger.warn(`[GitHub] Commit search failed: ${e.message}`);
      }

      const found      = usersByEmail.length > 0 || commitCount > 0;
      const riskScore  = found
        ? commitCount > 20 ? 7 : commitCount > 5 ? 6 : usersByEmail.length > 0 ? 5 : 4
        : 0;

      return {
        source:      'GitHub',
        category:    'Developer Platforms',
        icon:        '🐙',
        email,
        found,
        usersByEmail,
        commitCount,
        exposedRepos,
        riskScore,
        riskLevel:   riskScore >= 7 ? 'HIGH' : riskScore >= 5 ? 'MEDIUM' : riskScore > 0 ? 'LOW' : 'LOW',
        summary:     found
          ? `Email found in ${commitCount} public commits across ${exposedRepos.length} repo${exposedRepos.length !== 1 ? 's' : ''}` +
            (usersByEmail.length > 0 ? ` and ${usersByEmail.length} GitHub profile${usersByEmail.length > 1 ? 's' : ''}` : '')
          : 'Email not found in GitHub public commits or profiles',
        remediation: found ? REMEDIATION.GitHub : [],
      };
    } catch (error) {
      logger.error(`[GitHub] Fatal error: ${error.message}`);
      return {
        source:      'GitHub',
        category:    'Developer Platforms',
        icon:        '⚠️',
        email,
        error:       error.message,
        riskScore:   0,
        riskLevel:   'UNKNOWN',
        summary:     'GitHub search failed',
        remediation: [],
      };
    }
  }

  async getUserProfile(username) {
    if (!username) return null;
    try {
      logger.info(`[GitHub] Fetching profile for username: ${username}`);
      const [userResp, reposResp] = await Promise.all([
        axios.get(`${this.baseURL}/users/${username}`, {
          headers: this.headers,
          timeout: API_TIMEOUTS.GITHUB,
        }),
        axios.get(`${this.baseURL}/users/${username}/repos`, {
          params:  { per_page: 10, sort: 'updated' },
          headers: this.headers,
          timeout: API_TIMEOUTS.GITHUB,
        }),
      ]);

      const u = userResp.data;
      const hasPublicEmail = !!u.email;
      const riskScore      = hasPublicEmail ? 6 : 3;

      return {
        source:     'GitHub Profile',
        category:   'Developer Platforms',
        icon:       '🐙',
        username:   u.login,
        name:       u.name,
        publicEmail:u.email,
        bio:        u.bio,
        company:    u.company,
        location:   u.location,
        website:    u.blog,
        publicRepos:u.public_repos,
        followers:  u.followers,
        following:  u.following,
        createdAt:  u.created_at,
        profileUrl: u.html_url,
        avatarUrl:  u.avatar_url,
        topRepos:   (reposResp.data || []).map(r => ({
          name:        r.name,
          description: r.description,
          stars:       r.stargazers_count,
          language:    r.language,
          url:         r.html_url,
          isPrivate:   r.private,
        })),
        riskScore,
        riskLevel:   riskScore >= 6 ? 'MEDIUM' : 'LOW',
        summary:     `GitHub profile found: ${u.public_repos} repos, ${u.followers} followers` +
                     (hasPublicEmail ? ` — email (${u.email}) publicly visible` : ''),
        remediation: REMEDIATION.GitHub,
      };
    } catch (error) {
      if (error.response?.status === 404) return null; // Profile doesn't exist
      logger.warn(`[GitHub] Profile fetch error for ${username}: ${error.message}`);
      return null;
    }
  }
}

module.exports = new GitHubService();
