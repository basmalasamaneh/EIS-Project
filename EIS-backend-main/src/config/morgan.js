const morgan = require('morgan');
const logger = require('./logger');

// Create morgan format that logs to winston
const stream = {
  write: (message) => logger.http(message)
};

// Skip favicon requests
const skip = (req) => {
  return req.path === '/favicon.ico';
};

// Morgan middleware configured for winston
const morganMiddleware = morgan(
  ':remote-addr - :remote-user [:date[clf]] ":method :url HTTP/:http-version" :status :res[content-length] ":referrer" ":user-agent" - :response-time ms',
  { stream, skip }
);

module.exports = morganMiddleware;
