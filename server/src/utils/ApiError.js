/**
 * Error with an HTTP status code. Thrown from controllers/middleware and
 * turned into a JSON response by middleware/errorHandler.js.
 */
class ApiError extends Error {
  constructor(statusCode, message, details) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = ApiError;
