import 'dotenv/config';

const REQUIRED = ['SUPABASE_URL', 'SUPABASE_ANON_KEY'];

const missing = REQUIRED.filter((key) => !process.env[key] || process.env[key].trim() === '');

if (missing.length > 0) {
  // Fail fast: the API is useless without a database connection.
  console.error(
    `[config] Missing required environment variables: ${missing.join(', ')}\n` +
      '         Copy backend/.env.example to backend/.env and fill in the values.'
  );
  process.exit(1);
}

// Render sets RENDER=true; defaulting to production there keeps stack traces
// out of responses even when NODE_ENV was never configured.
const nodeEnv =
  process.env.NODE_ENV || (process.env.RENDER ? 'production' : 'development');

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  console.error(`[config] PORT must be an integer between 1 and 65535 (received "${process.env.PORT}").`);
  process.exit(1);
}

// Origins are compared case-insensitively and without a trailing slash, so a
// stray "/" in the dashboard does not silently block the browser.
const corsOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, '').toLowerCase())
  .filter(Boolean);

if (corsOrigins.includes('*')) {
  console.warn(
    '[config] CORS_ORIGIN contains "*", which is ignored. List each origin explicitly ' +
      '(for example https://your-app.vercel.app).'
  );
}

export const env = {
  nodeEnv,
  // Public URL of the frontend. Supabase sends the recovery link here, so it
  // must also be listed under Authentication -> URL Configuration.
  appUrl: (process.env.APP_URL || corsOrigins[0] || 'http://localhost:5173').replace(/\/+$/, ''),
  port,
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  corsOrigins: corsOrigins.filter((origin) => origin !== '*'),
  isProduction: nodeEnv === 'production',
};
