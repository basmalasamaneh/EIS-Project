const swaggerJSDoc = require('swagger-jsdoc');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'EIS Backend API',
      version: '0.1.0'
    }
  },
  apis: ['./src/routes/*.js']
};

module.exports = swaggerJSDoc(options);
