import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { usePagedList, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

const POSITIONS = ['SK Chairperson', 'SK Kagawad', 'SK Secretary', 'SK Treasurer', 'SK Member'];

export default function Officials({ user }) {
  const [role, setRole] = useState('sk_official'); const [message, setMessage] = useState(''); const [showAdd, setShowAdd] = useState(false); const [editing, setEditing] = useState(null);
  const { list, setPage, error, setError, reload } = usePagedList(api.listUsers, { role });

  async function toggle(u) { try { await api.updateUser(u.user_id, { is_active: !u.is_active }); reload(); } catch (e) { setError(e.message); } }
  async function reset(u) {
    if (!confirm(`Reset ${u.full_name}'s password?`)) return;
    try { const r = await api.resetPassword(u.user_id); setMessage(`New temporary password for ${r.email}: ${r.temp_password}`); } catch (e) { setError(e.message); }
  }
  return (
    <div className="space-y-4">
      <PageHeader title="SK Officials" subtitle="Manage officials and admin accounts"><button onClick={() => setShowAdd(true)} className="btn-primary text-sm">+ Add account</button></PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      <Tabs tabs={[['sk_official', 'SK Officials'], ['super_admin', 'Administrators']]} active={role} onChange={setRole} />
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="🏛" title="No accounts yet" /> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm min-w-[640px]">
            <thead><tr className="text-left text-slate-400 border-b border-slate-100"><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Position</th><th className="px-4 py-2 font-medium">Last login</th><th className="px-4 py-2 font-medium">Status</th><th className="px-4 py-2"></th></tr></thead>
            <tbody>
              {list.data.map((u) => (
                <tr key={u.user_id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-2.5"><p className="font-medium text-slate-700">{u.full_name}</p><p className="text-xs text-slate-400">{u.email}</p></td>
                  <td className="px-4 py-2.5 text-slate-600">{u.position || 'Administrator'}{u.committee ? <span className="text-xs text-slate-400"> · {u.committee}</span> : ''}</td>
                  <td className="px-4 py-2.5 text-slate-500 text-xs">{u.last_login_at ? fmtDate(u.last_login_at) : 'Never'}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                  <td className="px-4 py-2.5 text-right whitespace-nowrap">
                    {u.official_id && <button onClick={() => setEditing(u)} className="text-xs text-accent mr-3">Edit</button>}
                    <button onClick={() => reset(u)} className="text-xs text-accent mr-3">Reset password</button>
                    {u.user_id !== user.user_id && <button onClick={() => toggle(u)} className="text-xs text-slate-500">{u.is_active ? 'Deactivate' : 'Activate'}</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
      {showAdd && <AddModal onClose={() => setShowAdd(false)} onDone={(m) => { setShowAdd(false); setMessage(m); reload(); }} />}
      {editing && <EditModal u={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); setMessage('Updated.'); reload(); }} />}
    </div>
  );
}

function AddModal({ onClose, onDone }) {
  const [kind, setKind] = useState('official'); const [terms, setTerms] = useState([]);
  const [f, setF] = useState({ full_name: '', email: '', phone_number: '', position: 'SK Kagawad', committee: '', purok_sitio: '', term_id: '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { api.listTerms().then((t) => { setTerms(t); const a = t.find((x) => x.is_active); if (a) setF((p) => ({ ...p, term_id: a.term_id })); }).catch(() => {}); }, []);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.full_name || !f.email) return setError('Name and email are required.');
    setBusy(true);
    try { const r = kind === 'official' ? await api.createOfficial(f) : await api.createAdmin(f); onDone(`Account created: ${r.email} / ${r.temp_password}`); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title="Add Account">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Account type"><select className="input" value={kind} onChange={(e) => setKind(e.target.value)}><option value="official">SK Official</option><option value="admin">Administrator</option></select></Field>
        <Field label="Full name"><input className="input" value={f.full_name} onChange={set('full_name')} /></Field>
        <Field label="Email"><input type="email" className="input" value={f.email} onChange={set('email')} /></Field>
        {kind === 'official' && (<>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Position"><select className="input" value={f.position} onChange={set('position')}>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Term"><select className="input" value={f.term_id} onChange={set('term_id')}><option value="">—</option>{terms.map((t) => <option key={t.term_id} value={t.term_id}>{t.term_name}</option>)}</select></Field>
          </div>
          <Field label="Committee"><input className="input" value={f.committee} onChange={set('committee')} placeholder="e.g. Committee on Education" /></Field>
        </>)}
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Creating…' : 'Create account'}</button>
      </form>
    </Modal>
  );
}

function EditModal({ u, onClose, onDone }) {
  const [f, setF] = useState({ full_name: u.full_name, position: u.position || 'SK Kagawad', committee: u.committee || '', purok_sitio: u.purok_sitio || '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function submit(e) { e.preventDefault(); setBusy(true); try { await api.updateUser(u.user_id, f); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  return (
    <Modal open onClose={onClose} title="Edit Official">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Full name"><input className="input" value={f.full_name} onChange={set('full_name')} /></Field>
        <Field label="Position"><select className="input" value={f.position} onChange={set('position')}>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Committee"><input className="input" value={f.committee} onChange={set('committee')} /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  );
}
