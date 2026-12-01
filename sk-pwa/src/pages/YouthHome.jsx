import React, { useEffect, useState } from 'react';
import { organization } from '../organization';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { fmtDate } from '../hooks.js';
import { Spinner, ErrorBanner, StatCard, StatusBadge } from '../components/ui.jsx';

export default function YouthHome({ user, navigate }) {
  const [dashboard, setDashboard] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    api.youthDashboard()
      .then((data) => { if (active) setDashboard(data); })
      .catch((err) => { if (active) setError(err.message); });
    return () => { active = false; };
  }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!dashboard) return <Spinner />;

  const { profile, document_requests: requests, scholarship_applications: applications } = dashboard;
  const docs = (dashboard.recent_requests || []).map((item) => ({
    id: item.request_id, label: item.document_type, date: item.requested_at, status: item.status,
  }));
  const scholarships = (dashboard.recent_applications || []).map((item) => ({
    id: item.application_id, label: item.name, date: item.applied_at, status: item.status,
  }));

  return (
    <div className="space-y-5">
      <section className="coastal-surface rounded-2xl p-5 sm:p-7 text-white">
        <p className="text-sm font-semibold text-teal-100">{organization.name} · Youth Portal</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">Hello, {user.full_name.split(' ')[0]}!</h1>
        <p className="mt-1 text-sm text-teal-50">{[profile.purok_sitio, profile.youth_classification].filter(Boolean).join(' · ')}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => navigate('documents', { startRequest: true })} className="welcome-action welcome-action-light">Request a document</button>
          <button onClick={() => navigate('scholarships')} className="welcome-action">Browse scholarships</button>
        </div>
      </section>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Ready for pickup" value={requests.ready ?? 0} tone="green" onClick={() => navigate('documents')} />
        <StatCard label="Documents in progress" value={requests.pending + (requests.processing ?? 0)} tone="amber" onClick={() => navigate('documents')} />
        <StatCard label="Pending scholarships" value={applications.pending} tone="blue" onClick={() => navigate('scholarships')} />
        <StatCard label="Events attended" value={dashboard.events_attended} onClick={() => navigate('events')} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <StatusPanel title="Document requests" empty="No document requests yet." items={docs} onOpen={() => navigate('documents')} />
        <StatusPanel title="Scholarship applications" empty="No scholarship applications yet." items={scholarships} onOpen={() => navigate('scholarships')} />
        <section className="card p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="section-title">Upcoming events</h2>
            <button onClick={() => navigate('events')} className="text-xs font-semibold text-accent hover:underline">View all →</button>
          </div>
          {dashboard.upcoming_events.length === 0 ? <p className="text-sm text-slate-500">No upcoming events.</p>
            : <ul className="divide-y divide-slate-100">
              {dashboard.upcoming_events.map((event) => (
                <li key={event.event_id}>
                  <button onClick={() => navigate('events', { eventId: event.event_id })} className="w-full py-2.5 text-left hover:underline">
                    <span className="block text-sm font-semibold text-slate-700">{event.title}</span>
                    <span className="block text-xs text-slate-500">{[fmtDate(event.event_date), event.venue, event.registered ? 'Signed up' : event.waitlisted ? 'Waitlisted' : ''].filter(Boolean).join(' · ')}</span>
                  </button>
                </li>
              ))}
            </ul>}
        </section>
      </div>
      <LuceroSummary onOpen={() => navigate('location')} />
    </div>
  );
}

function StatusPanel({ title, empty, items, onOpen }) {
  return (
    <section className="card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2 mb-3">
        <h2 className="section-title">{title}</h2>
        <button onClick={onOpen} className="text-xs font-semibold text-accent hover:underline">View all →</button>
      </div>
      {items.length ? <ul className="divide-y divide-slate-100">
        {items.map((item) => (
          <li key={item.id} className="flex items-start justify-between gap-2 py-2.5">
            <div><p className="text-sm font-semibold text-slate-700">{item.label}</p><p className="text-xs text-slate-500">{fmtDate(item.date)}</p></div>
            <StatusBadge status={item.status} />
          </li>
        ))}
      </ul> : <p className="text-sm text-slate-500">{empty}</p>}
    </section>
  );
}
