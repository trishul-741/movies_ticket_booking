import mongoose from 'mongoose';
const { Schema } = mongoose;
const ref = (model) => ({
  type: Schema.Types.ObjectId,
  ref: model,
  required: true,
});
const make = (name, fields, indexes = []) => {
  const schema = new Schema(fields, { timestamps: true });
  for (const [keys, options] of indexes) schema.index(keys, options);
  return mongoose.model(name, schema);
};
export const User = make('User', {
  name: String,
  email: { type: String, unique: true },
  passwordHash: { type: String, select: false },
  role: { type: String, enum: ['CUSTOMER', 'ADMIN'], default: 'CUSTOMER' },
});
export const Movie = make(
  'Movie',
  {
    title: String,
    description: String,
    genres: [String],
    language: String,
    duration: Number,
    releaseDate: Date,
    certification: String,
    posterUrl: String,
    backdropUrl: String,
    rating: Number,
    status: { type: String, default: 'NOW_SHOWING' },
  },
  [
    [
      { title: 'text' },
      { default_language: 'none', language_override: 'textSearchLanguage' },
    ],
    [{ status: 1, language: 1 }, {}],
  ],
);
export const Theatre = make('Theatre', {
  name: String,
  city: String,
  address: String,
  isActive: { type: Boolean, default: true },
});
const seat = { seatId: String, row: String, number: Number, category: String };
export const Screen = make('Screen', {
  theatreId: ref('Theatre'),
  name: String,
  seats: [seat],
  capacity: Number,
  isActive: { type: Boolean, default: true },
  scheduleVersion: { type: Number, default: 0 },
});
export const Showtime = make(
  'Showtime',
  {
    movieId: ref('Movie'),
    theatreId: ref('Theatre'),
    screenId: ref('Screen'),
    startTime: Date,
    endTime: Date,
    seatLayoutSnapshot: [seat],
    pricing: { REGULAR: Number, PREMIUM: Number, RECLINER: Number },
    status: { type: String, default: 'SCHEDULED' },
    bookingVersion: { type: Number, default: 0 },
  },
  [
    [{ screenId: 1, startTime: 1 }, {}],
    [{ movieId: 1, startTime: 1 }, {}],
    [{ theatreId: 1, startTime: 1 }, {}],
  ],
);
export const Booking = make(
  'Booking',
  {
    bookingReference: { type: String, unique: true },
    userId: ref('User'),
    showtimeId: ref('Showtime'),
    seats: [{ seatId: String, category: String, price: Number }],
    movieSnapshot: Schema.Types.Mixed,
    theatreSnapshot: Schema.Types.Mixed,
    showtimeSnapshot: Schema.Types.Mixed,
    subtotal: Number,
    convenienceFee: Number,
    totalAmount: Number,
    bookingStatus: { type: String, default: 'CONFIRMED' },
    paymentStatus: { type: String, default: 'PAID' },
    idempotencyKey: String,
    requestFingerprint: String,
    cancelledAt: Date,
  },
  [[{ userId: 1, idempotencyKey: 1 }, { unique: true }]],
);
export const SeatReservation = make(
  'SeatReservation',
  { showtimeId: ref('Showtime'), seatId: String, bookingId: ref('Booking') },
  [[{ showtimeId: 1, seatId: 1 }, { unique: true }]],
);
export const models = [
  User,
  Movie,
  Theatre,
  Screen,
  Showtime,
  Booking,
  SeatReservation,
];
