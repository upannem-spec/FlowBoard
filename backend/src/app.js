import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { authClient } from './config/supabase.js';
import routes from './routes/index.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';
import { apiLimiter, healthLimiter } from './middleware/rateLimit.js';

const app = express();

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet());
app.use(
  cors({
    origin(origin, callback) {
      // Allow server-to-server / Postman / curl requests (no Origin header).
      if (!origin) return callback(null, true);
      const normalized = String(origin).trim().replace(/\/+$/, '').toLowerCase();
      // Explicit allow-list only: a wildcard would let any site call the API
      // with the user's token attached.
      if (env.corsOrigins.includes(normalized)) {
        return callback(null, true);
      }
      // A rejected origin is a client error, not a server fault.
      const blocked = new Error('Origin not allowed by CORS.');
      blocked.status = 403;
      blocked.code = 'CORS_FORBIDDEN';
      return callback(blocked);
    },
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 86400,
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(morgan(env.isProduction ? 'combined' : 'dev'));

/** Liveness + database reachability probe. */
app.get('/api/health', healthLimiter, async (req, res) => {
  let database = 'connected';
  try {
    const { error } = await authClient
      .from('profiles')
      .select('id', { count: 'exact', head: true });
    if (error) {
      database = 'unreachable';
      console.error('[health] database probe failed:', error.message);
    }
  } catch (error) {
    database = 'unreachable';
    console.error('[health] database probe threw:', error.message);
  }

  const healthy = database === 'connected';

  // 503 tells Render (and any uptime monitor) the truth when the database is down.
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    service: 'kanban-board-api',
    environment: env.nodeEnv,
    database,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
