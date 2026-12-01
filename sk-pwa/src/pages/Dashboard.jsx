import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { LuceroSummary } from './BarangayMap';
import { peso, fmtDate } from '../hooks.js';
import { Spinner, ErrorBanner, StatCard, BarList } from '../components/ui.jsx';

export default function Dashboard({ user, navigate }) {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.adminDashboard().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!d) return <Spinner />;
  const used = d.budget.income ? Math.min(100, Math.round((d.budget.expense / d.budget.income) * 100)) : 0;

  return (
    <div className="space-y-5">
      <div className="dashboard-welcome rounded-2xl p-5 md:p-7 text-white flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div><p className="text-xs font-bold tracking-[.14em] uppercase text-blue-100">Barangay Lucero · SK Portal</p>
          <h1 className="text-2xl md:text-3xl font-extrabold mt-2">Magandang araw, {user.full_name.split(' ')[0]}!</h1>
          <p className="text-sm text-blue-100 mt-2">{d.term ? `Active term: ${d.term.term_name}` : 'Wala pang active SK term. Maaari mo itong idagdag sa Settings.'}</p>
        </div>
        {user.role === 'super_admin' && <div className="flex flex-wrap gap-2">
          <button onClick={() => navigate('youth')} className="welcome-action">View youth registry</button>
          <button onClick={() => navigate('events')} className="welcome-action welcome-action-light">Open events</button>
        </div>}
      </div>

      <LuceroSummary onOpen={() => navigate('location')} />
      <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
        <StatCard label="Registered Youth" value={d.youth.total} tone="blue" onClick={() => navigate('youth')} />
        <StatCard label="SK Officials" value={d.officials} onClick={() => user.role === 'super_admin' && navigate('officials')} />
        <StatCard label="Upcoming Events" value={d.pending.upcoming_events} tone="green" onClick={() => navigate('events')} />
        <StatCard label="Pending Documents" value={d.pending.documents} tone="amber" onClick={() => navigate('documents')} />
        <StatCard label="Pending Scholarships" value={d.pending.scholarships} tone="amber" onClick={() => navigate('scholarships')} />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="card p-5 lg:col-span-1">
          <div className="flex items-center justify-between mb-3"><h2 className="section-title">Budget Utilization</h2><span className="metric-icon bg-blue-50 text-blue-700">₱</span></div>
          <p className="text-2xl font-bold text-slate-800">{peso(d.budget.balance)}</p>
          <p className="text-xs text-slate-400 mb-3">remaining balance</p>
          <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-accent rounded-full" style={{ width: `${used}%` }} /></div>
          <div className="flex justify-between text-xs text-slate-500 mt-2"><span>Spent {peso(d.budget.expense)}</span><span>Income {peso(d.budget.income)}</span></div>
        </div>
        <div className="card p-5">
          <h2 className="section-title mb-4">Youth by Classification</h2>
          <BarList items={d.byClassification} />
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3"><h2 className="section-title">Upcoming Events</h2><button onClick={() => navigate('events')} className="text-xs font-semibold text-accent hover:underline">View all →</button></div>
          {d.upcomingEvents.length === 0 ? <p className="text-sm text-slate-400">No upcoming events.</p> : (
            <div className="space-y-2">
              {d.upcomingEvents.map((e) => (
                <div key={e.event_id} className="flex justify-between gap-2 text-sm border-b border-slate-50 last:border-0 pb-2">
                  <div className="min-w-0"><p className="text-slate-700 truncate">{e.title}</p><p className="text-xs text-slate-400 truncate">{e.venue || '—'}</p></div>
                  <span className="text-xs text-slate-500 whitespace-nowrap">{fmtDate(e.event_date)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3"><h2 className="section-title">Recent Activity</h2><span className="text-[11px] font-medium text-slate-400">Latest system updates</span></div>
        {d.activity.length === 0 ? <p className="text-sm text-slate-400">No activity yet.</p> : (
          <div className="space-y-2 text-sm">
            {d.activity.map((a) => (
              <div key={a.log_id} className="flex justify-between gap-3 border-b border-slate-50 last:border-0 pb-2">
                <span className="text-slate-600 min-w-0 break-words">{a.full_name ? `${a.full_name}: ` : ''}{a.action.replace(/[._]/g, ' ')}{a.details ? ` — ${a.details}` : ''}</span>
                <span className="text-xs text-slate-400 whitespace-nowrap">{fmtDate(a.created_at)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
