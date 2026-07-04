const rateLimit = require('express-rate-limit');
const logger    = require('../utils/logger');
const { RATE_LIMITS } = require('../config/constants');

const scanRateLimit = rateLimit({
  windowMs:        RATE_LIMITS.WINDOW_MS,
  max:             RATE_LIMITS.MAX_SCANS_PER_HOUR,
  standardHeaders: true,
  legacyHeaders:   false,
  keyGenerator:    (req) => req.ip,
  handler: (req, res) => {
    logger.warn(`[RateLimit] Exceeded for IP: ${req.ip}`);
    res.status(429).json({
      error:      'Rate limit exceeded',
      message:    `Maximum ${RATE_LIMITS.MAX_SCANS_PER_HOUR} scans per hour per IP address. Please try again later.`,
      retryAfter: Math.ceil((req.rateLimit?.resetTime || 0) / 1000),
    });
  },
  skip: (req) => req.path === '/health',
});

module.exports = { scanRateLimit };
