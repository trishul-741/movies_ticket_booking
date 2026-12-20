import React from 'react';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MemoryRouter } from 'react-router-dom';
import { SeatMap } from '../components/SeatMap';
import { MovieCard, AuthPage, Ticket } from '../pages/Customer';
import { Protected } from '../App';
import { Routes, Route } from 'react-router-dom';
vi.mock('../context/Auth', () => ({
  useAuth: () => ({ user: null, loading: false, setUser: vi.fn() }),
}));
afterEach(cleanup);
const seats = Array.from({ length: 8 }, (_, i) => ({
  seatId: 'A' + (i + 1),
  row: 'A',
  number: i + 1,
  category: 'REGULAR',
}));
describe('Customer components', () => {
  it('renders movie discovery data', () => {
    render(
      <MemoryRouter>
        <MovieCard
          movie={{
            _id: '1',
            title: 'Paper Moons',
            genres: ['Drama'],
            language: 'English',
            duration: 120,
            certification: 'UA',
            rating: 8,
          }}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Paper Moons')).toBeInTheDocument();
    expect(screen.getByRole('link')).toHaveAttribute('href', '/movies/1');
  });
  it('selects, deselects and blocks booked seats', () => {
    const change = vi.fn();
    const { rerender } = render(
      <SeatMap
        seats={seats}
        bookedSeats={['A2']}
        selected={[]}
        onChange={change}
        pricing={{ REGULAR: 200 }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Seat A1,/ }));
    expect(change).toHaveBeenCalledWith(['A1']);
    expect(screen.getByRole('button', { name: /Seat A2,/ })).toBeDisabled();
    rerender(
      <SeatMap
        seats={seats}
        bookedSeats={['A2']}
        selected={['A1']}
        onChange={change}
        pricing={{ REGULAR: 200 }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Seat A1,/ }));
    expect(change).toHaveBeenLastCalledWith([]);
  });
  it('enforces six-seat maximum and displays pricing', () => {
    const change = vi.fn();
    render(
      <SeatMap
        seats={seats}
        bookedSeats={[]}
        selected={seats.slice(0, 6).map((s) => s.seatId)}
        onChange={change}
        pricing={{ REGULAR: 200 }}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Seat A7,/ }));
    expect(change).not.toHaveBeenCalled();
    expect(screen.getByText(/REGULAR/, { selector: 'span' })).toHaveTextContent(
      '200',
    );
  });
});

describe('Authentication and ticket views', () => {
  it('validates registration confirmation before sending a request', () => {
    render(
      <MemoryRouter>
        <AuthPage register />
      </MemoryRouter>,
    );
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });
    fireEvent.change(screen.getByLabelText('Confirm password'), {
      target: { value: 'different123' },
    });
    fireEvent.submit(
      screen.getByRole('button', { name: 'Create account' }).closest('form'),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Passwords must match');
  });
  it('redirects unauthenticated customers to login', () => {
    render(
      <MemoryRouter initialEntries={['/private']}>
        <Routes>
          <Route
            path="/private"
            element={
              <Protected>
                <p>Private booking</p>
              </Protected>
            }
          />
          <Route path="/login" element={<p>Please sign in</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('Please sign in')).toBeInTheDocument();
    expect(screen.queryByText('Private booking')).not.toBeInTheDocument();
  });
  it('renders ticket amount, seats and simulated payment status', () => {
    render(
      <Ticket
        booking={{
          movieSnapshot: { title: 'Paper Moons' },
          theatreSnapshot: { name: 'Grand', screen: 'Screen 1' },
          showtimeSnapshot: { startTime: '2030-01-01T10:00:00Z' },
          seats: [{ seatId: 'A1' }],
          totalAmount: 450,
          bookingStatus: 'CONFIRMED',
          paymentStatus: 'PAID',
          bookingReference: 'CS-TEST',
        }}
      />,
    );
    expect(screen.getByText(/450/)).toHaveTextContent('simulated');
    expect(screen.getByText('A1')).toBeInTheDocument();
  });
});

it('rounds floating point movie ratings for display', () => {
  render(
    <MemoryRouter>
      <MovieCard
        movie={{
          _id: 'rating',
          title: 'Rating check',
          genres: ['Drama'],
          language: 'English',
          rating: 7.8999999999999995,
        }}
      />
    </MemoryRouter>,
  );
  expect(screen.getByText(/7\.9/)).toBeInTheDocument();
  expect(screen.queryByText(/7\.899/)).not.toBeInTheDocument();
});
