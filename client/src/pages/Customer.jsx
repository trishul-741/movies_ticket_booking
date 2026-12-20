import React, { useEffect, useState, useRef } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { api, errorMessage, money, time } from '../services/api';
import { useAuth } from '../context/Auth';
import { SeatMap } from '../components/SeatMap';
export function MovieCard({ movie }) {
  return (
    <Link to={'/movies/' + movie._id} className="movie-card">
      <div className="poster">
        <img
          src={movie.posterUrl || '/poster.svg'}
          onError={(e) => {
            e.currentTarget.onerror = null;
            e.currentTarget.src = '/poster.svg';
          }}
          alt={movie.title}
        />
        <span className="rating">
          ★ {movie.rating == null ? 'NEW' : Number(movie.rating).toFixed(1)}
        </span>
      </div>
      <h3>{movie.title}</h3>
      <p>
        {movie.genres.join(' · ')} · {movie.language}
      </p>
      <small>
        {movie.certification} · {movie.duration} min
      </small>
    </Link>
  );
}
export function Movies() {
  const [movies, setMovies] = useState([]),
    [search, setSearch] = useState(''),
    [genre, setGenre] = useState(''),
    [language, setLanguage] = useState(''),
    [status, setStatus] = useState('NOW_SHOWING'),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [loading, setLoading] = useState(true),
    [error, setError] = useState('');
  useEffect(() => {
    let alive = true;
    setLoading(true);
    const timer = setTimeout(
      () =>
        api
          .get('/movies', {
            params: { search, genres: genre, language, status, page },
          })
          .then((r) => {
            if (alive) {
              setMovies(r.data.data);
              setPages(r.data.meta.pages);
              setError('');
            }
          })
          .catch((e) => alive && setError(errorMessage(e)))
          .finally(() => alive && setLoading(false)),
      200,
    );
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [search, genre, language, status, page]);
  return (
    <>
      <section className="hero">
        <div className="eyebrow">THE BIG SCREEN IS CALLING</div>
        <h1>
          Make room for
          <br />
          <em>a little movie magic.</em>
        </h1>
        <p>
          Extraordinary stories. Your favourite seats. A night worth going out
          for.
        </p>
        <a href="#discover" className="button">
          Explore movies ↗
        </a>
        <div className="hero-art">
          <span>CS</span>
          <p>
            LIGHTS DOWN.
            <br />
            WORLD OFF.
          </p>
        </div>
      </section>
      <section id="discover">
        <div className="section-title">
          <div>
            <div className="eyebrow">FIND YOUR NEXT FAVOURITE</div>
            <h2>At the movies</h2>
          </div>
          <div className="tabs">
            {['NOW_SHOWING', 'COMING_SOON'].map((s) => (
              <button
                className={status === s ? 'active' : ''}
                key={s}
                onClick={() => {
                  setStatus(s);
                  setPage(1);
                }}
              >
                {s === 'NOW_SHOWING' ? 'Now showing' : 'Coming soon'}
              </button>
            ))}
          </div>
        </div>
        <div className="filters">
          <input
            aria-label="Search movies"
            placeholder="Search for a movie…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          <select
            aria-label="Genre"
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All genres</option>
            {[
              'Drama',
              'Adventure',
              'Sci-Fi',
              'Thriller',
              'Comedy',
              'Animation',
            ].map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
          <select
            aria-label="Language"
            value={language}
            onChange={(e) => {
              setLanguage(e.target.value);
              setPage(1);
            }}
          >
            <option value="">All languages</option>
            {['English', 'Hindi', 'Tamil'].map((l) => (
              <option key={l}>{l}</option>
            ))}
          </select>
        </div>
        {loading ? (
          <p role="status">Finding great stories…</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : movies.length ? (
          <div className="movies">
            {movies.map((m) => (
              <MovieCard key={m._id} movie={m} />
            ))}
          </div>
        ) : (
          <div className="empty">No movies found. Try another search.</div>
        )}
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            {page} / {pages || 1}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      </section>
    </>
  );
}
export function MovieDetails() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null),
    [shows, setShows] = useState([]),
    [date, setDate] = useState(''),
    [error, setError] = useState('');
  useEffect(() => {
    api
      .get('/movies/' + id)
      .then((r) => setMovie(r.data.data))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);
  useEffect(() => {
    api
      .get('/showtimes', { params: { movieId: id, date: date || undefined } })
      .then((r) => setShows(r.data.data))
      .catch((e) => setError(errorMessage(e)));
  }, [id, date]);
  if (!movie) return <p>{error || 'Loading movie…'}</p>;
  return (
    <>
      <div className="detail">
        <img
          src={movie.posterUrl || '/poster.svg'}
          onError={(e) => (e.currentTarget.src = '/poster.svg')}
          alt={movie.title}
        />
        <div>
          <div className="eyebrow">THE CINEMA EXPERIENCE</div>
          <h1>{movie.title}</h1>
          <p>
            {movie.genres.join(' · ')} / {movie.language} / {movie.duration} min
            / {movie.certification}
          </p>
          <p>{movie.description}</p>
          <p>
            ★{' '}
            {movie.rating == null ? 'Unrated' : Number(movie.rating).toFixed(1)}
            /10
          </p>
        </div>
      </div>
      <h2>Find your show</h2>
      <label>
        Choose a date{' '}
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="shows">
        {shows.map((s) => (
          <Link className="panel" to={'/shows/' + s._id} key={s._id}>
            <h3>{s.theatreId.name}</h3>
            <p>
              {s.theatreId.city} · {s.screenId.name}
            </p>
            <strong>{time(s.startTime)}</strong>
            <p>From {money(s.pricing.REGULAR)} →</p>
          </Link>
        ))}
      </div>
      {!shows.length && <p>No shows scheduled for this date.</p>}
    </>
  );
}
export function AuthPage({ register = false }) {
  const { setUser } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setError('');
    const data = Object.fromEntries(new FormData(e.target));
    if (register && data.password !== data.confirmPassword) {
      setError('Passwords must match');
      return;
    }
    setBusy(true);
    try {
      const r = await api.post(
        '/auth/' + (register ? 'register' : 'login'),
        data,
      );
      setUser(r.data.data);
      navigate('/');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="auth panel" onSubmit={submit}>
      <div className="eyebrow">YOUR SEAT IS WAITING</div>
      <h1>{register ? 'Join the audience.' : 'Welcome back.'}</h1>
      {register && (
        <label>
          Name
          <input name="name" required maxLength={100} autoComplete="name" />
        </label>
      )}
      <label>
        Email
        <input type="email" name="email" required autoComplete="email" />
      </label>
      <label>
        Password
        <input
          type="password"
          name="password"
          minLength={register ? 8 : 1}
          maxLength={128}
          required
          autoComplete={register ? 'new-password' : 'current-password'}
        />
      </label>
      {register && (
        <label>
          Confirm password
          <input
            type="password"
            name="confirmPassword"
            required
            autoComplete="new-password"
          />
        </label>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="button" disabled={busy}>
        {busy ? 'Please wait…' : register ? 'Create account' : 'Log in'}
      </button>
      <p>
        {register ? 'Already a member?' : 'New to CineSeat?'}{' '}
        <Link to={register ? '/login' : '/register'}>
          {register ? 'Log in' : 'Create an account'}
        </Link>
      </p>
    </form>
  );
}
export function BookingSeats() {
  const { id } = useParams(),
    navigate = useNavigate();
  const [data, setData] = useState(null),
    [selected, setSelected] = useState([]),
    [review, setReview] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const key = useRef(crypto.randomUUID());
  async function refresh() {
    const r = await api.get('/showtimes/' + id + '/seats');
    setData(r.data.data);
    setSelected((old) =>
      old.filter((s) => !r.data.data.bookedSeats.includes(s)),
    );
    return r.data.data;
  }
  useEffect(() => {
    refresh().catch((e) => setError(errorMessage(e)));
    const timer = setInterval(
      () => refresh().catch((e) => setError(errorMessage(e))),
      10000,
    );
    return () => clearInterval(timer);
  }, [id]);
  async function confirm() {
    setBusy(true);
    try {
      const latest = await refresh();
      if (selected.some((s) => latest.bookedSeats.includes(s)))
        throw new Error('A selected seat was booked. Please select again.');
      const r = await api.post(
        '/bookings',
        { showtimeId: id, seatIds: selected },
        { headers: { 'Idempotency-Key': key.current } },
      );
      navigate('/bookings/' + r.data.data._id);
    } catch (e) {
      setError(errorMessage(e));
      setReview(false);
      await refresh().catch(() => {});
    } finally {
      setBusy(false);
    }
  }
  if (!data) return <p role="status">{error || 'Loading seats…'}</p>;
  const show = data.showtime;
  const total = selected.reduce(
    (n, id) =>
      n + show.pricing[data.seats.find((s) => s.seatId === id).category],
    0,
  );
  return (
    <>
      <div className="eyebrow">
        {review ? '02 / REVIEW & CONFIRM' : '01 / PICK YOUR SPOT'}
      </div>
      <h1>{show.movieId.title}</h1>
      <p>
        {show.theatreId.name} · {show.screenId.name} · {time(show.startTime)}
      </p>
      <p>
        Seats are secured only after booking confirmation. Availability
        refreshes every 10 seconds.
      </p>
      {error && <p role="alert">{error}</p>}
      <div className="booking-layout">
        {!review ? (
          <SeatMap
            {...data}
            pricing={show.pricing}
            selected={selected}
            onChange={(s) => {
              setSelected(s);
              key.current = crypto.randomUUID();
            }}
          />
        ) : (
          <div className="panel">
            <h2>One last look.</h2>
            <p>Seats: {selected.join(', ')}</p>
            <p>This is a simulated payment. No card details are needed.</p>
            <button onClick={() => setReview(false)}>Change seats</button>
          </div>
        )}
        <aside className="panel">
          <div className="eyebrow">YOUR EVENING, SORTED</div>
          <h2>Booking summary</h2>
          <p>{selected.length} / 6 seats selected</p>
          <p>{selected.join(', ') || 'Choose your seats'}</p>
          <hr />
          <p>
            Tickets <strong>{money(total)}</strong>
          </p>
          <p>
            Convenience fee <strong>{money(0)}</strong>
          </p>
          <h2>Total {money(total)}</h2>
          <button
            className="button"
            disabled={
              !selected.length ||
              busy ||
              show.status !== 'SCHEDULED' ||
              new Date(show.startTime) <= new Date()
            }
            onClick={() => (review ? confirm() : setReview(true))}
          >
            {busy
              ? 'Confirming…'
              : review
                ? 'Pay & confirm (simulated)'
                : 'Review booking →'}
          </button>
        </aside>
      </div>
    </>
  );
}
export function Ticket({ booking: b }) {
  return (
    <article className="ticket panel">
      <div className="eyebrow">CINESEAT / DIGITAL TICKET</div>
      <h2>{b.movieSnapshot.title}</h2>
      <p>
        {b.theatreSnapshot.name} · {b.theatreSnapshot.screen}
      </p>
      <p>{time(b.showtimeSnapshot.startTime)}</p>
      <hr />
      <p>
        SEATS <strong>{b.seats.map((s) => s.seatId).join(', ')}</strong>
      </p>
      <p>
        {money(b.totalAmount)} · {b.bookingStatus} · {b.paymentStatus}{' '}
        (simulated)
      </p>
      <small>{b.bookingReference}</small>
    </article>
  );
}
export function History({ detail = false }) {
  const { id } = useParams();
  const [items, setItems] = useState([]),
    [filter, setFilter] = useState(''),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [error, setError] = useState(''),
    [cancelId, setCancelId] = useState(''),
    [busy, setBusy] = useState(false);
  async function load() {
    const r = await api.get(detail ? '/bookings/' + id : '/bookings', {
      params: { status: filter, page },
    });
    setItems(detail ? [r.data.data] : r.data.data);
    setPages(r.data.meta?.pages || 1);
  }
  useEffect(() => {
    load().catch((e) => setError(errorMessage(e)));
  }, [id, detail, filter, page]);
  async function cancel(id) {
    setBusy(true);
    try {
      await api.post('/bookings/' + id + '/cancel');
      toast.success('Booking cancelled. Simulated refund issued.');
      setCancelId('');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="eyebrow">YOUR CINEMA DIARY</div>
      <h1>{detail ? 'Your ticket. Your escape.' : 'My bookings'}</h1>
      {!detail && (
        <select
          aria-label="Filter bookings"
          value={filter}
          onChange={(e) => {
            setFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All bookings</option>
          <option value="upcoming">Upcoming</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      )}
      {error && <p role="alert">{error}</p>}
      {items.map((b) => (
        <div key={b._id}>
          <Link to={'/bookings/' + b._id}>
            <Ticket booking={b} />
          </Link>
          {detail && (
            <button onClick={() => window.print()}>Print ticket</button>
          )}
          {b.bookingStatus === 'CONFIRMED' &&
            new Date(b.showtimeSnapshot.startTime) - Date.now() >= 7200000 &&
            (cancelId === b._id ? (
              <div className="panel">
                <p>Cancel this booking and issue a simulated refund?</p>
                <button disabled={busy} onClick={() => cancel(b._id)}>
                  Confirm cancellation
                </button>
                <button onClick={() => setCancelId('')}>Keep booking</button>
              </div>
            ) : (
              <button onClick={() => setCancelId(b._id)}>Cancel booking</button>
            ))}
        </div>
      ))}
      {!items.length && !error && (
        <p>No bookings yet. Your next story is waiting.</p>
      )}
      {!detail && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span>
            {page} / {pages || 1}
          </span>
          <button disabled={page >= pages} onClick={() => setPage(page + 1)}>
            Next
          </button>
        </div>
      )}
    </>
  );
}
