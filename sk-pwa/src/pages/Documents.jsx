import React, { useEffect, useState } from 'react';
import Pickup, { pickupTime } from '../components/Pickup';
import RequestProgress from '../components/RequestProgress';
import SlipAction, { RequestSlip } from '../components/RequestSlip';
import { api } from '../api';
import { usePagedList, useStatusRefresh, fmtDate } from '../hooks.js';
import { StatusBadge, ErrorBanner, SuccessBanner, Spinner, EmptyState, Modal, Field, Pagination, PageHeader, Tabs } from '../components/ui.jsx';

import { FeeBadge, FeeGuide, INDIGENCY, IssuerNote, isFree, types as TYPES, useFees } from '../components/DocumentFees';

export default function Documents({ user, startRequest, requestFilter, firstRequest }) {
  return user.role === 'youth' ? <YouthView firstRequest={firstRequest} name={user.full_name} startRequest={startRequest} requestFilter={requestFilter} /> : <StaffView monitor={user.role === 'super_admin'} firstRequest={firstRequest} />;
}

function YouthView({ firstRequest, name, startRequest, requestFilter }) {
  const [list, setList] = useState(null); const [error, setError] = useState(''); const [message, setMessage] = useState(''); const [show, setShow] = useState(!!startRequest);
  const [filter, setFilter] = useState(requestFilter || 'all');
  const groups = [
    ['all','All requests',list || []],
    ['active','In progress',(list || []).filter(r => ['pending','processing'].includes(r.status))],
    ['ready','Ready for pickup',(list || []).filter(r => r.status === 'ready')],
    ['closed','Closed',(list || []).filter(r => ['released','rejected'].includes(r.status))],
  ];
  const visible = (groups.find(([key]) => key === filter) || groups[0])[2];
  const load = () => api.myRequests().then(rows => { setList(rows); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []);
  useStatusRefresh(load);
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Document Requests" subtitle="File and track requests through the SK office"><button onClick={() => setShow(true)} className="btn-primary text-sm">+ New request</button></PageHeader>
      <ErrorBanner message={error} /><SuccessBanner message={message} />
      <FeeGuide/>
      {list && list.length > 0 && <div className="request-filters" role="group" aria-label="Filter requests">{groups.map(([key,label,rows]) => <button key={key} aria-pressed={filter === key} onClick={() => setFilter(key)}><strong>{rows.length}</strong>{label}</button>)}</div>}
      {!list ? (error ? null : <Spinner />) : list.length === 0 ? <EmptyState icon="📄" title="No requests yet" /> : !visible.length ? <EmptyState icon="📄" title="No requests with this status" /> : (
        <div className="space-y-2">
          {[...visible].sort((a,b) => Number(b.request_id === firstRequest) - Number(a.request_id === firstRequest)).map((r) => (
            <div key={r.request_id} className="card p-4 request-record" data-status={r.status}>
              <small className="record-reference">Request #{r.request_id}</small>
              <div className="flex justify-between gap-2"><p className="font-medium text-slate-700">{r.document_type}</p><StatusBadge status={r.status} /></div>
              <p className="text-xs text-slate-400">Requested {fmtDate(r.requested_at)}{r.purpose ? ` · ${r.purpose}` : ''}</p>
              <FeeBadge record={r}/>
              <IssuerNote record={r}/>
              <RequestProgress status={r.status} />
              <Pickup record={r} />
              {r.status !== 'rejected' && r.remarks && <p className="text-xs text-slate-500 mt-1">Note: {r.remarks}</p>}
              <SlipAction record={{...r, full_name:name}} />
              {r.history?.length > 0 && (
                <details className="mt-3 border-t border-slate-100 pt-2 text-sm">
                  <summary className="cursor-pointer font-semibold text-accent">Status history</summary>
                  <ol className="request-timeline">
                    {r.history.map((item, index) => (
                      <li key={index} className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={item.status} /><time className="text-xs text-slate-500">{fmtDate(item.recorded_at)} · {String(item.recorded_at).slice(11,16)} PHT</time>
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
  const { policies, state, load } = useFees();
  const [type, setType] = useState(TYPES[0]); const [purpose, setPurpose] = useState(''); const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  const rule = policies.find(p => p.document_type === type);
  const draft = { document_type:type, purpose, full_name:name, fee_status:rule?.is_free ? 'free' : 'unconfirmed' };
  async function submit(e) {
    e.preventDefault();
    if (busy || state === 'loading') return;
    if (type === 'Other' && !purpose.trim()) return setError('Specify the document and purpose.');
    setBusy(true);
    setError('');
    try {
      await api.requestDocument({ document_type:type, purpose:purpose.trim(), policy_revision:rule?.revision });
      onDone();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) await load();
    } finally { setBusy(false); }
  }
  return (
    <Modal open onClose={() => { if (!busy) onClose(); }} title="Request a Document" wide><div className="slip-layout">
      <form onSubmit={submit} className="space-y-3">
        <Field label="Document"><select className="input" value={type} onChange={(e) => { setType(e.target.value); setError(''); }}>{TYPES.map((t) => <option key={t} value={t}>{t}{t === INDIGENCY || policies.some(p => p.document_type === t && p.is_free) ? ' · Libre' : ''}</option>)}</select></Field>
        <div aria-live="polite" className="text-sm">
          <IssuerNote record={draft}/>
          <p>Online filing is free. No payments are collected here.</p>
          {state === 'loading' ? <p>Checking document fee…</p> : <FeeBadge key={type} record={draft}/>}
        </div>
        <Field label={type === 'Other' ? 'Document name and purpose' : 'Purpose'}><input className="input" maxLength={255} required={type === 'Other'} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder={type === 'Other' ? 'Document needed and reason' : 'e.g. School enrollment'} /></Field>
        <ErrorBanner message={error}/>
        <button type="submit" disabled={busy || state === 'loading'} className="btn-primary w-full">{busy ? 'Submitting…' : 'Submit request'}</button>
      </form>
      <RequestSlip record={draft} />
      </div></Modal>
  );
}

const actions = {
  pending: [['processing','Approve & schedule'], ['rejected','Reject']],
  processing: [['ready','Mark ready'], ['processing','Reschedule'], ['rejected','Reject']],
  ready: [['released','Confirm handover'], ['ready','Reschedule']],
};

function UpdateForm({ record, action, onClose, onDone }) {
  const [status, actionLabel] = action;
  const [confirmFree, setConfirmFree] = useState(false);
  const [received, setReceived] = useState(false);
  const barangay = record.document_type === INDIGENCY;
  const label = barangay && record.status === 'pending' && status === 'processing' ? 'Coordinate with barangay' : actionLabel;
  const needsReceipt = barangay && !record.barangay_received_at && ['ready', 'released'].includes(status);
  const schedule = ['processing','ready'].includes(status);
  const [at, setAt] = useState(record.pickup_at || '');
  const [place, setPlace] = useState(record.pickup_location || '');
  const [note, setNote] = useState(status === 'rejected' ? '' :
    (record.remarks || '').replace(/^(Collect from|Estimated pickup) · .*? PHT · [^·]+( · )?/, ''));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const data = { status, previous: record.status, remarks: note.trim() };
      if (needsReceipt) {
        if (!received) throw new Error('Confirm receipt from the barangay.');
        data.barangay_received = true;
      }
      if (confirmFree) data.confirm_free = true;
      if (schedule) {
        if (!place.trim() || Date.parse(at + '+08:00') < Date.now() - 60000)
          throw new Error('Enter a current or future time and a pickup location.');
        data.pickup_at = at;
        data.pickup_location = place.trim();
        // Older deployments can still show the schedule in the request note.
        if (!Object.hasOwn(record, 'pickup_at')) {
          if (status === record.status) throw new Error('Rescheduling requires the updated SK API.');
          data.remarks = [status === 'ready' ? 'Collect from' : 'Estimated pickup', pickupTime(at), place.trim(), note.trim()].filter(Boolean).join(' · ');
          if (data.remarks.length > 500) throw new Error('Shorten the pickup note.');
        }
      }
      const result = await api.updateRequest(record.request_id, data);
      onDone(result.notified);
    } catch (err) { setError(err.message); setBusy(false); }
  }
  return <Modal open title={label} onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit} className="space-y-4">
      <p>#{record.request_id} · {record.full_name} · {record.document_type}</p>
      <IssuerNote record={record}/>
      {needsReceipt && <label className="fee-confirm">
        <input type="checkbox" required checked={received} onChange={e => setReceived(e.target.checked)}/>
        I confirm SK has received this member’s certificate issued by the barangay.
      </label>}
      {status !== 'rejected' && (isFree(record) || !Object.hasOwn(record, 'fee_status')
        ? <FeeBadge record={record}/>
        : <label className="fee-confirm"><input type="checkbox" checked={confirmFree} onChange={e => setConfirmFree(e.target.checked)}/>
            Confirm this document is free for this member (₱0.00). This cannot be undone.
          </label>)}
      {schedule && <>
        <Field label={(status === 'ready' ? 'Confirmed pickup from' : 'Estimated pickup') + ' (Philippine time)'}>
          <input type="datetime-local" required className="input" value={at} onChange={e => setAt(e.target.value)} />
        </Field>
        <Field label="Pickup location"><input className="input" required maxLength={160} value={place} onChange={e => setPlace(e.target.value)} placeholder="Office, building or counter" /></Field>
      </>}
      {status === 'released' && <p>Confirm only after the document has been handed over. This closes the request.</p>}
      <Field label={status === 'rejected' ? 'Reason for rejection' : 'Note to requester (optional)'}>
        <textarea className="input" required={status === 'rejected'} maxLength={500} value={note} onChange={e => setNote(e.target.value)} />
      </Field>
      <ErrorBanner message={error} />
      <button type="submit" className="btn-primary w-full" disabled={busy}>{busy ? 'Saving…' : label}</button>
    </form>
  </Modal>;
}

function StaffView({ firstRequest, monitor }) {
  const [status, setStatus] = useState('pending'); const [editing, setEditing] = useState(null); const [message, setMessage] = useState('');
  const { list, setPage, error, setError, reload } = usePagedList(api.listRequests, { status: status || undefined });
  const [openedOldest, setOpenedOldest] = useState(false);
  useEffect(() => {
    if (firstRequest && list && !openedOldest) {
      setOpenedOldest(true);
      setPage(list.pages || 1);
    }
  }, [firstRequest, list, openedOldest, setPage]);
  useStatusRefresh(() => { if (!editing) reload(); });
  return (
    <div className="space-y-4">
      <PageHeader title="Document Requests" subtitle={monitor ? 'Monitor requests and collection schedules' : 'Review requests and confirm pickup details'} />
      <ErrorBanner message={error} />
      <SuccessBanner message={message} />
      <FeeGuide/>
      {editing && <UpdateForm {...editing} onClose={() => setEditing(null)} onDone={notified => {
        setEditing(null);
        setMessage('Request #' + editing.record.request_id + ' updated.' + (notified ? ' Member notified.' : ''));
        reload();
      }} />}
      <Tabs tabs={[['pending', 'Pending'], ['processing', 'Processing'], ['ready', 'Ready'], ['released', 'Released'], ['rejected', 'Rejected'], ['', 'All']]} active={status} onChange={setStatus} />
      {!list ? (error ? null : <Spinner />) : list.data.length === 0 ? <EmptyState icon="📄" title="Nothing here" /> : (
        <div className="space-y-3">
          {[...list.data].sort((a,b) => Number(b.request_id === firstRequest) - Number(a.request_id === firstRequest)).map((r) => (
            <div key={r.request_id} className="card p-4 request-record" data-status={r.status}>
              <small className="record-reference">Request #{r.request_id}</small>
              <div className="flex justify-between gap-2 flex-wrap"><div><p className="font-medium text-slate-700">{r.document_type}</p><p className="text-xs text-slate-400">{r.full_name} · {r.purok_sitio || '—'} · {fmtDate(r.requested_at)}</p></div><StatusBadge status={r.status} /></div>
              <FeeBadge record={r}/>
              <IssuerNote record={r}/>
              {r.purpose && <p className="text-sm text-slate-600 mt-1">Purpose: {r.purpose}</p>}
              {r.remarks && <p className="text-xs text-slate-500 mt-1">Note: {r.remarks}</p>}
              {r.received_by_name && <p className="text-xs text-slate-500 mt-1">Receipt confirmed by {r.received_by_name}</p>}
              {r.released_by_name && <p className="text-xs text-slate-400 mt-1">Released by {r.released_by_name}</p>}
              <SlipAction record={r} />
              {['processing','ready','released'].includes(r.status) && <Pickup record={r} />}
              {!monitor && actions[r.status] && <div className="flex flex-wrap gap-2 mt-3">
                {actions[r.status].map(action => <button key={action[0]}
                  className={action[0] === 'rejected' ? 'btn-danger' : action[0] === r.status ? 'btn-secondary' : 'btn-primary'}
                  onClick={() => setEditing({record:r, action})}>{r.document_type === INDIGENCY && r.status === 'pending' && action[0] === 'processing' ? 'Coordinate with barangay' : action[1]}</button>)}
              </div>}
            </div>
          ))}
        </div>
      )}
      {list && <Pagination page={list.page} pages={list.pages} onChange={setPage} />}
    </div>
  );
}
