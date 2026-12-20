# API v1

Base URL: `http://localhost:5000/api/v1`. JSON responses use `{data: ...}`; lists add `{meta:{page,limit,total,pages}}`. Errors use `{error:{message,requestId,details?}}`.

Authentication uses HttpOnly accessToken cookies. First GET health to establish csrf cookie, then GET auth/csrf to read data.csrfToken. All mutations require `Origin: http://localhost:5173` and `X-CSRF-Token`. Booking creation also requires a stable `Idempotency-Key` (8–128 characters).

All identifiers are MongoDB ObjectId strings. Pagination: page >=1, limit 1–50. Movie search: search, genres, language, status NOW_SHOWING or COMING_SOON. Shows: movieId, theatreId, date YYYY-MM-DD in Asia/Kolkata. Booking filters: status=upcoming or CANCELLED.

Movie and theatre PATCH requests require the complete editable resource contract. Screen PATCH uses a complete layout and is rejected if any shows exist. Schemas in server/src/validators/index.js are authoritative. DELETE means deactivation. Show cancellation refunds all bookings transactionally.

## GET /health

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /auth/csrf

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /auth/register

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: `{"name": "Asha", "email": "asha@example.test", "password": "set-your-own-password", "confirmPassword": "set-your-own-password"}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /auth/login

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: `{"email": "asha@example.test", "password": "set-your-own-password"}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /auth/logout

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: `{}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /auth/me

Access: Customer or admin. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /movies

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /movies/:id

Access: Public. No session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /theatres

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /showtimes

Access: Public. No session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /showtimes/:id/seats

Access: Public. No session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /bookings

Access: Customer or admin. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: `{"showtimeId": "{{showtimeId}}", "seatIds": ["A1"]}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /bookings

Access: Owner. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /bookings/:id

Access: Owner or admin. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /bookings/:id/cancel

Access: Owner or admin. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: `{}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/movies

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /admin/movies

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: `{}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## PATCH /admin/movies/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: `{}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## DELETE /admin/movies/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/theatres

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /admin/theatres

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: `{}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## PATCH /admin/theatres/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: `{}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## DELETE /admin/theatres/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/screens

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /admin/screens

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: `{}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## PATCH /admin/screens/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: `{}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## DELETE /admin/screens/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/showtimes

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## POST /admin/showtimes

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: `{"movieId": "{{movieId}}", "theatreId": "{{theatreId}}", "screenId": "{{screenId}}", "startTime": "2030-01-01T10:00:00.000Z", "pricing": {"REGULAR": 200, "PREMIUM": 300, "RECLINER": 450}}`

Success: 201 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## PATCH /admin/showtimes/:id

Access: ADMIN. Authenticated session required.

Parameters: `id` path parameter; valid ObjectId.

Body: `{"status": "CANCELLED"}`

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/bookings

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## GET /admin/dashboard

Access: ADMIN. Authenticated session required.

Parameters: See filters above for list endpoints.

Body: none.

Success: 200 with `{ "data": <resource or resource array> }`. Resource fields are documented in database.md; dashboard returns activeMovies, scheduledShows, bookings, tickets, revenue, movies and recent.

Errors: 400 invalid input/ID; 401 missing or expired session; 403 role/owner/CSRF failure; 404 missing resource; 409 duplicate, overlap, seat conflict or cancellation restriction; 429 rate limit; 500 unexpected server failure.

## Full resource request examples

### movies POST/PATCH body

```json
{
  "title": "New movie",
  "description": "A story worth seeing.",
  "genres": ["Drama"],
  "language": "English",
  "duration": 120,
  "releaseDate": "2026-12-20T00:00:00.000Z",
  "certification": "UA",
  "posterUrl": "/posters/0.svg",
  "rating": 8,
  "status": "NOW_SHOWING"
}
```

### theatres POST/PATCH body

```json
{
  "name": "New theatre",
  "city": "Bengaluru",
  "address": "12 Garden Avenue",
  "isActive": true
}
```

### screens POST/PATCH body

```json
{
  "theatreId": "{{theatreId}}",
  "name": "Screen 1",
  "isActive": true,
  "seats": [
    {
      "seatId": "A1",
      "row": "A",
      "number": 1,
      "category": "REGULAR"
    }
  ]
}
```

### Booking success example

```json
{
  "data": {
    "bookingReference": "CS-<uuid>",
    "seats": [{ "seatId": "A1", "category": "REGULAR", "price": 200 }],
    "subtotal": 200,
    "convenienceFee": 0,
    "totalAmount": 200,
    "bookingStatus": "CONFIRMED",
    "paymentStatus": "PAID"
  }
}
```

Additional identifiers, timestamps and snapshots appear as specified in database.md.
