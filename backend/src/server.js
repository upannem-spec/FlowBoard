import app from './app.js';
import { env } from './config/env.js';

const server = app.listen(env.port, () => {
  console.log(`[server] Kanban Board API listening on http://localhost:${env.port}`);
  console.log(`[server] Environment: ${env.nodeEnv}`);
  console.log(`[server] Supabase:    ${env.supabaseUrl}`);
});

/** Graceful shutdown so container platforms can stop the process cleanly. */
const shutdown = (signal) => () => {
  console.log(`[server] ${signal} received - closing HTTP server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 10_000).unref();
};

process.on('SIGTERM', shutdown('SIGTERM'));
process.on('SIGINT', shutdown('SIGINT'));
