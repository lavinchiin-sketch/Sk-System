import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { fmtDate } from '../hooks.js';
import { Spinner, ErrorBanner, StatCard } from '../components/ui.jsx';

export default function YouthHome({ user, navigate }) {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.youthDashboard().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!d) return <Spinner />;

  return (
    <div className="space-y-5">
      <div className="coastal-surface rounded-2xl p-5 text-white">
        <h1 className="text-2xl font-bold">Hello, {user.full_name.split(' ')[0]}!</h1>
        <p className="text-sm text-teal-50">{d.profile.purok_sitio || 'Your barangay'} · {d.profile.youth_classification}</p>
      </div>
      <LuceroSummary onOpen={() => navigate('location')} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Events attended" value={d.events_attended} tone="green" />
        <StatCard label="Pending scholarship apps" value={d.scholarship_applications.pending} tone="amber" onClick={() => navigate('scholarships')} />
        <StatCard label="Approved scholarships" value={d.scholarship_applications.approved} tone="blue" onClick={() => navigate('scholarships')} />
        <StatCard label="Documents ready/released" value={d.document_requests.released} onClick={() => navigate('documents')} />
      </div>
      <div className="grid md:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex justify-between mb-3"><h2 className="font-semibold text-slate-800 text-sm">Upcoming Events</h2><button onClick={() => navigate('events')} className="text-xs text-accent font-medium">View all →</button></div>
          {d.upcoming_events.length === 0 ? <p className="text-sm text-slate-400">No upcoming events.</p> : d.upcoming_events.map((e) => (
            <div key={e.event_id} className="flex justify-between gap-2 text-sm border-b border-slate-50 last:border-0 py-2">
              <span className="text-slate-700">{e.title}</span><span className="text-xs text-slate-500 whitespace-nowrap">{fmtDate(e.event_date)}</span>
            </div>
          ))}
        </div>
        <div className="card p-5 space-y-2">
          <h2 className="font-semibold text-slate-800 text-sm mb-1">Quick actions</h2>
          <button onClick={() => navigate('documents')} className="btn-secondary w-full text-left">📄 Request a document</button>
          <button onClick={() => navigate('scholarships')} className="btn-secondary w-full text-left">🎓 Apply for a scholarship</button>
        </div>
      </div>
    </div>
  );
}
