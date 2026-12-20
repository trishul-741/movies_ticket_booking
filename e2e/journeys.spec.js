import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const api = 'http://localhost:5001/api/v1';
const password = 'Browser-test-only-123!';
async function capture(page, name) {
  await mkdir('docs/screenshots', { recursive: true });
  await page.screenshot({
    path: `docs/screenshots/${name}.png`,
    fullPage: true,
  });
}
async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
}
test('customer discovery, registration, login, seats, checkout, ticket and cancellation', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/');
  await expect(page.locator('.movie-card')).toHaveCount(9);
  await capture(page, 'home');
  await page.getByLabel('Search movies').fill('Paper Moons');
  await expect(page.locator('.movie-card')).toHaveCount(1);
  await expect(page.locator('.movie-card')).toContainText('Paper Moons');
  await page.getByLabel('Genre', { exact: true }).selectOption('Thriller');
  await expect(
    page.getByText('No movies found. Try another search.'),
  ).toBeVisible();
  await page.getByLabel('Genre', { exact: true }).selectOption('');
  await page.getByLabel('Search movies').fill('');
  await page.getByLabel('Language', { exact: true }).selectOption('Hindi');
  await expect(page.locator('.movie-card')).toHaveCount(1);
  await page.getByLabel('Language', { exact: true }).selectOption('');
  await page.getByRole('button', { name: 'Coming soon', exact: true }).click();
  await expect(
    page.getByText('No movies found. Try another search.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Now showing', exact: true }).click();
  await expect(page.locator('.movie-card')).toHaveCount(9);
  await page.goto('/register');
  await page.getByLabel('Name', { exact: true }).fill('Browser Customer');
  await page
    .getByLabel('Email', { exact: true })
    .fill('browser-customer@example.test');
  await page.getByLabel('Password', { exact: true }).fill(password);
  await page.getByLabel('Confirm password', { exact: true }).fill(password);
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  await expect(page.getByRole('button', { name: 'Log out' })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('link', { name: /Sign in/ })).toBeVisible();
  await login(page, 'browser-customer@example.test');
  const shows = (await (await page.request.get(api + '/showtimes')).json())
    .data;
  const show = shows.find(
    (s) => new Date(s.startTime) > new Date(Date.now() + 86400000),
  );
  expect(show).toBeTruthy();
  await page.goto('/movies/' + show.movieId._id);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    show.movieId.title,
  );
  await expect(page.locator(`a[href="/shows/${show._id}"]`)).toBeVisible();
  await capture(page, 'movie-details');
  const date = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(show.startTime));
  await page.getByLabel('Choose a date').fill(date);
  await expect(page.locator(`a[href="/shows/${show._id}"]`)).toBeVisible();
  await capture(page, 'showtimes');
  await page.locator(`a[href="/shows/${show._id}"]`).click();
  await expect(page.getByRole('button', { name: /Seat A6,/ })).toBeEnabled();
  await page.getByRole('button', { name: /Seat A6,/ }).click();
  await expect(page.getByRole('button', { name: /Seat A6,/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.getByRole('button', { name: /Seat A6,/ }).click();
  await expect(page.getByRole('button', { name: /Seat A6,/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  for (const seat of ['A3', 'A4', 'A5', 'A6', 'A7', 'A8'])
    await page
      .getByRole('button', { name: new RegExp('Seat ' + seat + ',') })
      .click();
  await page.getByRole('button', { name: /Seat B1,/ }).click();
  await expect(page.getByRole('button', { name: /Seat B1,/ })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByText('6 / 6 seats selected')).toBeVisible();
  for (const seat of ['A3', 'A4', 'A5', 'A8'])
    await page
      .getByRole('button', { name: new RegExp('Seat ' + seat + ',') })
      .click();
  await capture(page, 'seats');
  await expect(page.locator('aside')).toContainText('400');
  await page.getByRole('button', { name: /Review booking/ }).click();
  await expect(
    page.getByText('This is a simulated payment. No card details are needed.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Pay & confirm (simulated)' }).click();
  await expect(page.locator('.ticket')).toContainText('CONFIRMED');
  await expect(page.locator('.ticket')).toContainText('A6, A7');
  await capture(page, 'confirmation');
  const bookingId = page.url().split('/').pop();
  await page.emulateMedia({ media: 'print' });
  await expect(page.locator('.ticket')).toBeVisible();
  await page.emulateMedia({ media: 'screen' });
  await page.getByRole('link', { name: 'My bookings' }).click();
  await expect(page.locator('.ticket')).toHaveCount(1);
  await capture(page, 'history');
  await page.getByLabel('Filter bookings').selectOption('upcoming');
  await expect(page.locator('.ticket')).toHaveCount(1);
  await page
    .getByRole('button', { name: 'Cancel booking', exact: true })
    .click();
  await page.getByRole('button', { name: 'Confirm cancellation' }).click();
  await expect(page.locator('.ticket')).toHaveCount(0);
  await page.getByLabel('Filter bookings').selectOption('CANCELLED');
  await expect(page.locator('.ticket')).toContainText('REFUNDED');
  const booking = (
    await (await page.request.get(api + '/bookings/' + bookingId)).json()
  ).data;
  expect(booking.bookingStatus).toBe('CANCELLED');
  expect(booking.totalAmount).toBe(400);
  await page.goto('/shows/' + show._id);
  await expect(page.getByRole('button', { name: /Seat A6,/ })).toBeEnabled();
  expect(errors).toEqual([]);
});
test('admin movie, theatre, screen and show management with dashboard', async ({
  page,
}) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await login(page, 'browser-admin@example.test');
  await page.getByRole('link', { name: 'Admin', exact: true }).click();
  await expect(page.getByText('Movie performance')).toBeVisible();
  await capture(page, 'admin');
  async function create(tab, body, label) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await page.getByLabel('Resource fields (JSON)').fill(JSON.stringify(body));
    await page
      .getByRole('button', { name: 'Save ' + tab, exact: true })
      .click();
    const row = page.getByRole('row').filter({ hasText: label });
    await expect(row).toBeVisible();
    return (await row.getByRole('cell').nth(1).innerText()).trim();
  }
  const movie = {
    title: 'Browser Test Movie',
    description: 'Created through the admin browser form.',
    genres: ['Drama'],
    language: 'English',
    duration: 90,
    releaseDate: new Date().toISOString(),
    certification: 'UA',
    posterUrl: '/posters/0.svg',
    rating: 8,
    status: 'NOW_SHOWING',
  };
  const movieId = await create('movies', movie, movie.title);
  await capture(page, 'movie-management');
  const theatreId = await create(
    'theatres',
    {
      name: 'Browser Test Theatre',
      city: 'Bengaluru',
      address: 'Test Avenue',
      isActive: true,
    },
    'Browser Test Theatre',
  );
  const screenId = await create(
    'screens',
    {
      theatreId,
      name: 'Browser Test Screen',
      isActive: true,
      seats: [{ seatId: 'A1', row: 'A', number: 1, category: 'REGULAR' }],
    },
    'Browser Test Screen',
  );
  await create(
    'showtimes',
    {
      movieId,
      theatreId,
      screenId,
      startTime: new Date(Date.now() + 3 * 86400000).toISOString(),
      pricing: { REGULAR: 200, PREMIUM: 300, RECLINER: 450 },
    },
    movie.title,
  );
  const row = page.getByRole('row').filter({ hasText: movie.title });
  await row.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Confirm', exact: true }).click();
  await expect(row).toContainText('CANCELLED');
  await page.getByRole('button', { name: 'bookings', exact: true }).click();
  await expect(page.getByRole('table')).toBeVisible();
  await page.getByRole('button', { name: 'dashboard', exact: true }).click();
  await expect(page.getByText('Movie performance')).toBeVisible();
  expect(errors).toEqual([]);
});
test('mobile layout, navigation and unauthenticated route protection', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const listing = await (await page.request.get(api + '/movies')).json();
  await expect(page.locator('.movie-card')).toHaveCount(listing.data.length);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await capture(page, 'home-mobile');
  await page.getByRole('link', { name: /Sign in/ }).click();
  await expect(
    page.getByRole('heading', { name: 'Welcome back.' }),
  ).toBeVisible();
  await page.goto('/bookings');
  await expect(page).toHaveURL(/\/login$/);
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login$/);
});
