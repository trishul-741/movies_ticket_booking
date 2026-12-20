import { beforeAll, afterAll, describe, it, expect } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryReplSet } from 'mongodb-memory-server';
import request from 'supertest';
import { app } from '../../src/app.js';
import {
  models,
  User,
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
  SeatReservation,
} from '../../src/models/index.js';
let repl, show, otherShow, admin, a, b;
const origin = 'http://localhost:5173';
async function agent(email) {
  const agent = request.agent(app);
  await agent.get('/api/v1/health');
  const csrf = (await agent.get('/api/v1/auth/csrf')).body.data.csrfToken;
  const body = {
    name: 'Test',
    email,
    password: 'password123',
    confirmPassword: 'password123',
  };
  const result = await agent
    .post('/api/v1/auth/register')
    .set('Origin', origin)
    .set('X-CSRF-Token', csrf)
    .send(body);
  return { agent, csrf, result, body };
}
const post = (u, path, body, key) => {
  const req = u.agent
    .post('/api/v1' + path)
    .set('Origin', origin)
    .set('X-CSRF-Token', u.csrf);
  if (key) req.set('Idempotency-Key', key);
  return req.send(body);
};
beforeAll(async () => {
  process.env.NODE_ENV = 'test';
  process.env.JWT_SECRET = 'test-only-secret-for-integration-tests-12345';
  repl = await MongoMemoryReplSet.create({
    binary: { version: process.env.MONGOMS_VERSION || '7.0.24' },
    replSet: { count: 1 },
  });
  await mongoose.connect(repl.getUri());
  await Promise.all(models.map((m) => m.init()));
  a = await agent('a@example.test');
  b = await agent('b@example.test');
  admin = await agent('admin@example.test');
  await User.updateOne(
    { email: 'admin@example.test' },
    { $set: { role: 'ADMIN' } },
  );
  const movie = await Movie.create({
    title: 'Test',
    duration: 100,
    status: 'NOW_SHOWING',
  });
  const theatre = await Theatre.create({ name: 'Test', isActive: true });
  const seats = ['A1', 'A2', 'A3', 'A4', 'A5', 'A6'].map((seatId, i) => ({
    seatId,
    row: 'A',
    number: i + 1,
    category: 'REGULAR',
  }));
  const screen = await Screen.create({
    theatreId: theatre._id,
    name: 'Test',
    seats,
    isActive: true,
  });
  const body = {
    movieId: String(movie._id),
    theatreId: String(theatre._id),
    screenId: String(screen._id),
    startTime: new Date(Date.now() + 86400000).toISOString(),
    pricing: { REGULAR: 100, PREMIUM: 200, RECLINER: 300 },
  };
  show = (await post(admin, '/admin/showtimes', body)).body.data;
  otherShow = {
    ...body,
    startTime: new Date(Date.now() + 86500000).toISOString(),
  };
}, 180000);
afterAll(async () => {
  await mongoose.disconnect();
  if (repl) await repl.stop();
});
describe('Real replica-set API', () => {
  it('registers customers without exposing password hashes', () => {
    expect(a.result.status).toBe(201);
    expect(a.result.body.data.role).toBe('CUSTOMER');
    expect(a.result.body.data.passwordHash).toBeUndefined();
  });
  it('rejects duplicate registration', async () =>
    expect((await post(a, '/auth/register', a.body)).status).toBe(409));
  it('logs in and rejects invalid passwords', async () => {
    expect(
      (await post(a, '/auth/login', { email: a.body.email, password: 'wrong' }))
        .status,
    ).toBe(401);
    expect(
      (
        await post(a, '/auth/login', {
          email: a.body.email,
          password: 'password123',
        })
      ).status,
    ).toBe(200);
  });
  it('enforces authentication, roles, CSRF and identifiers', async () => {
    expect((await request(app).get('/api/v1/bookings')).status).toBe(401);
    expect((await a.agent.get('/api/v1/admin/dashboard')).status).toBe(403);
    expect((await a.agent.post('/api/v1/bookings').send({})).status).toBe(403);
    expect((await a.agent.get('/api/v1/movies/nope')).status).toBe(400);
  });
  it('supports movie CRUD and empty discovery filters', async () => {
    const movie = {
      title: 'CRUD Movie',
      description: 'A test story',
      genres: ['Drama'],
      language: 'English',
      duration: 90,
      releaseDate: new Date().toISOString(),
      certification: 'UA',
      posterUrl: '/posters/0.svg',
      status: 'NOW_SHOWING',
    };
    const created = await post(admin, '/admin/movies', movie);
    expect(created.status).toBe(201);
    const id = created.body.data._id;
    const found = await a.agent.get(
      '/api/v1/movies?search=CRUD&genres=&language=',
    );
    expect(found.body.data).toHaveLength(1);
    const changed = await admin.agent
      .patch('/api/v1/admin/movies/' + id)
      .set('Origin', origin)
      .set('X-CSRF-Token', admin.csrf)
      .send({ ...movie, title: 'Updated movie' });
    expect(changed.body.data.title).toBe('Updated movie');
    expect(
      (
        await admin.agent
          .delete('/api/v1/admin/movies/' + id)
          .set('Origin', origin)
          .set('X-CSRF-Token', admin.csrf)
      ).status,
    ).toBe(200);
    expect((await a.agent.get('/api/v1/movies/' + id)).status).toBe(404);
  });
  it('creates shows and serializes overlapping schedules', async () => {
    expect(show._id).toBeTruthy();
    expect((await post(admin, '/admin/showtimes', otherShow)).status).toBe(409);
    const input = {
      ...otherShow,
      startTime: new Date(Date.now() + 2 * 86400000).toISOString(),
    };
    const results = await Promise.all([
      post(admin, '/admin/showtimes', input),
      post(admin, '/admin/showtimes', input),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
  });
  it('rejects invalid seats without orphan records', async () => {
    expect(
      (
        await post(
          a,
          '/bookings',
          { showtimeId: show._id, seatIds: ['X1'] },
          'invalid-seats-key',
        )
      ).status,
    ).toBe(400);
    expect(await Booking.countDocuments()).toBe(0);
  });
  it('permits exactly one concurrent booking for a seat', async () => {
    const body = { showtimeId: show._id, seatIds: ['A1'] };
    const results = await Promise.all([
      post(a, '/bookings', body, 'concurrent-a-key'),
      post(b, '/bookings', body, 'concurrent-b-key'),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(
      await SeatReservation.countDocuments({
        showtimeId: show._id,
        seatId: 'A1',
      }),
    ).toBe(1);
    expect(await Booking.countDocuments()).toBe(1);
  });
  it('rolls back overlapping multi-seat requests atomically', async () => {
    const count = await Booking.countDocuments();
    const results = await Promise.all([
      post(
        a,
        '/bookings',
        { showtimeId: show._id, seatIds: ['A2', 'A3'] },
        'multi-a-key',
      ),
      post(
        b,
        '/bookings',
        { showtimeId: show._id, seatIds: ['A3', 'A4'] },
        'multi-b-key',
      ),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(await Booking.countDocuments()).toBe(count + 1);
    expect(await SeatReservation.countDocuments()).toBe(3);
  });
  it('supports replay, rejects changed keys, enforces ownership and refunds once', async () => {
    const body = { showtimeId: show._id, seatIds: ['A5'] };
    const first = await post(a, '/bookings', body, 'replay-booking-key');
    expect(first.status).toBe(201);
    expect(first.body.data.totalAmount).toBe(100);
    const id = first.body.data._id;
    expect(
      (await post(a, '/bookings', body, 'replay-booking-key')).body.data._id,
    ).toBe(id);
    expect(
      (
        await post(
          a,
          '/bookings',
          { ...body, seatIds: ['A6'] },
          'replay-booking-key',
        )
      ).status,
    ).toBe(409);
    expect((await b.agent.get('/api/v1/bookings/' + id)).status).toBe(403);
    expect((await post(b, '/bookings/' + id + '/cancel', {})).status).toBe(403);
    expect(
      (await post(a, '/bookings/' + id + '/cancel', {})).body.data
        .paymentStatus,
    ).toBe('REFUNDED');
    expect((await post(a, '/bookings/' + id + '/cancel', {})).status).toBe(409);
    expect(await SeatReservation.countDocuments({ seatId: 'A5' })).toBe(0);
  });
  it('rejects client price manipulation', async () =>
    expect(
      (
        await post(
          a,
          '/bookings',
          { showtimeId: show._id, seatIds: ['A6'], totalAmount: 1 },
          'tampered-price-key',
        )
      ).status,
    ).toBe(400));
  it('provides actual dashboard aggregates and cancels a whole show', async () => {
    expect(
      (await admin.agent.get('/api/v1/admin/dashboard')).body.data.tickets,
    ).toBe(3);
    const r = await admin.agent
      .patch('/api/v1/admin/showtimes/' + show._id)
      .set('Origin', origin)
      .set('X-CSRF-Token', admin.csrf)
      .send({ status: 'CANCELLED' });
    expect(r.status).toBe(200);
    expect(await SeatReservation.countDocuments({ showtimeId: show._id })).toBe(
      0,
    );
    expect(
      (
        await post(
          a,
          '/bookings',
          { showtimeId: show._id, seatIds: ['A6'] },
          'cancelled-show-key',
        )
      ).status,
    ).toBe(409);
  });
});
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';

async function freshShow(hours = 24) {
  const template = await Showtime.findById(show._id).lean();
  const { _id, createdAt, updatedAt, __v, ...fields } = template;
  const startTime = new Date(Date.now() + hours * 3600000);
  return Showtime.create({
    ...fields,
    status: 'SCHEDULED',
    startTime,
    endTime: new Date(+startTime + 7200000),
    bookingVersion: 0,
  });
}

describe('Additional booking and cancellation edge cases', () => {
  it('rejects empty, repeated and oversized selections at the API boundary', async () => {
    for (const seatIds of [
      [],
      ['A1', 'A1'],
      ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'],
    ]) {
      expect(
        (
          await post(
            a,
            '/bookings',
            { showtimeId: show._id, seatIds },
            randomUUID(),
          )
        ).status,
      ).toBe(400);
    }
  });
  it('requires idempotency keys and rejects past shows', async () => {
    const future = await freshShow();
    expect(
      (
        await post(a, '/bookings', {
          showtimeId: String(future._id),
          seatIds: ['A1'],
        })
      ).status,
    ).toBe(400);
    const past = await freshShow(-1);
    expect(
      (
        await post(
          a,
          '/bookings',
          { showtimeId: String(past._id), seatIds: ['A1'] },
          randomUUID(),
        )
      ).status,
    ).toBe(409);
    expect(await Booking.countDocuments({ showtimeId: past._id })).toBe(0);
  });
  it('serializes concurrent identical idempotent submissions', async () => {
    const current = await freshShow();
    const key = randomUUID();
    const body = { showtimeId: String(current._id), seatIds: ['A1', 'A2'] };
    const results = await Promise.all([
      post(a, '/bookings', body, key),
      post(a, '/bookings', body, key),
    ]);
    expect(results.map((r) => r.status)).toEqual([201, 201]);
    expect(results[0].body.data._id).toBe(results[1].body.data._id);
    expect(await Booking.countDocuments({ showtimeId: current._id })).toBe(1);
    expect(
      await SeatReservation.countDocuments({ showtimeId: current._id }),
    ).toBe(2);
  });
  it('rejects cancellation within the deadline without releasing seats', async () => {
    const current = await freshShow(1);
    const booked = await post(
      a,
      '/bookings',
      { showtimeId: String(current._id), seatIds: ['A1'] },
      randomUUID(),
    );
    expect(booked.status).toBe(201);
    expect(
      (await post(a, '/bookings/' + booked.body.data._id + '/cancel', {}))
        .status,
    ).toBe(409);
    expect(
      await SeatReservation.countDocuments({ showtimeId: current._id }),
    ).toBe(1);
    expect((await Booking.findById(booked.body.data._id)).paymentStatus).toBe(
      'PAID',
    );
  });
  it('serializes concurrent customer cancellation and permits rebooking', async () => {
    const current = await freshShow();
    const body = { showtimeId: String(current._id), seatIds: ['A1'] };
    const booked = await post(a, '/bookings', body, randomUUID());
    const path = '/bookings/' + booked.body.data._id + '/cancel';
    const results = await Promise.all([post(a, path, {}), post(a, path, {})]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(
      await SeatReservation.countDocuments({ showtimeId: current._id }),
    ).toBe(0);
    expect((await post(b, '/bookings', body, randomUUID())).status).toBe(201);
  });
  it('keeps checkout consistent with concurrent show cancellation', async () => {
    const current = await freshShow();
    const id = String(current._id);
    const [booked, cancelled] = await Promise.all([
      post(
        a,
        '/bookings',
        { showtimeId: id, seatIds: ['A1', 'A2'] },
        randomUUID(),
      ),
      admin.agent
        .patch('/api/v1/admin/showtimes/' + id)
        .set('Origin', origin)
        .set('X-CSRF-Token', admin.csrf)
        .send({ status: 'CANCELLED' }),
    ]);
    expect(cancelled.status).toBe(200);
    expect([201, 409]).toContain(booked.status);
    expect(await SeatReservation.countDocuments({ showtimeId: id })).toBe(0);
    expect(
      await Booking.countDocuments({
        showtimeId: id,
        bookingStatus: 'CONFIRMED',
      }),
    ).toBe(0);
    for (const booking of await Booking.find({ showtimeId: id }))
      expect(booking.paymentStatus).toBe('REFUNDED');
  });
  it('rejects expired access cookies and prevents role assignment at registration', async () => {
    const user = await User.findOne({ email: a.body.email });
    const token = jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, {
      expiresIn: -1,
    });
    expect(
      (
        await request(app)
          .get('/api/v1/auth/me')
          .set('Cookie', `accessToken=${token}`)
      ).status,
    ).toBe(401);
    expect(
      (
        await post(a, '/auth/register', {
          ...a.body,
          email: 'role-injection@example.test',
          role: 'ADMIN',
        })
      ).status,
    ).toBe(400);
    expect(
      await User.exists({ email: 'role-injection@example.test' }),
    ).toBeNull();
  });
  it('prevents layout changes after scheduling and rejects invalid scheduling inputs', async () => {
    const template = await Showtime.findById(show._id);
    const screen = await Screen.findById(template.screenId);
    const response = await admin.agent
      .patch('/api/v1/admin/screens/' + screen._id)
      .set('Origin', origin)
      .set('X-CSRF-Token', admin.csrf)
      .send({
        theatreId: String(screen.theatreId),
        name: screen.name,
        isActive: true,
        seats: [{ seatId: 'Z1', row: 'Z', number: 1, category: 'REGULAR' }],
      });
    expect(response.status).toBe(409);
    expect(
      (
        await post(admin, '/admin/showtimes', {
          ...otherShow,
          startTime: new Date(Date.now() - 3600000).toISOString(),
        })
      ).status,
    ).toBe(400);
    const theatre = await Theatre.create({ name: 'Another', isActive: true });
    expect(
      (
        await post(admin, '/admin/showtimes', {
          ...otherShow,
          theatreId: String(theatre._id),
        })
      ).status,
    ).toBe(400);
  });
});
