# Actual browser screenshots

Captured from the running application in headless Chromium using `npm run test:e2e`. The browser journeys seed a real isolated MongoDB replica set and exercise the React and Express applications. Images contain fictional test data.

| Screen                           | Capture                                      |
| -------------------------------- | -------------------------------------------- |
| Home                             | [home.png](home.png)                         |
| Movie details                    | [movie-details.png](movie-details.png)       |
| Showtime selection               | [showtimes.png](showtimes.png)               |
| Seat selection                   | [seats.png](seats.png)                       |
| Booking confirmation             | [confirmation.png](confirmation.png)         |
| Booking history                  | [history.png](history.png)                   |
| Admin dashboard                  | [admin.png](admin.png)                       |
| Movie management                 | [movie-management.png](movie-management.png) |
| Mobile home (390 ? 844 viewport) | [home-mobile.png](home-mobile.png)           |

Rerun the browser suite to refresh screenshots. Test traces and failure screenshots are in the ignored test-results directory; use `npx playwright show-report` to view the HTML report.
