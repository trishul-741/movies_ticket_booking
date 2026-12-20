# Actual verification results

Executed on 20 December 2026, Windows, Node.js 20.19.6, npm 10.8.2.

| Check                         | Actual result                                                           |
| ----------------------------- | ----------------------------------------------------------------------- |
| Frontend Vitest 4.1.12        | 8 passed, 0 failed                                                      |
| Backend Vitest 4.1.12         | 28 passed, 0 failed                                                     |
| Vitest suite                  | 28 passed, 0 failed, 0 skipped                                          |
| ESLint                        | Passed                                                                  |
| Vite production build         | Passed                                                                  |
| Dependency installation audit | 0 vulnerabilities after upgrades                                        |
| Missing backend configuration | Correctly exits with Missing required environment variable: MONGODB_URI |
| Ignore rules                  | Real .env, node_modules and client/dist excluded                        |

Backend integration tests use real temporary MongoDB 7.0.24 replica sets, not mocked persistence. API tests cover registration, duplicate email, login, authentication/roles/CSRF, malformed IDs, movie CRUD, scheduling and concurrent overlaps, invalid seats, same-seat competition, atomic overlapping multi-seat requests, server prices, idempotency replay and mismatches, ownership, cancellation and released seats, dashboard metrics and whole-show cancellation. The seed test executes the real seed script twice and verifies nine movies, three theatres, six screens, over 100 future shows, three users and two demo bookings without duplicate records.

Frontend tests cover movie card data/navigation, seat selection/deselection, booked-seat restrictions, six-seat limit, category pricing, registration confirmation, protected-route redirect and ticket totals/simulated status.

## Failures diagnosed and fixed

- Empty genre/language query values originally excluded every movie. Empty filters are ignored; covered by API regression test.
- MongoDB text indexes interpret a field named language as an index language override. Hindi/Tamil movie seeding failed. The title index now has an independent override field and no stemming; the complete seed rerun regression passes.
- Initial dependency ranges resolved to vulnerable versions. Upgraded Mongoose, Zod, Vitest and MongoMemoryServer; installation audit reports zero vulnerabilities.
- MongoMemoryServer 12 default MongoDB binary failed on this Windows runtime. Tests pin MongoDB 7.0.24, consistent with the Compose major version. Initial binary download/cache access required an approved unsandboxed test execution. No transaction tests were skipped to make the suite pass.
- Updated deprecated Mongoose findOneAndUpdate options to returnDocument: after.

Final Playwright run: **3 passed, 0 failed, 0 skipped**. Combined final total: **39 passed, 0 failed, 0 skipped**.

## Browser acceptance tests

`npm run test:e2e` uses Playwright Chromium, a disposable MongoDB 7.0.24 replica set and dedicated API/frontend ports 5001/5174. The running local application and its database are untouched. Test credentials are confined to the disposable environment.

The three journeys cover:

1. Movie title/genre/language/status filters; customer registration/logout/login; movie and date/show selection; seat selection/deselection and maximum; review and simulated payment; confirmed ticket and print media; filtered history; cancellation/refund and released-seat availability. Browser exceptions fail this journey.
2. Admin login/dashboard; creation of a movie, theatre, seat layout and show through the UI; show cancellation; booking table and return to dashboard. Browser exceptions fail this journey.
3. Mobile 390 ? 844 layout without page-level horizontal overflow, sign-in navigation, and redirects for unauthenticated booking/admin access.

Actual screenshots are in [screenshots](screenshots/README.md). The ignored playwright-report/ directory contains the HTML report, and failing runs retain traces in test-results/. CI now installs Chromium and executes the browser suite.

Additional replica-set tests verify empty/duplicate/oversized requests, missing idempotency keys, past shows, concurrent identical idempotent submissions, deadline rejection without releasing seats, simultaneous cancellations, rebooking released seats, checkout/show-cancellation races, expired tokens, role injection, immutable layouts and invalid scheduling.

## Bugs found during this test session

- **Admin tab crash:** resource tabs briefly consumed the previous dashboard object as an array. Clear resource data when switching tabs; both a focused component regression and the full admin journey now pass.
- **Rating precision:** screenshot inspection exposed long floating-point ratings. Display ratings to one decimal and round seeded values; a regression verifies the display.
- **Lint scope:** the ignored local runtime launcher was included by ESLint. Exclude runtime/test-output folders and include committed .mjs scripts in the Node lint configuration.
- **Browser harness corrections:** replaced a Unicode-sensitive button selector and made the mobile catalog count reflect actual data after admin creation. Initial failed runs are not reported as passes.

Reproduce verification:

```sh
npm ci
npm test
npm run lint
npm run build
npx playwright install chromium
npm run test:e2e
```


