import mongoose from 'mongoose';
import { seed } from './seed-data.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Set MONGODB_URI (see .env.example), or run `npm run dev:memory` for a throwaway database.');
  process.exit(1);
}
if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
  console.error('Refusing to wipe a production database. Pass --force if you really mean it.');
  process.exit(1);
}

await mongoose.connect(uri);
const result = await seed();
console.log(`Seeded ${result.users} users. Every demo account uses the password: ${result.password}`);
console.table(result.accounts);
await mongoose.disconnect();
