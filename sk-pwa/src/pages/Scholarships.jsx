import React, { useEffect, useState } from 'react';
import RequestProgress, { nextStep } from '../components/RequestProgress';
import { api } from '../api';
import { usePagedList, useStatusRefresh, peso, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

export default function Scholarships({ user }) {
  const isYouth = user.role === 'youth'; const isAdmin = user.role === 'super_admin';
  const [list, setList] = useState(null); const [mine, setMine] = useState([]);
  const [error, setError] = useState(''); const [message, setMessage] = useState('');
  const [form, setForm] = useState(null); const [reviewing, setReviewing] = useState(null); const [applying, setApplying] = useState(null);

  const load = () => {
    api.listScholarships().then(setList).catch((e) => setError(e.message));
    if (isYouth) api.myApplications().then(setMine).catch(() => {});
  };
  useEffect(load, []);
  useStatusRefresh(() => { if (isYouth) load(); });
  const applied = (id) => mine.find((a) => a.scholarship_id === id);

  return (
    <div className="space-y-4">
      <PageHeader title="Scholarships" subtitle={isYouth ? 'Apply for SK scholarship programs' : 'Manage programs and review applications'}>
        {isAdmin && <button onClick={() => setForm({})} className="btn-primary text-sm">+ New scholarship</button>}
      </PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      {!list ? <Spinner /> : list.length === 0 ? <EmptyState icon="🎓" title="No scholarship programs yet" /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map((s) => {
            const a = applied(s.scholarship_id);
            return (
              <div key={s.scholarship_id} className="card p-4 flex flex-col">
                <div className="flex justify-between items-start gap-2"><p className="font-medium text-slate-700">{s.name}</p><StatusBadge status={s.expired ? 'closed' : s.status} /></div>
                {s.description && <p className="text-sm text-slate-500 mt-1 line-clamp-3">{s.description}</p>}
                <p className="text-xs text-slate-500 mt-2">{s.slots} slots · {peso(s.amount_per_slot)} each{s.application_deadline ? ` · until ${fmtDate(s.application_deadline)}` : ''}</p>
                {s.requirements && <p className="text-xs text-slate-400 mt-1">Requirements: {s.requirements}</p>}
                <div className="mt-3 pt-3 border-t border-slate-50 mt-auto flex items-center justify-between gap-2">
                  {isYouth ? (a ? <StatusBadge status={a.status} /> : s.status === 'open' && !s.expired ? <button onClick={() => setApplying(s)} className="btn-primary text-sm py-1.5">Apply</button> : <span className="text-xs text-slate-400">Closed</span>)
                    : <><span className="text-xs text-slate-500">{s.applicants} applicant(s) · {s.approved_count} approved</span><div className="flex gap-3"><button onClick={() => setReviewing(s)} className="text-xs text-accent font-medium">Applications</button>{isAdmin && <button onClick={() => setForm(s)} className="text-xs text-slate-500">Edit</button>}</div></>}
                </div>
                {isYouth && a && <div><p className="record-reference">Application #{a.application_id} · Filed {fmtDate(a.applied_at)}</p><RequestProgress status={a.status} scholarship/><p className="case-instruction">{nextStep[a.status]}</p></div>}
                {isYouth && a?.remarks && <p className="text-xs text-slate-500 mt-2">Note: {a.remarks}</p>}
              </div>
            );
          })}
        </div>
      )}
      {form && <ScholarshipForm s={form} onClose={() => setForm(null)} onDone={() => { setForm(null); setMessage('Saved.'); load(); }} />}
      {reviewing && <ApplicationsModal s={reviewing} onClose={() => { setReviewing(null); load(); }} />}
      {applying && <ApplyModal s={applying} onClose={() => setApplying(null)} onDone={() => { setApplying(null); setMessage('Application submitted!'); load(); }} />}
    </div>
  );
}

function ScholarshipForm({ s, onClose, onDone }) {
  const editing = !!s.scholarship_id;
  const [f, setF] = useState({ name: '', description: '', slots: '', amount_per_slot: '', requirements: '', application_deadline: '', status: 'open', ...Object.fromEntries(Object.entries(s).map(([k, v]) => [k, v ?? ''])) });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) {
    e.preventDefault(); if (!f.name.trim()) return setError('Enter a name.');
    setBusy(true);
    try { editing ? await api.updateScholarship(s.scholarship_id, f) : await api.createScholarship(f); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Scholarship' : 'New Scholarship'}>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Name"><input className="input" value={f.name} onChange={set('name')} /></Field>
        <Field label="Description"><textarea rows={3} className="input" value={f.description} onChange={set('description')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Slots"><input type="number" min="0" className="input" value={f.slots} onChange={set('slots')} /></Field>
          <Field label="Amount per slot (₱)"><input type="number" min="0" className="input" value={f.amount_per_slot} onChange={set('amount_per_slot')} /></Field>
        </div>
        <Field label="Requirements"><input className="input" value={f.requirements} onChange={set('requirements')} placeholder="e.g. Report card, barangay clearance" /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Deadline"><input type="date" className="input" value={String(f.application_deadline).slice(0, 10)} onChange={set('application_deadline')} /></Field>
          {editing && <Field label="Status"><select className="input" value={f.status} onChange={set('status')}><option value="open">Open</option><option value="closed">Closed</option></select></Field>}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  );
}

function ApplyModal({ s, onClose, onDone }) {
  const requirements = (s.requirements || '').split(/[,\n]/).map((item) => item.trim()).filter(Boolean);
  const [file, setFile] = useState(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('');
    try { const fd = new FormData(); if (file) fd.append('document', file); await api.applyScholarship(s.scholarship_id, fd); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={`Apply: ${s.name}`}>
      <form onSubmit={submit} className="space-y-3">
        {requirements.length > 0 && (
          <fieldset className="rounded-lg border border-slate-200 p-3 text-sm">
            <legend className="px-1 font-semibold text-slate-700">Requirements checklist</legend>
            {requirements.map((item, index) => (
              <label key={index} className="flex items-start gap-2 py-1 text-slate-700"><input type="checkbox" className="mt-1" />{item}</label>
            ))}
          </fieldset>
        )}
        <Field label="Supporting document (PDF or image)" hint="Combine your requirements into one file if needed."><input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setFile(e.target.files[0])} className="text-sm" /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Submitting…' : 'Submit application'}</button>
      </form>
    </Modal>
  );
}

function ApplicationsModal({ s, onClose }) {
  const [status, setStatus] = useState('pending'); const [remarks, setRemarks] = useState({});
  const { list, setPage, error, setError, reload } = usePagedList((p) => api.listApplications(s.scholarship_id, p), { status: status || undefined });
  async function download(application) {
    try {
      const file = await api.downloadApplicationDocument(application.application_id);
      const url = URL.createObjectURL(file);
      const link = document.createElement('a');
      const extension = application.document_path.match(/\.[a-z0-9]+$/i)?.[0] || '';
      link.href = url;
      link.download = `application-${application.application_id}${extension}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) { setError(err.message); }
  }
  async function review(a, st) {
    try { await api.reviewApplication(a.application_id, st, remarks[a.application_id]); reload(); } catch (e) { setError(e.message); }
  }
  return (
    <Modal open onClose={onClose} title={`Applications — ${s.name}`} wide>
      <div className="space-y-3">
        <ErrorBanner message={error} />
        <Tabs tabs={[['pending', 'Pending'], ['approved', 'Approved'], ['disbursed', 'Disbursed'], ['rejected', 'Rejected'], ['', 'All']]} active={status} onChange={setStatus} />
        {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="🎓" title="No applications here" /> : list.data.map((a) => (
          <div key={a.application_id} className="border border-slate-100 rounded-lg p-3 text-sm space-y-2">
            <div className="flex justify-between gap-2"><div><small className="record-reference">Application #{a.application_id}</small><p className="font-medium text-slate-700">{a.full_name}</p><p className="text-xs text-slate-400">{a.purok_sitio || '—'} · {a.contact_number || '—'} · {fmtDate(a.applied_at)}</p></div><StatusBadge status={a.status} /></div>
            {a.document_path && <button onClick={() => download(a)} className="text-xs text-accent underline">Download document</button>}
            {a.remarks && <p className="text-xs text-slate-500">Note: {a.remarks}</p>}
            {['pending', 'approved'].includes(a.status) && (
              <div className="flex flex-col sm:flex-row gap-2">
                <input className="input text-sm" maxLength={500} placeholder="Reason if rejecting, or payout instructions" value={remarks[a.application_id] || ''} onChange={(e) => setRemarks({ ...remarks, [a.application_id]: e.target.value })} />
                <div className="flex gap-2">
                  {a.status === 'pending' && <><button onClick={() => review(a, 'approved')} className="btn-primary text-xs py-1.5">Approve</button><button onClick={() => review(a, 'rejected')} className="btn-danger text-xs py-1.5">Reject</button></>}
                  {a.status === 'approved' && <button onClick={() => review(a, 'disbursed')} className="btn-primary text-xs py-1.5">Mark disbursed</button>}
                </div>
              </div>
            )}
          </div>
        ))}
        {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      </div>
    </Modal>
  );
}
