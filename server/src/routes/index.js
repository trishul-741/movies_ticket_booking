import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
  SeatReservation,
} from '../models/index.js';
import { wrap, auth, admin, validate } from '../middleware/security.js';
import * as schemas from '../validators/index.js';
import * as authController from '../controllers/auth.js';
import { assert } from '../utils/rules.js';
import { createBooking, cancelBooking } from '../services/booking.js';
import { schedule, cancelShow, updateScreen } from '../services/catalog.js';
import { config } from '../config/env.js';
export const router = Router();
const send = (res, data, status = 200) => res.status(status).json({ data });
router.param('id', (req, res, next, id) => {
  schemas.resourceId.parse(id);
  next();
});
const pager = (req) => ({
  page: Math.max(1, Number(req.query.page) || 1),
  limit: Math.min(50, Math.max(1, Number(req.query.limit) || 12)),
});
async function list(Model, filter, req, res, populate = '') {
  const { page, limit } = pager(req);
  const [items, total] = await Promise.all([
    Model.find(filter)
      .populate(populate)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Model.countDocuments(filter),
  ]);
  res.json({
    data: items,
    meta: { page, limit, total, pages: Math.ceil(total / limit) },
  });
}
router.get('/health', (req, res) =>
  send(res, { status: 'ok', timezone: config.timezone }),
);
router.get('/auth/csrf', (req, res) =>
  send(res, { csrfToken: req.cookies.csrf }),
);
const authLimit = rateLimit({ windowMs: 15 * 60000, limit: 30 });
router.post(
  '/auth/register',
  authLimit,
  validate(schemas.registration),
  wrap(authController.register),
);
router.post(
  '/auth/login',
  authLimit,
  validate(schemas.login),
  wrap(authController.login),
);
router.post('/auth/logout', authController.logout);
router.get('/auth/me', auth, authController.me);
router.get(
  '/movies',
  wrap(async (req, res) => {
    const filter = { status: { $ne: 'INACTIVE' } };
    if (
      req.query.status &&
      ['NOW_SHOWING', 'COMING_SOON'].includes(req.query.status)
    )
      filter.status = req.query.status;
    for (const k of ['language', 'genres'])
      if (typeof req.query[k] === 'string' && req.query[k])
        filter[k] = req.query[k];
    if (typeof req.query.search === 'string')
      filter.title = {
        $regex: req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i',
      };
    await list(Movie, filter, req, res);
  }),
);
router.get(
  '/movies/:id',
  wrap(async (req, res) => {
    const movie = await Movie.findOne({
      _id: req.params.id,
      status: { $ne: 'INACTIVE' },
    });
    assert(movie, 404, 'Movie not found');
    send(res, movie);
  }),
);
router.get(
  '/theatres',
  wrap(async (req, res) => send(res, await Theatre.find({ isActive: true }))),
);
router.get(
  '/showtimes',
  wrap(async (req, res) => {
    const filter = { status: 'SCHEDULED', startTime: { $gt: new Date() } };
    for (const k of ['movieId', 'theatreId'])
      if (req.query[k]) filter[k] = schemas.resourceId.parse(req.query[k]);
    if (req.query.date) {
      assert(/^\d{4}-\d{2}-\d{2}$/.test(req.query.date), 400, 'Invalid date');
      const start = new Date(req.query.date + 'T00:00:00+05:30');
      assert(!isNaN(+start), 400, 'Invalid date');
      filter.startTime = {
        $gte: start,
        $lt: new Date(+start + 86400000),
        $gt: new Date(),
      };
    }
    send(
      res,
      await Showtime.find(filter)
        .populate('movieId theatreId screenId')
        .sort({ startTime: 1 }),
    );
  }),
);
router.get(
  '/showtimes/:id/seats',
  wrap(async (req, res) => {
    const show = await Showtime.findById(req.params.id).populate(
      'movieId theatreId screenId',
    );
    assert(show, 404, 'Showtime not found');
    send(res, {
      showtime: show,
      seats: show.seatLayoutSnapshot,
      bookedSeats: (await SeatReservation.find({ showtimeId: show._id })).map(
        (s) => s.seatId,
      ),
      timezone: config.timezone,
    });
  }),
);
router.post(
  '/bookings',
  auth,
  validate(schemas.booking),
  wrap(async (req, res) =>
    send(
      res,
      await createBooking(req.user._id, req.input, req.get('Idempotency-Key')),
      201,
    ),
  ),
);
router.get(
  '/bookings',
  auth,
  wrap(async (req, res) => {
    const filter = { userId: req.user._id };
    if (req.query.status === 'CANCELLED') filter.bookingStatus = 'CANCELLED';
    if (req.query.status === 'upcoming') {
      filter.bookingStatus = 'CONFIRMED';
      filter['showtimeSnapshot.startTime'] = { $gt: new Date() };
    }
    await list(Booking, filter, req, res);
  }),
);
router.get(
  '/bookings/:id',
  auth,
  wrap(async (req, res) => {
    const b = await Booking.findById(req.params.id);
    assert(b, 404, 'Booking not found');
    assert(
      req.user.role === 'ADMIN' || String(b.userId) === String(req.user._id),
      403,
      'This booking belongs to another customer',
    );
    send(res, b);
  }),
);
router.post(
  '/bookings/:id/cancel',
  auth,
  wrap(async (req, res) =>
    send(res, await cancelBooking(req.params.id, req.user)),
  ),
);
router.use('/admin', auth, admin);
for (const [path, Model, schema] of [
  ['movies', Movie, schemas.movie],
  ['theatres', Theatre, schemas.theatre],
  ['screens', Screen, schemas.screen],
]) {
  router.get(
    `/admin/${path}`,
    wrap(async (req, res) => list(Model, {}, req, res)),
  );
  router.post(
    `/admin/${path}`,
    validate(schema),
    wrap(async (req, res) => {
      if (path === 'screens')
        assert(
          await Theatre.exists({ _id: req.input.theatreId, isActive: true }),
          400,
          'Invalid theatre',
        );
      send(
        res,
        await Model.create({
          ...req.input,
          ...(path === 'screens' ? { capacity: req.input.seats.length } : {}),
        }),
        201,
      );
    }),
  );
  router.patch(
    `/admin/${path}/:id`,
    validate(schema),
    wrap(async (req, res) => {
      const item =
        path === 'screens'
          ? await updateScreen(req.params.id, req.input)
          : await Model.findByIdAndUpdate(req.params.id, req.input, {
              returnDocument: 'after',
              runValidators: true,
            });
      assert(item, 404, 'Resource not found');
      send(res, item);
    }),
  );
  router.delete(
    `/admin/${path}/:id`,
    wrap(async (req, res) => {
      if (path === 'screens') {
        const s = await Screen.findById(req.params.id);
        assert(s, 404, 'Screen not found');
        send(
          res,
          await updateScreen(req.params.id, {
            theatreId: String(s.theatreId),
            name: s.name,
            seats: s.seats,
            isActive: false,
          }),
        );
        return;
      }
      const item = await Model.findByIdAndUpdate(
        req.params.id,
        path === 'movies' ? { status: 'INACTIVE' } : { isActive: false },
        { returnDocument: 'after' },
      );
      assert(item, 404, 'Resource not found');
      send(res, item);
    }),
  );
}
router.get(
  '/admin/showtimes',
  wrap(async (req, res) =>
    list(Showtime, {}, req, res, 'movieId theatreId screenId'),
  ),
);
router.post(
  '/admin/showtimes',
  validate(schemas.showtime),
  wrap(async (req, res) => send(res, await schedule(req.input), 201)),
);
router.patch(
  '/admin/showtimes/:id',
  wrap(async (req, res) => {
    assert(
      req.body.status === 'CANCELLED' && Object.keys(req.body).length === 1,
      400,
      'Only cancellation is supported; cancel and reschedule to change a show',
    );
    send(res, await cancelShow(req.params.id));
  }),
);
router.get(
  '/admin/bookings',
  wrap(async (req, res) => list(Booking, {}, req, res)),
);
router.get(
  '/admin/dashboard',
  wrap(async (req, res) => {
    const [activeMovies, scheduledShows, stats, movies, recent] =
      await Promise.all([
        Movie.countDocuments({ status: 'NOW_SHOWING' }),
        Showtime.countDocuments({
          status: 'SCHEDULED',
          startTime: { $gt: new Date() },
        }),
        Booking.aggregate([
          { $match: { bookingStatus: 'CONFIRMED' } },
          {
            $group: {
              _id: null,
              bookings: { $sum: 1 },
              tickets: { $sum: { $size: '$seats' } },
              revenue: { $sum: '$totalAmount' },
            },
          },
        ]),
        Booking.aggregate([
          { $match: { bookingStatus: 'CONFIRMED' } },
          {
            $group: {
              _id: '$movieSnapshot.title',
              bookings: { $sum: 1 },
              revenue: { $sum: '$totalAmount' },
            },
          },
        ]),
        Booking.find().sort({ createdAt: -1 }).limit(8),
      ]);
    send(res, {
      activeMovies,
      scheduledShows,
      ...(stats[0] || { bookings: 0, tickets: 0, revenue: 0 }),
      movies,
      recent,
    });
  }),
);
