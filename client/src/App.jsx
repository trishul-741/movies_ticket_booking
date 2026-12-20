import React from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
import { Clapperboard, Ticket, ArrowUpRight } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';
import { useAuth } from './context/Auth';
import { api, errorMessage } from './services/api';
import {
  Movies,
  MovieDetails,
  AuthPage,
  BookingSeats,
  History,
} from './pages/Customer';
import { Admin } from './pages/Admin';
export function Protected({ children, admin = false }) {
  const { user, loading } = useAuth();
  if (loading) return <p>Loading account…</p>;
  if (!user) return <Navigate to="/login" replace />;
  if (admin && user.role !== 'ADMIN')
    return <p role="alert">Administrator access required.</p>;
  return children;
}
export default function App() {
  const { user, setUser, error } = useAuth();
  async function logout() {
    try {
      await api.post('/auth/logout');
      setUser(null);
    } catch (e) {
      toast.error(errorMessage(e));
    }
  }
  return (
    <>
      <header>
        <Link className="brand" to="/">
          <Clapperboard /> cine<span>seat</span>
          <i>®</i>
        </Link>
        <nav>
          <Link to="/">Movies</Link>
          {user ? (
            <>
              <Link to="/bookings">
                <Ticket size={16} /> My bookings
              </Link>
              {user.role === 'ADMIN' && <Link to="/admin">Admin</Link>}
              <button onClick={logout}>Log out</button>
            </>
          ) : (
            <Link className="button small" to="/login">
              Sign in <ArrowUpRight size={16} />
            </Link>
          )}
        </nav>
      </header>
      <main>
        {error && <p role="alert">{error}</p>}
        <Routes>
          <Route path="/" element={<Movies />} />
          <Route path="/movies/:id" element={<MovieDetails />} />
          <Route path="/login" element={<AuthPage />} />
          <Route path="/register" element={<AuthPage register />} />
          <Route
            path="/shows/:id"
            element={
              <Protected>
                <BookingSeats />
              </Protected>
            }
          />
          <Route
            path="/bookings"
            element={
              <Protected>
                <History />
              </Protected>
            }
          />
          <Route
            path="/bookings/:id"
            element={
              <Protected>
                <History detail />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected admin>
                <Admin />
              </Protected>
            }
          />
          <Route
            path="*"
            element={
              <p>
                Page not found. <Link to="/">Back to movies</Link>
              </p>
            }
          />
        </Routes>
      </main>
      <footer>
        <div className="brand">
          cine<span>seat</span>
        </div>
        <p>Good stories deserve a great seat.</p>
        <small>
          All payments and refunds are simulated. Theatre times: Asia/Kolkata.
        </small>
      </footer>
      <Toaster position="bottom-right" />
    </>
  );
}
