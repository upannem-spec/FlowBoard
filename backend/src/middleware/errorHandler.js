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

  if (!(error instanceof ApiError) && error?.code) {
    const mapped = fromDatabase(error);
    if (mapped) error = mapped;
  }

  const status = error instanceof ApiError ? error.status : 500;

  if (status >= 500) {
    console.error('[error]', err);
  }

  res.status(status).json({
    error: {
      code: error instanceof ApiError ? error.code : 'INTERNAL_ERROR',
      message:
        error instanceof ApiError ? error.message : 'Unexpected server error. Please try again.',
      ...(error.details && error.code !== 'DB_ERROR' ? { details: error.details } : {}),
      ...(env.isProduction || error instanceof ApiError ? {} : { stack: error.stack }),
    },
  });
};
