import React from 'react';
import toast from 'react-hot-toast';
import { money } from '../services/api';
export function SeatMap({ seats, bookedSeats, selected, onChange, pricing }) {
  const rows = [...new Set(seats.map((s) => s.row))];
  function toggle(id) {
    if (selected.includes(id)) onChange(selected.filter((s) => s !== id));
    else if (selected.length < 6) onChange([...selected, id]);
    else toast.error('Choose up to six seats');
  }
  return (
    <div className="seatmap">
      <div className="screen">ALL EYES THIS WAY</div>
      {rows.map((row) => (
        <div className="seatrow" key={row}>
          <span>{row}</span>
          {seats
            .filter((s) => s.row === row)
            .map((s) => (
              <button
                key={s.seatId}
                aria-label={`Seat ${s.seatId}, ${s.category}, ${bookedSeats.includes(s.seatId) ? 'booked' : 'available'}`}
                aria-pressed={selected.includes(s.seatId)}
                disabled={bookedSeats.includes(s.seatId)}
                className={
                  'seat ' + (selected.includes(s.seatId) ? 'selected' : '')
                }
                onClick={() => toggle(s.seatId)}
              >
                {s.number}
              </button>
            ))}
        </div>
      ))}
      <div className="legend">
        □ Available · <b>■ Selected</b> · ▪ Booked
      </div>
      <div className="legend">
        {Object.entries(pricing).map(([k, v]) => (
          <span key={k}>
            {k} {money(v)}{' '}
          </span>
        ))}
      </div>
    </div>
  );
}
