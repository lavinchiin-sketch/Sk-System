import React, { useState } from 'react';
import { organization } from '../organization';
import { api } from '../api';
import { useDebounced, usePagedList } from '../hooks';
import { ErrorBanner, Field, Modal, Pagination } from './ui';

export default function RoleAccounts({ onClose }) {
  const [administrator, setAdministrator] = useState({ full_name: '', email: '' });
  const [official, setOfficial] = useState({ full_name: '', email: '' });
  const [query, setQuery] = useState('');
  const [profile, setProfile] = useState(null);
  const [email, setEmail] = useState('');
  const [accounts, setAccounts] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const search = useDebounced(query);
  const profiles = usePagedList(api.listYouth, { search: search.trim(), has_account: '0', status: 'active', limit: 6 });

  async function create(e) {
    e.preventDefault();
    if (!profile || busy) return;
    setBusy(true);
    setError('');
    try {
      setAccounts(await api.createRoleAccounts({ official, administrator, youth: { youth_id: profile.youth_id, email } }));
    } catch (err) { setError(err.message); }
    finally { setBusy(false); }
  }

  async function download() {
    setError('');
    try {
      const { default: writeXlsxFile } = await import('write-excel-file/browser');
      const portalUrl = (key) => new URL(key === 'admin' ? './' : '../#sign-in/' + key, location.href).href;
      const rows = [
        ['Admin', administrator.full_name, accounts.administrator.email, accounts.administrator.temp_password, portalUrl('admin')],
        ['SK Member', official.full_name, accounts.official.email, accounts.official.temp_password, portalUrl('sk')],
        ['Youth Member', profile.full_name, accounts.youth.email, accounts.youth.temp_password, portalUrl('youth')],
      ];
      const header = ['Role', 'Name', 'Username (email)', 'Temporary password', 'Sign-in link']
        .map((value) => ({ value, fontWeight: 'bold', backgroundColor: '#DFF4EC' }));
      const columns = [18, 28, 40, 26, 65].map((width) => ({ width }));
      await writeXlsxFile([
        { sheet: 'Read Me', columns: [{ width: 90 }], data: [
          [`${organization.name} member accounts`],
          ['Open the sign-in link on your role’s tab and use the listed email and temporary password.'],
          ['Set a new password on your first sign-in. Share only the intended account details privately.'],
        ] },
        { sheet: 'All Accounts', data: [header, ...rows], columns },
        ...rows.map((row) => ({ sheet: row[0], data: [header, row], columns })),
      ]).toFile(`${organization.name.replace(/[^a-z0-9]+/gi, '-')}-Member-Accounts.xlsx`);
    } catch { setError('The Excel download failed. You can copy the passwords below and try again.'); }
  }

  return (
    <Modal open title="Create Admin, SK, and Youth accounts" onClose={() => { if (!busy) onClose(!!accounts); }} wide>
      <ErrorBanner message={error} />
      {accounts ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">All three accounts are ready. Share each temporary password privately. Each member must set a new password at first sign-in.</p>
          <dl className="grid sm:grid-cols-3 gap-3 text-sm">
            {Object.entries(accounts).map(([kind, account]) => (
              <div key={kind} className="card p-3 break-words">
                <dt className="font-semibold">{{ administrator: 'Admin', official: 'SK Member', youth: 'Youth Member' }[kind]}</dt>
                <dd>{account.email}</dd><dd className="font-mono">{account.temp_password}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn-primary" onClick={download}>Download Excel</button>
        </div>
      ) : (
        <form onSubmit={create} className="space-y-4" autoComplete="off">
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="font-semibold text-slate-800">New administrator</legend>
            <Field label="Admin full name"><input required className="input" value={administrator.full_name} onChange={(e) => setAdministrator({ ...administrator, full_name: e.target.value })} /></Field>
            <Field label="Admin email"><input required type="email" className="input" value={administrator.email} onChange={(e) => setAdministrator({ ...administrator, email: e.target.value })} /></Field>
          </fieldset>
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="font-semibold text-slate-800">SK member</legend>
            <Field label="SK member full name"><input required className="input" value={official.full_name} onChange={(e) => setOfficial({ ...official, full_name: e.target.value })} /></Field>
            <Field label="SK member email"><input required type="email" className="input" value={official.email} onChange={(e) => setOfficial({ ...official, email: e.target.value })} /></Field>
          </fieldset>
          <fieldset className="space-y-2" disabled={busy}>
            <legend className="font-semibold text-slate-800">Youth member</legend>
            {profile ? (
              <>
                <div className="flex flex-wrap items-center gap-2 text-sm"><span>{profile.full_name}</span><button type="button" className="text-accent underline" onClick={() => setProfile(null)}>Change profile</button></div>
                <Field label="Youth member email"><input required type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
              </>
            ) : (
              <>
                <Field label="Find a youth profile without an account"><input className="input" value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
                <ErrorBanner message={profiles.error} />
                <div className="space-y-1">
                  {profiles.list?.data.map((y) => (
                    <button key={y.youth_id} type="button" className="btn-secondary w-full text-left" onClick={() => { setProfile(y); setEmail(y.email || ''); }}>
                      {y.full_name}{y.purok_sitio && ` · ${y.purok_sitio}`}
                    </button>
                  ))}
                </div>
                {profiles.list?.total === 0 && <p className="text-sm text-slate-500">Add a youth profile in Youth Profiling first.</p>}
                {profiles.list && <Pagination page={profiles.list.page} pages={profiles.list.pages} onChange={profiles.setPage} />}
              </>
            )}
          </fieldset>
          <button type="submit" disabled={!profile || busy} className="btn-primary w-full">{busy ? 'Creating…' : 'Create three accounts'}</button>
        </form>
      )}
    </Modal>
  );
}
