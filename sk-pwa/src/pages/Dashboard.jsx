import ReviewQueue from '../components/ReviewQueue';
import NextEvent from '../components/NextEvent';
import CoastalArt from '../components/CoastalArt';
import React, { useEffect, useState } from 'react';
import MonthOverview from '../components/MonthOverview';
import WorkspaceLinks from '../components/WorkspaceLinks';
import EventAgenda from '../components/EventAgenda';
import { organization } from '../organization';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { peso, fmtDate, greeting } from '../hooks.js';
import { Users, Landmark, CalendarDays, FileText, GraduationCap } from 'lucide-react';
import { HomeSkeleton, ErrorBanner, StatCard, BarList, EmptyState } from '../components/ui.jsx';

export default function Dashboard({ user, navigate }) {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.adminDashboard().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!d) return <HomeSkeleton />;
  const isAdmin = user.role === 'super_admin';
  const used = Number(d.budget.income) > 0 ? Math.round((d.budget.expense / d.budget.income) * 100) : null;

  if (!isAdmin) return (
    <div className="workspace-home council-desk">
      <section className="field-brief">
        <div>
          <p>{organization.community} · SK Member</p>
          <h1>{greeting()}, {user.full_name.split(' ')[0]}</h1>
          <p>{d.youth.active} active youth · {d.pending.upcoming_events} upcoming activities</p>
        </div>
        <button onClick={() => navigate('events')}>Manage attendance →</button>
      </section>
      <WorkspaceLinks navigate={navigate} links={[['youth','Registry'],['events','Events'],['projects','Projects'],['announcements','Notices']]} />
      <div className="field-columns">
        <div className="space-y-4">
          <ReviewQueue pending={d.pending} navigate={navigate} admin={false} />
          <EventAgenda events={d.upcomingEvents} navigate={navigate} />
        </div>
        <MonthOverview events={d.upcomingEvents} navigate={navigate} />
      </div>
      <details className="workspace-disclosure"><summary>Youth by classification</summary>
        <div className="p-5"><BarList items={d.byClassification} /></div>
      </details>
      {organization.showLuceroCensus && <details className="workspace-disclosure"><summary>Population and map</summary><LuceroSummary onOpen={() => navigate('location')} /></details>}
    </div>
  );

  const activityLog = (
    <div className="card p-5"><div className="flex items-center justify-between mb-3"><h2 className="section-title">Recent Activity</h2><span className="text-[11px] font-medium text-slate-400">Latest system updates</span></div>
        {d.activity.length === 0 ? <EmptyState icon="•" title="No activity yet" hint="Changes made by SK members will show up here." /> : (
          <table className="activity-ledger"><caption className="sr-only">Recent activity</caption>
            <thead><tr><th>Activity</th><th>Recorded by</th><th>Date</th></tr></thead>
            <tbody>{d.activity.map(a => <tr key={a.log_id}>
              <td>{a.action.replace(/[._]/g, ' ')}{a.details && <small>{a.details}</small>}</td>
              <td data-label="Recorded by">{a.full_name || '—'}</td>
              <td data-label="Date">{fmtDate(a.created_at)}</td>
            </tr>)}</tbody>
          </table>
        )}
      </div>
  );
  return (
    <div className="registry-desk workspace-home admin-console">
      <div className="dashboard-welcome text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
        <CoastalArt /><div><p className="welcome-context">{organization.community} · Administration</p>
          <h1>{greeting()}, {user.full_name.split(' ')[0]}</h1>
          <p className="text-sm mt-2">{d.term ? `Active term: ${d.term.term_name}` : 'Set the active council term in Settings.'}</p>
        </div>
        <button className="fund-summary" onClick={() => navigate('budget')}>
          <span>Available budget</span><strong>{peso(d.budget.balance)}</strong>
          <span>{used === null ? 'No income recorded' : used + '% of income spent'}</span>
        </button>
      </div>

      <WorkspaceLinks navigate={navigate} links={[['officials','Accounts'],['reports','Reports'],['budget','Budget'],['settings','Settings']]} />
      <div className="registry-metrics">
        <StatCard icon={<Users size={17} />} label="Registered Youth" value={d.youth.total} tone="blue" onClick={() => navigate('youth')} />
        <StatCard icon={<Landmark size={17} />} label="SK Officials" value={d.officials} onClick={() => navigate('officials')} />
        <StatCard icon={<CalendarDays size={17} />} label="Upcoming Events" value={d.pending.upcoming_events} tone="green" onClick={() => navigate('events')} />
        <StatCard icon={<FileText size={17} />} label="Pending documents" value={d.pending.documents} onClick={() => navigate('documents')} />
        <StatCard icon={<GraduationCap size={17} />} label="Pending scholarships" value={d.pending.scholarships} onClick={() => navigate('scholarships')} />
      </div>

      <ReviewQueue pending={d.pending} navigate={navigate} admin />
      {activityLog}
      <details className="workspace-disclosure"><summary>Budget and youth statistics</summary><div className="registry-charts">
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-3"><h2 className="section-title">Budget Utilization</h2><span className="metric-icon bg-blue-50 text-blue-700">₱</span></div>
          <p className="text-2xl font-bold text-slate-800">{peso(d.budget.balance)}</p>
          <p className="text-xs text-slate-400 mb-3">remaining balance</p>
          <div className="budget-ring" style={{'--spent': Math.max(0, Math.min(100,used || 0))+'%'}}><span>{used === null ? '—' : used+'%'}</span></div>
          <div className="flex justify-between text-xs text-slate-500 mt-2"><span>Spent {peso(d.budget.expense)}</span><span>Income {peso(d.budget.income)}</span></div>
        </div>
        <div className="card p-5">
          <h2 className="section-title mb-4">Youth by Classification</h2>
          <BarList items={d.byClassification} />
        </div>

      </div>


      </details>
      <NextEvent event={d.upcomingEvents?.[0]} navigate={navigate} />
      <details className="workspace-disclosure"><summary>Calendar and activities</summary><div className="registry-schedule">
        <MonthOverview events={d.upcomingEvents} navigate={navigate} />
        <EventAgenda events={d.upcomingEvents} navigate={navigate} />
      </div>
      </details>
      <details hidden={!organization.showLuceroCensus} className="workspace-disclosure"><summary>Population and map</summary><LuceroSummary onOpen={() => navigate('location')} /></details>
    </div>
  );
}
