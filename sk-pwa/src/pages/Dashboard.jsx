import NextEvent from '../components/NextEvent';
import CoastalArt from '../components/CoastalArt';
import React, { useEffect, useState } from 'react';
import MonthOverview from '../components/MonthOverview';
import WorkspaceLinks from '../components/WorkspaceLinks';
import EventAgenda from '../components/EventAgenda';
import { organization } from '../organization';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { peso, fmtDate } from '../hooks.js';
import { Spinner, ErrorBanner, StatCard, BarList } from '../components/ui.jsx';

export default function Dashboard({ user, navigate }) {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.adminDashboard().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!d) return <Spinner />;
  const isAdmin = user.role === 'super_admin';
  const used = Number(d.budget.income) > 0 ? Math.round((d.budget.expense / d.budget.income) * 100) : null;

  const activityLog = (
    <div className="card p-5"><div className="flex items-center justify-between mb-3"><h2 className="section-title">Recent Activity</h2><span className="text-[11px] font-medium text-slate-400">Latest system updates</span></div>
        {d.activity.length === 0 ? <p className="text-sm text-slate-400">No activity yet.</p> : (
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
    <div className={`registry-desk workspace-home ${isAdmin ? 'admin-console' : 'council-desk'}`}>
      <div className="dashboard-welcome rounded-2xl p-5 md:p-7 text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
        <CoastalArt /><div><p className="text-xs font-bold tracking-[.14em] uppercase text-blue-100">{organization.community} · {isAdmin ? 'Admin' : 'SK Member'}</p>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2">{isAdmin ? 'Admin dashboard' : 'SK council dashboard'}</h1>
          <p className="text-sm text-blue-100 mt-2">{d.term ? `Active term: ${d.term.term_name}` : isAdmin ? 'Wala pang active SK term. Maaari mo itong idagdag sa Settings.' : 'Wala pang active SK term.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate(isAdmin ? 'officials' : 'youth')} className="welcome-action">{isAdmin ? 'Manage accounts' : 'Open youth registry'}</button>
          <button onClick={() => navigate(isAdmin ? 'settings' : 'events')} className="welcome-action welcome-action-light">{isAdmin ? 'SK settings' : 'Manage events'}</button>
        </div>
      </div>

      {isAdmin ? <WorkspaceLinks navigate={navigate} links={[['officials','Accounts'],['reports','Reports'],['budget','Budget'],['settings','Settings']]} /> :
        <section className="council-inbox" aria-label="Mga kailangang suriin"><h2>Mga kailangang suriin</h2>
          <button onClick={() => navigate('documents')}><strong>{d.pending.documents}</strong><span>Document requests</span><b aria-hidden="true">→</b></button>
          <button onClick={() => navigate('scholarships')}><strong>{d.pending.scholarships}</strong><span>Scholarship applications</span><b aria-hidden="true">→</b></button>
        </section>}
      {!isAdmin && <NextEvent event={d.upcomingEvents?.[0]} navigate={navigate} />}
      <div className="registry-metrics">
        <StatCard label="Registered Youth" value={d.youth.total} tone="blue" onClick={() => navigate('youth')} />
        <StatCard label="SK Officials" value={d.officials} onClick={isAdmin ? () => navigate('officials') : undefined} />
        <StatCard label="Upcoming Events" value={d.pending.upcoming_events} tone="green" onClick={() => navigate('events')} />
        {isAdmin && <StatCard label="Pending documents" value={d.pending.documents} onClick={() => navigate('documents')} />}
        {isAdmin && <StatCard label="Pending scholarships" value={d.pending.scholarships} onClick={() => navigate('scholarships')} />}
      </div>

      {isAdmin && activityLog}
      <div className="registry-charts">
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

      {!isAdmin && <WorkspaceLinks navigate={navigate} links={[['youth','Registry'],['projects','Projects'],['budget','Budget'],['reports','Reports']]} />}
      {!isAdmin && activityLog}
      {isAdmin && <NextEvent event={d.upcomingEvents?.[0]} navigate={navigate} />}
      <div className="registry-schedule">
        <MonthOverview events={d.upcomingEvents} navigate={navigate} />
        <EventAgenda events={d.upcomingEvents} navigate={navigate} />
      </div>
      <LuceroSummary onOpen={() => navigate('location')} />
    </div>
  );
}
