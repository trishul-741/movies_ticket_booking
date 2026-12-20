import mongoose from 'mongoose';
import {
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
  SeatReservation,
} from '../models/index.js';
import { assert } from '../utils/rules.js';
export async function schedule(input) {
  let result;
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const screen = await Screen.findOneAndUpdate(
        { _id: input.screenId, isActive: true },
        { $inc: { scheduleVersion: 1 } },
        { returnDocument: 'after', session },
      );
      const movie = await Movie.findById(input.movieId).session(session);
      const theatre = await Theatre.findById(input.theatreId).session(session);
      assert(
        screen && movie && theatre,
        400,
        'Invalid movie, theatre or screen',
      );
      assert(
        String(screen.theatreId) === input.theatreId,
        400,
        'Screen does not belong to theatre',
      );
      assert(
        movie.status === 'NOW_SHOWING' && theatre.isActive,
        400,
        'Movie and theatre must be active',
      );
      const start = new Date(input.startTime);
      assert(start > new Date(), 400, 'Show must start in the future');
      const end = new Date(+start + (movie.duration + 15) * 60000);
      assert(
        !(await Showtime.exists({
          screenId: screen._id,
          status: 'SCHEDULED',
          startTime: { $lt: end },
          endTime: { $gt: start },
        }).session(session)),
        409,
        'Overlapping showtime',
      );
      [result] = await Showtime.create(
        [{ ...input, endTime: end, seatLayoutSnapshot: screen.seats }],
        { session },
      );
    });
    return result;
  } finally {
    await session.endSession();
  }
}
export async function cancelShow(id) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await Showtime.findOneAndUpdate(
        { _id: id, status: 'SCHEDULED' },
        { $set: { status: 'CANCELLED' }, $inc: { bookingVersion: 1 } },
        { returnDocument: 'after', session },
      );
      assert(result, 409, 'Show is not scheduled');
      await Booking.updateMany(
        { showtimeId: id, bookingStatus: 'CONFIRMED' },
        {
          $set: {
            bookingStatus: 'CANCELLED',
            paymentStatus: 'REFUNDED',
            cancelledAt: new Date(),
          },
        },
        { session },
      );
      await SeatReservation.deleteMany({ showtimeId: id }, { session });
    });
    return result;
  } finally {
    await session.endSession();
  }
}
export async function updateScreen(id, input) {
  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await Screen.findOneAndUpdate(
        { _id: id },
        { $inc: { scheduleVersion: 1 } },
        { returnDocument: 'after', session },
      );
      assert(result, 404, 'Screen not found');
      assert(
        !(await Showtime.exists({ screenId: id }).session(session)),
        409,
        'Screens with showtimes are immutable; create a new screen',
      );
      assert(
        await Theatre.exists({ _id: input.theatreId, isActive: true }).session(
          session,
        ),
        400,
        'Invalid theatre',
      );
      Object.assign(result, input, { capacity: input.seats.length });
      await result.save({ session });
    });
    return result;
  } finally {
    await session.endSession();
  }
}
