import { describe, it, expect } from 'vitest';
import { registration, booking } from '../../src/validators/index.js';
import {
  priceSeats,
  canCancel,
  overlaps,
  reference,
} from '../../src/utils/rules.js';
describe('Business rules', () => {
  it('rejects weak passwords and mismatched confirmation', () => {
    for (const password of ['short', 'validpass'])
      expect(
        registration.safeParse({
          name: 'A',
          email: 'a@example.test',
          password,
          confirmPassword: 'other',
        }).success,
      ).toBe(false);
  });
  it('normalizes email and rejects roles', () => {
    const body = {
      name: 'A',
      email: 'A@example.test',
      password: 'password123',
      confirmPassword: 'password123',
    };
    expect(registration.parse(body).email).toBe('a@example.test');
    expect(registration.safeParse({ ...body, role: 'ADMIN' }).success).toBe(
      false,
    );
  });
  it('calculates category prices independently', () => {
    const seats = priceSeats(
      [
        { seatId: 'A1', category: 'REGULAR' },
        { seatId: 'B1', category: 'RECLINER' },
      ],
      ['A1', 'B1'],
      { REGULAR: 100, RECLINER: 350 },
    );
    expect(seats.reduce((n, s) => n + s.price, 0)).toBe(450);
    expect(() => priceSeats([], ['X1'], {})).toThrow();
  });
  it('checks cancellation boundary', () => {
    expect(canCancel(new Date(7200000), 0)).toBe(true);
    expect(canCancel(new Date(7199999), 0)).toBe(false);
  });
  it('identifies overlapping intervals, permits adjacency', () => {
    expect(
      overlaps({ startTime: 0, endTime: 10 }, { startTime: 5, endTime: 15 }),
    ).toBe(true);
    expect(
      overlaps({ startTime: 0, endTime: 10 }, { startTime: 10, endTime: 15 }),
    ).toBe(false);
  });
  it('generates unique readable references', () => {
    expect(new Set(Array.from({ length: 1000 }, reference)).size).toBe(1000);
    expect(reference()).toMatch(/^CS-/);
  });
  it('rejects empty, duplicate and oversized seat selections', () => {
    for (const seatIds of [
      [],
      ['A1', 'A1'],
      Array.from({ length: 7 }, (_, i) => 'A' + i),
    ])
      expect(
        booking.safeParse({ showtimeId: 'a'.repeat(24), seatIds }).success,
      ).toBe(false);
  });
});
