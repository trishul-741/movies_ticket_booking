import { z } from 'zod';
const id = z.string().regex(/^[a-f0-9]{24}$/i, 'Invalid resource identifier');
export const registration = z
  .object({
    name: z.string().trim().min(1).max(100),
    email: z
      .string()
      .trim()
      .email()
      .transform((s) => s.toLowerCase()),
    password: z.string().min(8).max(128),
    confirmPassword: z.string(),
  })
  .strict()
  .refine((v) => v.password === v.confirmPassword, {
    message: 'Passwords must match',
    path: ['confirmPassword'],
  });
export const login = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((s) => s.toLowerCase()),
  password: z.string().min(1).max(128),
});
export const booking = z
  .object({
    showtimeId: id,
    seatIds: z
      .array(z.string().min(1))
      .min(1)
      .max(
        Math.min(
          6,
          Math.max(1, Number(process.env.MAX_SEATS_PER_BOOKING) || 6),
        ),
      )
      .refine((a) => new Set(a).size === a.length, 'Duplicate seats'),
  })
  .strict();
export const movie = z
  .object({
    title: z.string().trim().min(1),
    description: z.string().min(1),
    genres: z.array(z.string()).min(1),
    language: z.string().min(1),
    duration: z.number().int().min(1).max(600),
    releaseDate: z.string().datetime(),
    certification: z.string(),
    posterUrl: z
      .string()
      .refine(
        (s) => s === '' || s.startsWith('/posters/') || /^https?:\/\//.test(s),
        'Expected an HTTP URL or local poster path',
      ),
    backdropUrl: z
      .string()
      .refine(
        (s) => s === '' || s.startsWith('/posters/') || /^https?:\/\//.test(s),
        'Expected an HTTP URL or local poster path',
      )
      .optional(),
    rating: z.number().min(0).max(10).optional(),
    status: z.enum(['NOW_SHOWING', 'COMING_SOON', 'INACTIVE']),
  })
  .strict();
export const theatre = z
  .object({
    name: z.string().min(1),
    city: z.string().min(1),
    address: z.string().min(1),
    isActive: z.boolean().default(true),
  })
  .strict();
export const screen = z
  .object({
    theatreId: id,
    name: z.string().min(1),
    isActive: z.boolean().default(true),
    seats: z
      .array(
        z.object({
          seatId: z.string().min(1),
          row: z.string().min(1),
          number: z.number().int().positive(),
          category: z.enum(['REGULAR', 'PREMIUM', 'RECLINER']),
        }),
      )
      .min(1)
      .refine(
        (s) => new Set(s.map((x) => x.seatId)).size === s.length,
        'Seat IDs must be unique',
      ),
  })
  .strict();
export const showtime = z
  .object({
    movieId: id,
    theatreId: id,
    screenId: id,
    startTime: z.string().datetime(),
    pricing: z.object({
      REGULAR: z.number().positive(),
      PREMIUM: z.number().positive(),
      RECLINER: z.number().positive(),
    }),
  })
  .strict();
export const resourceId = id;
