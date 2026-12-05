import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().default(4000),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET must be at least 32 characters'),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:5173')
    .transform((v) => v.split(',').map((s) => s.trim()).filter(Boolean)),
  /** Set when the API sits behind a proxy (Railway, Render, Fly) so req.ip is the client. */
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  BREAK_GLASS_HOURS: z.coerce.number().int().min(1).max(72).default(4),
  /** Internal ML service. Leave unset to switch AI features off (they answer 503). */
  ML_SERVICE_URL: z.string().url().optional(),
  ML_SERVICE_TOKEN: z.string().optional(),
  ML_TIMEOUT_MS: z.coerce.number().int().min(1000).max(120_000).default(60_000),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`).join('\n');
    // Fail fast and loudly: a half-configured EHR backend should never boot.
    throw new Error(`Invalid environment configuration:\n${problems}`);
  }
  if (parsed.data.ML_SERVICE_URL && (parsed.data.ML_SERVICE_TOKEN?.length ?? 0) < 32) {
    throw new Error('ML_SERVICE_TOKEN must be at least 32 characters when ML_SERVICE_URL is set');
  }
  if (parsed.data.JWT_ACCESS_SECRET === parsed.data.JWT_REFRESH_SECRET) {
    throw new Error('JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must differ');
  }
  return parsed.data;
}

export const env = load();
export const isProd = env.NODE_ENV === 'production';
