import { beforeAll, afterAll, it, expect } from 'vitest';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';
import {
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
  User,
} from '../../src/models/index.js';
const exec = promisify(execFile);
let repl;
beforeAll(async () => {
  repl = await MongoMemoryReplSet.create({
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    replSet: { count: 1 },
  });
  await mongoose.connect(repl.getUri());
}, 180000);
afterAll(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});
it('seeds future shows, accounts and bookings twice without duplication', async () => {
  const env = {
    ...process.env,
    MONGODB_URI: repl.getUri(),
    JWT_SECRET: 'seed-test-secret-only-at-least-32-characters',
    CLIENT_URL: 'http://localhost:5173',
    ADMIN_EMAIL: 'seed-admin@example.test',
    ADMIN_PASSWORD: 'temporary-seed-test-password',
    DEMO_PASSWORD: 'temporary-demo-test-password',
  };
  const run = () =>
    exec(process.execPath, ['src/scripts/seed.js'], {
      cwd: fileURLToPath(new URL('../../', import.meta.url)),
      env,
      timeout: 120000,
    });
  await run();
  const counts = async () =>
    Promise.all([
      Movie.countDocuments(),
      Theatre.countDocuments(),
      Screen.countDocuments(),
      Showtime.countDocuments(),
      Booking.countDocuments(),
      User.countDocuments(),
    ]);
  const first = await counts();
  expect(first[0]).toBe(9);
  expect(first[1]).toBe(3);
  expect(first[2]).toBe(6);
  expect(first[3]).toBeGreaterThan(100);
  expect(first[4]).toBe(2);
  expect(first[5]).toBe(3);
  expect(
    await Showtime.countDocuments({ startTime: { $lte: new Date() } }),
  ).toBe(0);
  await run();
  expect(await counts()).toEqual(first);
}, 180000);
