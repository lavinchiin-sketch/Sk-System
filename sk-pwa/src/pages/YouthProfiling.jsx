import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { usePagedList, useDebounced, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader } from '../components/ui.jsx';

const CLASSES = ['In-School Youth', 'Out-of-School Youth', 'Working Youth', 'Youth with Specific Needs', 'PWD', 'Indigenous People', 'Children in Conflict with Law'];
const EDUC = ['Elementary', 'High School', 'Senior High School', 'College', 'Vocational', 'Post Graduate', 'None'];
const CIVIL = ['Single', 'Married', 'Widowed', 'Separated', 'Live-in'];

export default function YouthProfiling() {
  const [searchInput, setSearchInput] = useState(''); const search = useDebounced(searchInput);
  const [classification, setClassification] = useState(''); const [purok, setPurok] = useState(''); const [puroks, setPuroks] = useState([]);
  const [message, setMessage] = useState('');
  const [showImport, setShowImport] = useState(false); const [editing, setEditing] = useState(null); const [viewId, setViewId] = useState(null);
  const { list, setPage, error, reload } = usePagedList(api.listYouth, { search: search.trim() || undefined, classification: classification || undefined, purok_sitio: purok || undefined });

  useEffect(() => { api.listPuroks().then(setPuroks).catch(() => {}); }, [list]);

  return (
    <div className="space-y-4">
      <PageHeader title="Youth Profiling" subtitle="Katipunan ng Kabataan registry">
        <button onClick={() => setEditing({})} className="btn-secondary text-sm">+ Add youth</button>
        <button onClick={() => setShowImport(true)} className="btn-primary text-sm">Bulk import</button>
      </PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />

      <div className="flex flex-col sm:flex-row gap-2">
        <input value={searchInput} onChange={(e) => setSearchInput(e.target.value)} placeholder="Search name, contact, email…" className="input sm:max-w-xs" />
        <select value={classification} onChange={(e) => setClassification(e.target.value)} className="input sm:max-w-[13rem]"><option value="">All classifications</option>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select>
        <select value={purok} onChange={(e) => setPurok(e.target.value)} className="input sm:max-w-[10rem]"><option value="">All puroks</option>{puroks.map((p) => <option key={p}>{p}</option>)}</select>
      </div>

      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="👥" title="No youth found" hint="Use Bulk import to add many at once." /> : (
        <div className="card overflow-x-auto">
          <table className="responsive-list w-full text-sm min-w-[720px]">
            <thead><tr className="text-left text-slate-400 border-b border-slate-100">
              <th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Age / Sex</th><th className="px-4 py-2 font-medium">Purok</th>
              <th className="px-4 py-2 font-medium">Classification</th><th className="px-4 py-2 font-medium">Login</th><th className="px-4 py-2 font-medium">Status</th>
            </tr></thead>
            <tbody>
              {list.data.map((y) => (
                <tr key={y.youth_id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td data-label="Name" className="px-4 py-2.5"><button onClick={() => setViewId(y.youth_id)} className="text-left font-medium text-accent hover:underline">{y.full_name}</button><p className="text-xs text-slate-400">{y.contact_number || '—'}</p></td>
                  <td data-label="Age / sex" className="px-4 py-2.5 text-slate-600">{y.age ?? '—'} / {y.sex || '—'}</td>
                  <td data-label="Purok" className="px-4 py-2.5 text-slate-600">{y.purok_sitio || '—'}</td>
                  <td data-label="Classification" className="px-4 py-2.5 text-slate-600">{y.youth_classification}</td>
                  <td data-label="Login" className="px-4 py-2.5">{y.user_id
                    ? <StatusBadge status={y.account_active ? 'active' : 'inactive'} />
                    : <button onClick={() => setViewId(y.youth_id)} aria-label={`Set up login for ${y.full_name}`} className="text-xs text-accent hover:underline">Set up login</button>}</td>
                  <td data-label="Status" className="px-4 py-2.5"><StatusBadge status={y.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      <p className="text-xs text-slate-400">{list ? `${list.total} youth` : ''}</p>

      {showImport && <ImportModal onClose={() => setShowImport(false)} onDone={(msg) => { setShowImport(false); setMessage(msg); reload(); }} />}
      {editing && <YouthForm youth={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); setMessage('Saved.'); reload(); }} />}
      {viewId && <YouthDetail id={viewId} onClose={() => setViewId(null)} onEdit={(y) => { setViewId(null); setEditing(y); }} onChanged={reload} />}
    </div>
  );
}

function parseRows(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean).map((line, i) => {
    const [full_name, birthdate, sex, purok_sitio, contact_number, youth_classification] = line.split(',').map((s) => s?.trim());
    const cls = CLASSES.find((c) => c.toLowerCase() === (youth_classification || '').toLowerCase());
    const s = ['male', 'female'].includes((sex || '').toLowerCase()) ? sex[0].toUpperCase() + sex.slice(1).toLowerCase() : '';
    return { _row: i + 1, full_name, birthdate, sex: s, purok_sitio, contact_number, youth_classification: cls || 'In-School Youth' };
  });
}

function ImportModal({ onClose, onDone }) {
  const [text, setText] = useState(''); const [rows, setRows] = useState([]); const [result, setResult] = useState(null);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);

  function preview() {
    const parsed = parseRows(text);
    if (!parsed.length) return setError('Paste at least one row.');
    const bad = parsed.filter((r) => !r.full_name);
    if (bad.length) return setError(`Row(s) missing a name: ${bad.map((r) => r._row).join(', ')}`);
    setError(''); setRows(parsed);
  }
  async function submit() {
    setBusy(true); setError(''); const created = []; const skipped = [];
    for (let i = 0; i < rows.length; i += 100) {
      try { const r = await api.importYouth(rows.slice(i, i + 100)); created.push(...r.created); skipped.push(...r.skipped); }
      catch (e) { setError(e.message); setBusy(false); return; }
    }
    setBusy(false); setResult({ created, skipped });
  }

  return (
    <Modal open onClose={result ? () => onDone(`${result.created.length} youth imported.`) : onClose} title="Bulk Import Youth" wide>
      {result ? (
        <div className="space-y-3">
          <p className="text-sm text-emerald-700">{result.created.length} youth added.</p>
          {result.skipped.length > 0 && <div className="text-xs text-amber-700 max-h-32 overflow-y-auto">{result.skipped.map((s, i) => <p key={i}>Row {s.index + 1} ({s.full_name || 'no name'}): {s.reason}</p>)}</div>}
          <button onClick={() => onDone(`${result.created.length} youth imported.`)} className="btn-primary w-full">Done</button>
        </div>
      ) : rows.length === 0 ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-500">One youth per line:<br /><code className="bg-slate-100 px-1 rounded text-xs">full name, birthdate (YYYY-MM-DD), sex, purok, contact number, classification</code></p>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={9} className="input font-mono text-xs"
            placeholder={'Juan Dela Cruz, 2005-03-12, Male, Purok 1, 09171234567, In-School Youth\nAna Reyes, 2002-07-01, Female, Purok 2, 09181234567, Out-of-School Youth'} />
          <p className="text-xs text-slate-400">Only the name is required. Age is computed from the birthdate. Unrecognised classification defaults to In-School Youth.</p>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={preview} className="btn-primary w-full">Preview</button>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">{rows.length} youth ready to import.</p>
          <div className="max-h-64 overflow-auto border border-slate-100 rounded-lg">
            <table className="w-full text-xs min-w-[480px]"><thead><tr className="text-left text-slate-400 bg-slate-50"><th className="px-3 py-2">Name</th><th className="px-3 py-2">Birthdate</th><th className="px-3 py-2">Sex</th><th className="px-3 py-2">Purok</th><th className="px-3 py-2">Class</th></tr></thead>
              <tbody>{rows.map((r) => <tr key={r._row} className="border-t border-slate-50"><td className="px-3 py-1.5">{r.full_name}</td><td className="px-3 py-1.5">{r.birthdate}</td><td className="px-3 py-1.5">{r.sex}</td><td className="px-3 py-1.5">{r.purok_sitio}</td><td className="px-3 py-1.5">{r.youth_classification}</td></tr>)}</tbody></table>
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button onClick={submit} disabled={busy} className="btn-primary flex-1">{busy ? 'Importing…' : `Import ${rows.length}`}</button>
            <button onClick={() => setRows([])} disabled={busy} className="btn-secondary">Back</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function YouthForm({ youth, onClose, onDone }) {
  const editing = !!youth.youth_id;
  const [f, setF] = useState({ full_name: '', birthdate: '', sex: '', civil_status: 'Single', purok_sitio: '', contact_number: '', email: '',
    youth_classification: 'In-School Youth', educational_attainment: 'High School', is_registered_sk_voter: false, is_registered_national_voter: false,
    has_voted_last_election: false, attended_kk_assembly: false, ...Object.fromEntries(Object.entries(youth).map(([k, v]) => [k, v ?? ''])) });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const chk = (k, label) => <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={!!f[k]} onChange={(e) => setF({ ...f, [k]: e.target.checked })} />{label}</label>;

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.full_name.trim()) return setError('Name is required.');
    setBusy(true);
    try { editing ? await api.updateYouth(youth.youth_id, f) : await api.createYouth(f); onDone(); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={editing ? 'Edit Youth Profile' : 'Add Youth'} wide>
      <form onSubmit={submit} className="space-y-3">
        <Field label="Full name"><input className="input" value={f.full_name} onChange={set('full_name')} /></Field>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Field label="Birthdate"><input type="date" className="input" value={f.birthdate ? String(f.birthdate).slice(0, 10) : ''} onChange={set('birthdate')} /></Field>
          <Field label="Sex"><select className="input" value={f.sex} onChange={set('sex')}><option value="">—</option><option>Male</option><option>Female</option></select></Field>
          <Field label="Civil status"><select className="input" value={f.civil_status} onChange={set('civil_status')}>{CIVIL.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Purok / Sitio"><input className="input" value={f.purok_sitio} onChange={set('purok_sitio')} /></Field>
          <Field label="Contact number"><input className="input" value={f.contact_number} onChange={set('contact_number')} /></Field>
          <Field label="Email"><input type="email" className="input" value={f.email} onChange={set('email')} /></Field>
          <Field label="Classification"><select className="input" value={f.youth_classification} onChange={set('youth_classification')}>{CLASSES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Educational attainment"><select className="input" value={f.educational_attainment} onChange={set('educational_attainment')}>{EDUC.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
        <div className="grid sm:grid-cols-2 gap-2 pt-1">
          {chk('is_registered_sk_voter', 'Registered SK voter')}{chk('is_registered_national_voter', 'Registered national voter')}
          {chk('has_voted_last_election', 'Voted in last SK election')}{chk('attended_kk_assembly', 'Attended KK assembly')}
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save'}</button>
      </form>
    </Modal>
  );
}

function YouthDetail({ id, onClose, onEdit, onChanged }) {
  const [y, setY] = useState(null); const [error, setError] = useState(''); const [cred, setCred] = useState(null);
  const [email, setEmail] = useState(''); const [busy, setBusy] = useState(false);
  const load = () => api.getYouth(id).then((d) => { setY(d); setEmail(d.email || ''); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]);

  async function createAccount(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try { const r = await api.createYouthAccount(id, { email }); setCred(r); load(); onChanged(); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  async function toggleStatus() {
    try { await api.setYouthStatus(id, y.status === 'active' ? 'inactive' : 'active'); load(); onChanged(); } catch (e) { setError(e.message); }
  }
  if (!y) return <Modal open onClose={onClose} title="Loading…"><Spinner /></Modal>;
  const row = (k, v) => <div><p className="text-slate-400 text-xs">{k}</p><p className="font-medium text-slate-700">{v || '—'}</p></div>;
  return (
    <Modal open onClose={onClose} title={y.full_name} wide>
      <div className="space-y-4 text-sm">
        <ErrorBanner message={error} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {row('Age / Sex', `${y.age ?? '—'} / ${y.sex || '—'}`)}{row('Birthdate', y.birthdate ? fmtDate(y.birthdate) : '')}{row('Civil status', y.civil_status)}
          {row('Purok', y.purok_sitio)}{row('Contact', y.contact_number)}{row('Email', y.email)}
          {row('Classification', y.youth_classification)}{row('Education', y.educational_attainment)}{row('Events attended', y.events_attended)}
          {row('SK voter', y.is_registered_sk_voter ? 'Yes' : 'No')}{row('Voted last election', y.has_voted_last_election ? 'Yes' : 'No')}{row('KK assembly', y.attended_kk_assembly ? 'Attended' : 'No')}
        </div>
        <div className="border-t border-slate-100 pt-3">
          <p className="text-xs text-slate-400 mb-1">Online access</p>
          {cred ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-emerald-800 break-words">
              <p>Email <span className="font-semibold">{cred.email}</span></p>
              <p>Temporary password <span className="font-mono">{cred.temp_password}</span></p>
              <p className="mt-2">Share these details privately. The youth member will set a new password at first sign-in.</p>
            </div>
          ) : y.user_id ? <p className="text-slate-600">{y.login_email} · <StatusBadge status={y.account_active ? 'active' : 'inactive'} /></p> : (
            <form onSubmit={createAccount} className="flex flex-col sm:flex-row sm:items-end gap-2">
              <label className="flex-1">
                <span className="text-sm font-medium text-slate-600">Sign-in email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input mt-1" required />
              </label>
              <button type="submit" disabled={busy} className="btn-primary whitespace-nowrap">{busy ? 'Creating…' : 'Create youth account'}</button>
            </form>
          )}
        </div>
        {y.applications.length > 0 && <div className="border-t border-slate-100 pt-3"><p className="text-xs text-slate-400 mb-1">Scholarship applications</p>{y.applications.map((a) => <p key={a.application_id} className="text-slate-600">{a.scholarship_name} — <StatusBadge status={a.status} /></p>)}</div>}
        <div className="flex gap-2 pt-2 border-t border-slate-100">
          <button onClick={() => onEdit(y)} className="btn-secondary flex-1">Edit</button>
          <button onClick={toggleStatus} className="btn-secondary flex-1">{y.status === 'active' ? 'Mark inactive' : 'Mark active'}</button>
        </div>
      </div>
    </Modal>
  );
}
