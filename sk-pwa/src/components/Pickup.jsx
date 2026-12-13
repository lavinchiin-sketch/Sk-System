import { INDIGENCY } from './DocumentFees';
import React from 'react';

export function pickupTime(at) {
  if (!at) return '';
  return new Date(at + '+08:00').toLocaleString('en-PH', {
    timeZone: 'Asia/Manila', dateStyle: 'medium', timeStyle: 'short'
  }) + ' PHT';
}

export default function Pickup({ record }) {
  const { status, pickup_at, pickup_location } = record;
  if (status === 'rejected') return <p className="case-instruction">Rejected · {record.remarks || 'Contact the SK office for details.'}</p>;
  if (status === 'released') return <p className="case-instruction">Released{record.released_at ? ' · ' + String(record.released_at).replace('T',' ').slice(0,16) + ' PHT' : ''}</p>;
  if (status === 'pending') return <p className="case-instruction">Awaiting SK review. Check Notifications for a decision and pickup schedule.</p>;
  const legacySchedule = !pickup_at && /^(Collect from|Estimated pickup) · /.test(record.remarks || '');
  const ready = status === 'ready';
  return <section className="pickup-details" aria-live="polite">
    <strong>{ready ? 'Ready for pickup' : record.document_type === INDIGENCY ? 'SK is coordinating with the barangay' : 'Approved · Being prepared'}</strong>
    {legacySchedule ? <p>See the pickup schedule in the office note.</p> : pickup_at && pickup_location ? <>
      <p>{ready ? 'Collect from' : 'Estimated pickup'} · {pickupTime(pickup_at)}</p>
      <p>Location · {pickup_location}</p>
    </> : <p>Schedule not recorded. Confirm the pickup details with the SK office.</p>}
    {!ready && <small>Wait for the ready notification before visiting.</small>}
  </section>;
}
