import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import { pinoHttp } from 'pino-http';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';
import { authenticate, requirePasswordChanged } from './middleware/authenticate.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';
import { authRouter } from './routes/auth.js';
import { patientsRouter } from './routes/patients.js';
import { appointmentsRouter, doctorsRouter } from './routes/appointments.js';
import { pharmacyRouter } from './routes/pharmacy.js';
import { adminRouter } from './routes/admin.js';
import { aiRouter } from './routes/ai.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, cb) {
        // Allow same-origin / server-to-server (no Origin header) and the explicit allowlist only.
        if (!origin || env.CORS_ORIGINS.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
      methods: ['GET', 'POST', 'PATCH', 'DELETE'],
      maxAge: 600,
    }),
  );
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  if (env.NODE_ENV !== 'test') {
    app.use(
      pinoHttp({
        logger,
        autoLogging: { ignore: (req) => req.url === '/api/v1/health' },
        // Method, path and status only: query strings can carry patient names from searches.
        serializers: {
          req: (req: { method: string; url: string }) => ({ method: req.method, path: req.url.split('?')[0] }),
          res: (res: { statusCode: number }) => ({ status: res.statusCode }),
        },
      }),
    );
  }
  app.use(
    '/api',
    rateLimit({
      windowMs: 60_000,
      limit: env.NODE_ENV === 'test' ? 10_000 : 300,
      standardHeaders: 'draft-7',
      legacyHeaders: false,
      message: { error: { code: 'rate_limited', message: 'Slow down a little and try again.' } },
    }),
  );
  // PHI must never sit in a shared or browser cache.
  app.use('/api', (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  app.get('/api/v1/health', (_req, res) => {
    const up = mongoose.connection.readyState === 1;
    res.status(up ? 200 : 503).json({ status: up ? 'ok' : 'degraded', db: up ? 'up' : 'down' });
  });

  const v1 = express.Router();
  v1.use('/auth', authRouter);

  // Everything below requires a signed-in user who isn't on a temporary password.
  v1.use(authenticate, requirePasswordChanged);
  v1.use(aiRouter); // /triage, /patients/search, /patients/:id/summary, /ocr/prescription
  v1.use('/patients', patientsRouter);
  v1.use('/appointments', appointmentsRouter);
  v1.use('/doctors', doctorsRouter);
  v1.use('/pharmacy', pharmacyRouter);
  v1.use('/admin', adminRouter);

  app.use('/api/v1', v1);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
