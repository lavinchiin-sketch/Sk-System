import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api } from '../api';
import { StatusBadge } from './ui';

const dayKey = date => date.toISOString().slice(0, 10);
const manilaToday = () => dayKey(new Date(Date.now() + 8 * 3600000));

export default function MonthOverview({ navigate }) {
  const today = manilaToday();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState({});
  const first = new Date(month + '-01T00:00Z');
  const shift = (n, day = 1) => new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + n, day));
  const last = shift(1, 0);
  const from = dayKey(first), to = dayKey(last);
  const title = first.toLocaleString('en-PH', { month:'long', year:'numeric', timeZone:'UTC' });
  function change(next) {
    setSelected(null);
    setMonth(next.slice(0, 7));
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const byDate = {};
        let page = 1;
        while (!cancelled) {
          const batch = await api.listEvents({ from, to, limit:200, page });
          for (const event of batch.data) {
            const date = String(event.event_date).slice(0, 10);
            (byDate[date] ??= []).push(event);
          }
          if (++page > batch.pages) break;
        }
        if (!cancelled) setResult({ from, byDate });
      } catch (error) {
        if (!cancelled) setResult({ from, error:error.message });
      }
    }
    load();
    return () => { cancelled = true; };
  }, [from, to]);

  const active = result.from === from;
  const days = active && result.byDate || {};
  const dates = Object.keys(days).sort();
  const date = selected || dates.find(d => d >= today) || dates[0];
  return <section className="card month-overview p-5" aria-label="Activity calendar">
    <div className="month-toolbar">
      <h2 aria-live="polite" className="section-title">{title}</h2>
      <button onClick={() => change(dayKey(shift(-1)))} aria-label="Previous month"><ChevronLeft size={17}/></button>
      <button onClick={() => change(today)}>Today</button>
      <button onClick={() => change(dayKey(shift(1)))} aria-label="Next month"><ChevronRight size={17}/></button>
    </div>
    <div className="month-days" key={month}>
      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => <small key={day}>{day}</small>)}
      {Array.from({length:first.getUTCDay()}, (_, i) => <span key={'blank'+i} />)}
      {Array.from({length:last.getUTCDate()}, (_, i) => {
        const day = i+1, key = dayKey(shift(0, day));
        const events = days[key];
        const current = key === today ? 'date' : undefined;
        return events ? <button key={day} aria-current={current} aria-pressed={key === date}
          title={events.map(e => e.title).join(' · ')} aria-label={key+' · '+events.length+' activities'}
          onClick={() => setSelected(key)}>{day}{events.length > 1 && <sup>{events.length}</sup>}</button>
          : <time key={day} aria-current={current} dateTime={key}>{day}</time>;
      })}
    </div>
    <div className="day-activities" key={date || month} aria-live="polite">
      {!active ? 'Loading activities…' : result.error || (!date ? 'No activities scheduled this month.' : <>
        <strong>{new Date(date+'T00:00Z').toLocaleDateString('en-PH', {weekday:'long', month:'short', day:'numeric', timeZone:'UTC'})}</strong>
        {days[date].map(event => <button key={event.event_id} onClick={() => navigate('events', {eventId:event.event_id})}>
          <span><b>{event.title}</b><small>{[event.start_time?.slice(0,5), event.venue].filter(Boolean).join(' · ')}</small></span>
          <StatusBadge status={event.status} />
        </button>)}
      </>)}
    </div>
  </section>;
}
