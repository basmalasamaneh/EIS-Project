const logger = require('../config/logger');

/**
 * Global error handling middleware
 * Catches all errors and returns standardized response
 */
const errorHandler = (err, req, res, next) => {
  const isDevelopment = process.env.NODE_ENV === 'development';

  // Log error
  logger.error({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    body: isDevelopment ? req.body : undefined
  });

  // Default error
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details = null;

  // Database errors
  if (err.code === '23505') {
    status = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'Duplicate entry: This resource already exists';
    details = err.detail;
  } else if (err.code === '23503') {
    status = 400;
    code = 'FOREIGN_KEY_ERROR';
    message = 'Invalid reference: Referenced resource does not exist';
  } else if (err.code === '42P01') {
    status = 500;
    code = 'TABLE_NOT_FOUND';
    message = 'Database table not found';
  }

  // JWT errors
  else if (err.name === 'JsonWebTokenError') {
    status = 401;
    code = 'INVALID_TOKEN';
    message = 'Invalid token';
  } else if (err.name === 'TokenExpiredError') {
    status = 401;
    code = 'TOKEN_EXPIRED';
    message = 'Token has expired';
  }

  // Multer errors (file upload)
  else if (err.name === 'MulterError') {
    status = 400;
    code = 'FILE_UPLOAD_ERROR';
    message = err.message;
  }

  // Custom application errors
  else if (err.status && err.code) {
    status = err.status;
    code = err.code;
    message = err.message;
    details = err.details;
  }

  return res.status(status).json({
    success: false,
    data: null,
    message,
    error: {
      code,
      details: isDevelopment ? details : undefined
    }
  });
};

/**
 * Wrapper to catch async errors in route handlers
 */
const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

/**
 * Custom error class for application errors
 */
class AppError extends Error {
  constructor(message, status = 500, code = 'APP_ERROR', details = null) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

module.exports = {
  errorHandler,
  asyncHandler,
  AppError
};
