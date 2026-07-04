const express  = require('express');
const router   = express.Router();
const { v4: uuidv4 } = require('uuid');
const logger   = require('../utils/logger');
const { validateScanInput, extractDomain, isCommonProvider } = require('../utils/validators');
const { scanRateLimit }    = require('../middleware/rateLimit');
const cache                = require('../services/caching');
const aggregator           = require('../services/aggregator');
const reportGenerator      = require('../services/reportGenerator');
const { USERNAME_PLATFORMS } = require('../config/constants');

// Services
const hibp             = require('../services/hibp');
const github           = require('../services/github');
const google           = require('../services/google');
const whoisService     = require('../services/whoisService');
const certTransparency = require('../services/certTransparency');
const gravatar         = require('../services/gravatar');
const emailrep         = require('../services/emailrep');
const pasteSearch      = require('../services/pastebin');
const wayback          = require('../services/wayback');
const { hunter, shodan } = require('../services/hunterShodan');
const usernameProbe    = require('../services/usernameProbe');

/**
 * POST /api/scan
 * Main scan endpoint. Runs all data source queries in parallel.
 */
router.post('/', scanRateLimit, async (req, res, next) => {
  const scanId = uuidv4();
  const startTime = Date.now();

  try {
    const input  = validateScanInput(req.body);
    const domain = extractDomain(input.email);
    const isPersonalDomain = !isCommonProvider(domain);

    logger.info(`[Scan:${scanId}] Starting for ${input.email} | domain: ${domain} | personal: ${isPersonalDomain}`);

    // Check cache first
    const cacheKey = cache.getCacheKey(input.email, input.username);
    const cached   = await cache.get(cacheKey);
    if (cached) {
      logger.info(`[Scan:${scanId}] Cache hit — returning cached result`);
      return res.json({ success: true, scanId, fromCache: true, cachedAt: cached.cachedAt, ...cached });
    }

    // Determine username to probe (provided username or email prefix)
    const usernameToProbe = input.username || input.email.split('@')[0];

    // ── PARALLEL GROUP 1: Email-based lookups (always run) ──────────────────
    const [
      hibpResult,
      githubEmailResult,
      gravatarResult,
      emailrepResult,
      pasteResult,
    ] = await Promise.all([
      hibp.checkEmail(input.email),
      github.searchByEmail(input.email),
      gravatar.check(input.email),
      emailrep.check(input.email),
      pasteSearch.search(input.email, input.name),
    ]);

    // ── PARALLEL GROUP 2: Username + web presence ────────────────────────────
    const [
      googleResult,
      usernameResult,
      hunterResult,
      githubProfileResult,
    ] = await Promise.all([
      google.search(input.name, input.email, input.city, input.company),
      usernameProbe.probe(usernameToProbe),
      hunter.verifyEmail(input.email),
      github.getUserProfile(input.username || input.email.split('@')[0]),
    ]);

    // ── PARALLEL GROUP 3: Domain-based lookups (only for personal domains) ──
    let whoisResult     = null;
    let certResult      = null;
    let waybackResult   = null;
    let shodanResult    = null;

    if (isPersonalDomain) {
      [whoisResult, certResult, waybackResult, shodanResult] = await Promise.all([
        whoisService.lookup(domain),
        certTransparency.searchByDomain(domain),
        wayback.check(domain),
        shodan.searchByDomain(domain),
      ]);
    } else {
      // For gmail/outlook etc., just check if email appears in cert logs
      certResult = await certTransparency.searchByEmail(input.email);
    }

    // Compile all results (filter null)
    const allResults = [
      hibpResult,
      githubEmailResult,
      githubProfileResult,
      gravatarResult,
      emailrepResult,
      pasteResult,
      googleResult,
      usernameResult,
      hunterResult,
      whoisResult,
      certResult,
      waybackResult,
      shodanResult,
    ].filter(Boolean);

    // Aggregate
    const report = aggregator.aggregate(allResults, input);
    const html   = reportGenerator.generateHTML(report);

    const duration = ((Date.now() - startTime) / 1000).toFixed(1);
    logger.info(`[Scan:${scanId}] Complete — Risk: ${report.overallRiskLevel} (${report.overallRiskScore}/10) in ${duration}s`);

    const fullResult = {
      scanId,
      report,
      html,
      meta: {
        scanId,
        duration: `${duration}s`,
        sourcesQueried: allResults.length,
        fromCache: false,
        cachedAt: new Date().toISOString(),
      },
    };

    // Cache for 24 hours
    await cache.set(cacheKey, fullResult, 86400);

    res.json({ success: true, fromCache: false, ...fullResult });

  } catch (error) {
    logger.error(`[Scan:${scanId}] Error: ${error.message}`);
    next(error);
  }
});

/**
 * GET /api/scan/sources
 * Returns the list of all data sources and platforms the tool checks.
 */
router.get('/sources', (req, res) => {
  res.json({
    totalSources: 12 + USERNAME_PLATFORMS.length,
    coreSources: [
      { name: 'HaveIBeenPwned',           category: 'Breach Databases',         icon: '🔓', requiresKey: true,  note: '$3.50/month' },
      { name: 'EmailRep.io',              category: 'Email Intelligence',        icon: '📧', requiresKey: false, note: 'Free tier: 1000/day' },
      { name: 'Gravatar',                 category: 'Identity & Profiles',       icon: '🖼️', requiresKey: false, note: 'Free' },
      { name: 'GitHub (Email Search)',    category: 'Developer Platforms',       icon: '🐙', requiresKey: false, note: 'Free, token increases limits' },
      { name: 'GitHub (Profile)',         category: 'Developer Platforms',       icon: '🐙', requiresKey: false, note: 'Free' },
      { name: 'Google Custom Search',     category: 'Web Presence',              icon: '🔍', requiresKey: true,  note: 'Free: 100/day' },
      { name: 'Username Probe',           category: 'Social Media & Profiles',   icon: '👤', requiresKey: false, note: `${USERNAME_PLATFORMS.length} platforms` },
      { name: 'Paste Site Search',        category: 'Dark Web & Paste Sites',    icon: '📋', requiresKey: false, note: 'Free via psbdmp.ws' },
      { name: 'Certificate Transparency', category: 'Domain & Infrastructure',   icon: '🔒', requiresKey: false, note: 'Free via crt.sh' },
      { name: 'WHOIS / RDAP',            category: 'Domain & Infrastructure',   icon: '🌐', requiresKey: false, note: 'Free, personal domains only' },
      { name: 'Wayback Machine',          category: 'Historical Data',           icon: '🕰️', requiresKey: false, note: 'Free via archive.org' },
      { name: 'Hunter.io',               category: 'Email Intelligence',        icon: '🎯', requiresKey: true,  note: 'Free: 25/month' },
      { name: 'Shodan',                  category: 'Domain & Infrastructure',   icon: '🛡️', requiresKey: true,  note: 'Free account available' },
    ],
    usernamePlatforms: USERNAME_PLATFORMS,
  });
});

module.exports = router;
