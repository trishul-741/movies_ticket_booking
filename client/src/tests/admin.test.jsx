import React from 'react';
import { it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { Admin } from '../pages/Admin';
vi.mock('../services/api', () => ({
  api: {
    get: vi.fn(async (path) => ({
      data: {
        data: path.endsWith('/dashboard')
          ? {
              activeMovies: 9,
              scheduledShows: 100,
              bookings: 2,
              tickets: 4,
              revenue: 800,
              movies: [],
              recent: [],
            }
          : [],
        meta: { total: 0, pages: 0 },
      },
    })),
  },
  errorMessage: (e) => e.message,
  money: (n) => String(n),
}));
afterEach(cleanup);
it('switches dashboard objects to resource arrays without crashing', async () => {
  render(<Admin />);
  expect(await screen.findByText('Movie performance')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'movies', exact: true }));
  expect(
    await screen.findByLabelText('Resource fields (JSON)'),
  ).toBeInTheDocument();
  expect(screen.getByRole('table')).toBeInTheDocument();
  fireEvent.click(
    screen.getByRole('button', { name: 'dashboard', exact: true }),
  );
  expect(await screen.findByText('Movie performance')).toBeInTheDocument();
});
