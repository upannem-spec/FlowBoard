import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  // Log the host only: the full URL carries the project ref, which is not a
  // secret but does not belong in platform logs either.
  let host = 'unknown';
  try {
    host = new URL(env.supabaseUrl).host;
  } catch {
    host = 'invalid SUPABASE_URL';
  }
  console.log(`[server] API listening on port ${env.port} (${env.nodeEnv}), db ${host}`);
});

/** Graceful shutdown so container platforms can stop the process cleanly. */
const shutdown = (signal) => () => {
  console.log(`[server] ${signal} received - closing HTTP server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on('SIGTERM', shutdown('SIGTERM'));
process.on('SIGINT', shutdown('SIGINT'));
