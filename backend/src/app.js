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
      if (env.corsOrigins.includes('*') || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} is not allowed by CORS.`));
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
  let database = 'unreachable';
  try {
    const { error } = await authClient
      .from('profiles')
      .select('id', { count: 'exact', head: true });
    database = error ? `error: ${error.message}` : 'connected';
  } catch (error) {
    database = `error: ${error.message}`;
  }

  res.json({
    status: 'ok',
    service: 'kanban-board-api',
    version: '1.0.0',
    environment: env.nodeEnv,
    database,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
