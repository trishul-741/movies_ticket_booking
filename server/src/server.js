import { validateEnv } from './config/env.js';
import { connectDatabase } from './config/database.js';
import { app } from './app.js';
import mongoose from 'mongoose';
try {
  validateEnv();
  await connectDatabase();
  const server = app.listen(process.env.PORT || 5000, () =>
    console.log('CineSeat API listening on port ' + (process.env.PORT || 5000)),
  );
  for (const signal of ['SIGINT', 'SIGTERM'])
    process.on(signal, () =>
      server.close(async () => {
        await mongoose.disconnect();
        process.exit(0);
      }),
    );
} catch (error) {
  console.error(error.message);
  await mongoose.disconnect();
  process.exit(1);
}
