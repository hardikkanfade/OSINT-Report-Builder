require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const logger  = require('./utils/logger');
const scanRoutes = require('./routes/scan');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Middleware ─────────────────────────────────────────────────────────────────
app.use(cors({
  origin:      process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '512kb' }));
app.use(express.urlencoded({ extended: true }));

// Request logger
app.use((req, res, next) => {
  logger.info(`${req.method} ${req.path} — ${req.ip}`);
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────────
app.use('/api/scan', scanRoutes);

// HTML report retrieval
app.get('/api/report/html/:email', async (req, res) => {
  try {
    const cache  = require('./services/caching');
    const email  = decodeURIComponent(req.params.email);
    const key    = cache.getCacheKey(email, '');
    const cached = await cache.get(key);
    if (!cached?.html) {
      return res.status(404).json({ error: 'Report not found. Run a scan first.' });
    }
    res.setHeader('Content-Type', 'text/html');
    res.send(cached.html);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Health check
app.get('/health', (req, res) => {
  const cache = require('./services/caching');
  res.json({
    status:    'ok',
    version:   '1.0.0',
    timestamp: new Date().toISOString(),
    cache:     cache.getStats(),
    services: {
      hibp:     !!process.env.HIBP_API_KEY,
      google:   !!(process.env.GOOGLE_API_KEY && process.env.GOOGLE_SEARCH_ENGINE_ID),
      hunter:   !!process.env.HUNTER_API_KEY,
      shodan:   !!process.env.SHODAN_API_KEY,
      emailrep: !!process.env.EMAILREP_API_KEY,
      github:   !!process.env.GITHUB_TOKEN,
    },
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.path}` });
});

// Global error handler
app.use((err, req, res, next) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(err.status || 500).json({
    error:   err.message || 'Internal server error',
    status:  err.status  || 500,
  });
});

// ── Start Server ───────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`🚀 OSINT Report Builder backend running on http://localhost:${PORT}`);
  logger.info(`📋 Health check: http://localhost:${PORT}/health`);
  logger.info(`🔍 Data sources: http://localhost:${PORT}/api/scan/sources`);

  const configured = [];
  if (process.env.HIBP_API_KEY)    configured.push('HIBP');
  if (process.env.GOOGLE_API_KEY)  configured.push('Google');
  if (process.env.HUNTER_API_KEY)  configured.push('Hunter');
  if (process.env.SHODAN_API_KEY)  configured.push('Shodan');
  if (process.env.GITHUB_TOKEN)    configured.push('GitHub+');

  if (configured.length > 0) {
    logger.info(`✅ API keys configured: ${configured.join(', ')}`);
  } else {
    logger.warn(`⚠️  No API keys configured — some sources will return limited results`);
    logger.warn(`   Copy backend/.env.example to backend/.env and add your keys`);
  }
});

module.exports = app;
