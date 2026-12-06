import NextEvent from '../components/NextEvent';
import CoastalArt from '../components/CoastalArt';
import React, { useEffect, useState } from 'react';
import WorkspaceLinks from '../components/WorkspaceLinks';
import EventAgenda from '../components/EventAgenda';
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
    <div className="workspace-home youth-workspace">
      <section className="coastal-surface rounded-2xl p-5 sm:p-7 text-white">
        <CoastalArt /><p className="text-sm font-semibold text-teal-100">{organization.name} · Youth Portal</p>
        <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold">Kumusta, {user.full_name.split(' ')[0]}!</h1>
        <p className="mt-1 text-sm text-teal-50">{[profile.purok_sitio, profile.youth_classification].filter(Boolean).join(' · ')}</p>
        {Number(requests.ready) > 0 && <button className="pickup-action" onClick={() => navigate('documents', {requestFilter:'ready'})}>Tingnan ang handa nang kunin ({requests.ready}) →</button>}
      </section>
      <WorkspaceLinks navigate={navigate} links={[
        ['documents','Request document',{startRequest:true}], ['scholarships','Scholarships'], ['events','Activities'], ['announcements','News'],
        ['records','SK files'], ['location','Map'], ['notifications','Updates'], ['profile','My profile'],
      ]} />
      <NextEvent event={dashboard.upcoming_events?.[0]} navigate={navigate} />
      <div className="registry-metrics youth-metrics">
        <StatCard label="Ready for pickup" value={requests.ready ?? 0} tone="green" onClick={() => navigate('documents', {requestFilter:'ready'})} />
        <StatCard label="Documents in progress" value={requests.pending + (requests.processing ?? 0)} tone="amber" onClick={() => navigate('documents', {requestFilter:'active'})} />
        <StatCard label="Pending scholarships" value={applications.pending} tone="blue" onClick={() => navigate('scholarships')} />
        <StatCard label="Events attended" value={dashboard.events_attended} onClick={() => navigate('events')} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <StatusPanel title="Document requests" empty="No document requests yet." items={docs} onOpen={() => navigate('documents')} />
        <StatusPanel title="Scholarship applications" empty="No scholarship applications yet." items={scholarships} onOpen={() => navigate('scholarships')} />
        <EventAgenda events={dashboard.upcoming_events} navigate={navigate} />
      </div>
      {organization.showLuceroCensus && <details className="workspace-disclosure"><summary>Populasyon at mapa</summary><LuceroSummary onOpen={() => navigate('location')} /></details>}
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
