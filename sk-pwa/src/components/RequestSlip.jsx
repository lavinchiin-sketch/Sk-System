import { feeText, INDIGENCY } from './DocumentFees';
import { pickupTime } from './Pickup';
import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { FileText, Printer } from 'lucide-react';
import { fmtDate } from '../hooks';
import { organization } from '../organization';
import { Modal } from './ui';

export function RequestSlip({ record }) {
  const rows = [
    ['Document', record.document_type], ['Online filing', 'Free · ₱0.00'],
    ['Document fee', feeText(record)],
    ['Issuer', record.document_type === INDIGENCY && 'Barangay'],
    ['Handled by', record.document_type === INDIGENCY && organization.name],
    ['SK received', record.barangay_received_at && String(record.barangay_received_at).replace('T', ' ').slice(0,16) + ' PHT'], ['Requested by', record.full_name],
    ['Purpose', record.purpose], ['Filed', record.requested_at && fmtDate(record.requested_at)],
    ['Status', record.status],
    [record.status === 'processing' ? 'Estimate' : 'Pickup from', pickupTime(record.pickup_at)],
    ['Location', record.pickup_location], ['Office remarks', record.remarks],
  ];
  return <article className="request-slip">
    <header><FileText size={24} aria-hidden="true" /><small>{organization.name}</small></header>
    <h3>Document request slip</h3>
    <small>For tracking only. Collect the issued document from the SK office.</small>
    <p>{record.request_id ? 'Request #' + record.request_id : 'Draft preview'}</p>
    <dl>{rows.filter(([,value]) => value).map(([label,value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
  </article>;
}

export default function SlipAction({ record }) {
  const [open, setOpen] = useState(false);
  return <><button className="slip-link" onClick={() => setOpen(true)}><FileText size={16} aria-hidden="true" /> View request slip</button>
    {open && <Modal open title="Request details" onClose={() => setOpen(false)}>
      <RequestSlip record={record} />
      <button className="btn-primary slip-print" onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print slip</button>
      {createPortal(<div className="print-request"><RequestSlip record={record} /></div>, document.body)}
    </Modal>}
  </>;
}
