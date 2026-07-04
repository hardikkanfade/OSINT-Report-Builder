const logger = require('../utils/logger');

/**
 * In-memory cache with TTL support.
 * No Redis dependency — works out-of-the-box on any machine.
 * Cleans up expired entries every 15 minutes.
 */
class InMemoryCache {
  constructor() {
    this.store = new Map();
    this._cleanupTimer = setInterval(() => this._cleanup(), 15 * 60 * 1000);
    // Allow the process to exit even if this timer is still running
    if (this._cleanupTimer.unref) this._cleanupTimer.unref();
  }

  async get(key) {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    logger.info(`[Cache] HIT for key: ${key}`);
    return entry.value;
  }

  async set(key, value, ttlSeconds = 86400) {
    this.store.set(key, {
      value,
      expiresAt:  Date.now() + ttlSeconds * 1000,
      cachedAt:   new Date().toISOString(),
    });
    logger.info(`[Cache] SET key: ${key} (TTL: ${ttlSeconds}s, size: ${this.store.size})`);
  }

  async del(key) {
    this.store.delete(key);
    logger.info(`[Cache] DEL key: ${key}`);
  }

  _cleanup() {
    const now = Date.now();
    let removed = 0;
    for (const [key, entry] of this.store.entries()) {
      if (now > entry.expiresAt) {
        this.store.delete(key);
        removed++;
      }
    }
    if (removed > 0) logger.info(`[Cache] Cleaned up ${removed} expired entries`);
  }

  getCacheKey(email, username = '') {
    // Normalize key: lowercase, trim
    return `osint:v1:${email.toLowerCase().trim()}:${username.toLowerCase().trim()}`;
  }

  getStats() {
    return { size: this.store.size, keys: [...this.store.keys()] };
  }
}

module.exports = new InMemoryCache();
