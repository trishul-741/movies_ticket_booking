import mongoose from 'mongoose';
import {
  Booking,
  Showtime,
  SeatReservation,
  Movie,
  Theatre,
  Screen,
} from '../models/index.js';
import { assert, reference, priceSeats, canCancel } from '../utils/rules.js';
export async function createBooking(userId, input, key) {
  assert(
    typeof key === 'string' && key.length >= 8 && key.length <= 128,
    400,
    'An Idempotency-Key of 8–128 characters is required',
  );
  const fingerprint = JSON.stringify([
    input.showtimeId,
    [...input.seatIds].sort(),
  ]);
  let result;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const previous = await Booking.findOne({
        userId,
        idempotencyKey: key,
      }).session(session);
      if (previous) {
        assert(
          previous.requestFingerprint === fingerprint,
          409,
          'Idempotency key was used for another request',
        );
        result = previous;
        return;
      }
      // Every operation changing bookability writes the same show document.
      const show = await Showtime.findOneAndUpdate(
        {
          _id: input.showtimeId,
          status: 'SCHEDULED',
          startTime: { $gt: new Date() },
        },
        { $inc: { bookingVersion: 1 } },
        { returnDocument: 'after', session },
      );
      assert(show, 409, 'Show is no longer bookable');
      const seats = priceSeats(
        show.seatLayoutSnapshot,
        input.seatIds,
        show.pricing,
      );
      const [movie, theatre, screen] = await Promise.all([
        Movie.findById(show.movieId).session(session),
        Theatre.findById(show.theatreId).session(session),
        Screen.findById(show.screenId).session(session),
      ]);
      const subtotal = seats.reduce((sum, s) => sum + s.price, 0);
      [result] = await Booking.create(
        [
          {
            bookingReference: reference(),
            userId,
            showtimeId: show._id,
            seats,
            movieSnapshot: { title: movie.title },
            theatreSnapshot: { name: theatre.name, screen: screen.name },
            showtimeSnapshot: { startTime: show.startTime },
            subtotal,
            convenienceFee: 0,
            totalAmount: subtotal,
            idempotencyKey: key,
            requestFingerprint: fingerprint,
          },
        ],
        { session },
      );
      await SeatReservation.insertMany(
        seats.map((s) => ({
          showtimeId: show._id,
          seatId: s.seatId,
          bookingId: result._id,
        })),
        { session },
      );
    });
    return result;
  } catch (error) {
    if (error.code === 11000) {
      const previous = await Booking.findOne({ userId, idempotencyKey: key });
      if (previous) {
        assert(
          previous.requestFingerprint === fingerprint,
          409,
          'Idempotency key was used for another request',
        );
        return previous;
      }
      assert(
        false,
        409,
        'One or more seats were just booked. Refresh and choose again.',
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }
}
export async function cancelBooking(id, user) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      const booking = await Booking.findById(id).session(session);
      assert(booking, 404, 'Booking not found');
      assert(
        user.role === 'ADMIN' || String(booking.userId) === String(user._id),
        403,
        'This booking belongs to another customer',
      );
      assert(
        booking.bookingStatus === 'CONFIRMED',
        409,
        'Booking already cancelled',
      );
      const show = await Showtime.findOneAndUpdate(
        { _id: booking.showtimeId },
        { $inc: { bookingVersion: 1 } },
        { returnDocument: 'after', session },
      );
      assert(
        user.role === 'ADMIN' || canCancel(show.startTime),
        409,
        'Cancellation deadline has passed',
      );
      booking.bookingStatus = 'CANCELLED';
      booking.paymentStatus = 'REFUNDED';
      booking.cancelledAt = new Date();
      await booking.save({ session });
      await SeatReservation.deleteMany({ bookingId: id }, { session });
      result = booking;
    });
    return result;
  } finally {
    await session.endSession();
  }
}
