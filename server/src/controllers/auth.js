import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { assert } from '../utils/rules.js';
import { cookieOptions } from '../middleware/security.js';
const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
});
function signedIn(res, user, status = 200) {
  res.cookie(
    'accessToken',
    jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '1h',
    }),
    { ...cookieOptions(), maxAge: 3600000 },
  );
  res.status(status).json({ data: publicUser(user) });
}
export async function register(req, res) {
  const { name, email, password } = req.input;
  const user = await User.create({
    name,
    email,
    passwordHash: await bcrypt.hash(password, 12),
    role: 'CUSTOMER',
  });
  signedIn(res, user, 201);
}
export async function login(req, res) {
  const user = await User.findOne({ email: req.input.email }).select(
    '+passwordHash',
  );
  assert(
    user && (await bcrypt.compare(req.input.password, user.passwordHash)),
    401,
    'Invalid email or password',
  );
  signedIn(res, user);
}
export function logout(req, res) {
  res.clearCookie('accessToken', cookieOptions());
  res.json({ data: { message: 'Logged out' } });
}
export function me(req, res) {
  res.json({ data: publicUser(req.user) });
}
