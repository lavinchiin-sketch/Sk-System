import React, { useEffect, useState } from 'react';
import { api } from '../api';
import { ErrorBanner, HomeSkeleton } from '../components/ui';

function Assignment({ member, onAssigned }) {
  const [value, setValue] = useState(member.committee || '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  async function save(event) {
    event.preventDefault();
    setBusy(true);
    try {
      const { committee } = await api.assignCommittee(member.official_id, value);
      onAssigned(committee);
      setValue(committee);
      setMessage('Assignment saved and member notified.');
    } catch (err) { setMessage(err.message); }
    finally { setBusy(false); }
  }
  return <form className="card p-5 space-y-3" onSubmit={save}>
    <div><h2 className="section-title">{member.full_name}</h2><p className="text-sm">{member.position}</p></div>
    <p className="text-sm">Ongoing projects · {member.projects} &nbsp; Upcoming events · {member.events}</p>
    <label className="block text-sm font-semibold">Committee
      <input className="input mt-1" required maxLength={100} disabled={busy} value={value}
        onChange={e => { setValue(e.target.value); setMessage(''); }} />
    </label>
    <button className="btn-primary" disabled={busy || !value.trim() || value.trim() === member.committee}>
      {busy ? 'Saving…' : 'Assign and notify'}
    </button>
    <p role="status" className="text-sm">{message}</p>
  </form>;
}

export default function Coordinator() {
  const [members, setMembers] = useState(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  useEffect(() => { api.team().then(setMembers).catch(e => setError(e.message)); }, []);
  if (error) return <ErrorBanner message={error} />;
  if (!members) return <HomeSkeleton />;
  const matches = members.filter(m => [m.full_name,m.committee,m.position].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  return <div className="space-y-5">
    <section className="field-brief">
      <div><p>Coordinator</p><h1>SK assignments</h1>
        <p>{members.length} active members · {members.filter(m => !m.committee).length} without a committee</p>
      </div>
    </section>
    <input type="search" className="input" aria-label="Find SK members" placeholder="Search by member, position or committee" value={query} onChange={e => setQuery(e.target.value)} />
    <div className="grid gap-4 md:grid-cols-2">
      {matches.map(member => <Assignment key={member.official_id} member={member}
        onAssigned={committee => setMembers(rows => rows.map(m => m.official_id === member.official_id ? {...m, committee} : m))} />)}
    </div>
    {!matches.length && <p>No active SK members match this search.</p>}
  </div>;
}
