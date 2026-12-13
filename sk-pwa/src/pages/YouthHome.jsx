import Pickup from '../components/Pickup';
import RequestProgress from '../components/RequestProgress';
import { FileText, ArrowRight } from 'lucide-react';
import NextEvent from '../components/NextEvent';
import CoastalArt from '../components/CoastalArt';
import React, { useEffect, useState } from 'react';
import WorkspaceLinks from '../components/WorkspaceLinks';
import { FeeBadge, IssuerNote } from '../components/DocumentFees';
import MonthOverview from '../components/MonthOverview';
import EventAgenda from '../components/EventAgenda';
import { organization } from '../organization';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { fmtDate, greeting, useStatusRefresh } from '../hooks.js';
import { CircleCheck, Clock, GraduationCap, CalendarDays } from 'lucide-react';
import { HomeSkeleton, ErrorBanner, StatCard, StatusBadge, EmptyState } from '../components/ui.jsx';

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
  useStatusRefresh(() => api.youthDashboard().then(data => { setDashboard(data); setError(''); }).catch(e => setError(e.message)));
  if (error && !dashboard) return <ErrorBanner message={error} />;
  if (!dashboard) return <HomeSkeleton />;

  const { profile, document_requests: requests, scholarship_applications: applications } = dashboard;
  const docs = (dashboard.recent_requests || []).map((item) => ({
    record:item, id: item.request_id, label: item.document_type, date: item.requested_at, status: item.status,
  }));
  const scholarships = (dashboard.recent_applications || []).map((item) => ({
    id: item.application_id, label: item.name, date: item.applied_at, status: item.status,
  }));

  return (
    <div className="workspace-home youth-workspace">
      <section className="coastal-surface text-white">
        <CoastalArt /><p className="welcome-context">{organization.name} · Youth Portal</p>
        <h1>{greeting()}, {user.full_name.split(' ')[0]}</h1>
        <p className="mt-2 text-sm">{[profile.purok_sitio, profile.youth_classification].filter(Boolean).join(' · ')}</p>
        {Number(requests.ready) > 0 && <button className="pickup-action" onClick={() => navigate('documents', {requestFilter:'ready'})}>Ready for pickup ({requests.ready}) <ArrowRight size={15} aria-hidden="true" /></button>}
      </section>
      <section className="priority-case">
        <header><FileText aria-hidden="true"/><h2>Your latest document request</h2></header>
        {docs[0] ? <><small>Request #{docs[0].id} · Filed {fmtDate(docs[0].date)}</small><h3>{docs[0].label}</h3><FeeBadge record={docs[0].record}/><IssuerNote record={docs[0].record}/><RequestProgress status={docs[0].status}/><Pickup record={dashboard.recent_requests[0]} />{dashboard.recent_requests[0].remarks && docs[0].status !== 'rejected' && <p>Office note · {dashboard.recent_requests[0].remarks}</p>}</> : <p>You haven’t requested a document yet.</p>}
        <div><button className="btn-primary" onClick={() => navigate('documents', {startRequest:true})}>Request a document <ArrowRight size={15}/></button>
        {docs.length > 0 && <button className="btn-secondary" onClick={() => navigate('documents')}>View requests</button>}</div>
      </section>
      <NextEvent event={dashboard.upcoming_events?.[0]} navigate={navigate} />
      <details className="workspace-disclosure"><summary>All youth services</summary><WorkspaceLinks navigate={navigate} links={[
        ['documents','Request document',{startRequest:true}], ['scholarships','Scholarships'], ['events','Activities'], ['announcements','News'],
        ['records','SK files'], ['location','Map'], ['notifications','Updates'], ['profile','My profile'],
      ]} /></details>
      <div className="registry-metrics youth-metrics">
        <StatCard icon={<CircleCheck size={17} />} label="Ready for pickup" value={requests.ready ?? 0} tone="green" onClick={() => navigate('documents', {requestFilter:'ready'})} />
        <StatCard icon={<Clock size={17} />} label="Documents in progress" value={requests.pending + (requests.processing ?? 0)} tone="amber" onClick={() => navigate('documents', {requestFilter:'active'})} />
        <StatCard icon={<GraduationCap size={17} />} label="Pending scholarships" value={applications.pending} tone="blue" onClick={() => navigate('scholarships')} />
        <StatCard icon={<CalendarDays size={17} />} label="Events attended" value={dashboard.events_attended} onClick={() => navigate('events')} />
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <StatusPanel title="Document requests" empty="No document requests yet." items={docs} onOpen={() => navigate('documents')} />
        <StatusPanel title="Scholarship applications" empty="No scholarship applications yet." items={scholarships} onOpen={() => navigate('scholarships')} />
        <div className="space-y-4"><EventAgenda events={dashboard.upcoming_events} navigate={navigate} /><MonthOverview navigate={navigate} /></div>
      </div>
      {organization.showLuceroCensus && <details className="workspace-disclosure"><summary>Population and map</summary><LuceroSummary onOpen={() => navigate('location')} /></details>}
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
            <div><p className="text-sm font-semibold text-slate-700">{item.label}</p><p className="text-xs text-slate-500">{fmtDate(item.date)}</p>{item.record && <FeeBadge record={item.record}/>}</div>
            <StatusBadge status={item.status} />
          </li>
        ))}
      </ul> : <EmptyState icon="•" title={empty} />}
    </section>
  );
}
