export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly extra?: { fields?: Record<string, string>; details?: unknown },
  ) {
    super(message);
  }
}

export const badRequest = (message: string, extra?: HttpError['extra']) =>
  new HttpError(400, 'bad_request', message, extra);
export const unauthorized = (message = 'Sign in to continue') => new HttpError(401, 'unauthorized', message);
export const forbidden = (message = 'You do not have access to this') => new HttpError(403, 'forbidden', message);
/** Used instead of 403 where revealing that a resource exists would itself leak information. */
export const notFound = (what = 'Resource') => new HttpError(404, 'not_found', `${what} not found`);
export const conflict = (message: string, details?: unknown) =>
  new HttpError(409, 'conflict', message, details === undefined ? undefined : { details });
