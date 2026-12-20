import { randomUUID } from 'node:crypto';
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const assert = (condition, status, message) => {
  if (!condition) throw new AppError(status, message);
};
export const reference = () => `CS-${randomUUID().toUpperCase()}`;
export const overlaps = (a, b) =>
  new Date(a.startTime) < new Date(b.endTime) &&
  new Date(a.endTime) > new Date(b.startTime);
export const canCancel = (start, now = Date.now()) =>
  new Date(start).getTime() - now >=
  Number(process.env.CANCELLATION_WINDOW_HOURS || 2) * 3600000;
export function priceSeats(layout, ids, pricing) {
  return ids.map((id) => {
    const seat = layout.find((s) => s.seatId === id);
    assert(seat, 400, `Invalid seat: ${id}`);
    return {
      seatId: id,
      category: seat.category,
      price: pricing[seat.category],
    };
  });
}
