const { COMMON_EMAIL_PROVIDERS } = require('../config/constants');

/**
 * Validate and sanitize scan input from the request body.
 * Throws a 400 AppError on validation failure.
 */
const validateScanInput = (input) => {
  if (!input || typeof input !== 'object') {
    const err = new Error('Request body must be a JSON object');
    err.status = 400;
    throw err;
  }

  const { name, email, city, username, phone, company } = input;
  const errors = [];

  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    errors.push('Full name must be at least 2 characters');
  }

  if (!email || typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push('A valid email address is required');
  }

  if (phone && typeof phone === 'string') {
    const digits = phone.replace(/[\s\-().+]/g, '');
    if (!/^\d{7,15}$/.test(digits)) {
      errors.push('Phone number must contain 7–15 digits');
    }
  }

  if (errors.length > 0) {
    const err = new Error(errors.join('; '));
    err.status = 400;
    throw err;
  }

  return {
    name:     name.trim().substring(0, 100),
    email:    email.trim().toLowerCase().substring(0, 254),
    city:     (city     || '').trim().substring(0, 100),
    username: (username || '').trim().substring(0, 50),
    phone:    (phone    || '').trim().substring(0, 30),
    company:  (company  || '').trim().substring(0, 100),
  };
};

/**
 * Extract the domain part from an email address.
 */
const extractDomain = (email) => (email || '').split('@')[1] || '';

/**
 * Check if an email domain is a common public provider (Gmail, Outlook, etc.).
 * Returns true if it IS a common provider (→ skip WHOIS/CT/Shodan for the domain).
 */
const isCommonProvider = (domain) =>
  COMMON_EMAIL_PROVIDERS.includes(domain.toLowerCase());

/**
 * Sanitize a string for use in search queries.
 */
const sanitizeQuery = (str) =>
  (str || '').replace(/[<>"'&]/g, '').substring(0, 100).trim();

module.exports = { validateScanInput, extractDomain, isCommonProvider, sanitizeQuery };
