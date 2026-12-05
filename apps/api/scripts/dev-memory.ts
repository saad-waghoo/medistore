/**
 * Zero-setup local run: starts a throwaway in-memory MongoDB, seeds demo data,
 * then boots the API. Nothing to install, nothing persisted.
 */
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

const mongo = await MongoMemoryServer.create();
process.env.MONGODB_URI = mongo.getUri('medistore');
process.env.JWT_ACCESS_SECRET ??= randomBytes(48).toString('base64url');
process.env.JWT_REFRESH_SECRET ??= randomBytes(48).toString('base64url');
// The local ML service (npm run dev:ml) uses the same dev-only token. Never reuse it in production.
process.env.ML_SERVICE_URL ??= 'http://127.0.0.1:8000';
process.env.ML_SERVICE_TOKEN ??= 'dev-only-ml-token-change-me-in-production-0000';

const { default: mongoose } = await import('mongoose');
const { seed } = await import('./seed-data.js');
await mongoose.connect(process.env.MONGODB_URI);
const result = await seed();
await mongoose.disconnect();

console.log(`\n  In-memory database seeded. Password for every demo account: ${result.password}`);
console.table(result.accounts);

const stop = async () => {
  await mongo.stop();
  process.exit(0);
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);

await import('../src/server.js');
