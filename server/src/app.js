import './config/env.js';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { randomUUID } from 'node:crypto';
import { ZodError } from 'zod';
import { config } from './config/env.js';
import { csrf } from './middleware/security.js';
import { router } from './routes/index.js';
export const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.origin, credentials: true }));
app.use(express.json({ limit: '32kb' }));
app.use(cookieParser());
app.use((req, res, next) => {
  req.requestId = randomUUID();
  res.set('X-Request-Id', req.requestId);
  const start = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV !== 'test')
      console.log(
        JSON.stringify({
          requestId: req.requestId,
          method: req.method,
          path: req.path,
          status: res.statusCode,
          duration: Date.now() - start,
        }),
      );
  });
  next();
});
app.use(rateLimit({ windowMs: 60000, limit: 300 }));
app.use(csrf);
app.use('/api/v1', router);
app.use((req, res) =>
  res.status(404).json({ error: { message: 'Endpoint not found' } }),
);
app.use((error, req, res, next) => {
  const status =
    error instanceof ZodError || error.name === 'CastError'
      ? 400
      : error.code === 11000
        ? 409
        : error.status || error.statusCode || 500;
  if (status >= 500)
    console.error(
      JSON.stringify({ requestId: req.requestId, message: error.message }),
    );
  res.status(status).json({
    error: {
      message:
        status === 500
          ? 'Unexpected server error'
          : error.code === 11000
            ? 'Record already exists'
            : error.message,
      requestId: req.requestId,
      ...(error instanceof ZodError ? { details: error.issues } : {}),
    },
  });
});
