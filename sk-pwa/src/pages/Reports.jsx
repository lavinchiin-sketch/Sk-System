import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../api';
import { peso } from '../hooks.js';
import { organization } from '../organization';
import { Spinner, ErrorBanner, BarList, PageHeader, StatCard, Tabs } from '../components/ui.jsx';

const groups = [['all', 'All reports'], ['youth', 'Youth'], ['activities', 'Activities'], ['services', 'Services'], ['funds', 'Spending']];
const sections = [
  ['youth', 'Youth by classification', 'youthByClassification'],
  ['youth', 'Youth by sex', 'youthBySex'],
  ['youth', 'Top 10 puroks / sitios by youth count', 'youthByPurok'],
  ['activities', 'Events by category', 'eventsByCategory'],
  ['activities', 'Events by status', 'eventsByStatus'],
  ['activities', 'Programs & projects by status', 'projectsByStatus'],
  ['services', 'Scholarship applications', 'scholarshipsByStatus'],
  ['services', 'Document requests', 'documentsByStatus'],
  ['funds', 'Spending by allocation', 'budgetByCategory'],
];
const colors = { pending: 'bg-amber-500', approved: 'bg-emerald-500', released: 'bg-emerald-500', rejected: 'bg-red-500',
  completed: 'bg-emerald-500', cancelled: 'bg-slate-400', ongoing: 'bg-amber-500', disbursed: 'bg-teal-500',
  proposed: 'bg-slate-400', processing: 'bg-blue-500', ready: 'bg-indigo-500' };

function downloadCsv(visible, data, date) {
  const cell = value => {
    const text = String(value ?? 'Unspecified').replaceAll('"', '""');
    return '"' + (/^\s*[=+@-]/.test(text) ? "'" : '') + text + '"';
  };
  const rows = [['Organization', 'As of (PHT)', 'Report', 'Group', 'Value', 'Unit']];
  for (const [group, title, key] of visible) {
    for (const { label, value } of data[key]) rows.push([organization.name, date, title, label, value, group === 'funds' ? 'PHP' : 'count']);
  }
  const csv = rows.map(row => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type:'text/csv;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'SK-report-' + date + '.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Reports() {
  const [snapshot, setSnapshot] = useState(null);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('all');
  useEffect(() => {
    let active = true;
    api.reportsData().then(data => {
      if (active) setSnapshot({ data, date:new Intl.DateTimeFormat('sv-SE', {timeZone:'Asia/Manila'}).format(new Date()) });
    }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!snapshot) return <Spinner />;
  const { data, date } = snapshot;
  const visible = sections.filter(([group]) => tab === 'all' || tab === group);
  const total = key => data[key].reduce((sum, item) => sum + Number(item.value), 0);
  return <div className="reports space-y-4">
    <PageHeader title="Reports & Analytics" subtitle={organization.name+' · All records as of '+date+' (PHT)'}>
      <button onClick={() => downloadCsv(visible, data, date)} className="btn-primary text-sm"><Download size={16}/> Export CSV</button>
      <button onClick={() => window.print()} className="btn-secondary text-sm"><Printer size={16}/> Print</button>
    </PageHeader>
    {tab === 'all' && <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <StatCard label="Youth profiles" value={total('youthByClassification')} tone="green" />
      <StatCard label="Events" value={total('eventsByStatus')} tone="blue" />
      <StatCard label="Applications" value={total('scholarshipsByStatus')} tone="amber" />
      <StatCard label="Document requests" value={total('documentsByStatus')} />
    </div>}
    <div className="print:hidden"><Tabs tabs={groups} active={tab} onChange={setTab}/></div>
    <div className="grid md:grid-cols-2 gap-4" key={tab}>
      {visible.map(([group, title, key]) => <section key={key} className={'card p-5 min-w-0 '+(group === 'funds' ? 'md:col-span-2' : '')}>
        <h2 className="font-semibold text-slate-800 mb-4 text-sm">{title}</h2>
        {group === 'funds' ? <div className="space-y-2">
          {data[key].map((item, index) => <div key={index} className="flex justify-between gap-2 text-sm border-b border-slate-100 pb-2">
            <span className="break-words min-w-0">{item.label}</span><span>{peso(item.value)}</span>
          </div>)}
          <strong className="flex justify-between text-sm">Total spent <span>{peso(total(key))}</span></strong>
        </div> : <BarList items={data[key]} colors={colors}/>}
      </section>)}
    </div>
  </div>;
}
