import React, { useEffect, useState } from 'react';
import { api } from '../api';
import RoleAccounts from '../components/RoleAccounts';
import { useDebounced, usePagedList, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

const POSITIONS = ['SK Chairperson', 'SK Kagawad', 'SK Secretary', 'SK Treasurer', 'SK Member'];

const ROLES = [['sk_official', 'SK Members'], ['youth', 'Youth Members'], ['coordinator','Coordinators'], ['barangay','Barangay'], ['super_admin', 'Administrators']];

export default function Officials({ user, navigate }) {
  const [role, setRole] = useState('sk_official');
  const [roleAccountsOpen, setRoleAccountsOpen] = useState(false);
  const [listVersion, setListVersion] = useState(0);
  return (
    <div className="space-y-4">
      <PageHeader title="Member Accounts" subtitle="Manage sign-in access for SK members, youth, coordinators, barangay receivers and administrators">
        <button onClick={() => setRoleAccountsOpen(true)} className="btn-primary text-sm">Create Admin, SK, and Youth accounts</button>
        {role === 'youth' && <button onClick={() => navigate('youth')} className="btn-primary text-sm">Open Youth Profiling</button>}
      </PageHeader>
      <Tabs tabs={ROLES} active={role} onChange={setRole} />
      <AccountList key={`${role}-${listVersion}`} role={role} user={user} />
      {roleAccountsOpen && <RoleAccounts onClose={(created) => { setRoleAccountsOpen(false); if (created) setListVersion((version) => version + 1); }} />}
    </div>
  );
}

function AccountList({ role, user }) {
  const [credentials, setCredentials] = useState(null);
  const [message, setMessage] = useState(''); const [showAdd, setShowAdd] = useState(false); const [editing, setEditing] = useState(null);
  const [search, setSearch] = useState('');
  const [active, setActive] = useState('');
  const query = useDebounced(search.trim());
  const { list, setPage, error, setError, reload } = usePagedList(api.listUsers, { role, search: query, active });

  async function toggle(u) { try { await api.updateUser(u.user_id, { is_active: !u.is_active }); reload(); } catch (e) { setError(e.message); } }
  async function reset(u) {
    if (!confirm(`Reset ${u.full_name}'s password?`)) return;
    try { setCredentials(await api.resetPassword(u.user_id)); } catch (e) { setError(e.message); }
  }
  return (
    <div className="space-y-4">
      {role === 'youth'
        ? <p className="text-sm text-slate-600">To issue a youth login, open the member’s profile in Youth Profiling and select Create youth account.</p>
        : <button onClick={() => setShowAdd(true)} className="btn-primary text-sm">{role === 'sk_official' ? '+ Add SK member' : role === 'barangay' ? '+ Add receiving officer' : role === 'coordinator' ? '+ Add coordinator' : '+ Add administrator'}</button>}
      <div className="member-filters">
        <label>Find a member<input className="input" type="search" placeholder="Name or email" value={search} onChange={e => setSearch(e.target.value)} /></label>
        <label>Account status<select className="input" value={active} onChange={e => setActive(e.target.value)}><option value="">All statuses</option><option value="1">Active</option><option value="0">Inactive</option></select></label>
        {list && <span className="member-count" role="status">{list.total} {Number(list.total) === 1 ? 'account' : 'accounts'}</span>}
      </div>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="🏛" title={search || active ? 'No matching accounts' : 'No accounts yet'} /> : (
        <div className="card overflow-x-auto">
          <table className="responsive-list w-full text-sm min-w-[640px]">
            <thead><tr className="text-left text-slate-400 border-b border-slate-100"><th className="px-4 py-2 font-medium">Name</th><th className="px-4 py-2 font-medium">Position</th><th className="px-4 py-2 font-medium">Last login</th><th className="px-4 py-2 font-medium">Status</th><th className="px-4 py-2"></th></tr></thead>
            <tbody>
              {list.data.map((u) => (
                <tr key={u.user_id} className="border-b border-slate-50 last:border-0">
                  <td data-label="Name" className="px-4 py-2.5"><p className="font-medium text-slate-700">{u.full_name}</p><p className="text-xs text-slate-400">{u.email}</p></td>
                  <td data-label="Position" className="px-4 py-2.5 text-slate-600">{u.position || (u.role === 'youth' ? 'Youth Member' : u.role === 'barangay' ? 'Barangay receiving officer' : u.role === 'coordinator' ? 'Coordinator' : 'Administrator')}{u.committee ? <span className="text-xs text-slate-400"> · {u.committee}</span> : ''}</td>
                  <td data-label="Last login" className="px-4 py-2.5 text-slate-500 text-xs">{u.last_login_at ? fmtDate(u.last_login_at) : 'Never'}</td>
                  <td data-label="Status" className="px-4 py-2.5"><StatusBadge status={u.is_active ? 'active' : 'inactive'} /></td>
                  <td data-label="Actions" className="px-4 py-2.5 text-right whitespace-nowrap">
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
      {showAdd && <AddModal role={role} onClose={() => setShowAdd(false)} onDone={(account) => { setShowAdd(false); setCredentials(account); reload(); }} />}
      {credentials && (
        <Modal open title="Temporary sign-in details" onClose={() => setCredentials(null)}>
          <dl className="space-y-2 text-sm break-words">
            <div><dt className="font-semibold">Email</dt><dd>{credentials.email}</dd></div>
            <div><dt className="font-semibold">Temporary password</dt><dd className="font-mono">{credentials.temp_password}</dd></div>
          </dl>
          <p className="text-sm text-slate-600 my-4">Share these details privately with the member. They’ll set their own password at first sign-in.</p>
          <button onClick={() => setCredentials(null)} className="btn-primary w-full">Done</button>
        </Modal>
      )}
      {editing && <EditModal u={editing} onClose={() => setEditing(null)} onDone={() => { setEditing(null); setMessage('Updated.'); reload(); }} />}
    </div>
  );
}

function AddModal({ role, onClose, onDone }) {
  const isSkMember = role === 'sk_official';
  const [terms, setTerms] = useState([]);
  const [f, setF] = useState({ full_name: '', email: '', phone_number: '', position: 'SK Member', committee: '', purok_sitio: '', term_id: '' });
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { if (!isSkMember) return; api.listTerms().then((t) => { setTerms(t); const a = t.find((x) => x.is_active); if (a) setF((p) => ({ ...p, term_id: a.term_id })); }).catch(() => {}); }, [isSkMember]);

  async function submit(e) {
    e.preventDefault(); setError('');
    if (!f.full_name.trim() || !f.email.trim()) return setError('Name and email are required.');
    setBusy(true);
    try { onDone(await (isSkMember ? api.createOfficial(f) : role === 'barangay' ? api.createBarangay(f) : role === 'coordinator' ? api.createCoordinator(f) : api.createAdmin(f))); }
    catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={onClose} title={isSkMember ? 'Add SK member' : role === 'barangay' ? 'Add barangay receiving officer' : role === 'coordinator' ? 'Add coordinator' : 'Add administrator'}>
      <form onSubmit={submit} className="space-y-3">
        {role === 'barangay' && <p className="text-sm">Register only a designated receiving officer. This account can open and respond to files sent to it.</p>}
        <Field label="Full name"><input className="input" value={f.full_name} onChange={set('full_name')} required /></Field>
        <Field label="Email"><input type="email" className="input" value={f.email} onChange={set('email')} required /></Field>
        {isSkMember && (<>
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
        <Field label="Full name"><input className="input" value={f.full_name} onChange={set('full_name')} required /></Field>
        <Field label="Position"><select className="input" value={f.position} onChange={set('position')}>{POSITIONS.map((p) => <option key={p}>{p}</option>)}</select></Field>
        <Field label="Committee"><input className="input" value={f.committee} onChange={set('committee')} /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">Save</button>
      </form>
    </Modal>
  );
}
