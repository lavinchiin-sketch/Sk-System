import React from 'react';

export default function MonthOverview({ events, navigate }) {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Manila' }));
  const year = now.getFullYear(), month = now.getMonth();
  const offset = new Date(year, month, 1).getDay();
  const length = new Date(year, month + 1, 0).getDate();
  return <section className="card month-overview p-5">
    <h2 className="section-title">{now.toLocaleString('en-PH', {month:'long', year:'numeric'})}</h2>
    <div className="month-days">
      {['Su','Mo','Tu','We','Th','Fr','Sa'].map(day => <small key={day}>{day}</small>)}
      {Array.from({length:offset}, (_, i) => <span key={'blank'+i} />)}
      {Array.from({length}, (_, i) => {
        const day = i+1;
        const date = [year, String(month+1).padStart(2,'0'), String(day).padStart(2,'0')].join('-');
        const event = events.find(item => String(item.event_date).startsWith(date));
        const current = day === now.getDate() ? 'date' : undefined;
        return event ? <button key={day} aria-current={current} title={event.title} aria-label={date+' · '+event.title} onClick={() => navigate('events', {eventId:event.event_id})}>{day}</button>
          : <time key={day} aria-current={current} dateTime={date}>{day}</time>;
      })}
    </div>
  </section>;
}
