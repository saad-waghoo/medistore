import mongoose from 'mongoose';
import { logger } from './lib/logger.js';

// Drop unknown keys from query filters instead of passing them to MongoDB.
// Operator injection ({"$gt": ""}) is stopped earlier: every input is parsed by
// a zod schema that only accepts the primitive types each field expects.
mongoose.set('strictQuery', true);

export async function connectDb(uri: string) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 10_000 });
  await mongoose.connection.syncIndexes();
  logger.info({ db: mongoose.connection.name }, 'connected to MongoDB');
}

export const disconnectDb = () => mongoose.disconnect();
