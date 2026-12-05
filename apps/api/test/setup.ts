import { afterAll, beforeAll, beforeEach, inject } from 'vitest';

// Must be set before anything imports config/env.ts.
process.env.NODE_ENV = 'test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-that-is-at-least-32-chars';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-that-is-at-least-32-chars';
process.env.ML_SERVICE_URL = 'http://127.0.0.1:4599';
process.env.ML_SERVICE_TOKEN = 'test-ml-token-that-is-at-least-32-characters';
process.env.MONGODB_URI = `${inject('mongoUri').replace(/\/$/, '')}/medistore-test`;

const { default: mongoose } = await import('mongoose');

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI!);
});

beforeEach(async () => {
  // dropDatabase bypasses the audit model's immutability hooks, which is what we want between tests.
  await mongoose.connection.dropDatabase();
  await mongoose.connection.syncIndexes();
});

afterAll(async () => {
  await mongoose.disconnect();
});
