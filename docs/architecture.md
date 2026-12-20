# Architecture and workflows

The API is a modular monolith. Mongoose schemas provide references and indexes; Zod provides strict request contracts; controllers/services enforce business rules. Cookie authentication, role checks, rate limiting, CORS, security headers, origin checking and a random double-submit CSRF token protect state-changing endpoints. The CSRF cookie is HttpOnly; the client reads the token from a same-origin-protected API response. Requests must supply the matching token and exact configured Origin. GET health establishes the cookie before GET auth/csrf retrieves it.

```mermaid
flowchart TD
 Discover --> Showtime --> SelectSeats --> Review --> Transaction
 Transaction -->|commit| Ticket --> History
 Transaction -->|conflict| SelectSeats
 History -->|eligible cancellation| Refund[Simulated refund and release seats]
```

```mermaid
sequenceDiagram
 participant C as Customer
 participant A as Booking service
 participant D as MongoDB transaction
 C->>A: showtimeId, seatIds, Idempotency-Key
 A->>D: Check prior user/key and fingerprint
 A->>D: Write show guard and validate future scheduled show
 A->>D: Price from layout snapshot
 A->>D: Insert booking and all unique reservations
 alt all seats free
 D-->>A: Commit
 A-->>C: Confirmed ticket
 else any seat conflicts
 D-->>A: Abort every write
 A-->>C: HTTP 409
 end
```

The screen scheduleVersion guard serializes overlapping show creation. The show bookingVersion guard coordinates booking creation, customer cancellations and show cancellations. MongoDB withTransaction retries transient transaction conflicts. Duplicate seat-key errors become 409. An idempotency key is scoped to its authenticated customer; changed seat sets or shows are rejected. Replay after a cancellation returns the original historical booking.

Screen snapshots protect old shows. Layout editing is conservatively rejected once a screen has any shows. All show changes other than cancellation require a new show; cancelling a show atomically refunds all confirmed bookings and deletes active reservations. This small-system choice means bulk cancellation is not intended for enormous shows.

Timestamps persist as UTC. Display uses Asia/Kolkata, and show-date filtering uses its fixed UTC+05:30 offset. No real payment gateway, email system or distributed infrastructure is introduced.
