import pino from 'pino';
import { env, isProd } from '../config/env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
  // Never let credentials or PHI-bearing bodies reach the logs.
  redact: {
    paths: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]', '*.password'],
    remove: true,
  },
  ...(isProd ? {} : { transport: { target: 'pino-pretty', options: { singleLine: true } } }),
});
