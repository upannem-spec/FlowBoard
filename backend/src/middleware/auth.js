import { authClient, supabaseForUser } from '../config/supabase.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

/**
 * Verifies the Supabase JWT sent in the Authorization header and attaches:
 *   req.user        -> { id, email, user_metadata }
 *   req.accessToken -> the raw token
 *   req.db          -> a Supabase client bound to that token (RLS enforced)
 */
export const requireAuth = asyncHandler(async (req, res, next) => {
  // Tolerate any amount of whitespace between the scheme and the token.
  const match = /^bearer\s+(\S+)$/i.exec((req.headers.authorization || '').trim());
  const token = match?.[1];

  if (!token) {
    throw ApiError.unauthorized(
      'Missing or malformed Authorization header. Expected: "Bearer <access_token>".'
    );
  }

  const { data, error } = await authClient.auth.getUser(token);

  if (error || !data?.user) {
    throw new ApiError(
      401,
      'INVALID_TOKEN',
      'Access token is invalid or has expired. Obtain a new one via POST /api/auth/refresh.'
    );
  }

  req.user = {
    id: data.user.id,
    email: data.user.email,
    user_metadata: data.user.user_metadata,
  };
  req.accessToken = token;
  req.db = supabaseForUser(token);

  return next();
});
