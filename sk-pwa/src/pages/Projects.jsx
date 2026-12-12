import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { usePagedList, peso, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

const CATS = ['Health', 'Education', 'Sports', 'Environment', 'Livelihood', 'Governance', 'Social Inclusion', 'Active Citizenship'];

export default function Projects({ user }) {
  const isStaff = user.role !== 'youth';
  const [status, setStatus] = useState(''); const [message, setMessage] = useState(''); const [form, setForm] = useState(null); const [viewId, setViewId] = useState(null);
  const { list, setPage, error, reload } = usePagedList(api.listProjects, { status: status || undefined });
  return (
    <div className="space-y-4">
      <PageHeader title="Programs & Projects" subtitle="Comprehensive Barangay Youth Development Plan">
        {isStaff && <button onClick={() => setForm({})} className="btn-primary text-sm">+ New project</button>}
      </PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      <Tabs tabs={[['', 'All'], ['proposed', 'Proposed'], ['ongoing', 'Ongoing'], ['completed', 'Completed'], ['cancelled', 'Cancelled']]} active={status} onChange={setStatus} />
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="📋" title="No projects yet" /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.data.map((p) => {
            const pct = p.budget_allocated ? Math.min(100, Math.round((p.spent / p.budget_allocated) * 100)) : 0;
            return (
              <button key={p.project_id} onClick={() => setViewId(p.project_id)} className="card p-4 text-left hover:border-accent transition">
                <div className="flex justify-between items-start gap-2"><p className="font-medium text-slate-700">{p.title}</p><StatusBadge status={p.status} /></div>
                <p className="text-xs text-slate-400 mt-1">{p.category}{p.lead_official_name ? ` · Lead: ${p.lead_official_name}` : ''}</p>
                {isStaff && <><div className="h-1.5 bg-slate-100 rounded-full overflow-hidden mt-3"><div className="h-full bg-accent" style={{ width: `${pct}%` }} /></div><p className="text-xs text-slate-500 mt-1">{peso(p.spent)} of {peso(p.budget_allocated)}</p></>}
              </button>
            );
          })}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      {form && <ProjectForm project={form} onClose={() => setForm(null)} onDone={() => { setForm(null); setMessage('Project saved.'); reload(); }} />}
      {viewId && <ProjectDetail id={viewId} isStaff={isStaff} onClose={() => setViewId(null)} onEdit={(p) => { setViewId(null); setForm(p); }} />}
    </div>
  );
}

function ProjectForm({ project, onClose, onDone }) {
  const editing = !!project.project_id; const [terms, setTerms] = useState([]); const [officials, setOfficials] = useState([]);
  const [f, setF] = useState({ title: '', description: '', category: 'Social Inclusion', target_beneficiaries: '', budget_allocated: '', start_date: '', end_date: '', lead_official_id: '', term_id: '', status: 'proposed',
    ...Object.fromEntries(Object.entries(project).map(([k, v]) => [k, v ?? ''])) });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { api.listTerms().then(setTerms).catch(() => {}); api.projectLeads().then(setOfficials).catch(() => setError('Unable to load active SK officials.')); }, []);

  async function submit(e) {
    e.preventDefault(); if (!f.title.trim()) return setError('Title is required.');
    setBusy(true);
    try { editing ? await api.updateProject(project.project_id, f) : await api.createProject(f); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Project' : 'New Project'} wide>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Title"><input className="input" value={f.title} onChange={set('title')} /></Field>
        <Field label="Description"><textarea rows={3} className="input" value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Category"><select className="input" value={f.category} onChange={set('category')}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Budget (₱)"><input type="number" min="0" className="input" value={f.budget_allocated} onChange={set('budget_allocated')} /></Field>
          <Field label="Start date"><input type="date" className="input" value={String(f.start_date).slice(0, 10)} onChange={set('start_date')} /></Field>
          <Field label="End date"><input type="date" className="input" value={String(f.end_date).slice(0, 10)} onChange={set('end_date')} /></Field>
          <Field label="Lead official"><select className="input" value={f.lead_official_id} onChange={set('lead_official_id')}><option value="">—</option>{officials.map((o) => <option key={o.official_id} value={o.official_id}>{o.full_name}{o.committee ? ' · ' + o.committee : ''}</option>)}</select></Field>
          <Field label="SK term"><select className="input" value={f.term_id} onChange={set('term_id')}><option value="">—</option>{terms.map((t) => <option key={t.term_id} value={t.term_id}>{t.term_name}</option>)}</select></Field>
        </div>
        <Field label="Target beneficiaries"><input className="input" value={f.target_beneficiaries} onChange={set('target_beneficiaries')} /></Field>
        {editing && <Field label="Status"><select className="input" value={f.status} onChange={set('status')}>{['proposed', 'ongoing', 'completed', 'cancelled'].map((s) => <option key={s}>{s}</option>)}</select></Field>}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save project'}</button>
      </form>
    </Modal>
  );
}

function ProjectDetail({ id, isStaff, onClose, onEdit }) {
  const [p, setP] = useState(null);
  useEffect(() => { api.getProject(id).then(setP); }, [id]);
  if (!p) return <Modal open onClose={onClose} title="Loading…"><Spinner /></Modal>;
  return (
    <Modal open onClose={onClose} title={p.title} wide>
      <div className="space-y-3 text-sm">
        <div className="flex items-center gap-2 flex-wrap"><StatusBadge status={p.status} /><span className="text-slate-500">{p.category}</span></div>
        {p.description && <p className="text-slate-600 whitespace-pre-wrap">{p.description}</p>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div><p className="text-xs text-slate-400">Beneficiaries</p><p className="text-slate-700">{p.target_beneficiaries || '—'}</p></div>
          <div><p className="text-xs text-slate-400">Lead</p><p className="text-slate-700">{p.lead_official_name || '—'}</p></div>
          <div><p className="text-xs text-slate-400">Schedule</p><p className="text-slate-700">{fmtDate(p.start_date)} → {fmtDate(p.end_date)}</p></div>
          {isStaff && <div><p className="text-xs text-slate-400">Budget used</p><p className="text-slate-700">{peso(p.spent)} / {peso(p.budget_allocated)}</p></div>}
        </div>
        {isStaff && p.transactions.length > 0 && <div className="border-t border-slate-100 pt-3"><p className="text-xs text-slate-400 mb-1">Expenses</p>{p.transactions.map((t) => <div key={t.transaction_id} className="flex justify-between py-1"><span className="text-slate-600">{t.description}</span><span className="text-slate-500">{peso(t.amount)}</span></div>)}</div>}
        {isStaff && <button onClick={() => onEdit(p)} className="btn-secondary w-full">Edit project</button>}
      </div>
    </Modal>
  );
}
