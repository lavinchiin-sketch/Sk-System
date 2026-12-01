import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { peso } from '../hooks.js';
import { Spinner, ErrorBanner, BarList, PageHeader } from '../components/ui.jsx';

export default function Reports() {
  const [d, setD] = useState(null); const [error, setError] = useState('');
  useEffect(() => { api.reportsData().then(setD).catch((e) => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!d) return <Spinner />;
  const card = (title, children, full) => <div className={`card p-5 ${full ? 'md:col-span-2' : ''}`}><h2 className="font-semibold text-slate-800 mb-4 text-sm">{title}</h2>{children}</div>;
  const st = { pending: 'bg-amber-500', approved: 'bg-emerald-500', released: 'bg-emerald-500', rejected: 'bg-red-500', completed: 'bg-emerald-500', cancelled: 'bg-slate-400', ongoing: 'bg-amber-500', disbursed: 'bg-teal-500' };
  return (
    <div className="space-y-4">
      <PageHeader title="Reports & Analytics" subtitle="Youth demographics, activities, and finances" ><button onClick={() => window.print()} className="btn-secondary text-sm">Print</button></PageHeader>
      <div className="grid md:grid-cols-2 gap-4">
        {card('Youth by Classification', <BarList items={d.youthByClassification} />)}
        {card('Youth by Sex', <BarList items={d.youthBySex} />)}
        {card('Youth by Purok / Sitio', <BarList items={d.youthByPurok} />)}
        {card('Events by Category', <BarList items={d.eventsByCategory} />)}
        {card('Events by Status', <BarList items={d.eventsByStatus} colors={st} />)}
        {card('Programs & Projects by Status', <BarList items={d.projectsByStatus} colors={{ ...st, proposed: 'bg-slate-400' }} />)}
        {card('Scholarship Applications', <BarList items={d.scholarshipsByStatus} colors={st} />)}
        {card('Document Requests', <BarList items={d.documentsByStatus} colors={{ ...st, processing: 'bg-blue-500', ready: 'bg-indigo-500' }} />)}
        {card('Spending by Allocation', d.budgetByCategory.length === 0 ? <p className="text-sm text-slate-400">No allocations yet.</p> : (
          <div className="space-y-2">{d.budgetByCategory.map((b) => <div key={b.label} className="flex justify-between text-sm border-b border-slate-50 pb-2"><span className="text-slate-600">{b.label}</span><span className="font-medium text-slate-700">{peso(b.value)}</span></div>)}</div>
        ), true)}
      </div>
    </div>
  );
}
