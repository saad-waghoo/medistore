import type { ErrorRequestHandler, RequestHandler } from 'express';
import mongoose from 'mongoose';
import { HttpError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

export const notFoundHandler: RequestHandler = (req, res) => {
  res.status(404).json({ error: { code: 'not_found', message: `No route for ${req.method} ${req.path}` } });
};

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: { code: err.code, message: err.message, ...err.extra } });
    return;
  }
  // body-parser failures
  if (err?.type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'payload_too_large', message: 'Request body is too large' } });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'bad_request', message: 'Malformed JSON' } });
    return;
  }
  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({ error: { code: 'bad_request', message: `Invalid ${err.path}` } });
    return;
  }
  if (err?.code === 11000) {
    res.status(409).json({ error: { code: 'conflict', message: 'That already exists' } });
    return;
  }

  logger.error({ err, path: req.path, method: req.method }, 'unhandled error');
  // Never leak stack traces or driver messages to clients.
  res.status(500).json({ error: { code: 'internal', message: 'Something went wrong on our side' } });
};
