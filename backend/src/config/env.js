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

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 5000),
  supabaseUrl: process.env.SUPABASE_URL,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY,
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  isProduction: (process.env.NODE_ENV || 'development') === 'production',
};
