import jwt from 'jsonwebtoken';
import { randomBytes } from 'node:crypto';
import { User } from '../models/index.js';
import { assert } from '../utils/rules.js';
import { config } from '../config/env.js';
export const cookieOptions = () => ({
  httpOnly: true,
  secure: config.production,
  sameSite: 'lax',
  path: '/',
});
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
export const auth = wrap(async (req, res, next) => {
  try {
    const payload = jwt.verify(req.cookies.accessToken, process.env.JWT_SECRET);
    req.user = await User.findById(payload.sub);
  } catch {
    assert(false, 401, 'Please log in');
  }
  assert(req.user, 401, 'Please log in');
  next();
});
export const admin = (req, res, next) => {
  assert(req.user.role === 'ADMIN', 403, 'Administrator access required');
  next();
};
export function csrf(req, res, next) {
  if (!req.cookies.csrf) {
    res.cookie('csrf', randomBytes(24).toString('hex'), cookieOptions());
  }
  if (!['GET', 'HEAD', 'OPTIONS'].includes(req.method)) {
    assert(req.get('origin') === config.origin, 403, 'Invalid request origin');
    assert(
      req.cookies.csrf && req.get('x-csrf-token') === req.cookies.csrf,
      403,
      'Invalid CSRF token',
    );
  }
  next();
}
export const validate = (schema) => (req, res, next) => {
  req.input = schema.parse(req.body);
  next();
};
