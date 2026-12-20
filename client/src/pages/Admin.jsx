import React, { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { api, errorMessage, money } from '../services/api';
const templates = {
  movies: {
    title: '',
    description: '',
    genres: ['Drama'],
    language: 'English',
    duration: 120,
    releaseDate: new Date().toISOString(),
    certification: 'UA',
    posterUrl: '',
    rating: 8,
    status: 'NOW_SHOWING',
  },
  theatres: { name: '', city: '', address: '', isActive: true },
  screens: {
    theatreId: '',
    name: '',
    isActive: true,
    seats: Array.from({ length: 64 }, (_, i) => ({
      seatId: String.fromCharCode(65 + Math.floor(i / 8)) + ((i % 8) + 1),
      row: String.fromCharCode(65 + Math.floor(i / 8)),
      number: (i % 8) + 1,
      category: i < 32 ? 'REGULAR' : i < 48 ? 'PREMIUM' : 'RECLINER',
    })),
  },
  showtimes: {
    movieId: '',
    theatreId: '',
    screenId: '',
    startTime: new Date(Date.now() + 86400000).toISOString(),
    pricing: { REGULAR: 200, PREMIUM: 300, RECLINER: 450 },
  },
};
export function Admin() {
  const [tab, setTab] = useState('dashboard'),
    [data, setData] = useState(null),
    [text, setText] = useState(''),
    [edit, setEdit] = useState(''),
    [page, setPage] = useState(1),
    [meta, setMeta] = useState({}),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [remove, setRemove] = useState('');
  async function load() {
    const r = await api.get('/admin/' + tab, { params: { page } });
    setData(r.data.data);
    setMeta(r.data.meta || {});
  }
  useEffect(() => {
    setData(null);
    setError('');
    load().catch((e) => setError(errorMessage(e)));
    setText(JSON.stringify(templates[tab] || {}, null, 2));
    setEdit('');
    setRemove('');
  }, [tab, page]);
  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const body = JSON.parse(text);
      await api[edit ? 'patch' : 'post'](
        '/admin/' + tab + (edit ? '/' + edit : ''),
        body,
      );
      toast.success('Saved');
      setEdit('');
      setText(JSON.stringify(templates[tab], null, 2));
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  async function deactivate() {
    try {
      if (tab === 'showtimes')
        await api.patch('/admin/showtimes/' + remove, { status: 'CANCELLED' });
      else await api.delete('/admin/' + tab + '/' + remove);
      setRemove('');
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }
  return (
    <>
      <div className="eyebrow">CINESEAT CONTROL ROOM</div>
      <h1>Behind the scenes.</h1>
      <div className="tabs">
        {[
          'dashboard',
          'movies',
          'theatres',
          'screens',
          'showtimes',
          'bookings',
        ].map((t) => (
          <button
            className={tab === t ? 'active' : ''}
            key={t}
            onClick={() => {
              setData(null);
              setTab(t);
              setPage(1);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {error && <p role="alert">{error}</p>}
      {!data ? (
        <p>Loading…</p>
      ) : tab === 'dashboard' ? (
        <>
          <div className="metrics">
            {[
              'activeMovies',
              'scheduledShows',
              'bookings',
              'tickets',
              'revenue',
            ].map((k) => (
              <div className="panel" key={k}>
                <small>{k}</small>
                <h2>{k === 'revenue' ? money(data[k]) : data[k]}</h2>
              </div>
            ))}
          </div>
          <h2>Movie performance</h2>
          {data.movies.map((m) => (
            <p key={m._id}>
              {m._id} · {m.bookings} bookings · {money(m.revenue)}
            </p>
          ))}
          <h2>Recent bookings</h2>
          {data.recent.map((b) => (
            <p key={b._id}>
              {b.bookingReference} · {b.movieSnapshot.title} · {b.bookingStatus}
            </p>
          ))}
        </>
      ) : (
        <div className="admin-layout">
          <div>
            <h2>
              {tab} <small>({meta.total})</small>
            </h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name / reference</th>
                    <th>ID</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map((item) => (
                    <tr key={item._id}>
                      <td>
                        {item.title ||
                          item.name ||
                          item.bookingReference ||
                          item.movieId?.title}
                      </td>
                      <td>
                        <small>{item._id}</small>
                      </td>
                      <td>
                        {item.status ||
                          item.bookingStatus ||
                          (item.isActive ? 'Active' : 'Inactive')}
                      </td>
                      <td>
                        {templates[tab] && (
                          <>
                            {tab !== 'showtimes' && (
                              <button
                                onClick={() => {
                                  const clean = Object.fromEntries(
                                    Object.keys(templates[tab]).map((k) => [
                                      k,
                                      k === 'seats'
                                        ? item[k].map(
                                            ({
                                              seatId,
                                              row,
                                              number,
                                              category,
                                            }) => ({
                                              seatId,
                                              row,
                                              number,
                                              category,
                                            }),
                                          )
                                        : item[k],
                                    ]),
                                  );
                                  setEdit(item._id);
                                  setText(JSON.stringify(clean, null, 2));
                                }}
                              >
                                Edit
                              </button>
                            )}
                            <button onClick={() => setRemove(item._id)}>
                              {tab === 'showtimes' ? 'Cancel' : 'Deactivate'}
                            </button>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <span>
                {page}/{meta.pages || 1}
              </span>
              <button
                disabled={page >= meta.pages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
            {remove && (
              <div className="panel">
                <p>
                  Confirm{' '}
                  {tab === 'showtimes'
                    ? 'cancellation and simulated refunds for all bookings'
                    : 'deactivation'}
                  ?
                </p>
                <button onClick={deactivate}>Confirm</button>
                <button onClick={() => setRemove('')}>Keep</button>
              </div>
            )}
          </div>
          {templates[tab] && (
            <form className="panel" onSubmit={save}>
              <h2>
                {edit ? 'Edit' : 'Create'} {tab}
              </h2>
              <p>
                Structured editor. Use IDs from the resource lists. Prices are
                in INR; dates use UTC ISO format. Screen layouts become
                immutable after scheduling.
              </p>
              <label>
                Resource fields (JSON)
                <textarea
                  spellCheck="false"
                  rows={22}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                />
              </label>
              <button className="button" disabled={busy}>
                Save {tab}
              </button>
              {edit && (
                <button
                  type="button"
                  onClick={() => {
                    setEdit('');
                    setText(JSON.stringify(templates[tab], null, 2));
                  }}
                >
                  New resource
                </button>
              )}
            </form>
          )}
        </div>
      )}
    </>
  );
}
