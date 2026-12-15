const ApiError = require('../utils/ApiError');

/**
 * Validates req[source] against a zod schema.
 * - body:  the parsed (trimmed/coerced) result replaces req.body
 * - query: the parsed result is stored on req.validatedQuery (req.query stays untouched)
 */
const validate =
  (schema, source = 'body') =>
  (req, _res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      const details = result.error.issues.map((i) => ({
        field: i.path.join('.'),
        message: i.message,
      }));
      return next(new ApiError(400, 'Validation failed', details));
    }
    if (source === 'query') req.validatedQuery = result.data;
    else req[source] = result.data;
    return next();
  };

// Rejects malformed ids early so they return 400 rather than a CastError.
const validateObjectId = (req, _res, next) => {
  if (!/^[0-9a-fA-F]{24}$/.test(req.params.id)) {
    return next(new ApiError(400, 'Invalid application id'));
  }
  return next();
};

module.exports = { validate, validateObjectId };
