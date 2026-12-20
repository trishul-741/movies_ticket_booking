import mongoose from 'mongoose';
import { models } from '../models/index.js';
export async function connectDatabase() {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  if (!hello.setName && hello.msg !== 'isdbgrid')
    throw new Error(
      'MongoDB replica set required: transactions cannot be disabled',
    );
  await Promise.all(models.map((m) => m.init()));
  console.log('MongoDB connected; transactional deployment verified');
}
