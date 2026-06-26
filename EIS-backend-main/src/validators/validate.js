/**
 * Middleware to validate request body, params, or query against Joi schema
 */
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    const dataToValidate = req[property];
    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const messages = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));
      
      return res.status(400).json({
        success: false,
        data: null,
        message: 'Validation error',
        error: {
          code: 'VALIDATION_ERROR',
          details: messages
        }
      });
    }

    req[property] = value;
    next();
  };
};

module.exports = validate;
