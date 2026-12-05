import { ApiError } from './ApiError.js';

/**
 * Turns a PostgREST/Postgres error into an ApiError without ever putting the
 * raw database text in the response body.
 *  - 22P02 (invalid text representation) is almost always a malformed id in the
 *    URL, so it becomes a 400 instead of a 500.
 */
export function dbError(error, fallback = 'The database rejected this request.') {
  if (error?.code === '22P02') {
    return ApiError.badRequest('A path or query value has an invalid format.');
  }
  if (error?.code === 'PGRST116') {
    return ApiError.notFound('The requested record does not exist.');
  }
  return new ApiError(500, 'DB_ERROR', fallback, error);
}
