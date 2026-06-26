const rateLimit = require('express-rate-limit');
const { ipKeyGenerator } = rateLimit;

const ipKey = (req) => ipKeyGenerator(req.ip || req.connection.remoteAddress || '127.0.0.1');

/**
 * General API rate limiter - 100 requests per 15 minutes
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5000,
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: ipKey
});

/**
 * Strict rate limiter for auth endpoints - 5 attempts per 15 minutes
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: 'Too many login attempts, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: false,
  keyGenerator: (req) => req.body?.phone || ipKey(req)
});

/**
 * Moderate rate limiter for file uploads - 20 per hour
 */
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20,
  message: 'Too many file uploads, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.userId?.toString() || ipKey(req)
});

/**
 * Strict limiter for sensitive operations - 10 per hour
 */
const strictLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10,
  message: 'Too many requests, please try again later',
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => req.user?.userId?.toString() || ipKey(req)
});

module.exports = {
  generalLimiter,
  authLimiter,
  uploadLimiter,
  strictLimiter
};
