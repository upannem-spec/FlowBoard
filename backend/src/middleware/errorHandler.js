import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

/** 404 for unknown routes. */
export const notFound = (req, res) => {
  res.status(404).json({
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `No route matches ${req.method} ${req.originalUrl}.`,
    },
  });
};

/** Translates PostgREST / PostgreSQL error codes into readable API errors. */
function fromDatabase(error) {
  const code = error?.code;

  if (code === 'PGRST116') return ApiError.notFound('The requested record does not exist.');
  if (code === '23505') return ApiError.conflict('That record already exists.');
  if (code === '23503') return ApiError.badRequest('A referenced record does not exist.');
  if (code === '23514') return ApiError.badRequest('A value violates a database constraint.');
  if (code === '42501') return ApiError.forbidden('The database refused this operation (RLS policy).');
  if (code === '42P01') return ApiError.internal('Database schema is missing a table. Run database/schema.sql.');
  if (code === '22P02' || code === '22007' || code === '22008') {
    return ApiError.badRequest('A path or query value has an invalid format.');
  }

  return null;
}

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let error = err;

  if (error instanceof ZodError) {
    error = ApiError.badRequest(
      'Request validation failed.',
      error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      }))
    );
  }

  // Body-parser failures carry their own status: malformed JSON is a 400 and an
  // oversized body is a 413, not a server error.
  if (!(error instanceof ApiError) && error?.type === 'entity.parse.failed') {
    error = new ApiError(400, 'INVALID_JSON', 'The request body is not valid JSON.');
  }
  if (!(error instanceof ApiError) && error?.type === 'entity.too.large') {
    error = new ApiError(413, 'PAYLOAD_TOO_LARGE', 'The request body is too large (limit 100 kb).');
  }

  if (!(error instanceof ApiError) && error?.code) {
    const mapped = fromDatabase(error);
    if (mapped) error = mapped;
  }

  const status =
    error instanceof ApiError
      ? error.status
      : Number(error?.status || error?.statusCode) || 500;

  if (status >= 500) {
    console.error('[error]', err);
  }

  const code =
    error instanceof ApiError ? error.code : error?.code || 'INTERNAL_ERROR';

  res.status(status).json({
    error: {
      code,
      message:
        error instanceof ApiError || error?.expose
          ? error.message
          : 'Unexpected server error. Please try again.',
      // Database errors never reach the client; the log has the detail.
      ...(error.details && code !== 'DB_ERROR' ? { details: error.details } : {}),
      // A stack trace is only useful locally, never in a response.
      ...(!env.isProduction && !(error instanceof ApiError) ? { stack: error.stack } : {}),
    },
  });
};
