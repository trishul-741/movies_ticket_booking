# Collections

```mermaid
erDiagram
 User ||--o{ Booking : owns
 Movie ||--o{ Showtime : screens
 Theatre ||--o{ Screen : contains
 Screen ||--o{ Showtime : schedules
 Showtime ||--o{ Booking : receives
 Showtime ||--o{ SeatReservation : reserves
 Booking ||--o{ SeatReservation : owns
```

All collections include timestamps. User: name, normalized unique email, non-selected passwordHash, role. Movie: metadata and status, title text index and status/language index. Theatre: name, city, address, isActive. Screen: theatreId, name, embedded unique seat identifiers, category, capacity and scheduleVersion. Seat uniqueness is validated before persistence through the API.

Showtime: movieId/theatreId/screenId, UTC start/end (duration plus 15-minute cleanup), layout and pricing snapshots, status and bookingVersion. Indexes cover movie/start, screen/start and theatre/start.

Booking: unique human-readable reference, user/show references, seats with category/price snapshots, movie/theatre/show snapshots, subtotal/fee/total, status/paymentStatus, cancellation timestamp, idempotency key and canonical request fingerprint. Unique compound userId/idempotencyKey index.

SeatReservation: active records only, bookingId/showtimeId/seatId; unique compound showtimeId/seatId index. Historical seat information remains on Booking after cancellation. All booking writes require replica-set transactions; indexes initialize before API listens.
