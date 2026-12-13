import React, { useEffect, useRef, useState } from 'react';
import { BadgeCheck, Info } from 'lucide-react';
import { api } from '../api';
import { ErrorBanner, Modal, SuccessBanner } from './ui';

export const INDIGENCY = 'Certificate of Indigency';
export const types = [INDIGENCY, 'Certificate of Residency', 'Good Moral Certificate', 'SK Clearance', 'Barangay ID Endorsement', 'Other'];

export function isFree(record) {
  return record.fee_status === 'free' || (record.document_type === INDIGENCY && record.status !== 'released');
}

export function IssuerNote({ record }) {
  if (record.document_type !== INDIGENCY) return null;
  return <p className="issuer-note">
    <b>Issuing office · Barangay</b>
    {record.barangay_received_at
      ? 'SK confirmed receipt on ' + String(record.barangay_received_at).replace('T', ' ').slice(0, 16) + ' PHT.'
      : 'SK coordinates with the barangay and hands the certificate to the youth member.'}
  </p>;
}

export function feeText(record) {
  if (record.status === 'rejected') return 'Not issued';
  if (isFree(record)) return 'Libre · ₱0.00 · No payment required';
  if (record.status === 'released') return 'Fee not confirmed';
  return 'Confirm document fee with the SK office';
}

export function FeeBadge({ record }) {
  if (record.status === 'rejected') return null;
  const free = isFree(record);
  const Icon = free ? BadgeCheck : Info;
  return <span className="document-fee" data-free={free}><Icon size={16} aria-hidden="true"/>{feeText(record)}</span>;
}

export function useFees() {
  const [policies, setPolicies] = useState([]);
  const [state, setState] = useState('loading');
  const version = useRef(0);
  async function load() {
    const current = ++version.current;
    setState('loading');
    try {
      const data = await api.documentFees();
      if (current !== version.current) return;
      if (!Array.isArray(data)) throw new Error();
      setPolicies(data);
      setState('ready');
    } catch {
      if (current !== version.current) return;
      setPolicies([]);
      setState('unavailable');
    }
  }
  useEffect(() => { load(); return () => { version.current++; }; }, []);
  return { policies, state, load };
}

export function FeeGuide({ manage = false }) {
  const { policies, state, load } = useFees();
  const [change, setChange] = useState(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function save() {
    if (busy) return;
    setBusy(true);
    try {
      await api.setDocumentFee({ document_type:change.document_type, revision:change.revision, is_free:!change.is_free });
      setMessage(change.document_type + (change.is_free ? ' now needs individual review.' : ' is now listed as free for new requests.'));
      setChange(null);
      await load();
    } catch (err) {
      setError(err.message);
      if (err.status === 409) { setChange(null); await load(); }
    } finally { setBusy(false); }
  }
  return <details className="card fee-guide" onToggle={e => { if (e.currentTarget.open) load(); }}>
    <summary>Document fees <span>Free online filing</span></summary>
    <p>Submitting a request costs ₱0.00. The portal does not collect payments. Check the document fee below.</p>
    {manage && <p>Mark a type free only if the SK office confirms it for everyone. SK officials can confirm individual exemptions during review. Changes apply to new requests only.</p>}
    <SuccessBanner message={message}/>
    {!change && <ErrorBanner message={error}/>}
    {state === 'loading' && <p role="status">Checking the SK list…</p>}
    {state === 'unavailable' && <p>Other fee policies unavailable. Confirm with the SK office. <button className="text-accent underline" onClick={load}>Retry</button></p>}
    <ul>{types.map(type => {
        const rule = policies.find(p => p.document_type === type);
        return <li key={type}>
          <div><b>{type}</b><small>{type === INDIGENCY ? 'Libre · ₱0.00 · Barangay issuance, SK pickup' : rule?.is_free ? 'Libre · ₱0.00' : 'Confirm with the SK office'}</small></div>
          {manage && type !== INDIGENCY && state === 'ready' && rule && <button className="btn-secondary text-xs" aria-label={(rule.is_free ? 'Review individually · ' : 'Mark free · ')+type}
            onClick={() => { setChange(rule); setMessage(''); setError(''); }}>{rule.is_free ? 'Review individually' : 'Mark free'}</button>}
        </li>;
      })}</ul>
    {change && <Modal open title="Confirm fee policy" onClose={() => { if (!busy) setChange(null); }}>
      <div className="space-y-4 text-sm">
        <strong>{change.document_type}</strong>
        <p>{change.is_free ? 'New requests will require individual fee confirmation. No charge will be added.' : 'Confirm the SK office issues this document free of charge to all applicants.'}</p>
        <p>Existing requests keep their recorded fee status. This change will be logged.</p>
        <ErrorBanner message={error}/>
        <button className="btn-primary w-full" disabled={busy} onClick={save}>{busy ? 'Saving…' : change.is_free ? 'Use individual review' : 'Confirm free · ₱0.00'}</button>
      </div>
    </Modal>}
  </details>;
}
