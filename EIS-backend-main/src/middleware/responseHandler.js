/**
 * Middleware to standardize API responses
 * Wraps successful responses in consistent format
 */
const responseHandler = (req, res, next) => {
  // Store original json method
  const originalJson = res.json.bind(res);

  // Override json method
  res.json = function(data) {
    // If response already has the standard format, return as-is
    if (data && typeof data === 'object' && 'success' in data) {
      return originalJson(data);
    }

    // If error response (4xx, 5xx), let error handler deal with it
    if (res.statusCode >= 400) {
      return originalJson(data);
    }

    // Wrap successful response in standard format
    const statusCode = res.statusCode || 200;
    const response = {
      success: true,
      data: data,
      message: data?.message || 'Request successful',
      error: null
    };

    // Remove message from data if it was just for the wrapper
    if (data?.message && !data.customMessage) {
      delete response.data.message;
    }

    return originalJson(response);
  };

  next();
};

/**
 * Send successful response with custom message
 */
const sendSuccess = (res, data, message = 'Request successful', statusCode = 200) => {
  return res.status(statusCode).json({
    success: true,
    data,
    message,
    error: null
  });
};

/**
 * Send error response
 */
const sendError = (res, message, code, statusCode = 500, details = null) => {
  return res.status(statusCode).json({
    success: false,
    data: null,
    message,
    error: {
      code,
      details
    }
  });
};

module.exports = {
  responseHandler,
  sendSuccess,
  sendError
};
