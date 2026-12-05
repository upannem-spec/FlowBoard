import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * Shared client options.
 * - persistSession: false  -> this is a server, there is no browser storage.
 * - autoRefreshToken: false -> refresh happens explicitly via /api/auth/refresh.
 */
const baseOptions = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/** Anonymous client: used for sign-up, sign-in, refresh and token verification. */
export const authClient = createClient(env.supabaseUrl, env.supabaseAnonKey, baseOptions);

/**
 * Returns a client that forwards the caller's JWT to PostgREST, so every query
 * runs as that user and Row Level Security is enforced by PostgreSQL itself.
 * No service-role key is used anywhere in this project.
 */
export const supabaseForUser = (accessToken) =>
  createClient(env.supabaseUrl, env.supabaseAnonKey, {
    ...baseOptions,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
