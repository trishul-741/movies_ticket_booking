import { MongoMemoryReplSet } from 'mongodb-memory-server';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { randomBytes } from 'node:crypto';
const repl = await MongoMemoryReplSet.create({
  binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
  replSet: { count: 1 },
});
const env = {
  ...process.env,
  NODE_ENV: 'test',
  MONGODB_URI: repl.getUri('cineseat_e2e'),
  JWT_SECRET: randomBytes(48).toString('hex'),
  CLIENT_URL: 'http://localhost:5174',
  PORT: '5001',
  ADMIN_EMAIL: 'browser-admin@example.test',
  ADMIN_PASSWORD: 'Browser-test-only-123!',
  DEMO_PASSWORD: 'Browser-test-only-123!',
  VITE_API_BASE_URL: 'http://localhost:5001/api/v1',
};
const seed = spawn(process.execPath, ['src/scripts/seed.js'], {
  cwd: resolve('server'),
  env,
  stdio: 'inherit',
});
const code = await new Promise((r) => seed.on('exit', r));
if (code !== 0) {
  await repl.stop();
  process.exit(code || 1);
}
const api = spawn(process.execPath, ['src/server.js'], {
  cwd: resolve('server'),
  env,
  stdio: 'inherit',
});
let ready = false;
for (let i = 0; i < 100; i++) {
  try {
    if ((await fetch('http://localhost:5001/api/v1/health')).ok) {
      ready = true;
      break;
    }
  } catch {
    /* API may still be opening its listener. */
  }
  await new Promise((r) => setTimeout(r, 100));
}
if (!ready) {
  api.kill();
  await repl.stop();
  throw new Error('Browser-test API failed to start');
}
const client = spawn(
  process.execPath,
  [resolve('node_modules/vite/bin/vite.js'), '--port', '5174', '--strictPort'],
  { cwd: resolve('client'), env, stdio: 'inherit' },
);
async function stop() {
  api.kill();
  client.kill();
  await repl.stop();
  process.exit(0);
}
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
