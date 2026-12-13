import React, { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, CheckCircle2, FolderOpen, RefreshCw, Search } from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, HomeSkeleton, Modal } from '../components/ui';

function Assignment({ member, onClose, onAssigned }) {
  const [value, setValue] = useState(member.committee || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function save(event) {
    event.preventDefault();
    if (busy || !value.trim() || value.trim() === member.committee) return;
    setBusy(true);
    try {
      const { committee } = await api.assignCommittee(member.official_id, value);
      onAssigned(committee);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return <Modal open title="Assign committee" onClose={() => { if (!busy) onClose(); }}>
    <form className="space-y-4" onSubmit={save}>
      <div><h2 className="section-title">{member.full_name}</h2><p>{member.position}</p></div>
      <label className="block text-sm font-semibold">Committee
        <input autoFocus className="input mt-1" required maxLength={100} disabled={busy} value={value}
          onChange={e => setValue(e.target.value)} />
      </label>
      <p className="text-sm">Record the committee assignment decided by the SK. The official will receive a notification.</p>
      <ErrorBanner message={error} />
      <button className="btn-primary w-full" disabled={busy || !value.trim() || value.trim() === member.committee}>
        {busy ? 'Saving…' : 'Assign and notify'}
      </button>
    </form>
  </Modal>;
}

export default function Coordinator() {
  const [members, setMembers] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [vacant, setVacant] = useState(false);
  const [selected, setSelected] = useState(null);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let current = true;
    setLoading(true);
    setError('');
    api.team().then(rows => { if (current) setMembers(rows); })
      .catch(e => { if (current) setError(e.message); })
      .finally(() => { if (current) setLoading(false); });
    return () => { current = false; };
  }, [refresh]);
  if (!members && loading) return <HomeSkeleton />;
  const rows = members || [];
  const matches = rows.filter(m => (!vacant || !m.committee) &&
    [m.full_name,m.committee,m.position].join(' ').toLowerCase().includes(query.trim().toLowerCase()));
  function assigned(committee) {
    setMembers(rows.map(m => m.official_id === selected.official_id ? {...m, committee} : m));
    setNotice(selected.full_name + ' was notified of the assignment to ' + committee + '.');
    setSelected(null);
  }
  return <div className="team-desk space-y-5">
    <section className="field-brief">
      <div><p>Coordinator</p><h1>SK officials</h1>
        <p>{rows.length} active officials · {rows.filter(m => !m.committee).length} awaiting assignment</p>
      </div>
      <button onClick={() => { setNotice(''); setRefresh(n => n+1); }} disabled={loading}>
        <RefreshCw className={loading ? 'spin' : ''} size={16}/> Refresh
      </button>
    </section>
    <ErrorBanner message={error} />
    <div className="team-tools">
      <label><Search size={18}/><input type="search" className="input" aria-label="Find SK officials" placeholder="Name, position or committee" value={query} onChange={e => setQuery(e.target.value)} /></label>
      <button className="tab-pill" aria-pressed={vacant} onClick={() => setVacant(!vacant)}>Unassigned only</button>
    </div>
    {notice && <p role="status" className="assignment-notice"><CheckCircle2 size={20}/>{notice}</p>}
    <div className="grid gap-4 md:grid-cols-2">
      {matches.map((m,i) => <button className="official-card card" key={m.official_id} style={{'--order':Math.min(i,6)}} disabled={loading}
        onClick={() => {setNotice(''); setSelected(m);}}>
        <span className="official-id"><b aria-hidden="true">{m.full_name.split(/\s+/).slice(0,2).map(s => s[0]).join('')}</b>
          <span><strong>{m.full_name}</strong><small>{m.position}</small></span><ArrowUpRight size={18}/></span>
        <span className="work-counts"><FolderOpen size={16}/>{m.projects} ongoing projects <CalendarDays size={16}/>{m.events} upcoming events</span>
        <span className="committee-name">{m.committee || 'No committee'}<b>{m.committee ? 'Reassign' : 'Assign'}</b></span>
      </button>)}
    </div>
    {!matches.length && !error && <p>{vacant && !query ? 'All officials have a committee.' : 'No matching SK officials.'}</p>}
    {selected && <Assignment member={selected} onClose={() => setSelected(null)} onAssigned={assigned} />}
  </div>;
}
