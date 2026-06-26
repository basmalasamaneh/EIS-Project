'use strict';
const express   = require('express');
const cors      = require('cors');
const path      = require('path');
const dotenv    = require('dotenv');
const swaggerUi = require('swagger-ui-express');

dotenv.config();

const swaggerSpec       = require('./config/swagger');
const logger            = require('./config/logger');
const morganMiddleware  = require('./config/morgan');
const { responseHandler, sendSuccess } = require('./middleware/responseHandler');
const { errorHandler, asyncHandler }   = require('./middleware/errorHandler');
const { generalLimiter, authLimiter }  = require('./middleware/rateLimiter');
const { getPool }                       = require('./db');

const app = express();

// ── CORS ──────────────────────────────────────────────────────────────────────
app.use(cors({
  origin(origin, callback) {
    const configuredOrigins = (process.env.CORS_ORIGINS || '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    if (!origin || configuredOrigins.length === 0 || configuredOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
}));

// ── Body parsers ──────────────────────────────────────────────────────────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ── Logging ───────────────────────────────────────────────────────────────────
app.use(morganMiddleware);

// ── Response standardization ──────────────────────────────────────────────────
app.use(responseHandler);

// ── Rate limiting ─────────────────────────────────────────────────────────────
app.use('/auth', authLimiter);
app.use(generalLimiter);

// ── Static file serving (uploaded media) ─────────────────────────────────────
const UPLOAD_DIR = process.env.UPLOAD_DIR || 'uploads';
app.use('/uploads', express.static(path.resolve(UPLOAD_DIR)));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', asyncHandler(async (req, res) => {
  return res.json({ status: 'ok', timestamp: new Date().toISOString() });
}));

// ── Swagger ───────────────────────────────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── Routes ────────────────────────────────────────────────────────────────────
app.use('/auth',            require('./routes/auth'));
app.use('/password',        require('./routes/password'));
app.use('/users',           require('./routes/users'));
app.use('/reports',         require('./routes/reports'));
app.use('/media',           require('./routes/media'));
app.use('/mobile',          require('./routes/mobileRegister'));
app.use('/mobile/register', require('./routes/facePhoto'));
app.use('/mobile/report',   require('./routes/mobileReports'));
app.use('/admin',           require('./routes/admin'));
app.use('/api/emergency-alerts', require('./routes/emergencyAlerts'));
app.use('/emergency-alerts',     require('./routes/emergencyAlerts'));
app.use('/api/ai/accident-detections', require('./routes/aiAccidentDetections'));
app.use('/api/ai/driver-identification', require('./routes/driverIdentification'));
app.use('/api/dispatch',         require('./routes/dispatch'));
app.use('/api/mobile/citizen-accident-reports', require('./routes/citizenAccidentReports'));
app.use('/api/simulation',       require('./routes/simulation'));

// ── 404 ───────────────────────────────────────────────────────────────────────
app.use((req, res) => {
  return res.status(404).json({
    success: false,
    data:    null,
    message: 'Endpoint not found',
    error:   { code: 'NOT_FOUND' },
  });
});

// ── Global error handler ──────────────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ──────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 4000;

(async () => {
  try {
    // Establish DB connection on startup so errors surface immediately
    await getPool();

    app.listen(PORT, () => {
      logger.info(`✅ Server listening on port ${PORT}`);
      logger.info(`📚 API Docs: http://localhost:${PORT}/api-docs`);
      logger.info(`🗄️  Database: SQL Server @ ${process.env.DB_SERVER || 'localhost'}:${process.env.DB_PORT || 1433}/${process.env.DB_NAME || 'EIS_DB'}`);
    });
  } catch (err) {
    logger.error(`❌ Failed to connect to SQL Server: ${err.message}`);
    logger.error('   Fix DB_SERVER / DB_USER / DB_PASSWORD in .env and restart.');
    process.exit(1);
  }
})();
