import { authClient, supabaseForUser } from '../config/supabase.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { dbError } from '../utils/dbError.js';

/** Maps Supabase Auth errors onto our own error contract. */
function mapAuthError(error) {
  const message = error?.message || 'Authentication failed.';
  const lower = message.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return new ApiError(401, 'INVALID_CREDENTIALS', 'E-mail or password is incorrect.');
  }
  if (lower.includes('email not confirmed')) {
    return new ApiError(403, 'EMAIL_NOT_CONFIRMED', 'Please confirm your e-mail address before signing in.');
  }
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return ApiError.conflict('An account with this e-mail already exists.');
  }
  if (lower.includes('rate limit') || lower.includes('too many')) {
    return new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many attempts. Please wait a moment and try again.');
  }
  if (error?.status && error.status >= 400 && error.status < 500) {
    return new ApiError(error.status, 'AUTH_ERROR', message);
  }
  return new ApiError(500, 'AUTH_ERROR', message);
}

const toSession = (session) =>
  session
    ? {
        accessToken: session.access_token,
        refreshToken: session.refresh_token,
        tokenType: session.token_type,
        expiresIn: session.expires_in,
        expiresAt: session.expires_at,
      }
    : null;

/** POST /api/auth/register */
export const register = asyncHandler(async (req, res) => {
  const { fullName, email, password } = req.validated.body;

  const { data, error } = await authClient.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName } },
  });

  if (error) throw mapAuthError(error);

  // Supabase returns a user with an empty identities array for an existing e-mail.
  if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
    throw ApiError.conflict('An account with this e-mail already exists.');
  }

  const needsEmailConfirmation = !data.session;

  res.status(201).json({
    message: needsEmailConfirmation
      ? 'Registration successful. Confirm your e-mail address, then sign in.'
      : 'Registration successful.',
    needsEmailConfirmation,
    user: data.user
      ? { id: data.user.id, email: data.user.email, fullName: fullName }
      : null,
    session: toSession(data.session),
  });
});

/** POST /api/auth/login */
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.validated.body;

  const { data, error } = await authClient.auth.signInWithPassword({ email, password });
  if (error) throw mapAuthError(error);

  // Query as the signed-in user: profiles is protected by RLS, so the
  // anonymous client would silently return no row.
  if (!data.session?.access_token) {
    throw new ApiError(401, 'INVALID_TOKEN', 'Sign-in did not return a session. Try again.');
  }

  const userDb = supabaseForUser(data.session.access_token);
  const { data: profile, error: profileError } = await userDb
    .from('profiles')
    .select('id, email, full_name, job_title, avatar_url')
    .eq('id', data.user.id)
    .maybeSingle();

  if (profileError) throw new ApiError(500, 'DB_ERROR', 'Could not load your profile.');

  res.json({
    message: 'Signed in successfully.',
    user: {
      id: data.user.id,
      email: data.user.email,
      fullName: profile?.full_name || data.user.user_metadata?.full_name || '',
      jobTitle: profile?.job_title || null,
      avatarUrl: profile?.avatar_url || null,
    },
    session: toSession(data.session),
  });
});

/** POST /api/auth/refresh */
export const refresh = asyncHandler(async (req, res) => {
  const { refreshToken } = req.validated.body;

  const { data, error } = await authClient.auth.refreshSession({ refresh_token: refreshToken });
  if (error || !data?.session) {
    throw new ApiError(401, 'INVALID_REFRESH_TOKEN', 'Session expired. Please sign in again.');
  }

  res.json({
    message: 'Session refreshed.',
    session: toSession(data.session),
  });
});

/** POST /api/auth/logout - revokes the refresh token server-side. */
export const logout = asyncHandler(async (req, res) => {
  // supabase-js only calls GoTrue when the client holds a session; a client
  // built from a bare Authorization header does not, so call the endpoint.
  const response = await fetch(`${env.supabaseUrl}/auth/v1/logout`, {
    method: 'POST',
    headers: {
      apikey: env.supabaseAnonKey,
      Authorization: `Bearer ${req.accessToken}`,
    },
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok && ![401, 403].includes(response.status)) {
    throw new ApiError(502, 'AUTH_ERROR', 'Could not revoke the session. Try again.');
  }

  res.status(204).send();
});

/** GET /api/auth/me */
export const me = asyncHandler(async (req, res) => {
  const { data, error } = await req.db
    .from('profiles')
    .select('id, email, full_name, job_title, avatar_url, created_at')
    .eq('id', req.user.id)
    .maybeSingle();

  if (error) throw dbError(error);
  if (!data) throw ApiError.notFound('Profile not found. Run database/schema.sql so the profile trigger exists.');

  res.json({ user: data });
});

/* ------------------------------------------------------------------ */
/* Password reset                                                      */
/*                                                                     */
/* FlowBoard has no password column: Supabase Auth stores the hash      */
/* (bcrypt, inside GoTrue) and owns the recovery token. A reset link    */
/* carries a short-lived recovery JWT, which is what authorises the     */
/* password change below. That keeps one source of truth for accounts   */
/* instead of a second users table this codebase does not have.         */
/* ------------------------------------------------------------------ */

export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.validated.body;

  const { error } = await authClient.auth.resetPasswordForEmail(email, {
    redirectTo: `${env.appUrl}/reset-password`,
  });

  // Supabase answers the same way whether or not the address is registered, so
  // this endpoint cannot be used to discover who has an account.
  if (error && /rate limit|too many|exceeded/i.test(error.message)) {
    throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Too many reset emails. Please try again later.');
  }
  if (error) console.warn('[auth] resetPasswordForEmail:', error.message);

  const body = { message: 'If that email is registered, a reset link has been sent.' };

  if (!env.isProduction) {
    body.dev_hint =
      `Supabase emails the recovery link. The redirect must be allowed under ` +
      `Authentication > URL Configuration: ${env.appUrl}/reset-password`;
  }

  res.status(200).json(body);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const { accessToken, password } = req.validated.body;
  const userDb = supabaseForUser(accessToken);

  // The recovery token is a normal JWT: if it is expired, already used or
  // forged, getUser() rejects it.
  const { data: userData, error: userError } = await userDb.auth.getUser(accessToken);
  if (userError || !userData?.user) {
    throw new ApiError(400, 'INVALID_RESET_TOKEN', 'Reset link is invalid or has expired.');
  }

  const { error } = await userDb.auth.updateUser({ password });
  if (error) {
    if (/should be at least|weak|same as|different from/i.test(error.message)) {
      throw ApiError.badRequest(error.message);
    }
    throw new ApiError(400, 'INVALID_RESET_TOKEN', 'Reset link is invalid or has expired.');
  }

  // Single use: revoke every refresh token for this account, so replaying the
  // same link cannot mint a new session. Best effort — the password is already
  // changed at this point.
  try {
    await userDb.auth.signOut({ scope: 'global' });
  } catch (signOutError) {
    console.warn('[auth] post-reset signOut failed:', signOutError.message);
  }

  res.status(200).json({ message: 'Password updated successfully.' });
});
