import ReviewQueue from '../components/ReviewQueue';
import CoastalArt from '../components/CoastalArt';
import React from 'react';
import MonthOverview from '../components/MonthOverview';
import WorkspaceLinks from '../components/WorkspaceLinks';
import EventAgenda from '../components/EventAgenda';
import { organization } from '../organization';
import { LuceroSummary } from './BarangayMap';
import { peso, fmtDate, greeting } from '../hooks.js';
import { Users, Landmark, CalendarDays, FileText, GraduationCap } from 'lucide-react';
import { HomeSkeleton, ErrorBanner, StatCard, BarList, EmptyState } from '../components/ui.jsx';

export default function Dashboard({ user, navigate, summary }) {
  const d = summary?.data;
  if (!d && summary?.error) return <ErrorBanner message={summary.error} />;
  if (!d) return <HomeSkeleton />;
  const isAdmin = user.role === 'super_admin';
  const used = Number(d.budget.income) > 0 ? Math.round((d.budget.expense / d.budget.income) * 100) : null;

  if (!isAdmin) return (
    <div className="workspace-home council-desk">
      <section className="field-brief">
        <div>
          <p>{organization.community} · SK Official</p>
          <h1>{greeting()}, {user.full_name.split(' ')[0]}</h1>
          <p>{d.youth.active} active youth · {d.pending.upcoming_events} upcoming activities</p>
        </div>
        <button className="fund-summary" aria-label="Open budget management" onClick={() => navigate('budget')}>
          <span>Manage budget</span><strong>{peso(d.budget.balance)}</strong>
          <span>{used === null ? 'No income recorded' : used + '% of income spent'}</span>
        </button>

      </section>
      {d.assignment && <button className="committee-strip" onClick={() => navigate('notifications')}>
        <Landmark size={22} /><span><small>{d.assignment.position || 'SK official'} · My committee</small>
        <strong key={d.assignment.committee}>{d.assignment.committee || 'Awaiting assignment'}</strong></span>
        <span>Updates →</span>
      </button>}
      <WorkspaceLinks navigate={navigate} links={[['youth','Registry'],['events','Events'],['projects','Projects'],['budget','Budget']]} />
      <button className="committee-strip" onClick={() => navigate('deliveries')}>
        <FileText size={22}/><span><small>Barangay coordination</small><strong>Transmittals &amp; responses</strong></span>
        <span>Open →</span>
      </button>
      <div className="field-columns">
        <div className="space-y-4">
          <ReviewQueue pending={d.pending} navigate={navigate} admin={false} />
          <EventAgenda events={d.upcomingEvents} navigate={navigate} />
        </div>
        <MonthOverview navigate={navigate} />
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
      </div>

      <WorkspaceLinks navigate={navigate} links={[['officials','Accounts'],['reports','Reports'],['notifications','Updates'],['settings','Settings']]} />
      <div className="registry-metrics">
        <StatCard icon={<Users size={17} />} label="Registered Youth" value={d.youth.total} tone="blue" onClick={() => navigate('youth')} />
        <StatCard icon={<Landmark size={17} />} label="SK Officials" value={d.officials} onClick={() => navigate('officials')} />
        <StatCard icon={<CalendarDays size={17} />} label="Upcoming Events" value={d.pending.upcoming_events} tone="green" />
        <StatCard icon={<FileText size={17} />} label="Pending documents" value={d.pending.documents} />
        <StatCard icon={<GraduationCap size={17} />} label="Pending scholarships" value={d.pending.scholarships} />
      </div>

      {activityLog}
      <div className="card p-5">
        <h2 className="section-title mb-4">Youth by classification</h2>
        <BarList items={d.byClassification} />
      </div>
    </div>
  );
}
