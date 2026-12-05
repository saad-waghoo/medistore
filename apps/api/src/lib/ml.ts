import { env } from '../config/env.js';
import { HttpError } from './errors.js';
import { logger } from './logger.js';

/**
 * Client for the internal ML service. Callers must have already checked
 * permission and chart access: this only moves data the caller is entitled to.
 */
export async function ml<T>(path: string, body: unknown, opts: { contentType?: string; timeoutMs?: number } = {}): Promise<T> {
  if (!env.ML_SERVICE_URL || !env.ML_SERVICE_TOKEN) {
    throw new HttpError(503, 'ai_unavailable', 'AI features are switched off on this server');
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? env.ML_TIMEOUT_MS);
  try {
    const res = await fetch(new URL(path, env.ML_SERVICE_URL), {
      method: 'POST',
      headers: { 'Content-Type': opts.contentType ?? 'application/json', 'X-Internal-Token': env.ML_SERVICE_TOKEN },
      body: opts.contentType ? new Uint8Array(body as Buffer) : JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      if (res.status === 400 || res.status === 413 || res.status === 415) {
        throw new HttpError(res.status, 'bad_request', (detail as { detail?: string }).detail ?? 'The AI service rejected that input');
      }
      logger.error({ status: res.status, path }, 'ml service error');
      throw new HttpError(502, 'ai_error', 'The AI service had a problem. Try again shortly.');
    }
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    logger.error({ err: (err as Error).message, path }, 'ml service unreachable');
    throw new HttpError(503, 'ai_unavailable', 'The AI service is not reachable right now');
  } finally {
    clearTimeout(timer);
  }
}
