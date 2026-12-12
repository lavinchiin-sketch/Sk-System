import React from 'react';
import { fmtDate } from '../hooks';

export default function EventAgenda({ events, navigate }) {
  return <section className="card p-5" aria-label="Upcoming events">
    <div className="flex items-center justify-between gap-3 mb-3">
      <h2 className="section-title">Upcoming events</h2>
      <button className="text-xs font-semibold text-accent hover:underline" onClick={() => navigate('events')}>View all →</button>
    </div>
    {!events.length ? <p className="text-sm text-slate-500">No upcoming events.</p> : <ul className="agenda-list">
      {events.map(event => {
        const date = new Date(String(event.event_date).slice(0, 10) + 'T12:00:00');
        return <li key={event.event_id}><button onClick={() => navigate('events', { eventId: event.event_id })}>
          <time dateTime={event.event_date} aria-label={fmtDate(event.event_date)}><small>{date.toLocaleString('en-PH', { month: 'short' })}</small><strong>{date.getDate()}</strong></time>
          <span><b>{event.title}</b><span className="agenda-place">{[event.start_time?.slice(0,5), event.venue, event.registered ? 'Signed up' : event.waitlisted ? 'Waitlisted' : ''].filter(Boolean).join(' · ')}</span></span>
          <span className="agenda-arrow" aria-hidden="true">›</span>
        </button></li>;
      })}
    </ul>}
  </section>;
}
