import '../config/env.js';
import { validateEnv } from '../config/env.js';
import { connectDatabase } from '../config/database.js';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import {
  User,
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
} from '../models/index.js';
import { schedule } from '../services/catalog.js';
import { createBooking } from '../services/booking.js';
try {
  validateEnv();
  for (const k of ['ADMIN_EMAIL', 'ADMIN_PASSWORD', 'DEMO_PASSWORD'])
    if (!process.env[k]) throw new Error(`Seed requires ${k}`);
  if (
    process.env.ADMIN_PASSWORD.length < 12 ||
    process.env.DEMO_PASSWORD.length < 8
  )
    throw new Error(
      'Use administrator password >=12 and demo password >=8 characters',
    );
  await connectDatabase();
  for (const [name, email, password, role] of [
    [
      'Administrator',
      process.env.ADMIN_EMAIL,
      process.env.ADMIN_PASSWORD,
      'ADMIN',
    ],
    ['Asha Rao', 'asha@example.test', process.env.DEMO_PASSWORD, 'CUSTOMER'],
    ['Kabir Sen', 'kabir@example.test', process.env.DEMO_PASSWORD, 'CUSTOMER'],
  ]) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (!existing)
      await User.create({
        name,
        email: email.toLowerCase(),
        passwordHash: await bcrypt.hash(password, 12),
        role,
      });
    else if (existing.role !== role)
      throw new Error('Seed email already exists with a different role');
  }
  const titles = [
    'Beyond the Blue',
    'The Last Signal',
    'A Sunday in Mumbai',
    'Paper Moons',
    'Wild Horizon',
    'Midnight Express',
    'Little Orbit',
    'The Quiet City',
    'Monsoon Letters',
  ];
  const movies = [];
  for (let i = 0; i < titles.length; i++)
    movies.push(
      await Movie.findOneAndUpdate(
        { title: titles[i] },
        {
          $setOnInsert: {
            description:
              'An unforgettable journey through unexpected encounters, courageous choices and the places we call home.',
            genres: [
              [
                'Adventure',
                'Sci-Fi',
                'Drama',
                'Comedy',
                'Adventure',
                'Thriller',
                'Animation',
                'Drama',
                'Drama',
              ][i],
            ],
            language: i === 2 ? 'Hindi' : i === 8 ? 'Tamil' : 'English',
            duration: 110 + i * 3,
            releaseDate: new Date(),
            certification: 'UA',
            posterUrl: '/posters/' + i + '.svg',
            rating: Number((7.6 + i / 10).toFixed(1)),
            status: 'NOW_SHOWING',
          },
        },
        { upsert: true, returnDocument: 'after' },
      ),
    );
  const screens = [];
  for (let t = 0; t < 3; t++) {
    const theatre = await Theatre.findOneAndUpdate(
      { name: ['The Grand Cinema', 'Lumière House', 'Parkside Pictures'][t] },
      {
        $setOnInsert: {
          city: 'Bengaluru',
          address: `${12 + t} Garden Avenue`,
          isActive: true,
        },
      },
      { upsert: true, returnDocument: 'after' },
    );
    for (let s = 0; s < 2; s++) {
      screens.push(
        await Screen.findOneAndUpdate(
          { theatreId: theatre._id, name: 'Screen ' + (s + 1) },
          {
            $setOnInsert: {
              isActive: true,
              capacity: 64,
              seats: Array.from({ length: 64 }, (_, i) => ({
                seatId:
                  String.fromCharCode(65 + Math.floor(i / 8)) + ((i % 8) + 1),
                row: String.fromCharCode(65 + Math.floor(i / 8)),
                number: (i % 8) + 1,
                category: i < 32 ? 'REGULAR' : i < 48 ? 'PREMIUM' : 'RECLINER',
              })),
            },
          },
          { upsert: true, returnDocument: 'after' },
        ),
      );
    }
  }
  for (let day = 0; day < 7; day++)
    for (let i = 0; i < screens.length; i++)
      for (let slot = 0; slot < 3; slot++) {
        const start = new Date();
        start.setUTCHours(5 + slot * 5, 0, 0, 0);
        start.setUTCDate(start.getUTCDate() + day);
        if (start <= new Date()) continue;
        const screen = screens[i];
        if (await Showtime.exists({ screenId: screen._id, startTime: start }))
          continue;
        await schedule({
          movieId: String(movies[(i + day + slot) % movies.length]._id),
          theatreId: String(screen.theatreId),
          screenId: String(screen._id),
          startTime: start.toISOString(),
          pricing: { REGULAR: 200, PREMIUM: 300, RECLINER: 450 },
        });
      }
  const user = await User.findOne({ email: 'asha@example.test' });
  if (!(await Booking.exists({ userId: user._id }))) {
    const shows = await Showtime.find({
      startTime: { $gt: new Date(Date.now() + 86400000) },
      status: 'SCHEDULED',
    }).limit(2);
    for (const show of shows)
      await createBooking(
        user._id,
        { showtimeId: String(show._id), seatIds: ['A1', 'A2'] },
        'seed-demo-' + show._id,
      );
  }
  console.log(
    'Seed complete. Demo customers: asha@example.test, kabir@example.test. Password is DEMO_PASSWORD.',
  );
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
