import dotenv from 'dotenv';
dotenv.config();
export function validateEnv() {
  for (const key of ['MONGODB_URI', 'JWT_SECRET', 'CLIENT_URL'])
    if (!process.env[key])
      throw new Error(`Missing required environment variable: ${key}`);
  if (process.env.JWT_SECRET.length < 32)
    throw new Error('JWT_SECRET must contain at least 32 characters');
}
export const config = {
  get origin() {
    return process.env.CLIENT_URL || 'http://localhost:5173';
  },
  get production() {
    return process.env.NODE_ENV === 'production';
  },
  timezone: process.env.THEATRE_TIMEZONE || 'Asia/Kolkata',
};
