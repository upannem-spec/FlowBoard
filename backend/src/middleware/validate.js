import { ApiError } from '../utils/ApiError.js';

/**
 * Zod validation middleware.
 * Validated (and coerced) output is stored on req.validated[source] so the
 * raw request objects are never mutated.
 */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source]);

  if (!result.success) {
    const details = result.error.issues.map((issue) => ({
      field: issue.path.join('.') || source,
      message: issue.message,
    }));
    return next(ApiError.badRequest('Request validation failed.', details));
  }

  req.validated = { ...(req.validated || {}), [source]: result.data };
  return next();
};
