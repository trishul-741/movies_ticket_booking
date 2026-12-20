# Known limitations and future improvements

- Payments/refunds are simulated; no financial details are collected.
- No temporary seat holds, WebSocket updates or email/SMS delivery. Polling and checkout conflicts handle stale availability. Future holds would need expiry and authoritative server-side checkout coordination.
- Single Asia/Kolkata timezone. The example environment describes this configured deployment; other timezone date-filter offsets are not implemented.
- No recommendations, real payment integration or production-scale load testing.
- The admin editor is a functional schema-template JSON editor rather than polished field-by-field forms. IDs are copied from resource lists. Show edits are cancel-and-reschedule, and screen layouts with shows are immutable.
- The catalog exposes existing future shows even after movie/theatre deactivation; deactivation prevents new scheduling without invalidating issued tickets.
- Authentication uses one-hour access cookies without refresh tokens. Logout clears the browser cookie; already-issued tokens expire naturally. Account recovery and email verification are future scope.
- Chromium desktop customer/admin journeys and a mobile viewport check are automated, with actual screenshots. Other browser engines, device hardware and comprehensive accessibility audits remain unverified.
- No publication, deployment or production credentials are provided. No synthetic Git history.
- Extend coverage with Firefox/WebKit, network failure scenarios, full keyboard/screen-reader audits and production deployment testing before release.
- INR amounts are numeric and currently priced in whole rupees by seeds; production fractional accounting should adopt integer paise throughout.
