import React from 'react';
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-react';
import { fmtDate } from '../hooks';

export default function NextEvent({ event, navigate }) {
  if (!event) return null;
  const date = new Date(String(event.event_date).slice(0, 10) + 'T12:00:00');
  return <button className="next-event" onClick={() => navigate('events', {eventId:event.event_id})}>
    <time dateTime={String(event.event_date).slice(0,10)} aria-label={fmtDate(event.event_date)}>
      <small>{date.toLocaleString('en-PH',{month:'short'})}</small><strong>{date.getDate()}</strong>
    </time>
    <span><small><CalendarDays size={14} aria-hidden="true" /> Susunod na aktibidad</small><b>{event.title}</b>
      {event.venue && <span className="event-venue"><MapPin size={14} aria-hidden="true" />{event.venue}</span>}
    </span><ArrowUpRight size={20} aria-hidden="true" />
  </button>;
}
