# Delivery report

## Implemented

MERN monorepo with customer discovery, authentication, show/date selection, six-seat seat map, review, simulated checkout, printable tickets, paginated/filterable history and transactional cancellations. Protected admin dashboard includes real aggregates and movie/theatre/screen/show/booking management. Resource editing uses JSON templates; show editing uses cancel-and-reschedule.

## Architecture, collections and APIs

Express routes validate with Zod and delegate transactional business logic to services; React uses Context, Router and Axios. Collections: User, Movie, Theatre, Screen, Showtime, Booking and SeatReservation. Unique email, reference, user/idempotency and show/seat indexes protect identity and booking consistency. Screen/show write guards coordinate concurrent scheduling and checkout. See database.md and architecture.md for relationships, indexes and sequence diagrams; api.md and postman contain the matching API contract. The complete directory structure is in README.md.

API groups: /auth, /movies, /theatres, /showtimes, /bookings, and role-protected /admin/{movies,theatres,screens,showtimes,bookings,dashboard}; all under /api/v1.

Security: hashed passwords, short-lived HttpOnly JWT cookies, Secure production cookies, SameSite=Lax, exact-origin credentialed CORS, origin and CSRF checks, rate limits, Helmet, strict validated inputs, owner checks and secret-free examples. Transactional prices originate on the server. Logging includes request IDs without request bodies or cookies.

## Verified

39 tests passed (28 backend, 8 frontend, 3 Chromium browser journeys), including real replica-set concurrency and a twice-run seed. ESLint and production build passed. Dependency installation audit: zero vulnerabilities. See testing.md for executed results, corrected bugs and remaining coverage.

## Run

npm ci; copy both .env.example files to .env; configure the MongoDB URI, JWT secret and seed credentials; start Docker Compose or configure Atlas; npm run seed; npm run dev. Demo accounts: asha@example.test and kabir@example.test with your DEMO_PASSWORD. Administrator credentials come from your environment. Full instructions are in README.md.

## Remaining limitations and blockers

Source repository: https://github.com/trishul-741/movies_ticket_booking. Local development runs with a workspace-persisted MongoDB replica set; its environment files and generated credentials are excluded from Git. No production environment is configured. Docker was unavailable; Compose runtime and Atlas are unverified. Chromium customer/admin journeys and mobile viewport checks are implemented, with actual screenshots. Firefox/WebKit and physical-device testing remain unverified. Payments are simulated; no holds, WebSockets, notifications, recovery flows or load testing. Timezone is Asia/Kolkata. See limitations.md for details and future work.

The source implementation, automated verification, setup and documentation are delivered. Chromium browser acceptance is covered by the browser test suite; production readiness and public publication are not claimed as complete.
