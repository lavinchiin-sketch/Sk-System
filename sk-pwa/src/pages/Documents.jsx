import React, { useEffect, useState } from 'react';
import RequestProgress, { nextStep } from '../components/RequestProgress';
import SlipAction, { RequestSlip } from '../components/RequestSlip';
import { api } from '../api';
import { usePagedList, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

const TYPES = ['Certificate of Indigency', 'Certificate of Residency', 'Good Moral Certificate', 'SK Clearance', 'Barangay ID Endorsement', 'Other'];

export default function Documents({ user, startRequest, requestFilter, firstRequest }) {
  return user.role === 'youth' ? <YouthView name={user.full_name} startRequest={startRequest} requestFilter={requestFilter} /> : <StaffView firstRequest={firstRequest} />;
}

function YouthView({ name, startRequest, requestFilter }) {
  const [list, setList] = useState(null); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [show, setShow] = useState(!!startRequest);
  const [filter, setFilter] = useState(requestFilter || 'all');
  const groups = [
    ['all','All requests',list || []],
    ['active','In progress',(list || []).filter(r => ['pending','processing'].includes(r.status))],
    ['ready','Ready for pickup',(list || []).filter(r => r.status === 'ready')],
    ['closed','Closed',(list || []).filter(r => ['released','rejected'].includes(r.status))],
  ];
  const visible = (groups.find(([key]) => key === filter) || groups[0])[2];
  const load = () => api.myRequests().then(setList).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Document Requests" subtitle="Request certificates from the SK office"><button onClick={() => setShow(true)} className="btn-primary text-sm">+ New request</button></PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      {list && list.length > 0 && <div className="request-filters" role="group" aria-label="Filter requests">{groups.map(([key,label,rows]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}><strong>{rows.length}</strong>{label}</button>)}</div>}
      {!list ? <Spinner /> : list.length === 0 ? <EmptyState icon="📄" title="No requests yet" /> : !visible.length ? <EmptyState icon="📄" title="No requests with this status" /> : (
        <div className="space-y-2">
          {visible.map((r) => (
            <div key={r.request_id} className="card p-4 request-record" data-status={r.status}>
              <small className="record-reference">Request #{r.request_id}</small>
              <div className="flex justify-between gap-2"><p className="font-medium text-slate-700">{r.document_type}</p><StatusBadge status={r.status} /></div>
              <p className="text-xs text-slate-400">Requested {fmtDate(r.requested_at)}{r.purpose ? ` · ${r.purpose}` : ''}</p>
              <RequestProgress status={r.status} />
              <p className="case-instruction">{nextStep[r.status]}</p>
              {r.remarks && <p className="text-xs text-slate-500 mt-1">Note: {r.remarks}</p>}
              <SlipAction record={{...r, full_name:name}} />
              {r.history?.length > 0 && (
                <details className="mt-3 border-t border-slate-100 pt-2 text-sm">
                  <summary className="cursor-pointer font-semibold text-accent">Status history</summary>
                  <ol className="request-timeline">
                    {r.history.map((item, index) => (
                      <li key={index} className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} /><time className="text-xs text-slate-500">{fmtDate(item.recorded_at)}</time>
                      </li>
                    ))}
                  </ol>
                </details>
              )}
            </div>
          ))}
        </div>
      )}
      {show && <RequestForm name={name} onClose={() => setShow(false)} onDone={() => { setShow(false); setFilter('all'); setMessage('Request submitted. You will be notified when it is ready.'); load(); }} />}
    </div>
  );
}

function RequestForm({ name, onClose, onDone }) {
  const [type, setType] = useState(TYPES[0]); const [purpose, setPurpose] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e) { e.preventDefault(); setBusy(true); setError(''); try { await api.requestDocument({ document_type: type, purpose }); onDone(); } catch (err) { setError(err.message); } finally { setBusy(false); } }
  return (
    <Modal open onClose={onClose} title="Request a Document" wide><div className="slip-layout">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Document"><select className="input" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Purpose"><input className="input" value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. School enrollment" /></Field>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary w-full">{busy ? 'Submitting…' : 'Submit request'}</button>
      </form>
      <RequestSlip record={{document_type:type, purpose, full_name:name}} />
      </div></Modal>
  );
}

function StaffView({ firstRequest }) {
  const [status, setStatus] = useState('pending'); const [remarks, setRemarks] = useState({}); const [busyId, setBusyId] = useState(null);
  const { list, setPage, error, setError, reload } = usePagedList(api.listRequests, { status: status || undefined });
  const [openedOldest, setOpenedOldest] = useState(false);
  useEffect(() => {
    if (firstRequest && list && !openedOldest) {
      setOpenedOldest(true);
      setPage(list.pages || 1);
    }
  }, [firstRequest, list, openedOldest, setPage]);
  async function act(r, st) {
    if (st === 'rejected' && !(remarks[r.request_id] || '').trim()) return setError('Add a remark explaining the rejection.');
    setBusyId(r.request_id); setError('');
    try { await api.updateRequest(r.request_id, st, remarks[r.request_id]); reload(); } catch (e) { setError(e.message); } finally { setBusyId(null); }
  }
  const NEXT = { pending: [['processing', 'Start processing']], processing: [['ready', 'Mark ready']], ready: [['released', 'Mark released']] };
  return (
    <div className="space-y-4">
      <PageHeader title="Document Requests" subtitle="Process certificates requested by youth" />
      <ErrorBanner message={error} />
      <Tabs tabs={[['pending', 'Pending'], ['processing', 'Processing'], ['ready', 'Ready'], ['released', 'Released'], ['rejected', 'Rejected'], ['', 'All']]} active={status} onChange={setStatus} />
      {!list ? <Spinner /> : list.data.length === 0 ? <EmptyState icon="📄" title="Nothing here" /> : (
        <div className="space-y-3">
          {[...list.data].sort((a,b) => Number(b.request_id === firstRequest) - Number(a.request_id === firstRequest)).map((r) => (
            <div key={r.request_id} className="card p-4 request-record" data-status={r.status}>
              <small className="record-reference">Request #{r.request_id}</small>
              <div className="flex justify-between gap-2 flex-wrap"><div><p className="font-medium text-slate-700">{r.document_type}</p><p className="text-xs text-slate-400">{r.full_name} · {r.purok_sitio || '—'} · {fmtDate(r.requested_at)}</p></div><StatusBadge status={r.status} /></div>
              {r.purpose && <p className="text-sm text-slate-600 mt-1">Purpose: {r.purpose}</p>}
              {r.remarks && <p className="text-xs text-slate-500 mt-1">Note: {r.remarks}</p>}
              {r.released_by_name && <p className="text-xs text-slate-400 mt-1">Released by {r.released_by_name}</p>}
              <SlipAction record={r} />
              {NEXT[r.status] && (
                <div className="flex flex-col sm:flex-row gap-2 mt-3">
                  <input className="input text-sm" placeholder="Remarks (required to reject)" value={remarks[r.request_id] || ''} onChange={(e) => setRemarks({ ...remarks, [r.request_id]: e.target.value })} />
                  <div className="flex gap-2">
                    {NEXT[r.status].map(([st, label]) => <button key={st} disabled={busyId === r.request_id} onClick={() => act(r, st)} className="btn-primary text-sm py-1.5 whitespace-nowrap">{label}</button>)}
                    <button disabled={busyId === r.request_id} onClick={() => act(r, 'rejected')} className="btn-danger text-sm py-1.5">Reject</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
    </div>
  );
}
